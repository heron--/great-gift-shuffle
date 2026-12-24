import type { Metadata, Viewport } from "next";
import { Grandstander, Lilita_One } from "next/font/google";
import "./globals.css";

const display = Lilita_One({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--display" });
const text = Grandstander({ subsets: ["latin", "latin-ext"], variable: "--text" });

export const metadata: Metadata = {
  title: "Merry Match",
  description: "Shuffle the family and reveal the matches, one person at a time.",
  robots: { index: false },
};

export const viewport: Viewport = {
  themeColor: "#a51c30",
  viewportFit: "cover",
  // Keep the main button above the keyboard while typing names.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
