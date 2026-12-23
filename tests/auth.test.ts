import { describe, it, expect } from "vitest";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";

describe("Organizer Auth Security", () => {
  it("hashes passwords with unique salts and verifies accurately", () => {
    const h1 = hashPassword("minha-senha-secreta");
    const h2 = hashPassword("minha-senha-secreta");

    expect(h1).not.toBe(h2);
    expect(verifyPassword("minha-senha-secreta", h1)).toBe(true);
    expect(verifyPassword("senha-errada", h1)).toBe(false);
  });

  it("signs and verifies session tokens and rejects tampered tokens", () => {
    const token = signSessionToken({
      id: "org-123",
      email: "maria@exemplo.com",
      name: "Maria",
    });

    const verified = verifySessionToken(token);
    expect(verified?.sub).toBe("org-123");
    expect(verified?.email).toBe("maria@exemplo.com");

    // Tamper signature
    const tampered = `${token.slice(0, -4)}AAAA`;
    expect(verifySessionToken(tampered)).toBeNull();
  });
});
