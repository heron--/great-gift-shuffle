"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { avatarSrc } from "@/lib/avatars";
import { makeDraw } from "@/lib/draw";
import type { State } from "@/lib/state";
import { boot, cover, dismissToast, share, toast, update, useStore } from "@/lib/store";
import { Admin } from "./Admin";
import { Icon, Sheet, Snow } from "./bits";
import { Everyone, Shuffling, Turn } from "./Exchange";
import { Setup } from "./Setup";

function Screens({ state }: { state: State }) {
  const [view, setView] = useState<"main" | "shuffling" | "admin">("main");
  const [editing, setEditing] = useState(false);
  const { people, draw, step } = state;
  const main = useCallback(() => setView("main"), []);

  // Have every picture ready, so a reveal never pops in late.
  useEffect(() => {
    for (const { avatar } of people) new window.Image().src = avatarSrc(avatar);
  }, [people]);

  function openSettings() {
    dismissToast();
    setView("admin");
  }

  function shuffle() {
    const next = makeDraw(people.length, state.apart);
    if (!next) return toast("This group can’t be matched. Check with the admin.");
    update({ draw: next, step: 0 });
    setView("shuffling");
  }

  let screen;
  if (view === "admin") screen = <Admin state={state} onClose={main} />;
  else if (view === "shuffling") screen = <Shuffling state={state} onDone={main} />;
  else if (!draw) screen = <Setup state={state} onShuffle={shuffle} />;
  else if (step < people.length) screen = <Turn key={step} state={state} draw={draw} />;
  else screen = <Everyone state={state} draw={draw} onShuffle={shuffle} />;

  return (
    <>
      <header>
        {view === "admin" ? (
          <button className="icon-button" onClick={main} aria-label="Close settings"><Icon name="back" /></button>
        ) : draw && view === "main" ? (
          <button className="icon-button" onClick={() => setEditing(true)} aria-label="Edit people"><Icon name="back" /></button>
        ) : (
          <strong className="logo">Merry Match</strong>
        )}
        {view === "main" && (
          <nav>
            {people.length > 0 && <button className="icon-button" onClick={share} aria-label="Share to another phone"><Icon name="share" /></button>}
            <button className="icon-button" onClick={openSettings} aria-label="Settings"><Icon name="settings" /></button>
          </nav>
        )}
      </header>
      {screen}
      {editing && (
        <Sheet
          title="Go back to the list?"
          confirm="Clear matches"
          onConfirm={() => {
            setEditing(false);
            update({ draw: null, step: 0 });
          }}
          onClose={() => setEditing(false)}
        >
          <p>The current matches will be cleared. Everyone stays on the list.</p>
        </Sheet>
      )}
    </>
  );
}

export function App() {
  const store = useStore();
  useEffect(boot, []);

  const toastId = store?.toast?.id;
  useEffect(() => {
    if (!toastId) return;
    const timer = setTimeout(dismissToast, 3200);
    return () => clearTimeout(timer);
  }, [toastId]);

  return (
    <div className="app">
      <Snow />
      {store && (
        <>
          <div className="screen" inert={store.covered} data-covered={store.covered}>
            <Screens key={store.epoch} state={store.state} />
          </div>
          {store.covered ? (
            <div className="cover">
              <Image src="/art/shush.webp" alt="" width={220} height={220} loading="eager" />
              <p className="big-name">Shhh!</p>
              <button className="button primary large" onClick={() => cover(false)}>Show screen</button>
            </div>
          ) : (
            <button className="hide" onClick={() => cover(true)}><Icon name="hide" />Hide</button>
          )}
          {store.toast && <p className="toast" role="status" key={store.toast.id}>{store.toast.text}</p>}
        </>
      )}
    </div>
  );
}
