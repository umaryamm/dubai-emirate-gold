import { cookies, headers } from "next/headers";
import { API_URL } from "./api";

export const TOKEN_COOKIE = "deg_token";

export interface Me {
  id: string;
  role: "CUSTOMER" | "INVESTOR" | "WORKER" | "ADMIN" | "STAFF";
  fullName: string;
  dateOfBirth: string;
  mobile: string;
  email: string | null;
  province: string;
  city: string;
  area: string;
  address: string;
  kycStatus: string;
  createdAt: string;
  workerProfile: {
    referralCode: string;
    status: "INACTIVE" | "ACTIVE" | "SUSPENDED";
    rank: "WORKER" | "HEAD" | "SUPER_MANAGER";
    experience: string | null;
    onWaitingList: boolean;
    activatedAt: string | null;
    _count: { teamMembers: number };
  } | null;
  investorWallet: { cashBalance: string; goldGrams: string } | null;
}

/** Headers that let the API rate-limit and log by the visitor's real IP. */
export function forwardHeaders(): Record<string, string> {
  const h = headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "";
  const out: Record<string, string> = {};
  if (process.env.INTERNAL_API_KEY)
    out["x-internal-key"] = process.env.INTERNAL_API_KEY;
  if (ip) out["x-forwarded-for"] = ip;
  const ua = h.get("user-agent");
  if (ua) out["user-agent"] = ua;
  return out;
}

export function getToken(): string | null {
  return cookies().get(TOKEN_COOKIE)?.value ?? null;
}

/** The logged-in user, or null. */
export async function getMe(): Promise<Me | null> {
  const token = getToken();
  if (!token) return null;
  try {
    const res = await fetch(`${API_URL}/users/me`, {
      headers: { Authorization: `Bearer ${token}`, ...forwardHeaders() },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as Me;
  } catch {
    return null;
  }
}

/** Turns a NestJS error body into one readable sentence. */
export function errorMessage(
  body: unknown,
  fallback = "Something went wrong. Try again.",
): string {
  const msg = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(msg)) return String(msg[0] ?? fallback);
  if (typeof msg === "string") return msg;
  return fallback;
}

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 7, // 7 days, same as the API token
};

/** Logged-in GET to the API from a server component. */
export async function apiAuthGet<T>(path: string): Promise<T | null> {
  const token = getToken();
  if (!token) return null;
  try {
    const res = await fetch(`${API_URL}${path}`, {
      headers: { Authorization: `Bearer ${token}`, ...forwardHeaders() },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
