"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck } from "lucide-react";

export function HostLoginForm({
  onSuccess,
  submitLabel = "Unlock Host & Studio Console",
}: {
  onSuccess: (email: string) => void;
  submitLabel?: string;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        email?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.email) {
        throw new Error(data.error || "Invalid credentials.");
      }
      onSuccess(data.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="host-login-email"
          className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#A5A5A5] mb-1.5"
        >
          Authorised IEEE / GITAM Email
        </label>
        <input
          id="host-login-email"
          type="email"
          required
          autoComplete="email"
          placeholder="e.g. ieeecs_vzg@gitam.in"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError("");
          }}
          className="w-full h-12 px-4 rounded-xl bg-[#090909] border border-[#353027] focus:border-[#F4A928] focus:outline-none text-sm text-white placeholder:text-[#4E473C] transition-colors"
        />
      </div>

      <div>
        <label
          htmlFor="host-login-password"
          className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#A5A5A5] mb-1.5"
        >
          Organiser Passkey
        </label>
        <div className="relative">
          <input
            id="host-login-password"
            type={showPw ? "text" : "password"}
            required
            autoComplete="current-password"
            placeholder="Enter host console password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError("");
            }}
            className="w-full h-12 pl-4 pr-11 rounded-xl bg-[#090909] border border-[#353027] focus:border-[#F4A928] focus:outline-none text-sm text-white placeholder:text-[#4E473C] transition-colors"
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#77736C] hover:text-[#F4A928] cursor-pointer"
            aria-label={showPw ? "Hide password" : "Show password"}
          >
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {error ? (
        <p className="text-xs sm:text-sm text-[#F07870] bg-[#2B1212] border border-[#E5534B]/50 rounded-xl px-3.5 py-2.5 leading-snug">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="btn-shimmer w-full h-12 rounded-2xl bg-gradient-to-r from-[#F4A928] via-[#F7B747] to-[#E59D22] hover:brightness-105 disabled:opacity-50 text-[#090909] font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_12px_30px_-12px_rgba(244,169,40,0.65)]"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <KeyRound className="w-4 h-4" />
        )}
        <span>{loading ? "Verifying Access..." : submitLabel}</span>
      </button>

      <p className="text-[11px] text-[#77736C] flex items-center justify-center gap-1.5 pt-1">
        <ShieldCheck className="w-3.5 h-3.5 text-[#F4A928]" />
        <span>Restricted to IEEE CS — GITAM authorised hosts</span>
      </p>
    </form>
  );
}

