"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChangeEvent,
  FormEvent,
  ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";

type AccountType = "CUSTOMER" | "INVESTOR" | "WORKER";
interface City {
  id: string;
  name: string;
  province: string;
}

const PROVINCES = [
  "Punjab",
  "Sindh",
  "Khyber Pakhtunkhwa",
  "Balochistan",
  "Islamabad Capital Territory",
  "Gilgit-Baltistan",
  "Azad Jammu and Kashmir",
];

const TYPES: { id: AccountType; label: string; line: string }[] = [
  {
    id: "CUSTOMER",
    label: "Customer",
    line: "Buy gold and keep it in your name",
  },
  {
    id: "INVESTOR",
    label: "Investor",
    line: "Buy and sell gold online from 100 mg",
  },
  { id: "WORKER", label: "Worker", line: "Sell with your own referral code" },
];

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function SignUpForm({
  initialType,
  initialRef,
  cities,
}: {
  initialType: AccountType;
  initialRef: string;
  cities: City[];
}) {
  const router = useRouter();
  const [type, setType] = useState<AccountType>(initialType);
  const [form, setForm] = useState({
    fullName: "",
    dateOfBirth: "",
    mobile: "",
    otp: "",
    email: "",
    referralCode: initialRef,
    province: "",
    city: "",
    area: "",
    address: "",
    experience: "",
    password: "",
    confirm: "",
  });
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [otpState, setOtpState] = useState<{
    sending: boolean;
    cooldown: number;
    sent: boolean;
  }>({ sending: false, cooldown: 0, sent: false });
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set =
    (k: keyof typeof form) =>
    (
      e: ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  // Countdown before another code can be requested
  useEffect(() => {
    if (otpState.cooldown <= 0) return;
    const t = setTimeout(
      () => setOtpState((s) => ({ ...s, cooldown: s.cooldown - 1 })),
      1000,
    );
    return () => clearTimeout(t);
  }, [otpState.cooldown]);

  const workerCities = useMemo(
    () => cities.filter((c) => c.province === form.province),
    [cities, form.province],
  );
  const passwordsMatch =
    form.confirm.length === 0 || form.password === form.confirm;
  const maxDob = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 18);
    return d.toISOString().slice(0, 10);
  }, []);

  async function sendOtp() {
    setError(null);
    setInfo(null);
    if (!/^(\+?92|0)3\d{9}$/.test(form.mobile.replace(/[\s-]/g, ""))) {
      setError("Enter a Pakistani mobile number like 03XX XXXXXXX.");
      return;
    }
    setOtpState((s) => ({ ...s, sending: true }));
    const res = await fetch("/api/auth/otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: form.mobile, purpose: "REGISTER" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setOtpState((s) => ({ ...s, sending: false }));
      setError(data.error ?? "Could not send the code.");
      return;
    }
    setOtpState({ sending: false, cooldown: 60, sent: true });
    setInfo("We sent a 6-digit code to your mobile.");
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.password !== form.confirm)
      return setError("The two passwords do not match.");
    if (!acceptTerms)
      return setError("Accept the terms and conditions to continue.");

    setSubmitting(true);
    const { confirm: _confirm, ...rest } = form;
    const payload = {
      ...rest,
      accountType: type,
      email: rest.email || undefined,
      referralCode: rest.referralCode || undefined,
      experience: type === "WORKER" ? rest.experience || undefined : undefined,
      acceptTerms: true,
    };
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setSubmitting(false);
      setError(data.error ?? "Could not create your account.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    router.push(type === "WORKER" ? "/worker" : "/account?welcome=1");
    router.refresh();
  }

  const termsHref = type === "WORKER" ? "/terms/worker" : "/terms/customer";

  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-6 md:p-8" noValidate>
      <div>
        <h1 className="font-serif text-3xl font-semibold text-emerald">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-muted">
          Already have one?{" "}
          <Link href="/login" className="font-semibold">
            Log in
          </Link>
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label="Account type"
        className="grid gap-2 sm:grid-cols-3"
      >
        {TYPES.map((t) => (
          <button
            type="button"
            role="radio"
            aria-checked={type === t.id}
            key={t.id}
            onClick={() => setType(t.id)}
            className={`rounded-xl border-2 p-3 text-left transition-all ${
              type === t.id
                ? "border-gold bg-gold/10 shadow-[0_0_0_3px_rgba(201,162,63,0.15)]"
                : "border-sand hover:border-gold/60"
            }`}
          >
            <span className="block font-semibold">{t.label}</span>
            <span className="block text-xs text-muted">{t.line}</span>
          </button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-[#FBE7E5] px-4 py-3 text-sm font-medium text-[#A3271B]"
        >
          {error}
        </p>
      )}
      {info && !error && (
        <p className="rounded-lg bg-[#E3F1E8] px-4 py-3 text-sm font-medium text-[#1E7A4C]">
          {info}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="fullName" label="Full name">
          <input
            id="fullName"
            className="input"
            autoComplete="name"
            required
            value={form.fullName}
            onChange={set("fullName")}
            placeholder="Muhammad Ali"
          />
        </Field>
        <Field id="dob" label="Date of birth" hint="You must be 18 or older.">
          <input
            id="dob"
            type="date"
            className="input"
            required
            max={maxDob}
            value={form.dateOfBirth}
            onChange={set("dateOfBirth")}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <Field id="mobile" label="Mobile number">
          <input
            id="mobile"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className="input"
            required
            value={form.mobile}
            onChange={set("mobile")}
            placeholder="03XX XXXXXXX"
          />
        </Field>
        <button
          type="button"
          onClick={sendOtp}
          disabled={otpState.sending || otpState.cooldown > 0}
          className="btn-outline h-[50px] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {otpState.sending
            ? "Sending…"
            : otpState.cooldown > 0
              ? `Resend in ${otpState.cooldown}s`
              : otpState.sent
                ? "Resend code"
                : "Send code"}
        </button>
      </div>

      {otpState.sent && (
        <Field id="otp" label="6-digit code">
          <input
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className="input tracking-[0.5em]"
            required
            value={form.otp}
            onChange={set("otp")}
            placeholder="••••••"
          />
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="email" label="Email (optional)">
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="input"
            value={form.email}
            onChange={set("email")}
            placeholder="name@email.com"
          />
        </Field>
        <Field
          id="ref"
          label={
            type === "WORKER"
              ? "Referral code of your head"
              : "Referral code (optional)"
          }
        >
          <input
            id="ref"
            className="input uppercase"
            value={form.referralCode}
            onChange={set("referralCode")}
            placeholder="DEG-W-123456"
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="province" label="Province">
          <select
            id="province"
            className="input"
            required
            value={form.province}
            onChange={(e) =>
              setForm((f) => ({ ...f, province: e.target.value, city: "" }))
            }
          >
            <option value="">Select</option>
            {PROVINCES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </Field>
        <Field
          id="city"
          label="City"
          hint={
            type === "WORKER" && form.province && workerCities.length === 0
              ? "Worker registration is not open in this province yet."
              : undefined
          }
        >
          {type === "WORKER" ? (
            <select
              id="city"
              className="input"
              required
              value={form.city}
              onChange={set("city")}
              disabled={!form.province}
            >
              <option value="">Select</option>
              {workerCities.map((c) => (
                <option key={c.id}>{c.name}</option>
              ))}
            </select>
          ) : (
            <input
              id="city"
              className="input"
              required
              autoComplete="address-level2"
              value={form.city}
              onChange={set("city")}
              placeholder="Lahore"
            />
          )}
        </Field>
        <Field id="area" label="Area">
          <input
            id="area"
            className="input"
            required
            value={form.area}
            onChange={set("area")}
            placeholder="Gulberg"
          />
        </Field>
      </div>

      <Field id="address" label="Complete address">
        <input
          id="address"
          className="input"
          required
          autoComplete="street-address"
          value={form.address}
          onChange={set("address")}
          placeholder="House, street"
        />
      </Field>

      {type === "WORKER" && (
        <Field
          id="experience"
          label="Work experience"
          hint="Any sales or marketing experience, and for how long."
        >
          <textarea
            id="experience"
            rows={3}
            className="input"
            value={form.experience}
            onChange={set("experience")}
          />
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="password" label="Password" hint="At least 8 characters.">
          <div className="relative">
            <input
              id="password"
              type={showPw ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              className="input pr-16"
              required
              value={form.password}
              onChange={set("password")}
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-xs font-semibold text-emerald"
            >
              {showPw ? "Hide" : "Show"}
            </button>
          </div>
        </Field>
        <Field id="confirm" label="Confirm password">
          <input
            id="confirm"
            type={showPw ? "text" : "password"}
            autoComplete="new-password"
            className={`input ${passwordsMatch ? "" : "border-[#A3271B]"}`}
            required
            value={form.confirm}
            onChange={set("confirm")}
          />
          {!passwordsMatch && (
            <p className="text-xs text-[#A3271B]">Passwords do not match.</p>
          )}
        </Field>
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 accent-gold"
          checked={acceptTerms}
          onChange={(e) => setAcceptTerms(e.target.checked)}
        />
        <span>
          I agree to the{" "}
          <Link href={termsHref} target="_blank" className="font-semibold">
            {type === "WORKER" ? "Worker" : "Customer"} Terms and Conditions and
            Policy
          </Link>
        </span>
      </label>

      <button
        type="submit"
        disabled={submitting || !otpState.sent}
        className="btn-gold w-full py-3.5 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting
          ? "Creating your account…"
          : `Create ${TYPES.find((t) => t.id === type)!.label.toLowerCase()} account`}
      </button>
      {!otpState.sent && (
        <p className="text-center text-xs text-muted">
          Send the code to your mobile first.
        </p>
      )}
    </form>
  );
}
