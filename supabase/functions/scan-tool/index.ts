// Supabase Edge Function: scan-tool
//
// Holds ANTHROPIC_API_KEY as a server secret. The mobile app must never
// contain this key (EXPO_PUBLIC_* values are embedded in the app bundle).
//
// Deploy (after Denis approves Supabase access):
//   supabase secrets set ANTHROPIC_API_KEY=...   (new key, old exposed key revoked)
//   supabase functions deploy scan-tool
//
// Usage cap: plan 'owner' (Denis, creator) is unlimited, remaining=-1.
// Customers: 20 free scans per company, then locked (see
// supabase/scanner_usage.sql). The claim happens server-side BEFORE the
// Anthropic call, so a locked company costs Denis nothing. Paid plans keep
// a monthly limit (starter 200, pro 1000) so upgrading still makes sense.
// Deploy order: run scanner_usage.sql first, then deploy this function.
// If the cap cannot be checked, this function fails closed (503) instead
// of scanning for free.

import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const NO_TOOL_RESULT = {
  name: "No Tool Detected",
  category: "General",
  keyword: "none",
  icon: "🔧",
  confidence: "low",
};

const VALID_CATEGORIES = new Set([
  "PowerTools",
  "Screwdrivers",
  "MeasuringTools",
  "BatteriesChargers",
  "CableTools",
  "SafetyEquipment",
  "Lighting",
  "HandTools",
  "DiagnosticEquipment",
  "PipeWorkingTools",
  "PipeCuttingTools",
  "DrainageTools",
  "RefrigerationTools",
  "Routers",
  "ChiselsPlanes",
  "SandingFinishing",
  "SprayEquipment",
  "WeldingMachines",
  "WeldingTools",
  "GroundsEquipment",
  "ConcreteTools",
  "DrillingTools",
  "MixingEquipment",
  "VehicleEquipment",
  "General",
]);

const PROMPT = [
  "Identify the main professional tool or equipment in this image. Return ONLY valid JSON. No markdown. No explanation.",
  'Use this exact shape: {"name":"Voltage Tester","category":"MeasuringTools","keyword":"tester","icon":"📟","confidence":"high"}',
  "Prefer the specific specialist name over a generic name when visible shape, controls, attachments, hoses, gauges, blades, or accessories support it. Do not invent a brand or model. If two similar tools are possible, choose the best specific guess and use confidence low or medium.",
  'If there is no clear tool or equipment, or the image mainly shows food, drink, a person, hand, furniture, room, vehicle, or scenery, return exactly {"name":"No Tool Detected","category":"General","keyword":"none","icon":"🔧","confidence":"low"}.',
  "Valid categories: PowerTools, Screwdrivers, MeasuringTools, BatteriesChargers, CableTools, SafetyEquipment, Lighting, HandTools, DiagnosticEquipment, PipeWorkingTools, PipeCuttingTools, DrainageTools, RefrigerationTools, Routers, ChiselsPlanes, SandingFinishing, SprayEquipment, WeldingMachines, WeldingTools, GroundsEquipment, ConcreteTools, DrillingTools, MixingEquipment, VehicleEquipment, General.",
  "Keyword must be one lowercase search word from the tool name, such as crimping, tracer, insulation, thermal, press, drain, manifold, vacuum, recovery, nail, router, planer, biscuit, drywall, tile, plasma, chainsaw, hedge, blower, laser, rotary, core, mixer, compactor, generator, compressor, torque, impact, diagnostic, or none.",
  "Important: a voltage tester, phase tester, neon tester, electrical tester, or test screwdriver must be identified as Voltage Tester, not Screwdriver, Highlighter, Marker, or Pen. Screwdriver only means a normal screwdriver used mainly for screws. Do not confuse an insulation tester or cable tracer with a voltage tester.",
  "Electrical examples: Voltage Tester, Multimeter, Insulation Tester, Cable Tracer, Thermal Camera, Crimping Tool, Cable Cutter, Wire Stripper, Fish Tape, Conduit Bender.",
  "Plumbing/HVAC examples: Pipe Cutter, Press Tool, Drain Camera, Drain Auger, Pipe Wrench, Refrigerant Manifold Gauge, Vacuum Pump, Recovery Machine, Leak Detector, Tube Bender.",
  "Carpentry examples: Nail Gun, Router, Planer, Biscuit Joiner, Circular Saw, Jigsaw, Reciprocating Saw, Miter Saw, Sander, Chisel.",
  "Painting/drywall/tile examples: Drywall Screw Gun, Tile Cutter, Paint Sprayer, Heat Gun, Trowel, Grout Float, Wallpaper Steamer, Laser Level.",
  "Mechanics/welding examples: Torque Wrench, Impact Wrench, Diagnostic Scanner, Welding Inverter, Plasma Cutter, Angle Grinder, Air Compressor, Battery Charger, Jack, Socket Wrench.",
  "Garden/construction examples: Chainsaw, Hedge Trimmer, Leaf Blower, Rotary Hammer, Core Drill, Concrete Mixer, Plate Compactor, Generator, Compressor, Demolition Hammer, Ladder, Work Light.",
  "Common examples: Drill, Screwdriver, Battery, Saw, Wrench, Pliers, Hammer, Tape Measure, Cutter Knife, Safety Helmet, Safety Gloves.",
].join(" ");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return Response.json(
        { error: "Missing authorization" },
        { status: 401, headers: corsHeaders },
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401, headers: corsHeaders },
      );
    }

    const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!anthropicKey) {
      return Response.json(
        { error: "Scanner is not configured", code: "SCANNER_NOT_CONFIGURED" },
        { status: 503, headers: corsHeaders },
      );
    }

    const { imageBase64, mediaType } = await req.json();

    if (!imageBase64 || typeof imageBase64 !== "string") {
      return Response.json(
        { error: "imageBase64 is required" },
        { status: 400, headers: corsHeaders },
      );
    }

    // ~7.5 MB base64 guard; camera photos are far smaller.
    if (imageBase64.length > 10_000_000) {
      return Response.json(
        { error: "Image too large" },
        { status: 413, headers: corsHeaders },
      );
    }

    // --- Usage cap (server-side, per company) ---
    const { data: membership, error: membershipError } = await supabase
      .from("company_members")
      .select("company_id")
      .eq("user_id", user.id)
      .not("company_id", "is", null)
      .limit(1)
      .maybeSingle();

    if (membershipError || !membership?.company_id) {
      return Response.json(
        { error: "No company found for this account", code: "NO_COMPANY" },
        { status: 403, headers: corsHeaders },
      );
    }
    const companyId = membership.company_id as string;

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!serviceKey) {
      return Response.json(
        { error: "Scanner is not configured", code: "SCANNER_NOT_CONFIGURED" },
        { status: 503, headers: corsHeaders },
      );
    }
    const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", serviceKey);

    const { data: claimRows, error: claimError } = await admin.rpc(
      "claim_scanner_scan",
      { p_company_id: companyId },
    );
    const claim = Array.isArray(claimRows) ? claimRows[0] : claimRows;

    if (claimError || !claim) {
      // Fail closed: never scan without a working cap.
      console.error("scanner cap check failed", claimError?.code || "no_row");
      return Response.json(
        { error: "Scanner temporarily unavailable", code: "SCANNER_LIMIT_UNAVAILABLE" },
        { status: 503, headers: corsHeaders },
      );
    }

    const usage = {
      used: claim.scans_used,
      limit: claim.scan_limit,
      remaining: claim.remaining,
      plan: claim.plan,
    };

    // Owner plan is unlimited (remaining=-1) and must never be locked.
    if (!claim.allowed && claim.plan !== "owner") {
      return Response.json(
        {
          error: "Free scanner limit reached",
          code: "SCANNER_LIMIT_REACHED",
          usage,
        },
        { status: 429, headers: corsHeaders },
      );
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": anthropicKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: Deno.env.get("ANTHROPIC_MODEL") || "claude-sonnet-5-6",
        max_tokens: 300,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: mediaType || "image/jpeg",
                  data: imageBase64,
                },
              },
              { type: "text", text: PROMPT },
            ],
          },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      // Provider failed: give the claimed scan back.
      await admin.rpc("release_scanner_scan", { p_company_id: companyId });
      console.error("AI provider error", response.status);
      return Response.json(
        { error: "AI provider request failed", code: "AI_PROVIDER_ERROR", providerStatus: response.status, providerError: data?.error?.message || data?.error?.type || "unknown", usage: { ...usage, used: Math.max(usage.used - 1, 0), remaining: usage.plan === "owner" ? -1 : usage.remaining + 1 } },
        { status: 502, headers: corsHeaders },
      );
    }

    const text = Array.isArray(data?.content)
      ? data.content.filter((b: any) => b?.type === "text").map((b: any) => b.text || "").join("")
      : "";

    let result = null;
    try {
      result = JSON.parse(text);
    } catch {
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          result = JSON.parse(match[0]);
        } catch {
          result = null;
        }
      }
    }

    // Never make the app guess from unparseable model text. A clear
    // no-tool result is safer and lets the app show a useful message.
    if (!result?.name || typeof result.name !== "string") {
      result = NO_TOOL_RESULT;
    } else {
      result = {
        name: result.name,
        category: VALID_CATEGORIES.has(result.category) ? result.category : "General",
        keyword: String(result.keyword || "none").toLowerCase().split(/\s+/)[0] || "none",
        icon: typeof result.icon === "string" && result.icon ? result.icon : "🔧",
        confidence: ["high", "medium", "low"].includes(result.confidence)
          ? result.confidence
          : "low",
      };
      if (result.name === "No Tool Detected" || result.keyword === "none") {
        result = NO_TOOL_RESULT;
      }
    }

    return Response.json({ text, result, usage }, { headers: corsHeaders });
  } catch {
    return Response.json(
      { error: "Scanner failed" },
      { status: 500, headers: corsHeaders },
    );
  }
});
