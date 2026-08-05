const ALLOWED_ORIGIN = "https://nextagent-portfolio.nextagent001.workers.dev";
const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
    if (request.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);
    const form = await request.formData();
    if (form.get("website")) return json({ ok: true });
    const name = String(form.get("name") || "").trim().slice(0, 100);
    const contact = String(form.get("contact") || "").trim().slice(0, 200);
    const message = String(form.get("message") || "").trim().slice(0, 2000);
    if (!name || !contact) return json({ ok: false, error: "Please leave your name and a contact method." }, 400);
    if (!env.DB) return json({ ok: false, error: "Contact storage is not configured." }, 503);
    await env.DB.prepare("INSERT INTO messages (name, contact, message, created_at) VALUES (?1, ?2, ?3, datetime('now'))").bind(name, contact, message).run();
    return json({ ok: true });
  },
};
