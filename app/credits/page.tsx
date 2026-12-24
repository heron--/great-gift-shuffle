import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Art credits · Merry Match" };

export default function Credits() {
  return (
    <div className="app">
      <div className="screen">
        <h1 className="title credits-title">Art credits</h1>
        <main className="scroll credits">
          <p>
            Pictures: <a href="https://github.com/microsoft/fluentui-emoji">Fluent Emoji</a> © Microsoft Corporation,{" "}
            <a href="https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE">MIT License</a>. Converted to WebP.
          </p>
          <p>
            Animated gift and shushing face: <a href="https://googlefonts.github.io/noto-emoji-animation/">Noto Emoji Animation</a> by
            Google, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Resized, with fewer frames.
          </p>
          <p>
            Lettering: <a href="https://fonts.google.com/specimen/Lilita+One">Lilita One</a> and{" "}
            <a href="https://fonts.google.com/specimen/Grandstander">Grandstander</a>,{" "}
            <a href="https://openfontlicense.org">SIL Open Font License</a>.
          </p>
        </main>
        <footer><Link className="button primary" href="/">Back</Link></footer>
      </div>
    </div>
  );
}
