import type { Metadata } from "next";
import {
  Chakra_Petch,
  Orbitron,
  Tektur,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";

const chakraPetch = Chakra_Petch({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-chakra",
});

const orbitron = Orbitron({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-orbitron",
});

const tektur = Tektur({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-tektur",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "REIGNITE live quiz · IEEE Computer Society GITAM",
  description:
    "Live auditorium quiz for IEEE Computer Society GITAM. Join on your phone with the PIN on the projector and climb the leaderboard.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${chakraPetch.variable} ${orbitron.variable} ${tektur.variable} ${plusJakarta.variable} ${mono.variable} dark`}
    >
      <body className="min-h-screen bg-[#0c0b0a] text-[#efe9de] selection:bg-[#F4A928] selection:text-[#12110f]">
        {children}
      </body>
    </html>
  );
}
