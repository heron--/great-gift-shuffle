/**
 * Packs the whole app state into the shortest string we can manage, for share
 * links and localStorage.
 *
 * Every field is a choice between options with known odds, and the choices are
 * folded into one big integer (an rANS entropy coder with unlimited precision).
 * A choice with probability p costs log2(1/p) bits, with no per-field rounding.
 * That integer, plus a 12-bit checksum, is written in base 62: only letters and
 * digits, so chat apps never clip the end off a link.
 */
import { AVATARS, defaultAvatar } from "./avatars.ts";
import { NAMES } from "./names.ts";
import {
  addApart, cleanName, CODE_LENGTH, isApart, MAX_NAME, MAX_PEOPLE, sameName, type State,
} from "./state.ts";

const VERSION = 0;
const VERSIONS = 4;
const CHECK = 4096n;
const MAX_LENGTH = 4000;
const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

class Invalid extends Error {}

/**
 * One description of the format drives both directions. When writing, `pick`
 * records the given value; when reading, it ignores it and returns the real one.
 */
interface Coder {
  /** Choose an index into `weights`; heavier entries are cheaper. */
  weighted(weights: readonly number[], value: number): number;
  /** Choose an integer in [0, size), all equally likely. */
  uniform(size: number, value: number): number;
}

class Writer implements Coder {
  private steps: [freq: number, start: number, total: number][] = [];

  weighted(weights: readonly number[], value: number) {
    let start = 0;
    let total = 0;
    weights.forEach((w, i) => {
      if (i < value) start += w;
      total += w;
    });
    this.steps.push([weights[value], start, total]);
    return value;
  }

  uniform(size: number, value: number) {
    this.steps.push([1, value, size]);
    return value;
  }

  finish(): bigint {
    let x = 0n;
    for (const [freq, start, total] of this.steps.reverse()) {
      const f = BigInt(freq);
      x = (x / f) * BigInt(total) + BigInt(start) + (x % f);
    }
    return x;
  }
}

class Reader implements Coder {
  private x: bigint;
  constructor(x: bigint) {
    this.x = x;
  }

  weighted(weights: readonly number[]) {
    const total = BigInt(weights.reduce((sum, w) => sum + w, 0));
    const slot = Number(this.x % total);
    let start = 0;
    let value = 0;
    while (slot >= start + weights[value]) start += weights[value++];
    this.x = BigInt(weights[value]) * (this.x / total) + BigInt(slot - start);
    return value;
  }

  uniform(size: number) {
    if (size < 1) throw new Invalid();
    const value = Number(this.x % BigInt(size));
    this.x /= BigInt(size);
    return value;
  }

  finish() {
    if (this.x !== 0n) throw new Invalid();
  }
}

// ---- Names ----------------------------------------------------------------

const LETTERS = "abcdefghijklmnopqrstuvwxyz -'.&";
const END = LETTERS.length;
const OTHER = END + 1;

/** LETTER_ODDS[previous][next], learned from NAMES. END also means "start". */
const LETTER_ODDS: number[][] = Array.from({ length: OTHER + 1 }, () => Array(OTHER + 1).fill(1));
for (const name of NAMES) {
  let previous = END;
  for (const char of [...name, ""]) {
    const next = char ? LETTERS.indexOf(char) : END;
    LETTER_ODDS[previous][next] += 8;
    previous = next;
  }
}
// The training names are single words, so spell out what follows a space, and
// make room for "Aunt Sue" and "Sam B".
LETTER_ODDS[LETTERS.indexOf(" ")] = LETTER_ODDS[END].map((w, i) => (i === END ? 1 : w));
for (let i = 0; i < 26; i++) LETTER_ODDS[i][LETTERS.indexOf(" ")] += 12;

/** Code point ranges for anything outside LETTERS: Latin, most scripts, emoji. */
const PLANES = [0x250, 0x10000, 0x110000];

const lower = (text: string) => text.replace(/[A-Z]/g, (c) => c.toLowerCase());
const titled = (text: string) => text.replace(/(^|[ \-'.&])([a-z])/g, (_, a, b) => a + b.toUpperCase());

function codeName(coder: Coder, name: string): string {
  const plain = lower(name);
  const isTitled = coder.weighted([1, 31], +(titled(plain) === name)) === 1;
  const listed = NAMES.indexOf(plain);
  if (isTitled && coder.weighted([1, 3], +(listed >= 0)) === 1) {
    return titled(NAMES[coder.uniform(NAMES.length, listed)]);
  }

  const chars = Array.from(name);
  let out = "";
  let previous = END;
  for (let i = 0; ; i++) {
    const char = chars[i] ?? "";
    const known = LETTERS.indexOf(lower(char));
    const symbol = coder.weighted(LETTER_ODDS[previous], !char ? END : known < 0 ? OTHER : known);
    if (symbol === END) return isTitled ? titled(out) : out;
    if (i >= MAX_NAME) throw new Invalid();
    if (symbol === OTHER) {
      const point = char.codePointAt(0) ?? 0;
      const plane = coder.weighted([6, 3, 1], PLANES.findIndex((limit) => point < limit));
      out += String.fromCodePoint(coder.uniform(PLANES[plane], point));
    } else {
      const letter = LETTERS[symbol];
      const upper = !isTitled && symbol < 26 && coder.uniform(2, +(char !== letter)) === 1;
      out += upper ? letter.toUpperCase() : letter;
    }
    previous = symbol;
  }
}

// ---- State ----------------------------------------------------------------

function codeState(coder: Coder, state: State): State {
  if (coder.uniform(VERSIONS, VERSION) !== VERSION) throw new Invalid();

  const count = coder.uniform(MAX_PEOPLE + 1, state.people.length);
  const people: State["people"] = [];
  const used = new Set<number>();
  for (let i = 0; i < count; i++) {
    const person = state.people[i];
    const name = codeName(coder, person?.name ?? "");
    let avatar = defaultAvatar(name, used);
    if (coder.weighted([15, 1], +(person?.avatar !== avatar)) === 1) {
      avatar = coder.uniform(AVATARS.length, person?.avatar ?? 0);
    }
    used.add(avatar);
    people.push({ name, avatar });
  }

  // Which pairs to keep apart: the count, then a yes or no for each pair with
  // the exact odds given how many are left to find.
  const pairs = (count * (count - 1)) / 2;
  const width = coder.uniform(11, state.apart.length.toString(2).length);
  let left = coder.uniform(2 ** width, state.apart.length);
  if (left > pairs) throw new Invalid();
  let remaining = pairs;
  let apart: State["apart"] = [];
  for (let a = 0; a < count; a++) {
    for (let b = a + 1; b < count; b++, remaining--) {
      if (left === 0 || coder.weighted([remaining - left, left], +isApart(state.apart, a, b)) === 0) continue;
      apart = addApart(apart, a, b);
      left--;
    }
  }

  // The draw, as a choice among the people still available at each turn.
  let draw: number[] | null = null;
  let step = 0;
  if (count >= 2 && coder.uniform(2, +(state.draw !== null)) === 1) {
    draw = [];
    for (let a = 0; a < count; a++) {
      const options = people.map((_, b) => b).filter((b) => b !== a && !draw!.includes(b) && !isApart(apart, a, b));
      draw.push(options[coder.uniform(options.length, options.indexOf(state.draw?.[a] ?? 0))]);
    }
    step = coder.uniform(count + 1, state.step);
  }

  let code: string | null = null;
  if (coder.uniform(2, +(state.code !== null)) === 1) {
    code = String(coder.uniform(10 ** CODE_LENGTH, Number(state.code))).padStart(CODE_LENGTH, "0");
  }
  return { people, apart, draw, step, code };
}

// ---- Text -----------------------------------------------------------------

function checksum(x: bigint): bigint {
  let hash = 0x811c9dc5;
  for (const char of x.toString(36)) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return BigInt((hash ^ (hash >>> 12) ^ (hash >>> 24)) & 4095);
}

export function encode(state: State): string {
  const writer = new Writer();
  codeState(writer, state);
  const body = writer.finish();
  let x = body * CHECK + checksum(body);
  let text = "";
  do text = DIGITS[Number(x % 62n)] + text;
  while ((x /= 62n));
  return text;
}

/** The state in `text`, or null if it is damaged, truncated or not ours. */
export function decode(text: string): State | null {
  if (!/^[0-9A-Za-z]+$/.test(text) || text.length > MAX_LENGTH) return null;
  let x = 0n;
  for (const char of text) x = x * 62n + BigInt(DIGITS.indexOf(char));
  const body = x / CHECK;
  if (x % CHECK !== checksum(body)) return null;
  try {
    const reader = new Reader(body);
    // The template is never looked at when reading; it only has to exist.
    const state = codeState(reader, { people: [], apart: [], draw: null, step: 0, code: null });
    reader.finish();
    const names = state.people.map((p) => p.name);
    const tidy = names.every((n, i) => n && cleanName(n) === n && !names.slice(0, i).some((m) => sameName(m, n)));
    return tidy && encode(state) === text ? state : null;
  } catch {
    return null;
  }
}
