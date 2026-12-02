import { afterEach, describe, expect, it, vi } from "vitest";
import { buildCliniMindLead, validRegistrationUrl } from "@/lib/clinimind-lead";
import { deliverCliniMindLead } from "@/lib/clinimind-lead.server";
import { captureAttribution, attributionSearch } from "@/lib/tracking";

const base = {
  name: "Teste Integração", email: "teste@example.com", whatsapp: "(48) 99876-5432", whatsapp_country: "BR" as const,
  profile: "estudante" as const, goal: "revisar" as const, difficulty: "tempo" as const, marketing_consent: false,
};
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); sessionStorage.clear(); window.history.replaceState({}, "", "/"); });

describe("CliniMind lead contract", () => {
  it.each(["vestibular", "ingressante"] as const)("maps %s to entrance", profile => {
    expect(buildCliniMindLead({ ...base, profile, goal: "caso" })).toMatchObject({ perfil: "ESTUDANTE", objetivo: "ENTRAR_MEDICINA" });
  });
  it.each(["estudante", "internato"] as const)("maps %s to question two goal", profile => {
    expect(buildCliniMindLead({ ...base, profile, goal: "caso" })).toMatchObject({ perfil: "ESTUDANTE", objetivo: "PLANTAO" });
  });
  it("maps residency independently of question two", () => {
    expect(buildCliniMindLead({ ...base, profile: "pre_residencia", goal: "caso" })).toMatchObject({ perfil: "ESTUDANTE", objetivo: "RESIDENCIA" });
  });
  it("maps graduates", () => {
    expect(buildCliniMindLead({ ...base, profile: "formado" })).toMatchObject({ perfil: "MEDICO_FORMADO", objetivo: "PROVAS" });
  });
  it("maps outside medical field", () => {
    expect(buildCliniMindLead({ ...base, profile: "fora_area_medica" })).toMatchObject({ perfil: "ESTUDANTE", objetivo: "FORA_DA_AREA" });
  });
  it.each(["entender", "revisar", "questoes"] as const)("maps %s to PROVAS", goal => {
    expect(buildCliniMindLead({ ...base, goal }).objetivo).toBe("PROVAS");
  });
  it("maps clinical cases to PLANTAO", () => {
    expect(buildCliniMindLead({ ...base, goal: "caso" }).objetivo).toBe("PLANTAO");
  });
  it("sends Brazilian national digits and original selected answers", () => {
    expect(buildCliniMindLead(base)).toMatchObject({
      nome: "Teste Integração", email: "teste@example.com", telefone: "48998765432", optinMarketing: false,
      respostas: { momento: "Já estou cursando medicina.", precisa: "Revisar para uma prova.", dificuldade: "Tenho pouco tempo e preciso definir prioridades." },
    });
    expect(buildCliniMindLead({ ...base, marketing_consent: true }).optinMarketing).toBe(true);
  });
  it("preserves UTMs and fbclid across LP and quiz", () => {
    window.history.replaceState({}, "", "/?utm_source=meta&utm_medium=cpc&utm_campaign=medicina&utm_content=video&utm_term=estudo&fbclid=click-test");
    captureAttribution("lp_primeiro");
    window.history.replaceState({}, "", "/quiz");
    const attribution = captureAttribution("quiz_direto");
    expect(attributionSearch()["fbclid"]).toBe("click-test");
    expect(buildCliniMindLead({ ...base, ...attribution }).origem).toEqual({ utm_source: "meta", utm_medium: "cpc", utm_campaign: "medicina", utm_content: "video", utm_term: "estudo", fbclid: "click-test" });
  });
  it("accepts only HTTPS CliniMind result URLs", () => {
    expect(validRegistrationUrl("https://www.clinimind.net/cadastro?token=test")).toBe(true);
    expect(validRegistrationUrl("javascript:alert(1)")).toBe(false);
    expect(validRegistrationUrl("https://evil.example/cadastro")).toBe(false);
    expect(validRegistrationUrl("https://www.clinimind.net.evil.example/")).toBe(false);
  });
  it("POSTs JSON server-side and returns the exact API URL", async () => {
    vi.stubEnv("CLINIMIND_LEAD_API_KEY", "test-only-credential");
    const url = "https://www.clinimind.net/cadastro?handoff=test";
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true, url })));
    vi.stubGlobal("fetch", request);
    expect(await deliverCliniMindLead(base, "submission-test")).toEqual({ ok: true, url });
    expect(request).toHaveBeenCalledWith("https://www.clinimind.net/api/captacao/lead", expect.objectContaining({ method: "POST", redirect: "manual", body: JSON.stringify(buildCliniMindLead(base)) }));
  });
  it("returns a retryable failure on non-OK response", async () => {
    vi.stubEnv("CLINIMIND_LEAD_API_KEY", "test-only-credential");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 503 })));
    expect(await deliverCliniMindLead(base, "submission-test")).toEqual({ ok: false });
  });
  it("rejects invalid success responses and network failures", async () => {
    vi.stubEnv("CLINIMIND_LEAD_API_KEY", "test-only-credential");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true, url: "https://evil.example" }))));
    expect(await deliverCliniMindLead(base, "submission-test")).toEqual({ ok: false });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unavailable")));
    expect(await deliverCliniMindLead(base, "submission-test")).toEqual({ ok: false });
  });
});