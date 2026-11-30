import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { captureAttribution, track } from "@/lib/tracking";
import { buildTrialUrl } from "@/lib/trial-url";

export const Route = createFileRoute("/teste-gratis")({
  validateSearch: (search: Record<string, unknown>): Record<string, string | undefined> =>
    Object.fromEntries(Object.entries(search).filter(([, value]) => typeof value === "string")) as Record<string, string>,
  head: () => ({
    meta: [
      { title: "Cadastro para teste grátis | CliniMind" },
      { name: "description", content: "Acesse a CliniMind para criar sua conta e começar seu teste grátis." },
      { property: "og:title", content: "Cadastro para teste grátis | CliniMind" },
      { property: "og:description", content: "Continue para o cadastro na plataforma CliniMind." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TrialRedirect,
});

function TrialRedirect() {
  useEffect(() => {
    const attribution = captureAttribution("lp_primeiro");
    track("trial_cta_click", { cta_id: "direct_trial", cta_position: "direct_trial" });
    track("registration_redirect", { destination: "https://www.clinimind.net", flow: "teste_gratis" });
    window.location.replace(buildTrialUrl(attribution));
  }, []);

  return <main className="quiz-theme flex min-h-[100dvh] items-center justify-center bg-background text-foreground"><Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Abrindo cadastro" /></main>;
}