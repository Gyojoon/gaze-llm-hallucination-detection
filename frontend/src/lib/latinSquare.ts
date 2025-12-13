// Latin-square-like ordering for 24 items.
// Deterministic mapping from participantId (string) to a permutation index,
// then rotate base order accordingly.

export function hashToIndex(participantId: string, modulo: number): number {
  let h = 0;
  for (let i = 0; i < participantId.length; i++) {
    h = (h * 31 + participantId.charCodeAt(i)) >>> 0;
  }
  return h % modulo;
}

export function makeBaseOrder(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

export function rotateOrder(base: number[], offset: number): number[] {
  const n = base.length;
  return base.map((_, i) => base[(i + offset) % n]);
}

// For 24 items, we can also interleave categories later.
export function orderForParticipant(participantId: string, total: number): number[] {
  const base = makeBaseOrder(total);
  const offset = hashToIndex(participantId, total);
  return rotateOrder(base, offset);
}

// Simple test helper: counts position frequencies across many participants.
export function positionFrequencies(ids: string[], total: number): number[][] {
  const freq: number[][] = Array.from({ length: total }, () => Array(total).fill(0));
  for (const pid of ids) {
    const order = orderForParticipant(pid, total);
    order.forEach((itemIdx, position) => {
      freq[itemIdx][position]++;
    });
  }
  return freq;
}
