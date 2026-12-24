import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { AVATARS, avatarSrc, defaultAvatar } from "./avatars.ts";
import { decode, encode } from "./codec.ts";
import { makeDraw } from "./draw.ts";
import { NAMES } from "./names.ts";
import { addApart, cleanName, EMPTY, isApart, MAX_NAME, MAX_PEOPLE, removePerson, type State } from "./state.ts";

function group(names: string[]): State {
  const used = new Set<number>();
  const people = names.map((name) => {
    const avatar = defaultAvatar(name, used);
    used.add(avatar);
    return { name, avatar };
  });
  return { ...EMPTY, people };
}

const FAMILY = ["Grandma", "Grandpa", "Mom", "Dad", "Aunt Sue", "Kevin", "Priya", "Zoë", "Sam B", "JJ"];

function family(): State {
  const state = group(FAMILY);
  state.apart = addApart(addApart([], 1, 0), 2, 3);
  state.draw = makeDraw(FAMILY.length, state.apart);
  return { ...state, step: 3, code: "0042" };
}

test("states survive a round trip", () => {
  const big = group(Array.from({ length: MAX_PEOPLE }, (_, i) => `Person ${i}`));
  for (let a = 0; a < MAX_PEOPLE; a++) for (let b = a + 1; b < MAX_PEOPLE; b += 3) big.apart = addApart(big.apart, a, b);
  big.draw = makeDraw(MAX_PEOPLE, big.apart);
  assert.ok(big.draw);
  const odd = group(["McKenzie", "o'brien", "D'Angelo", "José", "小明", "🎅🏽 Nick", "x".repeat(MAX_NAME), "a.b&c-d", "Kev 2"]);
  const repicked = family();
  repicked.people[2].avatar = AVATARS.findIndex((_, i) => !repicked.people.some((p) => p.avatar === i));
  for (const state of [EMPTY, group(["Al"]), family(), big, odd, repicked, { ...EMPTY, code: "0000" }, { ...family(), step: 10 }]) {
    assert.deepEqual(decode(encode(state)), state);
  }
});

test("a ten person family fits in a short link", () => {
  const { length } = encode(family());
  console.log(`ten people, matches, two pairs apart, code: ${length} characters`);
  assert.ok(length <= 50, `${length} characters`);
});

test("damaged links are rejected", () => {
  const good = encode(family());
  let accepted = 0;
  for (let i = 1; i < good.length; i++) if (decode(good.slice(0, i))) accepted++;
  for (let i = 0; i < good.length; i++) {
    for (const c of "0aZ") if (c !== good[i] && decode(good.slice(0, i) + c + good.slice(i + 1))) accepted++;
  }
  assert.equal(accepted, 0);
  for (const junk of ["", "about", "hello-world", "%F0", "z".repeat(3000), "z".repeat(9999)]) assert.equal(decode(junk), null);
});

test("draws are valid, avoid pairs kept apart, and reach every option", () => {
  const apart = addApart([], 0, 1);
  const seen = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    const draw = makeDraw(5, apart)!;
    assert.deepEqual([...draw].sort(), [0, 1, 2, 3, 4]);
    draw.forEach((b, a) => assert.ok(a !== b && !isApart(apart, a, b)));
    seen.add(draw.join());
  }
  // 44 derangements of five people; 44 - 11 - 11 + 2 leave out 0-1 and 1-0.
  assert.equal(seen.size, 24);
});

test("tight and impossible groups", () => {
  // Everyone may only be matched with a neighbour in the circle.
  const n = 20;
  let circle: State["apart"] = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (b - a !== 1 && b - a !== n - 1) circle = addApart(circle, a, b);
  const draw = makeDraw(n, circle)!;
  draw.forEach((b, a) => assert.ok(a !== b && !isApart(circle, a, b)));
  assert.equal(new Set(draw).size, n);
  assert.equal(makeDraw(1, []), null);
  assert.equal(makeDraw(2, addApart([], 0, 1)), null);
});

test("removing a person keeps the other pairs intact", () => {
  const state = removePerson(family(), 1);
  assert.equal(state.people.length, FAMILY.length - 1);
  assert.deepEqual(state.apart, [[1, 2]]);
  assert.equal(state.draw, null);
});

test("names and pictures are well formed", () => {
  assert.equal(new Set(NAMES).size, NAMES.length);
  assert.ok(NAMES.every((n) => /^[a-z]+$/.test(n)));
  assert.equal(cleanName("  Aunt \n  Sue "), "Aunt Sue");
  assert.ok(AVATARS.length >= MAX_PEOPLE);
  for (let i = 0; i < AVATARS.length; i++) assert.ok(existsSync(`public${avatarSrc(i)}`), avatarSrc(i));
});
