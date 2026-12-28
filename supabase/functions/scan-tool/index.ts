// Supabase Edge Function: scan-tool
//
// Holds ANTHROPIC_API_KEY as a server secret. The mobile app must never
// contain this key (EXPO_PUBLIC_* values are embedded in the app bundle).
//
// Deploy (after Denis approves Supabase access):
//   supabase secrets set ANTHROPIC_API_KEY=...   (new key, old exposed key revoked)
//   supabase functions deploy scan-tool
//
// TODO before production: per-user/company rate limiting and usage logging,
// so one account cannot burn the Anthropic budget.

import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const PROMPT =
  'Identify the main hand tool, construction tool, electrical tool, or workshop tool in this image. Return ONLY valid JSON. No markdown. No explanation. Use this exact shape: {"name":"Voltage Tester","category":"MeasuringTools","keyword":"tester","icon":"📟","confidence":"high"} Valid categories: PowerTools, Screwdrivers, MeasuringTools, BatteriesChargers, CableTools, SafetyEquipment, Lighting, HandTools, General. Important: a voltage tester, phase tester, neon tester, electrical tester, or test screwdriver must be identified as Voltage Tester, not Screwdriver, Highlighter, Marker, or Pen. Screwdriver only means a normal screwdriver used mainly for screws. Common outputs: Drill, Screwdriver, Voltage Tester, Multimeter, Battery, Grinder, Saw, Ladder, Work Light, Wrench, Pliers, Hammer, Tape Measure, Cutter Knife, Cable Cutter, Safety Helmet, Safety Gloves. Valid keywords: drill, screwdriver, tester, multimeter, battery, grinder, saw, ladder, light, wrench, pliers, hammer, tape, cutter, cable, helmet, gloves. If unsure, still make the best guess and use confidence "low".';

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
        { error: "Scanner is not configured" },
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

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": anthropicKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: Deno.env.get("ANTHROPIC_MODEL") || "claude-3-5-sonnet-20241022",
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
      return Response.json(
        { error: "AI provider request failed", providerStatus: response.status, providerError: data?.error?.message || data?.error?.type || "unknown" },
        { status: 502, headers: corsHeaders },
      );
    }

    const text = data?.content?.[0]?.text || "";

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

    return Response.json({ text, result }, { headers: corsHeaders });
  } catch {
    return Response.json(
      { error: "Scanner failed" },
      { status: 500, headers: corsHeaders },
    );
  }
});
