import { describe, it, expect } from "vitest";
import {
  computePairHash,
  decryptMatch,
  decryptMessage,
  encryptMatch,
  encryptMessage,
  generateEventSlug,
  generateMagicToken,
  generatePin,
  hashCpf,
} from "@/lib/crypto";

describe("Cryptographic Match & Privacy Engine", () => {
  it("encrypts and decrypts match payloads using AES-256-GCM", () => {
    const cipher = encryptMatch("ev-1", "p-alice", {
      targetId: "p-bob",
      drawVersion: 1,
    });

    expect(cipher).toMatch(/^v2\./);
    expect(cipher).not.toContain("p-bob");

    const decoded = decryptMatch("ev-1", "p-alice", cipher);
    expect(decoded).toEqual({ targetId: "p-bob", drawVersion: 1 });
  });

  it("prevents cross-participant ciphertext swapping via AAD binding", () => {
    const cipher = encryptMatch("ev-1", "p-alice", {
      targetId: "p-bob",
      drawVersion: 1,
    });

    // Attempting to decrypt Alice's ciphertext as Charlie must fail!
    expect(decryptMatch("ev-1", "p-charlie", cipher)).toBeNull();
    // Attempting to decrypt in a different event must fail!
    expect(decryptMatch("ev-2", "p-alice", cipher)).toBeNull();
  });

  it("encrypts and decrypts anonymous chat messages bound to blinded pairHash", () => {
    const pairHash = computePairHash("ev-1", 1, "p-alice", "p-bob");
    const otherPairHash = computePairHash("ev-1", 1, "p-bob", "p-alice");

    expect(pairHash).not.toBe(otherPairHash);
    expect(pairHash).not.toContain("p-alice");
    expect(pairHash).not.toContain("p-bob");

    const encrypted = encryptMessage(pairHash, "Qual sua cor favorita?");
    expect(encrypted).not.toContain("cor favorita");
    expect(decryptMessage(pairHash, encrypted)).toBe("Qual sua cor favorita?");
    expect(decryptMessage(otherPairHash, encrypted)).toBe("");
  });

  it("hashes CPFs consistently regardless of punctuation and preserves only last 4 digits", () => {
    const a = hashCpf("123.456.789-01");
    const b = hashCpf("12345678901");
    expect(a.hash).toBe(b.hash);
    expect(a.last4).toBe("8901");
    expect(a.hash).not.toContain("123456");
  });

  it("generates valid 6-digit PINs, unique magic tokens, and readable slugs", () => {
    const pin = generatePin();
    expect(pin).toMatch(/^\d{6}$/);

    const t1 = generateMagicToken();
    const t2 = generateMagicToken();
    expect(t1.length).toBeGreaterThanOrEqual(24);
    expect(t1).not.toBe(t2);

    const slug = generateEventSlug("Natal da Família Silva");
    expect(slug).toMatch(/^NATAL-DA-FAMILIA-\d{4}$/);
  });
});
