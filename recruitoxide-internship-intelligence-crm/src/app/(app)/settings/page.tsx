"use client";

import { useEffect, useState, type FormEvent } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { Card, CardHeader, Input, Button, useToast } from "@/components/ui";

export default function SettingsPage() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [mustReset, setMustReset] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setEmail(d.email);
        setMustReset(Boolean(d.mustResetPassword));
      })
      .catch(() => {});
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (next.length < 6) {
      toast("New password must be at least 6 characters.", "error");
      return;
    }
    if (next !== confirm) {
      toast("New passwords do not match.", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Failed to update password.", "error");
        return;
      }
      toast("Password updated successfully.");
      setMustReset(false);
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch {
      toast("Network error.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-5 animate-fade-up">
      <div>
        <h1 className="text-xl font-bold text-[#0B1F3B]">Settings</h1>
        <p className="text-sm text-slate-500">Manage your administrator account.</p>
      </div>

      <Card className="flex items-center gap-4 p-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-[#1DB7A6]">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[#0B1F3B]">{email || "Administrator"}</p>
          <p className="text-xs text-slate-500">Role: Admin — full system access</p>
        </div>
      </Card>

      {mustReset && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You are still using the default password. Please set a new password now to secure the
          system.
        </div>
      )}

      <form onSubmit={onSubmit}>
        <Card>
          <CardHeader title="Change Password" subtitle="Minimum 6 characters" />
          <div className="space-y-4 p-5">
            <Input
              label="Current Password"
              type="password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
            />
            <Input
              label="New Password"
              type="password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              autoComplete="new-password"
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <div className="flex justify-end border-t border-[#E5EAF0] px-5 py-4">
            <Button type="submit" variant="teal" loading={loading}>
              <KeyRound className="h-4 w-4" /> Update Password
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
