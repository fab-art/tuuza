import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";
import {
  MEDICINE_INTELLIGENCE_FIELDS,
  evaluateMedicineField,
  validateMedicineIdentity,
  isTrustedMedicineSourceUrl,
} from "../../../src/lib/medicine-intelligence-policy.ts";

const VERSION = "tuuza-mi-v1";
const MODEL = Deno.env.get("OPENAI_MODEL") || "gpt-4.1-mini";
const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") || "https://tuuza-git-feat-tuuza-marketplace-foundation-fab-arts-projects.vercel.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json" },
});
const sha256 = async (value: string) => {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
};

const fieldSchema = {
  type: "object",
  additionalProperties: false,
  required: ["value", "confidence", "evidence_source_ids", "rationale"],
  properties: {
    value: { type: ["string", "null"] },
    confidence: { type: "number" },
    evidence_source_ids: { type: "array", items: { type: "string" } },
    rationale: { type: "string" },
  },
};
const schema = {
  type: "object",
  additionalProperties: false,
  required: ["identity_match", "identity_confidence", "conflicts", "summary", "fields"],
  properties: {
    identity_match: { type: "boolean" },
    identity_confidence: { type: "number" },
    conflicts: { type: "array", items: { type: "string" } },
    summary: { type: "string" },
    fields: {
      type: "object",
      additionalProperties: false,
      required: [...MEDICINE_INTELLIGENCE_FIELDS],
      properties: Object.fromEntries(MEDICINE_INTELLIGENCE_FIELDS.map(field => [field, fieldSchema])),
    },
  },
};

async function runModel(medicine: Record<string, unknown>, sources: Record<string, unknown>[]) {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) throw new Error("AI_PROVIDER_NOT_CONFIGURED");
  const evidence = sources.map(source => ({
    id: source.id,
    source_type: source.source_type,
    issuer: source.issuer,
    title: source.title,
    url: source.source_url,
    version: source.source_version,
    jurisdiction: source.jurisdiction,
    exact_product_match: source.exact_product_match,
    field_scope: source.field_scope,
    evidence: source.evidence_text,
  }));
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({
      model: MODEL,
      temperature: 0,
      response_format: { type: "json_schema", json_schema: { name: "tuuza_medicine_enrichment", strict: true, schema } },
      messages: [
        {
          role: "system",
          content: "You are Tuuza's medicine catalogue extraction engine. Use ONLY the supplied evidence records. Never use pretrained memory to fill missing facts. Do not infer a medicine identity from a similar brand. Distinguish active ingredient, pharmacological class, therapeutic class and WHO ATC code. A combination product requires every active ingredient and exact formulation to be established. Clinical fields must be product-specific and supported by Rwanda FDA-approved product information. Do not generate dosage regimens, prescribing advice, patient-specific advice, interactions, pregnancy advice or registration status. If evidence is missing, ambiguous, conflicting, not scoped to the field, or not an exact match, return null and explain. Each non-null field must cite one or more supplied source IDs and give a calibrated confidence score. Never treat a WHO ATC code as evidence of Rwanda registration or approved indication.",
        },
        {
          role: "user",
          content: JSON.stringify({ medicine, evidence, required_fields: MEDICINE_INTELLIGENCE_FIELDS }),
        },
      ],
    }),
  });
  if (!response.ok) throw new Error("AI_PROVIDER_HTTP_" + response.status);
  const payload = await response.json();
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("AI_PROVIDER_EMPTY_RESPONSE");
  return JSON.parse(content);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405);

  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return json({ error: "AUTHENTICATION_REQUIRED" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "SERVER_CONFIGURATION_ERROR" }, 500);

  const userDb = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: "Bearer " + token } }, auth: { persistSession: false } });
  const { data: userData, error: userError } = await userDb.auth.getUser(token);
  if (userError || !userData.user) return json({ error: "INVALID_SESSION" }, 401);
  const { data: admin, error: adminError } = await userDb.rpc("is_platform_admin");
  if (adminError || admin !== true) return json({ error: "PLATFORM_ADMIN_REQUIRED" }, 403);

  let body: { action?: string; limit?: number };
  try { body = await req.json(); } catch { return json({ error: "INVALID_JSON" }, 400); }
  if (body.action !== "process") return json({ error: "UNSUPPORTED_ACTION" }, 400);
  const limit = Math.max(1, Math.min(3, Math.floor(Number(body.limit) || 1)));
  if (!Deno.env.get("OPENAI_API_KEY")) return json({ error: "AI_PROVIDER_NOT_CONFIGURED", message: "Set OPENAI_API_KEY as a Supabase Edge Function secret before running enrichment." }, 503);

  const service = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { data: jobs, error: jobsError } = await service.from("medicine_intelligence_jobs")
    .select("id,medicine_id,attempt_count").eq("status", "queued").order("created_at", { ascending: true }).limit(limit);
  if (jobsError) return json({ error: "QUEUE_READ_FAILED" }, 500);

  const outcomes: Array<Record<string, unknown>> = [];
  for (const job of jobs || []) {
    const { data: claimed } = await service.from("medicine_intelligence_jobs")
      .update({ status: "running", attempt_count: Number(job.attempt_count) + 1, started_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", job.id).eq("status", "queued").select("id").maybeSingle();
    if (!claimed) continue;

    try {
      const [{ data: medicine, error: medicineError }, { data: rawSources, error: sourceError }] = await Promise.all([
        service.from("medicines").select("id,generic_name,brand_name,strength,dosage_form,pack_description,manufacturer,registration_status").eq("id", job.medicine_id).single(),
        service.from("medicine_intelligence_sources").select("id,source_type,issuer,title,source_url,source_version,jurisdiction,exact_product_match,field_scope,evidence_text,evidence_sha256").eq("medicine_id", job.medicine_id).eq("active", true),
      ]);
      if (medicineError || !medicine) throw new Error("MEDICINE_NOT_FOUND");
      if (sourceError) throw new Error("SOURCE_READ_FAILED");
      const sources = (rawSources || []).filter((source: any) =>
        isTrustedMedicineSourceUrl(source.source_url) && source.evidence_sha256 === source.evidence_text
          ? false
          : true,
      );
      const verifiedSources = [];
      for (const source of sources as any[]) {
        if (!isTrustedMedicineSourceUrl(source.source_url)) continue;
        if (await sha256(source.evidence_text) !== String(source.evidence_sha256).toLowerCase()) continue;
        verifiedSources.push(source);
      }
      if (!verifiedSources.length) {
        await service.from("medicine_intelligence_jobs").update({
          status: "quarantined", error_code: "NO_VERIFIED_EVIDENCE",
          error_message: "No active, hash-verified evidence from an allowlisted official domain is available.",
          withheld_fields: { all: "No verified evidence source." }, completed_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        }).eq("id", job.id);
        await service.from("medicines").update({ ai_classification_status: "quarantined", ai_last_processed_at: new Date().toISOString(), ai_last_job_id: job.id }).eq("id", job.medicine_id);
        outcomes.push({ job_id: job.id, status: "quarantined", reason: "No verified source evidence" });
        continue;
      }

      const result = await runModel(medicine, verifiedSources);
      const identity = validateMedicineIdentity(Boolean(result.identity_match), Number(result.identity_confidence), Array.isArray(result.conflicts) ? result.conflicts : ["Invalid conflict list"]);
      const updates: Record<string, string> = {};
      const withheld: Record<string, string> = {};
      if (identity.allowed) {
        for (const field of MEDICINE_INTELLIGENCE_FIELDS) {
          const candidate = result.fields?.[field];
          if (!candidate) { withheld[field] = "The model omitted this field."; continue; }
          const verdict = evaluateMedicineField(field, candidate, verifiedSources);
          if (verdict.allowed) updates[field] = candidate.value.trim();
          else if (candidate.value) withheld[field] = verdict.reason;
        }
      } else {
        withheld.identity = identity.reason;
        for (const field of MEDICINE_INTELLIGENCE_FIELDS) withheld[field] = "Held because medicine identity did not pass the matching gate.";
      }

      const publishedFields = Object.keys(updates);
      const status = publishedFields.length === 0 ? "quarantined" : publishedFields.length === MEDICINE_INTELLIGENCE_FIELDS.length ? "published" : "partial";
      const beforeKeys = [...publishedFields, "information_source", "ai_classification_status", "ai_confidence"];
      const before = Object.fromEntries(beforeKeys.map(key => [key, (medicine as any)[key] ?? null]));
      const sourceList = verifiedSources.filter((source: any) =>
        publishedFields.some(field => (source.field_scope || []).includes(field)),
      ).map((source: any) => ({ id: source.id, title: source.title, issuer: source.issuer, url: source.source_url, version: source.source_version, evidence_sha256: source.evidence_sha256 }));
      const after = { ...before, ...updates, information_source: JSON.stringify(sourceList), ai_classification_status: status, ai_confidence: Number(result.identity_confidence) };
      const now = new Date().toISOString();

      if (publishedFields.length) {
        const { error: updateError } = await service.from("medicines").update({
          ...updates,
          information_source: JSON.stringify(sourceList),
          ai_classification_status: status,
          ai_confidence: Number(result.identity_confidence),
          ai_last_processed_at: now,
          ai_last_job_id: job.id,
        }).eq("id", job.medicine_id);
        if (updateError) throw new Error("MEDICINE_UPDATE_FAILED");
      } else {
        await service.from("medicines").update({ ai_classification_status: "quarantined", ai_confidence: Number(result.identity_confidence) || null, ai_last_processed_at: now, ai_last_job_id: job.id }).eq("id", job.medicine_id);
      }

      const { error: auditError } = await service.from("medicine_intelligence_audit").insert({
        job_id: job.id, medicine_id: job.medicine_id, model_name: MODEL, prompt_version: VERSION,
        sources_used: sourceList, before_data: before, after_data: after, published_fields: publishedFields,
        withheld_fields: withheld, decision: publishedFields.length === 0 ? "quarantined" : publishedFields.length === MEDICINE_INTELLIGENCE_FIELDS.length ? "auto_published" : "partially_published",
      });
      if (auditError) throw new Error("AUDIT_WRITE_FAILED");

      await service.from("medicine_intelligence_jobs").update({
        status: publishedFields.length ? "completed" : "quarantined",
        model_name: MODEL, prompt_version: VERSION, confidence: Number(result.identity_confidence) || null,
        result: { identity_match: Boolean(result.identity_match), summary: String(result.summary || "").slice(0, 1000) },
        published_fields: publishedFields, withheld_fields: withheld, completed_at: now, updated_at: now,
      }).eq("id", job.id);
      outcomes.push({ job_id: job.id, status, published_fields: publishedFields.length, withheld_fields: Object.keys(withheld).length });
    } catch (error) {
      const attempts = Number(job.attempt_count) + 1;
      const failed = attempts >= 3;
      const message = error instanceof Error ? error.message : "UNKNOWN_WORKER_ERROR";
      await service.from("medicine_intelligence_jobs").update({
        status: failed ? "failed" : "queued", error_code: message.slice(0, 80),
        error_message: "Processing failed; see function logs for technical details.",
        updated_at: new Date().toISOString(),
      }).eq("id", job.id);
      if (failed) await service.from("medicines").update({ ai_classification_status: "failed", ai_last_processed_at: new Date().toISOString(), ai_last_job_id: job.id }).eq("id", job.medicine_id);
      outcomes.push({ job_id: job.id, status: failed ? "failed" : "queued_for_retry", error: message.slice(0, 80) });
    }
  }
  return json({ processed: outcomes.length, outcomes, model: MODEL, prompt_version: VERSION });
});
