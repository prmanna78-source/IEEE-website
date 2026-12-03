import type { Metadata } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono, Big_Shoulders } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-space-grotesk",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
});

const poster = Big_Shoulders({
  subsets: ["latin"],
  variable: "--font-poster",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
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
      className={`${spaceGrotesk.variable} ${inter.variable} ${mono.variable} ${poster.variable} dark`}
    >
      <body className="min-h-screen bg-[#161513] text-[#efe9de] selection:bg-[#F4A928] selection:text-[#12110f]">
        {children}
      </body>
    </html>
  );
}

