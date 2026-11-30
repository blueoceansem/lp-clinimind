import { describe, expect, it } from "vitest";
import { buildTrialUrl } from "@/lib/trial-url";

describe("direct trial registration", () => {
  it("identifies the landing page and requests registration without another quiz", () => {
    const url = new URL(buildTrialUrl());
    expect(url.origin).toBe("https://www.clinimind.net");
    expect(url.pathname).toBe("/dashboard");
    expect(url.searchParams.get("origem")).toBe("lp_clinimind");
    expect(url.searchParams.get("fluxo")).toBe("teste_gratis");
    expect(url.searchParams.get("pular_quiz")).toBe("1");
  });

  it("preserves campaign attribution without allowing it to replace the trial flags", () => {
    const url = new URL(buildTrialUrl({ utm_campaign: "medicina", ad_id: "123", pular_quiz: "0" }));
    expect(url.searchParams.get("utm_campaign")).toBe("medicina");
    expect(url.searchParams.get("ad_id")).toBe("123");
    expect(url.searchParams.get("pular_quiz")).toBe("1");
  });
});