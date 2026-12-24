import { useState } from "react";
import { makeDraw } from "@/lib/draw";
import { addApart, CODE_LENGTH, isApart, type State } from "@/lib/state";
import { deleteEverything, toast, update } from "@/lib/store";
import { Avatar, Icon, Sheet } from "./bits";

function DeleteAll() {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button className="button danger" onClick={() => setAsking(true)}>Delete all data</button>
      {asking && (
        <Sheet title="Delete all data?" confirm="Delete everything" onConfirm={deleteEverything} onClose={() => setAsking(false)}>
          <p>People, matches, settings and the admin code will be erased from this phone.</p>
        </Sheet>
      )}
    </>
  );
}

function Keypad({ code, onUnlock }: { code: string | null; onUnlock(): void }) {
  const [typed, setTyped] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [misses, setMisses] = useState(0);

  function press(digit: string) {
    const next = typed + digit;
    setError("");
    if (next.length < CODE_LENGTH) return setTyped(next);
    setTyped("");
    if (code === null && chosen === null) return setChosen(next);
    if (next === (code ?? chosen)) {
      if (code === null) update({ code: next });
      return onUnlock();
    }
    setChosen(null);
    setMisses(misses + 1);
    setError(code === null ? "Those didn’t match. Start again." : "Wrong code");
  }

  const title = code !== null ? "Enter admin code" : chosen === null ? "Choose an admin code" : "Enter it once more";
  return (
    <>
      <main className="keypad-screen">
        <h1 className="title">{title}</h1>
        <div key={misses} className={`dots ${misses ? "shake" : ""}`} role="status" aria-label={`${typed.length} of ${CODE_LENGTH} digits entered`}>
          {Array.from({ length: CODE_LENGTH }, (_, i) => <i key={i} className={i < typed.length ? "full" : ""} />)}
        </div>
        <p className="error" role="alert">{error}</p>
        <div className="keypad">
          {[..."123456789"].map((digit) => <button key={digit} onClick={() => press(digit)}>{digit}</button>)}
          <span />
          <button onClick={() => press("0")}>0</button>
          <button className="erase" aria-label="Erase" onClick={() => setTyped(typed.slice(0, -1))}><Icon name="erase" /></button>
        </div>
      </main>
      <footer><DeleteAll /></footer>
    </>
  );
}

function KeepApart({ state }: { state: State }) {
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [pending, setPending] = useState<State["apart"] | null>(null);
  const { people, apart, draw } = state;
  const ready = first !== "" && second !== "" && first !== second;

  function save(next: State["apart"]) {
    update({ apart: next, draw: null, step: 0 });
    setFirst("");
    setSecond("");
    setPending(null);
  }
  // Existing matches may break the new list, so they have to go.
  const change = (next: State["apart"]) => (draw ? setPending(next) : save(next));

  function add() {
    if (isApart(apart, +first, +second)) return toast("They’re already kept apart");
    change(addApart(apart, +first, +second));
  }

  const picker = (label: string, value: string, other: string, set: (value: string) => void) => (
    <select aria-label={label} value={value} onChange={(event) => set(event.target.value)}>
      <option value="" disabled>{label}</option>
      {people.map((p, i) => <option key={p.name} value={i} disabled={String(i) === other}>{p.name}</option>)}
    </select>
  );

  return (
    <>
      <h1 className="title">Keep apart</h1>
      <p className="hint">These pairs will never be matched, either way round.</p>
      <div className="pickers">
        {picker("Person", first, second, setFirst)}
        {picker("Other person", second, first, setSecond)}
        <button className="button pine" disabled={!ready} onClick={add}>Add pair</button>
      </div>
      <main className="scroll">
        {people.length >= 2 && !makeDraw(people.length, apart) && (
          <p className="warning" role="alert">Too many pairs are kept apart to match everyone. Remove one or add more people.</p>
        )}
        {apart.length === 0 ? (
          <p className="hint">{people.length < 2 ? "Add some people first." : "No pairs yet."}</p>
        ) : (
          <ul className="people">
            {apart.map(([a, b]) => (
              <li key={`${a}-${b}`}>
                <Avatar person={people[a]} size={40} />
                <Avatar person={people[b]} size={40} />
                <span>{people[a].name} &amp; {people[b].name}</span>
                <button
                  className="icon-button"
                  aria-label={`Allow ${people[a].name} and ${people[b].name}`}
                  onClick={() => change(apart.filter((pair) => pair[0] !== a || pair[1] !== b))}
                >
                  <Icon name="close" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
      {pending && (
        <Sheet title="Clear the current matches?" confirm="Change and clear" onConfirm={() => save(pending)} onClose={() => setPending(null)}>
          <p>Changing this list means shuffling again.</p>
        </Sheet>
      )}
    </>
  );
}

export function Admin({ state, onClose }: { state: State; onClose(): void }) {
  const [unlocked, setUnlocked] = useState(false);
  if (!unlocked) return <Keypad code={state.code} onUnlock={() => setUnlocked(true)} />;
  return (
    <>
      <KeepApart state={state} />
      <footer>
        <button className="button primary" onClick={onClose}>Done</button>
        <DeleteAll />
      </footer>
    </>
  );
}
