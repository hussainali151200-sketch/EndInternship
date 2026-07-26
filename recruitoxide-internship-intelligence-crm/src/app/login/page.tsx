"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Lock, Mail } from "lucide-react";
import { Button, Input, useToast } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("admin@recruitoxide.com");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Login failed.");
        return;
      }
      toast("Welcome back to RecruitOxide.");
      router.replace(data.mustResetPassword ? "/settings" : "/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between bg-[#0B1F3B] p-12 lg:flex">
        <div className="rounded-xl bg-white/95 px-5 py-3 self-start">
          <Image src="/logo.png" alt="RecruitOxide" width={170} height={46} className="h-10 w-auto object-contain" priority />
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#1DB7A6]">
            Internship Intelligence CRM
          </p>
          <h1 className="text-3xl font-bold leading-tight text-white">
            Structured, weighted,
            <br />
            evidence-based intern evaluation.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
            Quantitative KPIs, competencies, behavior and growth potential — unified into a single
            weighted performance score with hiring recommendations and certification.
          </p>
          <div className="mt-8 grid grid-cols-4 gap-3 max-w-md">
            {[
              ["40%", "KPIs"],
              ["30%", "Competency"],
              ["20%", "Behavioral"],
              ["10%", "Potential"],
            ].map(([w, l]) => (
              <div key={l} className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
                <p className="text-lg font-bold text-[#1DB7A6]">{w}</p>
                <p className="text-[10px] text-slate-400">{l}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-slate-500">© {new Date().getFullYear()} RecruitOxide — Hiring Intelligence OS</p>
      </div>

      {/* Form panel */}
      <div className="flex w-full items-center justify-center bg-[#F7F9FC] p-6 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Image src="/logo.png" alt="RecruitOxide" width={160} height={44} className="h-10 w-auto object-contain" priority />
          </div>
          <h2 className="text-xl font-bold text-[#0B1F3B]">Admin sign in</h2>
          <p className="mt-1 mb-6 text-sm text-slate-500">Access the intern intelligence console.</p>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-[38px] h-4 w-4 text-slate-400" />
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9"
                placeholder="admin@recruitoxide.com"
                autoComplete="email"
              />
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-[38px] h-4 w-4 text-slate-400" />
              <Input
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-9"
                placeholder="••••••"
                autoComplete="current-password"
              />
            </div>
            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </p>
            )}
            <Button type="submit" variant="teal" loading={loading} className="w-full py-2.5">
              Sign in
            </Button>
          </form>

          <div className="mt-6 rounded-xl border border-[#E5EAF0] bg-white p-4 text-xs text-slate-500">
            <p className="font-medium text-slate-600">Default credentials</p>
            <p className="mt-1">
              Email: <span className="font-mono">admin@recruitoxide.com</span>
              <br />
              Password: <span className="font-mono">123456</span>
            </p>
            <p className="mt-2 text-[11px] text-slate-400">
              You will be prompted to reset the password after first login.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
