import { AD_KEYS, type AdAttribution } from "@/lib/lead-sheet";
// dataLayer + attribution helpers. Never push names, e-mails or phones here.
declare global {
  interface Window { dataLayer?: Record<string, unknown>[] }
}

export const PAGE_VERSION = "lp-v1";
export const PRIVACY_VERSION = "2026-11-v1";
const ATTR_KEY = "cm_attribution";
const CONSENT_KEY = "cm_tracking_consent_v1";
let trackingConsent: boolean | null | undefined;

export function getTrackingConsent(): boolean | null {
  if (typeof window === "undefined") return null;
  if (trackingConsent !== undefined) return trackingConsent;
  try {
    const stored = window.localStorage.getItem(CONSENT_KEY);
    trackingConsent = stored === "accepted" ? true : stored === "rejected" ? false : null;
  } catch {
    trackingConsent = null;
  }
  return trackingConsent;
}

export function setTrackingConsent(accepted: boolean) {
  trackingConsent = accepted;
  try {
    window.localStorage.setItem(CONSENT_KEY, accepted ? "accepted" : "rejected");
  } catch {
    // The choice still applies on this page if browser storage is unavailable.
  }
  if (!accepted) {
    try { window.sessionStorage.removeItem(ATTR_KEY); } catch { /* Storage is unavailable. */ }
  }
}

export function loadGtm() {
  if (getTrackingConsent() !== true || document.getElementById("cm-gtm")) return;
  window.dataLayer ??= [];
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.id = "cm-gtm";
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtm.js?id=GTM-KZG8SMR9";
  document.head.appendChild(script);
}
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"] as const;

export type Attribution = AdAttribution & {
  utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_content?: string; utm_term?: string;
  creative_id?: string; fbclid?: string; entry_point?: "quiz_direto" | "lp_primeiro";
};

export function uid(prefix: string) {
  const r = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `${prefix}_${r}`;
}

export function captureAttribution(entry: "quiz_direto" | "lp_primeiro"): Attribution {
  if (getTrackingConsent() !== true) return {};
  const stored = getAttribution();
  const p = new URLSearchParams(window.location.search);
  const next: Attribution = { ...stored };
  for (const k of UTM_KEYS) { const v = p.get(k); if (v) next[k] = v.slice(0, 200); }
  for (const key of AD_KEYS) {
    const aliases: Record<string, string[]> = { adset_name: ["ad_set_name", "utm_adset"], adset_id: ["ad_set_id"], placement: ["ad_placement"], campaign_name: ["utm_campaign"], ad_name: ["utm_ad"] };
    const value = p.get(key) || (aliases[key] ?? []).map(alias => p.get(alias)).find(Boolean);
    if (value && !value.includes("{{")) next[key] = value.slice(0, 200);
  }
  const cr = p.get("creative_id") || p.get("utm_id") || p.get("ad_id");
  if (cr) next.creative_id = cr.slice(0, 200);
  if (!next.entry_point) next.entry_point = entry;
  try { sessionStorage.setItem(ATTR_KEY, JSON.stringify(next)); } catch { /* Storage is unavailable. */ }
  return next;
}

export function getAttribution(): Attribution {
  if (getTrackingConsent() !== true) return {};
  try { return JSON.parse(sessionStorage.getItem(ATTR_KEY) || "{}"); } catch { return {}; }
}

/** Query string carrying only non-personal attribution, to preserve origin across links. */
export function attributionSearch(): Record<string, string> {
  const a = getAttribution();
  const out: Record<string, string> = {};
  for (const k of [...UTM_KEYS, ...AD_KEYS]) { const value = a[k]; if (value) out[k] = value; }
  if (a.creative_id) out["creative_id"] = a.creative_id;
  return out;
}

export function track(event: string, params: Record<string, unknown> = {}) {
  if (getTrackingConsent() !== true) return;
  window.dataLayer = window.dataLayer || [];
  const a = getAttribution();
  window.dataLayer.push({
    event,
    event_id: uid("ev"),
    page_version: PAGE_VERSION,
    entry_point: a.entry_point,
    creative_id: a.creative_id,
    utm_source: a.utm_source, utm_medium: a.utm_medium, utm_campaign: a.utm_campaign,
    utm_content: a.utm_content, utm_term: a.utm_term,
    ...params,
  });
}
