"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setLoading(false);
      setError(data.error ?? "Could not log you in.");
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-7 md:p-9">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-emerald">
          Welcome back
        </h1>
        <p className="mt-1 text-sm text-muted">
          Log in with your mobile number and password.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-[#FBE7E5] px-4 py-3 text-sm font-medium text-[#A3271B]"
        >
          {error}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="login-mobile" className="text-sm font-medium">
          Mobile number
        </label>
        <input
          id="login-mobile"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          className="input"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          placeholder="03XX XXXXXXX"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="login-password" className="text-sm font-medium">
            Password
          </label>
          <Link href="/forgot-password" className="text-xs font-semibold">
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <input
            id="login-password"
            type={showPw ? "text" : "password"}
            autoComplete="current-password"
            required
            className="input pr-16"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowPw((s) => !s)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-xs font-semibold text-emerald"
          >
            {showPw ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="btn-gold w-full py-3.5 disabled:opacity-60"
      >
        {loading ? "Logging in…" : "Log in"}
      </button>

      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href="/sign-up" className="font-semibold">
          Create an account
        </Link>
      </p>
    </form>
  );
}
