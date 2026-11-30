import type { Metadata } from "next";
import { Space_Grotesk, Inter, Instrument_Serif } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-space-grotesk",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});

export const metadata: Metadata = {
  title: "REIGNITE Live Quiz — IEEE Computer Society, GITAM",
  description:
    "Interactive live auditorium quiz platform for IEEE Computer Society — GITAM, featuring real-time leaderboards, QR joining, and live host controls.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${instrumentSerif.variable} dark`}
    >
      <body className="min-h-screen bg-[#090909] text-[#F5F1E8] selection:bg-[#F4A928] selection:text-[#090909]">
        {children}
      </body>
    </html>
  );
}

