import { NextResponse } from "next/server";
import { proxyJson } from "@/lib/proxy";
import { TOKEN_COOKIE } from "@/lib/server";

/** Handles /api/auth/login, /api/auth/register, /api/auth/otp and /api/auth/logout. */
export async function POST(
  req: Request,
  { params }: { params: { action: string } },
) {
  switch (params.action) {
    case "login":
      return proxyJson("/auth/login", await req.json().catch(() => ({})), {
        storeToken: true,
      });
    case "register":
      return proxyJson("/auth/register", await req.json().catch(() => ({})), {
        storeToken: true,
      });
    case "otp":
      return proxyJson("/auth/otp", await req.json().catch(() => ({})));
    case "logout": {
      const res = NextResponse.redirect(new URL("/", req.url), { status: 303 });
      res.cookies.set(TOKEN_COOKIE, "", { path: "/", maxAge: 0 });
      return res;
    }
    default:
      return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
