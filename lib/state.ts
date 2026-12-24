export type Person = { name: string; avatar: number };

export type State = {
  people: Person[];
  /** Index pairs [low, high] that must never be matched, in ascending order. */
  apart: [number, number][];
  /** draw[i] is the index of the person that person i is matched with. */
  draw: number[] | null;
  /** How many people have had their turn. people.length means all of them. */
  step: number;
  code: string | null;
};

export const MAX_PEOPLE = 40;
export const MAX_NAME = 20;
export const CODE_LENGTH = 4;

export const EMPTY: State = { people: [], apart: [], draw: null, step: 0, code: null };

export function cleanName(raw: string): string {
  const tidy = raw
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .replace(/[\p{Cc}\p{Cs}]/gu, "")
    .trim();
  return Array.from(tidy).slice(0, MAX_NAME).join("").trim();
}

export const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export const isApart = (apart: State["apart"], a: number, b: number) =>
  apart.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export function addApart(apart: State["apart"], a: number, b: number): State["apart"] {
  if (a === b || isApart(apart, a, b)) return apart;
  const pair: [number, number] = a < b ? [a, b] : [b, a];
  return [...apart, pair].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
}

export function removePerson(state: State, index: number): State {
  const shift = (i: number) => (i > index ? i - 1 : i);
  return {
    ...state,
    people: state.people.filter((_, i) => i !== index),
    apart: state.apart
      .filter((pair) => !pair.includes(index))
      .map(([a, b]) => [shift(a), shift(b)]),
    draw: null,
    step: 0,
  };
}
