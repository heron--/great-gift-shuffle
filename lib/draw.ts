import { isApart, type State } from "./state.ts";

function randomInt(max: number): number {
  const limit = Math.floor(2 ** 32 / max) * max;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer);
  while (buffer[0] >= limit);
  return buffer[0] % max;
}

function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Match everyone with someone else, or return null when that is impossible. */
export function makeDraw(count: number, apart: State["apart"]): number[] | null {
  if (count < 2) return null;
  const everyone = Array.from({ length: count }, (_, i) => i);
  const options = everyone.map((a) => everyone.filter((b) => a !== b && !isApart(apart, a, b)));

  // Reshuffling until nothing clashes makes every valid draw equally likely.
  for (let attempt = 0; attempt < 500; attempt++) {
    const draw = shuffled(everyone);
    if (draw.every((b, a) => options[a].includes(b))) return draw;
  }

  // Long "keep apart" lists can make that hopeless, so build a draw directly
  // (bipartite matching). This finds one whenever one exists.
  const matchedBy: number[] = Array(count).fill(-1);
  const place = (a: number, seen: Set<number>): boolean => {
    for (const b of shuffled(options[a])) {
      if (seen.has(b)) continue;
      seen.add(b);
      if (matchedBy[b] === -1 || place(matchedBy[b], seen)) {
        matchedBy[b] = a;
        return true;
      }
    }
    return false;
  };
  for (const a of shuffled(everyone)) if (!place(a, new Set())) return null;
  return everyone.map((a) => matchedBy.indexOf(a));
}
