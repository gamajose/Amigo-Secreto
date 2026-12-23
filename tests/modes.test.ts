import { describe, it, expect } from "vitest";
import {
  EVENT_MODE_LIST,
  buildParticipantWhatsAppMessage,
  buildWhatsAppUrl,
  formatBudgetRange,
  getEventMode,
} from "@/lib/modes";

describe("Event Modes & WhatsApp Sharing Helpers", () => {
  it("provides all 6 market event modes with fallback to TRADICIONAL", () => {
    expect(EVENT_MODE_LIST.length).toBe(6);
    expect(getEventMode("NATAL").label).toBe("Natal em Família");
    expect(getEventMode("AMIGO_ONCA").label).toBe("Amigo da Onça");
    expect(getEventMode("AMIGO_CHOCOLATE").label).toBe("Amigo Chocolate");
    expect(getEventMode("UNKNOWN").id).toBe("TRADICIONAL");
  });

  it("formats BRL budget ranges accurately", () => {
    expect(formatBudgetRange(50, 150)).toContain("50");
    expect(formatBudgetRange(50, 150)).toContain("150");
    expect(formatBudgetRange(null, 100)).toContain("Até");
    expect(formatBudgetRange(null, null)).toBe("Valor livre");
  });

  it("builds valid WhatsApp share URLs with Brazilian country code normalization", () => {
    const withPhone = buildWhatsAppUrl("(11) 99999-8888", "Olá Amigo!");
    expect(withPhone).toContain("https://wa.me/5511999998888?text=");

    const withoutPhone = buildWhatsAppUrl("", "Olá Grupo!");
    expect(withoutPhone).toContain("https://wa.me/?text=");
  });

  it("tailors WhatsApp message for invite vs post-draw reveal", () => {
    const invite = buildParticipantWhatsAppMessage({
      participantName: "Vó Maria",
      eventTitle: "Natal 2026",
      mode: "NATAL",
      isDrawn: false,
      magicUrl: "https://app.test/p/abc",
      pin: "123456",
      eventSlug: "NATAL-2026",
    });
    expect(invite).toContain("Lista de Desejos");
    expect(invite).toContain("123456");

    const reveal = buildParticipantWhatsAppMessage({
      participantName: "Vó Maria",
      eventTitle: "Natal 2026",
      mode: "NATAL",
      isDrawn: true,
      magicUrl: "https://app.test/p/abc",
      pin: "123456",
      eventSlug: "NATAL-2026",
    });
    expect(reveal).toContain("já foi realizado");
    expect(reveal).toContain("Não compartilhe");
  });
});
