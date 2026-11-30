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
      <div className="min-h-screen flex flex-col justify-between bg-[#070606] px-4 sm:px-5 py-8 relative overflow-hidden">
        <StageBackdrop compact />

        <div className="relative z-10 max-w-6xl w-full mx-auto flex items-center justify-between">
          <BrandMark compact />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#14110D] border border-[#3B2E1E] hover:border-[#F4A928]/70 text-xs font-medium text-[#C8BEB0] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Participant Arena</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md w-full mx-auto rounded-3xl glass-amber-card border border-[#F4A928]/45 p-6 sm:p-8 space-y-5 animate-fade-up my-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#F4A928]/15 border border-[#F4A928]/45 flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5 text-[#F4A928]" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A928] pt-1">
              IEEE CS — GITAM Quiz Studio
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Organiser Login Required
            </h1>
            <p className="text-xs sm:text-sm text-[#A5A5A5]">
              Quiz Studio &amp; `.XLSX` Question Importer are accessible only after signing in with an authorised host email.
            </p>
          </div>

          <HostLoginForm
            submitLabel="Unlock Quiz Studio"
            onSuccess={(email) => {
              setHostEmail(email);
              router.refresh();
            }}
          />
        </div>

        <footer className="relative z-10 text-center text-[11px] text-[#77736C] uppercase tracking-[0.18em]">
          REIGNITE · IEEE Computer Society — GITAM
        </footer>
      </div>
    );
  }

  return <QuizBuilder hostEmail={hostEmail} onLogout={() => setHostEmail(null)} />;
}

