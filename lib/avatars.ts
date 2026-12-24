/**
 * Pictures in /public/avatars. Share links store an index into this list, so
 * only ever append to it: reordering or removing entries breaks old links.
 */
export const AVATARS = [
  "santa", "deer", "snowman", "penguin", "polar-bear", "owl", "fox", "teddy-bear",
  "christmas-tree", "wrapped-gift", "bell", "cookie", "hot-beverage", "candy", "snowflake",
  "glowing-star", "gloves", "scarf", "socks", "sled", "ice-skate", "skis", "candle",
  "rabbit-face", "cat-face", "dog-face", "panda", "mouse-face", "hedgehog", "otter", "seal",
  "unicorn", "turkey", "goose", "pie", "shortcake", "cupcake", "doughnut", "lollipop",
  "chestnut", "tangerine", "ribbon", "locomotive", "yo-yo", "drum", "trumpet", "violin",
  "house-with-garden", "koala", "bear", "frog", "raccoon", "sloth", "chipmunk", "moose",
  "t-rex", "dragon-face", "hamster", "robot", "top-hat",
];

export const avatarSrc = (avatar: number) => `/avatars/${AVATARS[avatar]}.webp`;

/** The next picture nobody in `used` has, looking forward from `start`. */
export function freeAvatar(start: number, used: ReadonlySet<number>): number {
  for (let i = 0; i < AVATARS.length; i++) {
    const candidate = (start + i) % AVATARS.length;
    if (!used.has(candidate)) return candidate;
  }
  return start % AVATARS.length;
}

/**
 * The picture a new person gets. It is derived from their name, so a share link
 * only has to spend space on pictures that somebody changed by hand.
 */
export function defaultAvatar(name: string, used: ReadonlySet<number>): number {
  let hash = 0x811c9dc5;
  for (const char of name) hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193) >>> 0;
  return freeAvatar(hash % AVATARS.length, used);
}
