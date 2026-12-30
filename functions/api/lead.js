// Maddadh website enquiry -> internal notification.
// IMPORTANT: a form submission is UNVERIFIED. It is not a reply, lead, or client
// until a human independently verifies the person, business, and domain.
const RECIPIENTS = [
  "arslanzeyakhan@maddadh.com",
  "akifzeyakhan@maddadh.com",
  "zeyaulislam@maddadh.com",
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const BLOCKED_DOMAINS = new Set([
  "example.com", "example.org", "example.net", "test.com", "invalid.com",
  "mailinator.com", "guerrillamail.com", "10minutemail.com", "tempmail.com",
  "temp-mail.org", "yopmail.com", "throwawaymail.com", "getnada.com",
  "maddadh.com",
]);
const FREE_MAIL = new Set(["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com", "aol.com"]);
const recentByIp = new Map();
const seenIdempotency = new Map();

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
function clean(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);
}
function prune(map, now, ttl) {
  for (const [k, v] of map) if (now - (v.at || v[0] || 0) > ttl) map.delete(k);
}
async function domainAcceptsMail(domain) {
  try {
    const r = await fetch("https://cloudflare-dns.com/dns-query?name=" + encodeURIComponent(domain) + "&type=MX", {
      headers: { Accept: "application/dns-json" },
    });
    if (!r.ok) return null;
    const d = await r.json();
    if (d.Status === 3) return false; // NXDOMAIN
    if (Array.isArray(d.Answer) && d.Answer.some((a) => a.type === 15)) return true;
    // No MX can still receive via A/AAAA fallback; treat as unverified, not proof of fake.
    return null;
  } catch { return null; }
}

export async function onRequestPost({ request, env }) {
  const now = Date.now();
  const origin = request.headers.get("Origin") || "";
  if (origin) {
    try {
      const host = new URL(origin).hostname;
      if (!["maddadh.com", "www.maddadh.com", "madadh-site.pages.dev"].includes(host)) {
        return json(403, { ok: false, message: "This form can only be sent from maddadh.com." });
      }
    } catch { return json(403, { ok: false, message: "This form can only be sent from maddadh.com." }); }
  }

  let form;
  try { form = await request.formData(); }
  catch { return json(400, { ok: false, message: "We could not read that request. Check the fields and try again." }); }

  if (clean(form.get("website"), 200)) {
    return json(200, { ok: true, message: "Thanks. Your request was received." }); // honeypot: silently drop
  }

  const ip = clean(request.headers.get("CF-Connecting-IP"), 80) || "unknown";
  prune(recentByIp, now, 10 * 60 * 1000);
  const hits = (recentByIp.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (hits.length >= 5) return json(429, { ok: false, message: "Too many tries from this connection. Please wait a few minutes, then try again." });
  hits.push(now); recentByIp.set(ip, hits);

  const idem = clean(form.get("idem_key"), 120);
  prune(seenIdempotency, now, 24 * 60 * 60 * 1000);
  if (idem && seenIdempotency.has(idem)) {
    return json(200, { ok: true, message: "Thanks. Your request was already received." });
  }

  const flags = [];
  const started = Number(clean(form.get("form_started"), 30));
  if (!started) flags.push("no form timing signal");
  else {
    const age = now - started;
    if (age < 2500) return json(400, { ok: false, message: "Please check your details, then send again." });
    if (age > 24 * 60 * 60 * 1000) flags.push("form was open for over a day before sending");
  }

  const kind = clean(form.get("form_kind"), 20) === "demo" ? "demo" : "contact";
  const name = clean(form.get("name"), 120);
  const business = clean(form.get("business"), 160);
  const email = clean(form.get("email"), 200).toLowerCase();
  const phone = clean(form.get("phone"), 40);
  const bestTime = clean(form.get("best_time"), 40);
  const interest = clean(form.get("interest"), 60);
  const message = clean(form.get("message"), 1000);
  const sourcePage = clean(form.get("source_page"), 200);
  const consent = form.get("consent") != null;
  const smsConsent = form.get("sms_consent") != null;

  const domain = email.split("@")[1] || "";
  const local = email.split("@")[0] || "";
  const links = (message.match(/https?:\/\/|www\./gi) || []).length;
  if (name.length < 2 || business.length < 2 || !EMAIL_RE.test(email) || !consent ||
      /https?:\/\/|www\./i.test(name + " " + business) || links > 2 ||
      (phone && phone.replace(/\D/g, "").length < 7)) {
    return json(400, { ok: false, message: "Please check the highlighted fields." });
  }
  if (BLOCKED_DOMAINS.has(domain) || domain.endsWith(".example") || domain.endsWith(".invalid") || domain.endsWith(".test")) {
    return json(400, { ok: false, message: "Please use a real email address we can reply to." });
  }
  const mx = await domainAcceptsMail(domain);
  if (mx === false) return json(400, { ok: false, message: "That email domain does not appear to exist. Please check it and try again." });
  if (mx === null) flags.push("email domain mail records could not be confirmed");
  if (local.includes("+")) flags.push("plus-addressed email (common for lead-gen/test personas; real people use it too)");
  if (/\+[0-9]{4,}$/.test(local)) flags.push("numeric plus-tag looks generated");
  if (/^(ask|get|try|hello|contact)-/.test(domain)) flags.push("domain pattern resembles a lead-gen/test domain");
  if (FREE_MAIL.has(domain)) flags.push("free-mail address, not a business domain");
  if (!phone) flags.push("no phone number supplied");
  if (!message) flags.push("no message supplied");
  else if (message.length < 20) flags.push("very short message");
  if (links) flags.push(links + " link(s) in message");

  if (!env.CF_ACCOUNT_ID || !env.CF_EMAIL_API_TOKEN) {
    return json(503, { ok: false, message: "Online sending is not switched on yet." });
  }

  const isTest = /test only/i.test(name + " " + business + " " + message);
  const country = clean(request.cf && request.cf.country, 10);
  const referrer = clean(request.headers.get("Referer"), 300);
  const ua = clean(request.headers.get("User-Agent"), 220);
  const ask = kind === "demo" ? "asked for a demo" : "asked about a setup call";
  const details = [
    bestTime ? "best time " + bestTime : null,
    interest ? "interested in " + interest : null,
    phone ? "phone " + phone : null,
    smsConsent ? "agreed to automated texts" : null,
  ].filter(Boolean).join(", ");
  const lines = [
    "UNVERIFIED WEBSITE ENQUIRY — this is not a reply, not a lead, and not a client until we independently verify the person, business, and domain.",
    "",
    name + " from " + business + " " + ask + " through the maddadh.com form. Reply address given: " + email + (details ? " (" + details + ")" : "") + ".",
    "",
    message ? "They wrote: “" + message + "”" : "They did not leave a message.",
    "",
    flags.length ? "Why this needs checking first: " + flags.join("; ") + "." : "No obvious spam signals, but it is still unverified until checked.",
    "",
    "Sent from " + (sourcePage || "the website") + (country ? " · country " + country : "") + " · IP " + ip + (referrer ? " · referrer " + referrer : "") + (ua ? "\nBrowser: " + ua : ""),
    "",
    "Verify the business and domain before replying. Do not announce this as a lead.",
  ];

  const res = await fetch(
    "https://api.cloudflare.com/client/v4/accounts/" + env.CF_ACCOUNT_ID + "/email/sending/send",
    {
      method: "POST",
      headers: { Authorization: "Bearer " + env.CF_EMAIL_API_TOKEN, "Content-Type": "application/json" },
      body: JSON.stringify({
        to: RECIPIENTS,
        from: { address: env.CF_EMAIL_FROM || "website@maddadh.com", name: "Maddadh website (unverified enquiry)" },
        reply_to: { address: email, name },
        subject: (isTest ? "[TEST — UNVERIFIED website enquiry] " : "[UNVERIFIED website enquiry] ") + business + " — verify before replying",
        text: lines.join("\n"),
      }),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    return json(503, { ok: false, message: "Online sending is not switched on yet." });
  }
  if (idem) seenIdempotency.set(idem, { at: now });
  return json(200, { ok: true, message: "Thanks. Your request was sent. We reply by email." });
}

export async function onRequestGet() {
  return json(405, { ok: false, message: "Method not allowed." });
}
