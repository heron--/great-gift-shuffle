import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { defaultAvatar, freeAvatar } from "@/lib/avatars";
import { cleanName, MAX_NAME, MAX_PEOPLE, removePerson, sameName, type State } from "@/lib/state";
import { toast, update } from "@/lib/store";
import { Avatar, Icon, Knit } from "./bits";

export function Setup({ state, onShuffle }: { state: State; onShuffle(): void }) {
  const [text, setText] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const { people } = state;
  const used = new Set(people.map((p) => p.avatar));

  function add() {
    const name = cleanName(text);
    if (!name) return;
    if (people.some((p) => sameName(p.name, name))) return toast(`${name} is already on the list`);
    if (people.length >= MAX_PEOPLE) return toast(`That’s the limit: ${MAX_PEOPLE} people`);
    update({ people: [...people, { name, avatar: defaultAvatar(name, used) }] });
    setText("");
    requestAnimationFrame(() => list.current?.lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }

  function swapPicture(index: number) {
    const avatar = freeAvatar(people[index].avatar + 1, used);
    update({ people: people.map((p, i) => (i === index ? { ...p, avatar } : p)) });
  }

  return (
    <>
      <Knit />
      <form
        className="add"
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Add a name"
          aria-label="Name"
          maxLength={MAX_NAME * 2}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
        />
        <button className="button pine" disabled={!cleanName(text)}>Add</button>
      </form>

      <main className="scroll">
        {people.length === 0 ? (
          <div className="empty">
            <div className="parade" aria-hidden="true">
              <Image src="/avatars/deer.webp" alt="" width={96} height={96} />
              <Image src="/avatars/santa.webp" alt="" width={72} height={72} />
              <Image src="/avatars/wrapped-gift.webp" alt="" width={72} height={72} />
            </div>
            <p>Who’s in this year?</p>
          </div>
        ) : (
          <ul className="people" ref={list}>
            {people.map((person, i) => (
              <li key={person.name}>
                <button className="picture" onClick={() => swapPicture(i)} aria-label={`Change ${person.name}’s picture`}>
                  <Avatar key={person.avatar} person={person} size={52} />
                </button>
                <span>{person.name}</span>
                <button className="icon-button" onClick={() => update(removePerson(state, i))} aria-label={`Remove ${person.name}`}>
                  <Icon name="close" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Link className="credits-link" href="/credits">Art credits</Link>
      </main>

      <footer>
        <button className="button primary" disabled={people.length < 2} onClick={onShuffle}>
          {people.length < 2 ? "Add at least 2 people" : `Shuffle ${people.length} people`}
        </button>
      </footer>
    </>
  );
}
