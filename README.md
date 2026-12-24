# Merry Match 🎁

A mobile, secret-Santa-style name draw for the family. Add everyone, shuffle, then reveal the matches one person at a time.

(The repo is called `great-gift-shuffle` for historical reasons.)

## Develop

```bash
npm install
npm run dev
npm test       # link format, draw and list logic
npm run lint
```

Built with [Next.js](https://nextjs.org) and deployed on [Vercel](https://vercel.com) with the default settings. There is no backend: everything lives in the phone's local storage.

## Share links

A link carries the whole app state after the `#`, so it is never sent to the server. `lib/codec.ts` packs it with an entropy coder; ten people with matches and an admin code take about 45 characters.

- Opening a valid link replaces what is on the phone, unless that data already came from the same link.
- Damaged links change nothing.
- **The link is compressed, not encrypted.** It contains the matches, the pairs kept apart and the admin code, so only send it to someone who may run the exchange. The admin code keeps out curious relatives, not determined ones.
- Old links depend on the exact contents of `lib/names.ts` and the order of `lib/avatars.ts`. Read the notes in those files before changing them.

## Credits

- Pictures: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) © Microsoft Corporation, MIT License. Converted to WebP.
- `public/art`: [Noto Emoji Animation](https://googlefonts.github.io/noto-emoji-animation/) by Google, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Resized, with fewer frames.
- Lettering: Lilita One and Grandstander, SIL Open Font License.

They are also credited in the app at `/credits`.
