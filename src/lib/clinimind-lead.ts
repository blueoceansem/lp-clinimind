import { QUESTIONS, type Answers } from "@/lib/quiz";
import { onlyDigits, type CountryCode } from "@/lib/contact-validation";

export const ORIGIN_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"] as const;
type Input = Required<Answers> & {
  name: string; email: string; whatsapp: string; whatsapp_country: CountryCode;
  marketing_consent: boolean;
} & Partial<Record<(typeof ORIGIN_KEYS)[number], string>>;

export function buildCliniMindLead(input: Input) {
  const questionGoal = input.goal === "caso" ? "PLANTAO" : "PROVAS";
  const objetivo = input.profile === "vestibular" || input.profile === "ingressante" ? "ENTRAR_MEDICINA"
    : input.profile === "pre_residencia" ? "RESIDENCIA"
    : input.profile === "fora_area_medica" ? "FORA_DA_AREA" : questionGoal;
  const label = (index: 0 | 1 | 2, id: string) => QUESTIONS[index].options.find(option => option.id === id)?.label ?? (id === "internato" ? "Estou no internato." : id);
  return {
    nome: input.name, email: input.email,
    telefone: input.whatsapp_country === "BR" ? onlyDigits(input.whatsapp) : input.whatsapp,
    perfil: input.profile === "formado" ? "MEDICO_FORMADO" : "ESTUDANTE",
    objetivo, optinMarketing: input.marketing_consent,
    respostas: { momento: label(0, input.profile), precisa: label(1, input.goal), dificuldade: label(2, input.difficulty) },
    origem: Object.fromEntries(ORIGIN_KEYS.flatMap(key => input[key] ? [[key, input[key]]] : [])),
  };
}

export function validRegistrationUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && ["www.clinimind.net", "clinimind.net"].includes(url.hostname) && !url.username && !url.password;
  } catch { return false; }
}