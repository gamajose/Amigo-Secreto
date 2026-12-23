import { describe, it, expect } from "vitest";
import { executeSmartDraw, validateDrawFeasibility } from "@/lib/draw-engine";

describe("Smart Draw Engine", () => {
  it("rejects events with fewer than 3 participants", () => {
    const res = executeSmartDraw({
      participants: [
        { id: "1", name: "Ana", groupId: null },
        { id: "2", name: "Beto", groupId: null },
      ],
      grouped: false,
      exclusions: [],
    });
    expect(res.ok).toBe(false);
  });

  it("produces a valid derangement with no self-draws for simple events", () => {
    const participants = [
      { id: "p1", name: "Ana", groupId: null },
      { id: "p2", name: "Bruno", groupId: null },
      { id: "p3", name: "Carla", groupId: null },
      { id: "p4", name: "Diego", groupId: null },
      { id: "p5", name: "Elena", groupId: null },
    ];

    for (let run = 0; run < 20; run++) {
      const res = executeSmartDraw({ participants, grouped: false, exclusions: [] });
      expect(res.ok).toBe(true);
      if (!res.ok) continue;

      expect(res.assignments.size).toBe(participants.length);
      const receivers = new Set<string>();

      for (const p of participants) {
        const target = res.assignments.get(p.id);
        expect(target).toBeDefined();
        expect(target).not.toBe(p.id);
        receivers.add(target!);
      }
      expect(receivers.size).toBe(participants.length);
    }
  });

  it("strictly respects family/group exclusions when grouped is enabled", () => {
    const participants = [
      { id: "a1", name: "Pai Silva", groupId: "g-silva" },
      { id: "a2", name: "Mãe Silva", groupId: "g-silva" },
      { id: "a3", name: "Filho Silva", groupId: "g-silva" },
      { id: "b1", name: "Tio Souza", groupId: "g-souza" },
      { id: "b2", name: "Tia Souza", groupId: "g-souza" },
      { id: "c1", name: "Vó Maria", groupId: "g-vo" },
      { id: "c2", name: "Vô João", groupId: "g-vo" },
    ];

    const byId = new Map(participants.map((p) => [p.id, p]));

    for (let run = 0; run < 30; run++) {
      const res = executeSmartDraw({ participants, grouped: true, exclusions: [] });
      expect(res.ok).toBe(true);
      if (!res.ok) continue;

      for (const [giverId, receiverId] of res.assignments) {
        expect(giverId).not.toBe(receiverId);
        expect(byId.get(giverId)!.groupId).not.toBe(byId.get(receiverId)!.groupId);
      }
    }
  });

  it("strictly respects individual and bidirectional exclusions (couples)", () => {
    const participants = [
      { id: "1", name: "João", groupId: null },
      { id: "2", name: "Maria", groupId: null },
      { id: "3", name: "Pedro", groupId: null },
      { id: "4", name: "Julia", groupId: null },
      { id: "5", name: "Lucas", groupId: null },
      { id: "6", name: "Sofia", groupId: null },
    ];

    const exclusions = [
      { giverId: "1", blockedReceiverId: "2" },
      { giverId: "2", blockedReceiverId: "1" },
      { giverId: "3", blockedReceiverId: "4" },
      { giverId: "4", blockedReceiverId: "3" },
      { giverId: "5", blockedReceiverId: "6" },
      { giverId: "6", blockedReceiverId: "5" },
    ];

    for (let run = 0; run < 30; run++) {
      const res = executeSmartDraw({ participants, grouped: false, exclusions });
      expect(res.ok).toBe(true);
      if (!res.ok) continue;

      for (const ex of exclusions) {
        expect(res.assignments.get(ex.giverId)).not.toBe(ex.blockedReceiverId);
      }
    }
  });

  it("detects impossible constraints cleanly before drawing", () => {
    const participants = [
      { id: "1", name: "Ana", groupId: "g1" },
      { id: "2", name: "Beto", groupId: "g1" },
      { id: "3", name: "Carla", groupId: "g1" },
      { id: "4", name: "Diego", groupId: "g2" },
    ];

    const check = validateDrawFeasibility({
      participants,
      grouped: true,
      exclusions: [],
    });
    expect(check.feasible).toBe(false);
    expect(check.reason).toBeTruthy();
  });

  it("handles large constrained corporate events (60 participants, 6 teams) fast", () => {
    const participants = Array.from({ length: 60 }, (_, idx) => ({
      id: `u${idx}`,
      name: `Pessoa ${idx}`,
      groupId: `team-${idx % 6}`,
    }));

    const exclusions = Array.from({ length: 15 }, (_, idx) => ({
      giverId: `u${idx}`,
      blockedReceiverId: `u${(idx + 1) % 60}`,
    }));

    const start = Date.now();
    const res = executeSmartDraw({ participants, grouped: true, exclusions });
    const elapsed = Date.now() - start;

    expect(res.ok).toBe(true);
    expect(elapsed).toBeLessThan(500);
    if (res.ok) {
      expect(res.assignments.size).toBe(60);
      const uniqueReceivers = new Set(res.assignments.values());
      expect(uniqueReceivers.size).toBe(60);
    }
  });
});
