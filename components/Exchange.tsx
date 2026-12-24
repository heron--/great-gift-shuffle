import Image from "next/image";
import { useEffect, useState } from "react";
import type { State } from "@/lib/state";
import { copy, update } from "@/lib/store";
import { Avatar, BigName, Confetti, scatter, Sheet, vars } from "./bits";

/** A snow globe full of everyone, shown while the names are mixed. */
export function Shuffling({ state, onDone }: { state: State; onDone(): void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 2400);
    return () => clearTimeout(timer);
  }, [onDone]);
  return (
    <main className="stage">
      <div className="globe" aria-hidden="true">
        <div className="glass">
          {state.people.slice(0, 12).map((person, i) => (
            <span
              key={person.name}
              style={vars({
                "--x1": `${scatter(i, 1) * 180 - 90}px`,
                "--y1": `${scatter(i, 2) * 160 - 80}px`,
                "--x2": `${scatter(i, 3) * 180 - 90}px`,
                "--y2": `${scatter(i, 4) * 160 - 80}px`,
                "--time": `${0.5 + scatter(i, 5) * 0.4}s`,
              })}
            >
              <Avatar person={person} size={64} />
            </span>
          ))}
        </div>
        <div className="base" />
      </div>
      <p className="matched" role="status">Shuffling…</p>
    </main>
  );
}

type Phase = "closed" | "shaking" | "open";

/** One person's turn. Remounted for each person, so it always starts closed. */
export function Turn({ state, draw }: { state: State; draw: number[] }) {
  const [phase, setPhase] = useState<Phase>("closed");
  const [skipping, setSkipping] = useState(false);
  const { people, step } = state;
  const person = people[step];
  const match = people[draw[step]];
  const last = step === people.length - 1;

  useEffect(() => {
    if (phase !== "shaking") return;
    const timer = setTimeout(() => setPhase("open"), 1300);
    return () => clearTimeout(timer);
  }, [phase]);

  return (
    <>
      <ol className="lights" aria-label={`Person ${step + 1} of ${people.length}`}>
        {people.map((p, i) => (
          <li key={p.name} className={i < step || (i === step && phase === "open") ? "lit" : ""} />
        ))}
      </ol>

      <main className={`stage turn ${phase}`}>
        <div className="who">
          <Avatar person={person} size={150} />
          <BigName>{person.name}</BigName>
        </div>
        {phase === "open" ? (
          <div className="match" role="status">
            <p className="matched">matched with</p>
            <div className="pop">
              <Confetti />
              <Avatar person={match} size={190} />
            </div>
            <BigName>{match.name}</BigName>
          </div>
        ) : (
          <div className="gift">
            <Image src="/art/gift.webp" alt="" width={200} height={200} loading="eager" />
          </div>
        )}
      </main>

      <footer>
        {phase === "open" ? (
          <button key="next" className="button primary large" onClick={() => update({ step: step + 1 })}>
            {last ? "See everyone" : "Next person"}
          </button>
        ) : (
          <button key="reveal" className="button primary large" disabled={phase === "shaking"} onClick={() => setPhase("shaking")}>
            Reveal match
          </button>
        )}
        <button className="button plain" onClick={() => setSkipping(true)}>Skip to the end</button>
      </footer>

      {skipping && (
        <Sheet title="Show every match now?" confirm="Show everyone" onConfirm={() => update({ step: people.length })} onClose={() => setSkipping(false)} />
      )}
    </>
  );
}

export function Everyone({ state, draw, onShuffle }: { state: State; draw: number[]; onShuffle(): void }) {
  const [asking, setAsking] = useState(false);
  const { people } = state;
  const asText = people.map((person, i) => `${person.name} → ${people[draw[i]].name}`).join("\n");
  return (
    <>
      <h1 className="title">Everyone’s matched!</h1>
      <main className="scroll">
        <ul className="matches">
          {people.map((person, i) => (
            <li key={person.name} style={vars({ "--i": Math.min(i, 12) })}>
              <span><Avatar person={person} size={56} />{person.name}</span>
              <b role="img" aria-label="matched with">→</b>
              <span><Avatar person={people[draw[i]]} size={56} />{people[draw[i]].name}</span>
            </li>
          ))}
        </ul>
      </main>
      <footer>
        <button className="button primary" onClick={() => update({ step: 0 })}>Replay the reveal</button>
        <div className="button-row">
          <button className="button plain" onClick={() => copy(asText, "Matches copied")}>Copy as text</button>
          <button className="button plain" onClick={() => setAsking(true)}>Shuffle again</button>
        </div>
      </footer>
      {asking && (
        <Sheet title="Shuffle again?" confirm="Shuffle again" onConfirm={onShuffle} onClose={() => setAsking(false)}>
          <p>These matches will be replaced.</p>
        </Sheet>
      )}
    </>
  );
}
