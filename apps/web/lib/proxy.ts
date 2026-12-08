import { NextResponse } from "next/server";
import { API_URL } from "./api";
import {
  cookieOptions,
  errorMessage,
  forwardHeaders,
  TOKEN_COOKIE,
} from "./server";

/**
 * Forwards a JSON request from the browser to the API.
 * If the API returns an accessToken, it is stored in an httpOnly cookie
 * (JavaScript in the page can never read it) and NOT sent back to the browser.
 */
export async function proxyJson(
  path: string,
  body: unknown,
  opts: { storeToken?: boolean } = {},
) {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...forwardHeaders() },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { error: "We could not reach the server. Try again." },
      { status: 503 },
    );
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const fallback =
      res.status === 429
        ? "Too many tries. Wait a few minutes and try again."
        : undefined;
    return NextResponse.json(
      { error: errorMessage(data, fallback) },
      { status: res.status },
    );
  }

  if (opts.storeToken && data?.accessToken) {
    const out = NextResponse.json({ ok: true, role: data.role });
    out.cookies.set(TOKEN_COOKIE, data.accessToken, cookieOptions);
    return out;
  }
  return NextResponse.json(data ?? { ok: true });
}
