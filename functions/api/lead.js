// Maddadh lead form -> all three Maddadh inboxes, free via Cloudflare Email Sending.
// Sends only to verified destination addresses (free on every plan). Setup (one time,
// Cloudflare dashboard): onboard maddadh.com under Compute > Email Service > Email
// Sending (adds cf-bounce records only; Zoho root MX untouched), add + verify the
// three destination addresses, create an API token with Email Sending Write, then set
// Pages secrets: CF_ACCOUNT_ID, CF_EMAIL_API_TOKEN. Optional: CF_EMAIL_FROM.
const RECIPIENTS = [
  "arslanzeyakhan@maddadh.com",
  "akifzeyakhan@maddadh.com",
  "zeyaulislam@maddadh.com",
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
function clean(v, max) {
  return String(v == null ? "" : v).trim().slice(0, max);
}

export async function onRequestPost({ request, env }) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return json(400, { ok: false, message: "We could not read that request. Check the fields and try again." });
  }
  if (clean(form.get("website"), 200)) {
    return json(200, { ok: true, message: "Thanks. Your request was received." }); // honeypot
  }
  const kind = clean(form.get("form_kind"), 20) === "demo" ? "demo" : "contact";
  const name = clean(form.get("name"), 120);
  const business = clean(form.get("business"), 160);
  const email = clean(form.get("email"), 200);
  const phone = clean(form.get("phone"), 40);
  const bestTime = clean(form.get("best_time"), 40);
  const interest = clean(form.get("interest"), 60);
  const message = clean(form.get("message"), 1000);
  const consent = form.get("consent") != null;
  const smsConsent = form.get("sms_consent") != null;
  if (!name || !business || !EMAIL_RE.test(email) || !consent) {
    return json(400, { ok: false, message: "Please check the highlighted fields." });
  }
  if (!env.CF_ACCOUNT_ID || !env.CF_EMAIL_API_TOKEN) {
    return json(503, { ok: false, message: "Online sending is not switched on yet." });
  }
  const lines = [
    kind === "demo" ? "New demo request from maddadh.com" : "New setup-call request from maddadh.com",
    "",
    "Name: " + name,
    "Business: " + business,
    "Email: " + email,
    phone ? "Phone: " + phone : null,
    bestTime ? "Best time: " + bestTime : null,
    interest ? "Interested in: " + interest : null,
    smsConsent ? "SMS consent: yes" : null,
    message ? "\nWhat they would like help with:\n" + message : null,
    "",
    "Reply to this email to answer them directly.",
  ].filter((l) => l !== null);
  const res = await fetch(
    "https://api.cloudflare.com/client/v4/accounts/" + env.CF_ACCOUNT_ID + "/email/sending/send",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.CF_EMAIL_API_TOKEN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: RECIPIENTS,
        from: { address: env.CF_EMAIL_FROM || "website@maddadh.com", name: "Maddadh website" },
        reply_to: { address: email, name },
        subject: (kind === "demo" ? "Demo request: " : "Setup call request: ") + business,
        text: lines.join("\n"),
      }),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    return json(503, { ok: false, message: "Online sending is not switched on yet." });
  }
  return json(200, { ok: true, message: "Thanks. Your request was sent. We reply by email." });
}

export async function onRequestGet() {
  return json(405, { ok: false, message: "Method not allowed." });
}
