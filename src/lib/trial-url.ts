const REGISTRATION_ENTRY = "https://www.clinimind.net/dashboard";

/** These flags identify the requested flow; the platform must implement it. */
export function buildTrialUrl(attribution: Record<string, string | undefined> = {}) {
  const url = new URL(REGISTRATION_ENTRY);
  for (const [key, value] of Object.entries(attribution)) {
    if (value) url.searchParams.set(key, value);
  }
  url.searchParams.set("origem", "lp_clinimind");
  url.searchParams.set("fluxo", "teste_gratis");
  url.searchParams.set("pular_quiz", "1");
  return url.toString();
}

export const PLATFORM_URL = buildTrialUrl();