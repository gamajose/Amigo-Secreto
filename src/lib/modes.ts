export type EventModeId =
  | "TRADICIONAL"
  | "NATAL"
  | "AMIGO_ONCA"
  | "AMIGO_CHOCOLATE"
  | "CORPORATIVO"
  | "PERSONALIZADO";

export interface EventModeConfig {
  id: EventModeId;
  label: string;
  emoji: string;
  tagline: string;
  defaultRules: string;
  badgeClass: string;
  gradientClass: string;
}

export const EVENT_MODES: Record<EventModeId, EventModeConfig> = {
  TRADICIONAL: {
    id: "TRADICIONAL",
    label: "Tradicional",
    emoji: "🎁",
    tagline: "Clássico amigo secreto entre família e amigos",
    defaultRules:
      "Mantenha segredo absoluto! Consulte a lista de desejos do seu amigo secreto e respeite a faixa de preço combinada.",
    badgeClass: "bg-red-100 text-red-800 border-red-200",
    gradientClass: "from-[#D93848] to-[#9E1B2B]",
  },
  NATAL: {
    id: "NATAL",
    label: "Natal em Família",
    emoji: "🎄",
    tagline: "Celebração natalina com grupos familiares protegidos",
    defaultRules:
      "Troca de presentes na ceia de Natal! Use os grupos de família para evitar que casais ou pessoas da mesma casa se tirem.",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-200",
    gradientClass: "from-[#0F5132] to-[#198754]",
  },
  AMIGO_ONCA: {
    id: "AMIGO_ONCA",
    label: "Amigo da Onça",
    emoji: "🐆",
    tagline: "Presentes divertidos, criativos e bem-humorados",
    defaultRules:
      "Vale criatividade e bom humor — sempre com respeito! O objetivo é arrancar boas risadas na hora da revelação.",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-200",
    gradientClass: "from-[#D97706] to-[#92400E]",
  },
  AMIGO_CHOCOLATE: {
    id: "AMIGO_CHOCOLATE",
    label: "Amigo Chocolate",
    emoji: "🍫",
    tagline: "Páscoa ou qualquer época para fãs de chocolate",
    defaultRules:
      "Informe na sua lista de desejos se prefere ao leite, amargo, branco ou se tem alguma restrição alimentar (lactose, nozes, glúten).",
    badgeClass: "bg-orange-100 text-orange-950 border-orange-200",
    gradientClass: "from-[#7C2D12] to-[#431407]",
  },
  CORPORATIVO: {
    id: "CORPORATIVO",
    label: "Corporativo / Equipe",
    emoji: "💼",
    tagline: "Integração de times, empresas e confraternizações",
    defaultRules:
      "Ideal para equipes presenciais ou remotas. Preencha sua wishlist com links de lojas online para facilitar a entrega.",
    badgeClass: "bg-teal-100 text-teal-900 border-teal-200",
    gradientClass: "from-[#0F766E] to-[#115E59]",
  },
  PERSONALIZADO: {
    id: "PERSONALIZADO",
    label: "Personalizado",
    emoji: "✨",
    tagline: "Amigo livro, vinho, caneca ou o tema que você criar",
    defaultRules:
      "Defina o tema especial na descrição do evento e aproveite o chat anônimo para pedir dicas sem se revelar!",
    badgeClass: "bg-purple-100 text-purple-900 border-purple-200",
    gradientClass: "from-[#7E22CE] to-[#4C1D95]",
  },
};

export const EVENT_MODE_LIST = Object.values(EVENT_MODES);

export function getEventMode(mode: string): EventModeConfig {
  return EVENT_MODES[mode as EventModeId] ?? EVENT_MODES.TRADICIONAL;
}

export const EVENT_STATUS_LABELS: Record<
  string,
  { label: string; className: string }
> = {
  DRAFT: {
    label: "Rascunho",
    className: "bg-zinc-100 text-zinc-700 border-zinc-200",
  },
  OPEN: {
    label: "Inscrições Abertas",
    className: "bg-amber-100 text-amber-900 border-amber-200",
  },
  DRAWN: {
    label: "Sorteio Realizado",
    className: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
  COMPLETED: {
    label: "Finalizado",
    className: "bg-sky-100 text-sky-900 border-sky-200",
  },
};

export function formatCurrencyBRL(value: number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatBudgetRange(
  minBudget: number | null | undefined,
  maxBudget: number | null | undefined
): string {
  if (minBudget && maxBudget) {
    return `${formatCurrencyBRL(minBudget)} a ${formatCurrencyBRL(maxBudget)}`;
  }
  if (minBudget) return `A partir de ${formatCurrencyBRL(minBudget)}`;
  if (maxBudget) return `Até ${formatCurrencyBRL(maxBudget)}`;
  return "Valor livre";
}

export function formatDatePtBr(date: string | Date | null | undefined): string {
  if (!date) return "Data a definir";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "Data a definir";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  const encoded = encodeURIComponent(text);
  if (digits.length >= 10) {
    const withCountry = digits.startsWith("55") ? digits : `55${digits}`;
    return `https://wa.me/${withCountry}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function buildParticipantWhatsAppMessage(params: {
  participantName: string;
  eventTitle: string;
  mode: string;
  isDrawn: boolean;
  magicUrl: string;
  pin: string;
  eventSlug: string;
}): string {
  const modeCfg = getEventMode(params.mode);
  if (params.isDrawn) {
    return [
      `${modeCfg.emoji} Olá, *${params.participantName}*!`,
      `O sorteio do *${params.eventTitle}* já foi realizado! 🎉`,
      ``,
      `👉 Toque no seu link secreto para abrir o envelope e ver quem você tirou:`,
      `${params.magicUrl}`,
      ``,
      `🔐 Se precisar entrar manualmente, use o código do evento *${params.eventSlug}* e seu PIN *${params.pin}*.`,
      `🤫 Não compartilhe este link com ninguém!`,
    ].join("\n");
  }

  return [
    `${modeCfg.emoji} Olá, *${params.participantName}*!`,
    `Você foi convidado(a) para o *${params.eventTitle}*!`,
    ``,
    `👉 Toque no seu link exclusivo para confirmar presença e montar sua Lista de Desejos:`,
    `${params.magicUrl}`,
    ``,
    `🔐 Código do evento: *${params.eventSlug}* | Seu PIN: *${params.pin}*`,
  ].join("\n");
}
