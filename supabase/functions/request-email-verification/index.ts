import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const SITE = "https://ometepetravel.com";
const REQUEST_LABELS: Record<string, string> = {
  accommodation: "Alojamiento", experience: "Experiencia", motorcycle: "Moto",
  transport: "Transporte", event: "Evento", general: "General",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...CORS, "Content-Type": "application/json" },
});
const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c] || c));
const iso = (value: Date) => value.toISOString();

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function randomHex(bytes = 32) {
  const values = new Uint8Array(bytes);
  crypto.getRandomValues(values);
  return [...values].map(x => x.toString(16).padStart(2, "0")).join("");
}
function makeCode() {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return String(values[0] % 1000000).padStart(6, "0");
}

async function sendEmail(to: string, subject: string, body: string, idempotency: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) throw new Error("RESEND_API_KEY no está configurada.");
  const from = Deno.env.get("NOTIFY_FROM") || "Ometepe Travel <reservas@ometepetravel.com>";
  const html = `<div style="font-family:Arial,sans-serif;background:#f5f6f2;padding:24px"><div style="max-width:560px;margin:auto;background:white;border-radius:16px;overflow:hidden"><div style="background:#062c20;color:white;padding:24px;font-size:22px;font-weight:bold">Ometepe Travel</div><div style="padding:24px;color:#24372c;line-height:1.6">${body}</div><div style="padding:20px;background:#edf4e5;text-align:center"><a href="${SITE}" style="color:#174a35">ometepetravel.com</a></div></div></div>`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": idempotency },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  if (!response.ok) throw new Error(`Resend ${response.status}: ${await response.text()}`);
}

async function loadRequest(db: ReturnType<typeof createClient>, requestId: string) {
  const { data, error } = await db.from("requests").select("*").eq("id", requestId).maybeSingle();
  if (error || !data) throw new Error("Solicitud no encontrada.");
  return data;
}
function checkPending(request: any) {
  if (request.status !== "pending_email_confirmation") throw new Error("Esta solicitud ya fue confirmada o no está disponible.");
  if (Date.now() - new Date(request.created_at).getTime() > 24 * 60 * 60 * 1000) throw new Error("La solicitud expiró. Envía una nueva solicitud.");
}

async function startVerification(db: ReturnType<typeof createClient>, requestId: string) {
  const request = await loadRequest(db, requestId);
  checkPending(request);
  const now = Date.now();
  if (request.email_verification_sent_at && now - new Date(request.email_verification_sent_at).getTime() < 60_000) {
    return json({ sent: true, retry_after: Math.ceil((60_000 - (now - new Date(request.email_verification_sent_at).getTime())) / 1000) });
  }
  if (Number(request.email_verification_resend_count || 0) >= 5) return json({ error: "Ya alcanzaste el límite de reenvíos. Intenta más tarde." }, 429);
  const code = makeCode();
  const token = randomHex(32);
  const expires = new Date(now + 15 * 60_000);
  const { error } = await db.from("requests").update({
    email_verification_code_hash: await sha256(`${requestId}:${code}`),
    email_verification_token_hash: await sha256(`${requestId}:${token}`),
    email_verification_expires_at: iso(expires),
    email_verification_attempts: 0,
    email_verification_sent_at: iso(new Date(now)),
    email_verification_resend_count: Number(request.email_verification_resend_count || 0) + 1,
  }).eq("id", requestId).eq("status", "pending_email_confirmation");
  if (error) throw new Error(JSON.stringify(error));
  const link = `${SITE}/confirmar-solicitud?request_id=${encodeURIComponent(requestId)}&token=${encodeURIComponent(token)}`;
  await sendEmail(request.customer_email, `Confirma tu solicitud ${esc(request.code)} | Ometepe Travel`, `<h2>¡Hola, ${esc(request.customer_name)}!</h2><p>Para enviar tu solicitud a Ometepe Travel, confirma tu correo.</p><p style="font-size:14px;color:#52665a">Tu código de 6 dígitos:</p><p style="font-size:34px;letter-spacing:8px;font-weight:bold;color:#0b480d">${code}</p><p><a href="${link}" style="display:inline-block;background:#b8f500;color:#062c20;text-decoration:none;border-radius:999px;padding:14px 22px;font-weight:bold">Confirmar mi correo</a></p><p>El código y el enlace son válidos durante 15 minutos. La solicitud todavía no ha sido enviada al alojamiento.</p>`, `request-verification/${requestId}/${now}`);
  return json({ sent: true, expires_at: iso(expires) });
}

async function changeEmail(db: ReturnType<typeof createClient>, requestId: string, email: string) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Escribe un correo válido." }, 400);
  const request = await loadRequest(db, requestId);
  checkPending(request);
  const { error } = await db.from("requests").update({ customer_email: email.trim().toLowerCase(), email_verification_code_hash: null, email_verification_token_hash: null, email_verification_expires_at: null, email_verification_attempts: 0, email_verification_sent_at: null, email_verification_resend_count: 0 }).eq("id", requestId).eq("status", "pending_email_confirmation");
  if (error) throw error;
  return await startVerification(db, requestId);
}

async function notifyVerified(request: any) {
  const label = esc(REQUEST_LABELS[request.request_type] || request.request_type);
  const customer = `<h2>¡Hola, ${esc(request.customer_name)}! 🌴</h2><p>Confirmamos tu correo y recibimos tu solicitud de <b>${label}</b>${request.service_name ? `: ${esc(request.service_name)}` : ""}.</p><p>Tu código de referencia es <b>${esc(request.code)}</b>.</p><p>Ahora revisaremos disponibilidad y te contactaremos por correo. Tu reserva todavía no está confirmada.</p><p><strong>Equipo Ometepe Travel</strong></p>`;
  await sendEmail(request.customer_email, `Recibimos tu solicitud ${esc(request.code)} | Ometepe Travel`, customer, `request-confirmed/${request.id}/customer`);
  const ownerEmail = Deno.env.get("OWNER_EMAIL");
  if (!ownerEmail) return;
  const ownerHtml = `<p>Nueva solicitud confirmada (${esc(request.code)}):</p><ul><li><b>Tipo:</b> ${label}</li><li><b>Servicio:</b> ${esc(request.service_name) || "-"}</li><li><b>Cliente:</b> ${esc(request.customer_name)} — ${esc(request.customer_email)} — ${esc(request.customer_whatsapp)}</li><li><b>Fechas:</b> ${esc(request.arrival_date) || "-"} ${request.departure_date ? `a ${esc(request.departure_date)}` : ""}</li><li><b>Viajeros:</b> ${request.adults || 0} adulto(s), ${request.children || 0} niño(s)</li><li><b>Notas:</b> ${esc(request.notes) || "-"}</li></ul><p>Ya puede gestionarse en el Centro de Operaciones.</p>`;
  for (const owner of ownerEmail.split(",").map(x => x.trim()).filter(Boolean)) {
    await sendEmail(owner, `Nueva solicitud confirmada: ${esc(request.code)}`, ownerHtml, `request-confirmed/${request.id}/${owner}`);
  }
}

async function verify(db: ReturnType<typeof createClient>, requestId: string, supplied: string, mode: "code" | "token") {
  const request = await loadRequest(db, requestId);
  checkPending(request);
  if (!request.email_verification_expires_at || new Date(request.email_verification_expires_at).getTime() < Date.now()) return json({ error: "El código o enlace expiró. Solicita uno nuevo." }, 410);
  if (mode === "code" && Number(request.email_verification_attempts || 0) >= 5) return json({ error: "Alcanzaste el máximo de intentos. Solicita un nuevo código." }, 429);
  if (mode === "code") await db.from("requests").update({ email_verification_attempts: Number(request.email_verification_attempts || 0) + 1 }).eq("id", requestId);
  const expected = mode === "code" ? request.email_verification_code_hash : request.email_verification_token_hash;
  if (!expected || await sha256(`${requestId}:${supplied}`) !== expected) return json({ error: "El código no es correcto." }, 400);
  const { data: confirmed, error } = await db.from("requests").update({ status: "received", email_verified_at: iso(new Date()), email_verification_code_hash: null, email_verification_token_hash: null, email_verification_expires_at: null }).eq("id", requestId).eq("status", "pending_email_confirmation").select("*").single();
  if (error || !confirmed) return json({ error: "La solicitud ya fue confirmada." }, 409);
  try { await notifyVerified(confirmed); } catch (error) { console.error("Verification notification failed", error); }
  return json({ verified: true, code: confirmed.code });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);
  try {
    const body = await req.json();
    const requestId = String(body.request_id || "");
    if (!requestId) return json({ error: "Falta request_id." }, 400);
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    if (body.action === "start" || body.action === "resend") return await startVerification(db, requestId);
    if (body.action === "change_email") return await changeEmail(db, requestId, String(body.email || ""));
    if (body.action === "verify_code") return await verify(db, requestId, String(body.code || ""), "code");
    if (body.action === "verify_token") return await verify(db, requestId, String(body.token || ""), "token");
    return json({ error: "Acción no válida." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("request-email-verification error", message);
    return json({ error: "No pudimos procesar la verificación." }, 500);
  }
});

