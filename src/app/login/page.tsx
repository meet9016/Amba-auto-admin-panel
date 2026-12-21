"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  FieldErrors,
  hasErrors,
  validateEmail,
  validateRequiredText,
} from "@/lib/validation";
import { Input } from "@/components/ui";

type LoginField = "email" | "password";

export default function AdminLoginPage() {
  const { login } = useAdminAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<LoginField>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nextErrors: FieldErrors<LoginField> = {
      email: validateEmail(email, "Admin email"),
      password: validateRequiredText(password, "Password", 6, 100),
    };
    setFieldErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setLoading(true);
    try {
      await login(email.trim(), password);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid admin credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-8 text-white shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold">AutoVault Admin Panel</h1>
            <p className="text-xs text-slate-400">
              Operations, Auctions &amp; Inventory Control
            </p>
          </div>
        </div>

        <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            label="Admin Email"
            variant="dark"
            required
            type="email"
            leftIcon={<Mail className="h-4 w-4 text-slate-500" />}
            value={email}
            error={fieldErrors.email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }}
            placeholder="admin@autovault.com"
            className="py-2.5"
          />

          <Input
            label="Password"
            variant="dark"
            required
            type={showPassword ? "text" : "password"}
            leftIcon={<Lock className="h-4 w-4 text-slate-500" />}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
                className="text-slate-400 transition hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            value={password}
            error={fieldErrors.password}
            onChange={(e) => {
              setPassword(e.target.value);
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }}
            placeholder="••••••••"
            className="py-2.5"
          />

          {error && (
            <div className="rounded-xl bg-rose-500/15 p-3 text-xs font-medium text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
          >
            {loading ? "Authenticating..." : "Sign In to Admin"}
          </button>
        </form>

        <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400">
          <div className="flex items-center justify-between">
            <span>Demo Admin:</span>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@autovault.com");
                setPassword("Admin@123");
                setFieldErrors({});
                setError(null);
              }}
              className="font-semibold text-blue-400 hover:underline"
            >
              Fill Credentials
            </button>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            admin@autovault.com / Admin@123
          </p>
        </div>
      </div>
    </div>
  );
}
