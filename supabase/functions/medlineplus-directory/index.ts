import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") || "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json" },
});
const cleanText = (value: string) => value
  .replace(/<script[\s\S]*?<\/script>/gi, " ")
  .replace(/<style[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&reg;|&#174;/gi, "")
  .replace(/&amp;/gi, "&")
  .replace(/&nbsp;/gi, " ")
  .replace(/&#39;|&apos;/gi, "'")
  .replace(/&quot;/gi, '"')
  .replace(/\s+/g, " ")
  .trim();
const normalize = (value: string) => value.toLowerCase().normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "");

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "SUPABASE_NOT_CONFIGURED" }, 503);

  const authorization = req.headers.get("Authorization") || "";
  if (!authorization.startsWith("Bearer ")) return json({ error: "AUTH_REQUIRED" }, 401);
  const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return json({ error: "AUTH_REQUIRED" }, 401);
  const { data: isAdmin, error: adminError } = await userClient.rpc("is_platform_admin");
  if (adminError || !isAdmin) return json({ error: "ADMIN_ONLY" }, 403);

  let payload: { letter?: string };
  try { payload = await req.json(); } catch { return json({ error: "INVALID_JSON" }, 400); }
  const letter = String(payload.letter || "").toUpperCase();
  if (!/^[A-Z]$/.test(letter)) return json({ error: "ONE_LETTER_A_TO_Z_REQUIRED" }, 400);

  const pageUrl = "https://medlineplus.gov/druginfo/drug_" + letter + letter.toLowerCase() + ".html";
  const response = await fetch(pageUrl, {
    headers: { "User-Agent": "TuuzaPharmaceuticalProcurement/1.0 (MedlinePlus source attribution; contact via project repository)" },
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) return json({ error: "MEDLINEPLUS_HTTP_" + response.status, pageUrl }, 502);
  const html = await response.text();
  const entries = new Map<string, { display_name: string; normalized_name: string; medlineplus_url: string }>();
  const itemRegex = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
  for (const match of html.matchAll(itemRegex)) {
    const itemHtml = match[1];
    const anchorRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    for (const anchor of itemHtml.matchAll(anchorRegex)) {
      const displayName = cleanText(anchor[2]);
      if (!displayName || displayName.length > 180) continue;
      let target: URL;
      try { target = new URL(anchor[1], pageUrl); } catch { continue; }
      if (!["medlineplus.gov", "www.medlineplus.gov"].includes(target.hostname) || !target.pathname.includes("/druginfo/meds/")) continue;
      const normalizedName = normalize(displayName);
      if (!normalizedName) continue;
      entries.set(displayName + "|" + target.href, {
        display_name: displayName,
        normalized_name: normalizedName,
        medlineplus_url: target.href,
      });
    }
  }
  if (!entries.size) return json({ error: "NO_DIRECTORY_ENTRIES_PARSED", pageUrl }, 502);

  const admin = createClient(url, serviceKey);
  const rows = [...entries.values()].map(entry => ({
    ...entry,
    directory_letter: letter,
    entry_type: "drug",
    source_page_url: pageUrl,
    source_name: "MedlinePlus, National Library of Medicine",
    synced_at: new Date().toISOString(),
  }));
  const { error: upsertError } = await admin.from("medlineplus_drug_directory")
    .upsert(rows, { onConflict: "display_name,medlineplus_url" });
  if (upsertError) return json({ error: "DIRECTORY_UPSERT_FAILED", details: upsertError.message }, 500);

  const { data: matchedCount, error: matchError } = await admin.rpc("match_medlineplus_directory_to_medicines");
  if (matchError) return json({ error: "MEDICINE_MATCH_FAILED", details: matchError.message, imported: rows.length }, 500);

  return json({
    source: "MedlinePlus, National Library of Medicine",
    sourcePage: pageUrl,
    letter,
    importedEntries: rows.length,
    exactMedicineMatchesUpdated: matchedCount,
    note: "Only exact normalized generic-name matches are linked automatically. Brand aliases and ambiguous matches require review; no medicine classes or clinical claims are inferred by this directory sync.",
  });
});
