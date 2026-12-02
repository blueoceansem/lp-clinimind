import { QUESTIONS, type Answers, type ProfileId } from "@/lib/quiz";

const CLINIMIND_ORIGIN = "https://www.clinimind.net";
const PROFILE_GOALS: Partial<Record<ProfileId, "ENTRAR_MEDICINA" | "RESIDENCIA" | "FORA_DA_AREA">> = {
  vestibular: "ENTRAR_MEDICINA",
  ingressante: "ENTRAR_MEDICINA",
  pre_residencia: "RESIDENCIA",
  fora_area_medica: "FORA_DA_AREA",
};

type Lead = {
  nome: string;
  email: string;
  telefone: string;
  optinMarketing: boolean;
  answers: Required<Answers>;
  origem: Record<string, string | undefined>;
};

export async function requestLeadUrl({ answers, origem, ...contact }: Lead): Promise<string> {
  const secret = process.env["CLINIMIND_LEAD_API_KEY"]?.trim();
  if (!secret) {
    console.error("CLINIMIND_LEAD_API_KEY is missing");
    throw new Error("CliniMind lead API is not configured");
  }

  const { profile, goal, difficulty } = answers;
  const response = await fetch(`${CLINIMIND_ORIGIN}/api/captacao/lead`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(8000),
    redirect: "error",
    body: JSON.stringify({
      ...contact,
      perfil: profile === "formado" ? "MEDICO_FORMADO" : "ESTUDANTE",
      objetivo: PROFILE_GOALS[profile] ?? (goal === "caso" ? "PLANTAO" : "PROVAS"),
      respostas: {
        momento: profile === "internato"
          ? "Estou no internato."
          : QUESTIONS[0].options.find(({ id }) => id === profile)?.label,
        precisa: QUESTIONS[1].options.find(({ id }) => id === goal)?.label,
        dificuldade: QUESTIONS[2].options.find(({ id }) => id === difficulty)?.label,
      },
      origem,
    }),
  });
  if (!response.ok) {
    console.error("CliniMind lead API returned", response.status);
    throw new Error("CliniMind lead request failed");
  }

  const result = await response.json();
  if (result?.ok !== true || typeof result.url !== "string") {
    throw new Error("Invalid CliniMind lead response");
  }
  const url = new URL(result.url);
  if (url.origin !== CLINIMIND_ORIGIN || url.username || url.password) {
    throw new Error("Invalid CliniMind destination");
  }
  return result.url;
}
