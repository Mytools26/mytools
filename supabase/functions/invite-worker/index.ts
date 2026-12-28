// Supabase Edge Function: invite-worker
//
// Lets a company manager invite a worker by email. The mobile app cannot
// query auth.users or create users, so this runs server-side with the
// service role key (provided automatically to Edge Functions as
// SUPABASE_SERVICE_ROLE_KEY; never put it in the app).
//
// Flow:
//   1. Verify the caller's JWT and that they are a manager in
//      company_members.
//   2. If the email already has an auth user, add them to the company
//      as worker (no invite email needed).
//   3. Otherwise inviteUserByEmail, then add the invited user to the
//      company as worker so the role is ready on first login.
//
// Deploy:
//   supabase functions deploy invite-worker
// Optional secret for the invite email redirect (app deep link / web URL):
//   supabase secrets set INVITE_REDIRECT_TO=<url>
//
// TODO before production: rate limiting per manager/company and an audit
// log, so invites cannot be used to spam email addresses.

import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const json = (body: Record<string, unknown>, status = 200) =>
  Response.json(body, { status, headers: corsHeaders });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return json({ error: "Missing authorization" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return json({ error: "Invite backend is not configured" }, 503);
    }

    // Caller identity from their JWT.
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user: caller },
      error: callerError,
    } = await callerClient.auth.getUser();
    if (callerError || !caller) {
      return json({ error: "Unauthorized" }, 401);
    }

    const { email: rawEmail, companyId: requestedCompanyId } = await req.json().catch(() => ({}));
    const email = String(rawEmail || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      return json({ error: "Valid worker email is required" }, 400);
    }
    if (email === (caller.email || "").toLowerCase()) {
      return json({ error: "You cannot invite yourself" }, 400);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Caller must be a manager of the requested company (or of their
    // only/first company when the app does not send a companyId yet).
    // This keeps invites correct if a manager later belongs to more
    // than one company.
    let membershipQuery = admin
      .from("company_members")
      .select("company_id, role")
      .eq("user_id", caller.id)
      .eq("role", "manager");
    if (requestedCompanyId) {
      membershipQuery = membershipQuery.eq("company_id", String(requestedCompanyId));
    }
    const { data: membership, error: membershipError } = await membershipQuery
      .limit(1)
      .maybeSingle();
    if (membershipError || !membership?.company_id) {
      return json({ error: "Only a company manager can invite workers" }, 403);
    }
    const companyId = membership.company_id as string;

    const addMember = async (userId: string) => {
      const { data: existing } = await admin
        .from("company_members")
        .select("company_id, role")
        .eq("company_id", companyId)
        .eq("user_id", userId)
        .limit(1)
        .maybeSingle();
      if (existing) return "already_member" as const;

      const { error } = await admin.from("company_members").insert({
        company_id: companyId,
        user_id: userId,
        role: "worker",
      });
      if (error) throw new Error(`company_members insert failed: ${error.message}`);
      return "added" as const;
    };

    // Existing auth user? listUsers is paginated; scan pages for the email.
    let existingUserId: string | null = null;
    for (let page = 1; page <= 20 && !existingUserId; page++) {
      const { data, error } = await admin.auth.admin.listUsers({
        page,
        perPage: 200,
      });
      if (error) throw new Error(`listUsers failed: ${error.message}`);
      const match = data.users.find(
        (u) => (u.email || "").toLowerCase() === email,
      );
      if (match) existingUserId = match.id;
      if (data.users.length < 200) break;
    }

    if (existingUserId) {
      const result = await addMember(existingUserId);
      return json({
        status: result === "already_member" ? "already_member" : "added_existing_user",
        email,
        company_id: companyId,
      });
    }

    const redirectTo = Deno.env.get("INVITE_REDIRECT_TO") || undefined;
    const { data: invited, error: inviteError } =
      await admin.auth.admin.inviteUserByEmail(email, {
        data: { company_id: companyId, role: "worker", worker_email: email },
        redirectTo,
      });
    if (inviteError || !invited?.user) {
      return json({ error: "Invite email could not be sent" }, 502);
    }

    await addMember(invited.user.id);
    return json({ status: "invited", email, company_id: companyId });
  } catch (error) {
    console.error("invite-worker error:", error);
    return json({ error: "Invite failed" }, 500);
  }
});
