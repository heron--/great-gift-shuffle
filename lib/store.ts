import { useSyncExternalStore } from "react";
import { decode, encode } from "./codec.ts";
import { EMPTY, type State } from "./state.ts";

const STATE_KEY = "merry-match";
/** The share link this phone's data came from, so opening it again is harmless. */
const SOURCE_KEY = "merry-match:source";
const COVERED_KEY = "merry-match:covered";

export type Snapshot = {
  state: State;
  /** Whether the privacy cover is up. Saved, so a reload can't lift it. */
  covered: boolean;
  /** Goes up whenever the data is replaced from outside, to reset the screens. */
  epoch: number;
  toast: { id: number; text: string } | null;
};

let snapshot: Snapshot | null = null;
const listeners = new Set<() => void>();

function set(change: Partial<Snapshot>) {
  snapshot = { ...snapshot!, ...change };
  listeners.forEach((listener) => listener());
}

// Storage can be blocked or full. The app still works then, just without a memory.
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
}

const load = () => decode(read(STATE_KEY) ?? "") ?? EMPTY;

let toasts = 0;
export function toast(text: string) {
  set({ toast: { id: ++toasts, text } });
}

export const dismissToast = () => set({ toast: null });

export function update(change: Partial<State>) {
  const state = { ...snapshot!.state, ...change };
  write(STATE_KEY, encode(state));
  set({ state });
}

export function cover(covered: boolean) {
  write(COVERED_KEY, covered ? "1" : null);
  set({ covered });
}

export function deleteEverything() {
  for (const key of [STATE_KEY, SOURCE_KEY, COVERED_KEY]) write(key, null);
  set({ state: EMPTY, covered: false, epoch: snapshot!.epoch + 1 });
  toast("All data deleted");
}

/** Take over the data in the address bar's share link, if there is one. */
function openLink() {
  const payload = location.hash.slice(1);
  if (!payload) return;
  // Clear it right away: it holds the matches and the admin code.
  history.replaceState(history.state, "", location.pathname + location.search);
  if (payload === read(SOURCE_KEY)) return;
  const state = decode(payload);
  if (!state) return toast("That link didn’t work, so nothing changed");
  write(STATE_KEY, payload);
  write(SOURCE_KEY, payload);
  set({ state, epoch: snapshot!.epoch + 1 });
  toast("Loaded from the shared link");
}

/** Start the store in the browser. Returns a cleanup function. */
export function boot() {
  if (!snapshot) set({ state: load(), covered: read(COVERED_KEY) === "1", epoch: 0, toast: null });
  openLink();
  const onStorage = (event: StorageEvent) => {
    if (event.key === STATE_KEY || event.key === null) set({ state: load(), epoch: snapshot!.epoch + 1 });
  };
  addEventListener("hashchange", openLink);
  addEventListener("storage", onStorage);
  return () => {
    removeEventListener("hashchange", openLink);
    removeEventListener("storage", onStorage);
  };
}

export async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    prompt("Copy this", text);
  }
}

export async function share() {
  const url = `${location.origin}/#${encode(snapshot!.state)}`;
  if (navigator.share) {
    try {
      return await navigator.share({ title: "Merry Match", url });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  await copy(url, "Link copied");
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useStore = () => useSyncExternalStore(subscribe, () => snapshot, () => null);
