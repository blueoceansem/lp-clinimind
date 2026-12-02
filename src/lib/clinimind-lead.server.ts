import { buildCliniMindLead, validRegistrationUrl } from "@/lib/clinimind-lead";

export async function deliverCliniMindLead(input: Parameters<typeof buildCliniMindLead>[0], submissionId: string) {
  const key = process.env["CLINIMIND_LEAD_API_KEY"];
  if (!key) return { ok: false as const };
  try {
    const response = await fetch("https://www.clinimind.net/api/captacao/lead", {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, "Idempotency-Key": submissionId },
      body: JSON.stringify(buildCliniMindLead(input)),
    });
    if (!response.ok) {
      console.error("CliniMind lead delivery failed", response.status);
      return { ok: false as const };
    }
    const result: unknown = await response.json();
    if (typeof result !== "object" || result === null || !("ok" in result) || result.ok !== true || !("url" in result) || !validRegistrationUrl(result.url)) return { ok: false as const };
    return { ok: true as const, url: result.url };
  } catch {
    console.error("CliniMind lead delivery unavailable");
    return { ok: false as const };
  }
}