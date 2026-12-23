import crypto from "crypto";

export interface DrawParticipant {
  id: string;
  name: string;
  groupId: string | null;
}

export interface DrawExclusion {
  giverId: string;
  blockedReceiverId: string;
}

export interface DrawInput {
  participants: DrawParticipant[];
  grouped: boolean;
  exclusions: DrawExclusion[];
}

export interface DrawValidationResult {
  feasible: boolean;
  reason?: string;
  warnings: string[];
}

export interface DrawResult {
  ok: true;
  assignments: Map<string, string>; // giverId -> receiverId
}

export interface DrawFailure {
  ok: false;
  error: string;
}

function secureShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildAllowedMap(input: DrawInput): Map<string, string[]> {
  const blockedByGiver = new Map<string, Set<string>>();
  for (const ex of input.exclusions) {
    if (!blockedByGiver.has(ex.giverId)) {
      blockedByGiver.set(ex.giverId, new Set());
    }
    blockedByGiver.get(ex.giverId)!.add(ex.blockedReceiverId);
  }

  const allowed = new Map<string, string[]>();
  for (const giver of input.participants) {
    const blocked = blockedByGiver.get(giver.id);
    const candidates: string[] = [];

    for (const receiver of input.participants) {
      if (receiver.id === giver.id) continue;
      if (input.grouped && giver.groupId && receiver.groupId && giver.groupId === receiver.groupId) {
        continue;
      }
      if (blocked?.has(receiver.id)) {
        continue;
      }
      candidates.push(receiver.id);
    }

    allowed.set(giver.id, candidates);
  }

  return allowed;
}

/**
 * Checks whether a valid secret santa draw is mathematically possible under the configured
 * group rules and explicit exclusions.
 */
export function validateDrawFeasibility(input: DrawInput): DrawValidationResult {
  const warnings: string[] = [];

  if (input.participants.length < 3) {
    return {
      feasible: false,
      reason: `São necessários pelo menos 3 participantes para realizar o sorteio (atual: ${input.participants.length}).`,
      warnings,
    };
  }

  const allowed = buildAllowedMap(input);

  // Check if any giver has zero valid receivers
  for (const p of input.participants) {
    const candidates = allowed.get(p.id) ?? [];
    if (candidates.length === 0) {
      return {
        feasible: false,
        reason: `${p.name} não possui nenhuma pessoa válida para tirar. Revise os grupos ou restrições.`,
        warnings,
      };
    }
    if (candidates.length === 1) {
      warnings.push(
        `${p.name} só possui 1 opção válida devido às restrições atuais.`
      );
    }
  }

  // Check if any receiver cannot be drawn by anyone
  const incomingCount = new Map<string, number>();
  for (const p of input.participants) incomingCount.set(p.id, 0);
  for (const [, candidates] of allowed) {
    for (const c of candidates) {
      incomingCount.set(c, (incomingCount.get(c) ?? 0) + 1);
    }
  }
  for (const p of input.participants) {
    if ((incomingCount.get(p.id) ?? 0) === 0) {
      return {
        feasible: false,
        reason: `Ninguém pode tirar ${p.name} com as restrições atuais. Remova alguma restrição ou ajuste os grupos.`,
        warnings,
      };
    }
  }

  // Group size pigeonhole check: when grouped is true, no group can exceed floor(N/2)
  if (input.grouped) {
    const groupCounts = new Map<string, number>();
    for (const p of input.participants) {
      if (p.groupId) {
        groupCounts.set(p.groupId, (groupCounts.get(p.groupId) ?? 0) + 1);
      }
    }
    const maxAllowed = Math.floor(input.participants.length / 2);
    for (const [, count] of groupCounts) {
      if (count > maxAllowed) {
        return {
          feasible: false,
          reason:
            "Um dos grupos tem mais da metade dos participantes, impedindo que todos tirem pessoas de fora do grupo.",
          warnings,
        };
      }
    }
  }

  // Run an actual solver check to guarantee Hall's marriage condition holds
  const probe = executeSmartDraw(input);
  if (!probe.ok) {
    return {
      feasible: false,
      reason: probe.error,
      warnings,
    };
  }

  return { feasible: true, warnings };
}

/**
 * Generates a cryptographically random valid Secret Santa assignment using
 * Minimum Remaining Values (MRV) ordering + randomized backtracking.
 * Guarantees:
 * - No self-draws
 * - Every participant gives to 1 person and receives from 1 person (perfect matching)
 * - Group exclusion respected when `grouped === true`
 * - Explicit exclusions respected
 */
export function executeSmartDraw(input: DrawInput): DrawResult | DrawFailure {
  if (input.participants.length < 3) {
    return {
      ok: false,
      error: "São necessários pelo menos 3 participantes para realizar o sorteio.",
    };
  }

  const allowed = buildAllowedMap(input);
  const participantIds = input.participants.map((p) => p.id);

  // Pre-shuffle candidate lists so each run explores a fresh random valid matching
  const shuffledAllowed = new Map<string, string[]>();
  for (const id of participantIds) {
    const list = allowed.get(id) ?? [];
    if (list.length === 0) {
      const person = input.participants.find((p) => p.id === id);
      return {
        ok: false,
        error: `${person?.name ?? "Um participante"} não tem ninguém disponível para tirar com as regras atuais.`,
      };
    }
    shuffledAllowed.set(id, secureShuffle(list));
  }

  const assigned = new Map<string, string>();
  const usedReceivers = new Set<string>();
  const unassigned = new Set<string>(participantIds);
  let steps = 0;
  const MAX_STEPS = 100_000;

  function pickNextGiver(): string | null {
    let bestId: string | null = null;
    let bestCount = Infinity;

    for (const giverId of unassigned) {
      const candidates = shuffledAllowed.get(giverId)!;
      let availableCount = 0;
      for (const c of candidates) {
        if (!usedReceivers.has(c)) availableCount++;
      }
      if (availableCount === 0) {
        return giverId; // Immediate dead-end detection (forward checking)
      }
      if (availableCount < bestCount) {
        bestCount = availableCount;
        bestId = giverId;
        if (bestCount === 1) break;
      }
    }
    return bestId;
  }

  function backtrack(): boolean {
    if (unassigned.size === 0) return true;
    steps++;
    if (steps > MAX_STEPS) return false;

    const giverId = pickNextGiver();
    if (!giverId) return false;

    const candidates = shuffledAllowed.get(giverId)!;
    unassigned.delete(giverId);

    for (const receiverId of candidates) {
      if (usedReceivers.has(receiverId)) continue;

      assigned.set(giverId, receiverId);
      usedReceivers.add(receiverId);

      if (backtrack()) {
        return true;
      }

      assigned.delete(giverId);
      usedReceivers.delete(receiverId);
    }

    unassigned.add(giverId);
    return false;
  }

  const solved = backtrack();
  if (!solved) {
    return {
      ok: false,
      error:
        "Não foi possível encontrar uma combinação válida respeitando todas as restrições e grupos. Tente remover alguma restrição ou adicionar mais participantes.",
    };
  }

  return { ok: true, assignments: assigned };
}
