"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { HostLoginForm } from "./HostLoginForm";
import { QuizBuilder } from "./QuizBuilder";
import { StageBackdrop } from "./StageBackdrop";

export function StudioAccessGate({
  initialHostEmail,
}: {
  initialHostEmail: string | null;
}) {
  const router = useRouter();
  const [hostEmail, setHostEmail] = useState<string | null>(initialHostEmail);

  if (!hostEmail) {
    return (
      <div className="min-h-screen flex flex-col justify-between bg-[#0f0e0d] px-4 sm:px-5 py-8 relative isolate overflow-hidden">
        <StageBackdrop compact flux="subtle" />

        <div className="relative z-10 page-wrap flex items-center justify-between">
          <BrandMark compact />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-[#aaa398] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to home</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md w-full mx-auto rounded-2xl glass-amber-card hud-corners border border-[#F4A928]/40 p-6 sm:p-8 space-y-5 animate-fade-up my-6">
          <div className="text-center space-y-2">
            <div className="w-11 h-11 rounded-xl bg-[#F4A928]/14 border border-[#F4A928]/40 flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5 text-[#F4A928]" />
            </div>
            <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F4A928] pt-1">
              Quiz studio // Auth
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Organiser sign-in needed
            </h1>
            <p className="text-xs sm:text-sm text-[#b8b0a3]">
              The quiz studio and the .xlsx importer open after you sign in with an authorised host email.
            </p>
          </div>

          <HostLoginForm
            submitLabel="Open quiz studio"
            onSuccess={(email) => {
              setHostEmail(email);
              router.refresh();
            }}
          />
        </div>

        <footer className="relative z-10 text-center font-mono-tech text-xs uppercase tracking-[0.16em] text-[#8a847a]">
          REIGNITE // IEEE Computer Society GITAM
        </footer>
      </div>
    );
  }

  return <QuizBuilder hostEmail={hostEmail} onLogout={() => setHostEmail(null)} />;
}

