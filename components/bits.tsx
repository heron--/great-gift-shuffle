import Image from "next/image";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { avatarSrc } from "@/lib/avatars";
import type { Person } from "@/lib/state";

/** Custom properties for the stylesheet. */
export const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;

/** Scattered but repeatable numbers in [0, 1), so rendering stays pure. */
export const scatter = (i: number, salt: number) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function Avatar({ person, size }: { person: Person; size: number }) {
  return <Image className="avatar" src={avatarSrc(person.avatar)} alt="" width={size} height={size} draggable={false} />;
}

const ICONS = {
  back: "M15 5l-7 7 7 7",
  close: "M6 6l12 12M18 6L6 18",
  share: "M12 15V4M8 7.5L12 3.5l4 4M6 11H5v9h14v-9h-1",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5",
  hide: "M4 4l16 16M10 5.3A9.8 9.8 0 0112 5c5 0 8.5 4.2 9.5 7a13 13 0 01-2.6 4M6.3 7.2A13 13 0 002.5 12c1 2.800 4.500 7 9.500 7 1.700 0 3.200-.5 4.500-1.200M10 10a2.900 2.900 0 004 4",
  erase: "M9 6h11v12H9l-6-6zM12 9.500l5 5M17 9.500l-5 5",
};

export function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** A name as large as fits: long words shrink it, short ones hit the ceiling. */
export function BigName({ children }: { children: string }) {
  const longest = Math.max(...children.split(/[ -]/).map((word) => Array.from(word).length));
  return (
    <p className="big-name" style={vars({ "--longest": Math.max(longest, 4), "--total": Array.from(children).length })}>
      {children}
    </p>
  );
}

/** A question that has to be answered before something is lost. */
export function Sheet(props: { title: string; children?: ReactNode; confirm: string; onConfirm(): void; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.focus(), []);
  return (
    <div className="sheet-backdrop" onClick={props.onClose}>
      <dialog
        open
        ref={dialog}
        tabIndex={-1}
        className="sheet"
        aria-modal="true"
        aria-label={props.title}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.key === "Escape" && props.onClose()}
      >
        <h2>{props.title}</h2>
        {props.children}
        <button className="button primary" onClick={props.onConfirm}>{props.confirm}</button>
        <button className="button plain" onClick={props.onClose}>Cancel</button>
      </dialog>
    </div>
  );
}

const MOTIFS = [
  // A tree, a snowflake and a reindeer, one character per stitch.
  ["....#....", "...###...", "..#####..", "...###...", "..#####..", ".#######.", "....#....", "....#...."],
  ["....#....", ".#..#..#.", "..#.#.#..", "...###...", "#########", "...###...", "..#.#.#..", ".#..#..#."],
  ["#.#......", ".##......", "####....#", "..#######", "..######.", "..#....#.", "..#....#.", "..#....#."],
];
const BAND = Array.from({ length: 8 }, (_, row) => MOTIFS.map((motif) => motif[row] + "...").join(""));
const STITCHES = BAND.flatMap((row, y) =>
  [...row].flatMap((c, x) => (c === "#" ? [`M${x * 8} ${y * 7 + 7}l4 5 4-5v5l-4 5-4-5z`] : [])),
).join("");
const EDGE = Array.from({ length: 36 }, (_, x) => {
  const y = x % 2 ? 0 : 70;
  return `M${x * 8} ${y}l4 5 4-5v5l-4 5-4-5z`;
}).join("");

/** A band of knitted Christmas jumper. */
export function Knit() {
  return (
    <svg className="knit" width="100%" height="80" aria-hidden="true">
      <pattern id="knit" width="288" height="80" patternUnits="userSpaceOnUse">
        <path d={STITCHES} fill="var(--cream)" />
        <path d={EDGE} fill="var(--gold)" />
      </pattern>
      <rect width="100%" height="80" fill="url(#knit)" />
    </svg>
  );
}

export function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <i
          key={i}
          style={vars({
            "--x": `${scatter(i, 1) * 100}%`,
            "--size": `${3 + scatter(i, 2) * 6}px`,
            "--time": `${9 + scatter(i, 3) * 12}s`,
            "--delay": `${scatter(i, 4) * -21}s`,
            "--drift": `${scatter(i, 5) * 80 - 40}px`,
          })}
        />
      ))}
    </div>
  );
}

export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => {
        const angle = scatter(i, 6) * Math.PI * 2;
        const reach = 90 + scatter(i, 7) * 170;
        return (
          <i
            key={i}
            style={vars({
              "--dx": `${Math.cos(angle) * reach}px`,
              "--dy": `${Math.sin(angle) * reach - 80}px`,
              "--turn": `${scatter(i, 8) * 900 - 450}deg`,
              "--color": ["var(--gold)", "var(--cream)", "var(--pine-light)", "#ff8fa0"][i % 4],
              "--round": i % 3 ? "2px" : "50%",
            })}
          />
        );
      })}
    </div>
  );
}
