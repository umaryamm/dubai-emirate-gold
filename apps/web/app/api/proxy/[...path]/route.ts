import { NextResponse } from "next/server";
import { API_URL } from "@/lib/api";
import { errorMessage, forwardHeaders, getToken } from "@/lib/server";

/**
 * Lets pages in the browser call logged-in API endpoints.
 * The login token stays in the httpOnly cookie and is added here, on the server.
 * Only the paths below can be reached through this proxy.
 */
const ALLOWED = [
  /^orders(\/[\w-]+(\/(payment|cancel|pay-with-earnings))?)?$/,
  /^worker\/(dashboard|commissions|payouts|joining)$/,
  /^worker\/coins\/[\w-]+\/request$/,
  /^admin\/coin-requests(\/[\w-]+)?$/,
  /^admin\/coins\/[\w-]+\/release$/,
  /^admin\/cities(\/[\w-]+(\/(lock|unlock))?)?$/,
  /^admin\/settings\/workers$/,
  /^admin\/payouts(\/[\w-]+\/(approve|paid|reject))?$/,
  /^admin\/orders(\/[\w-]+\/status)?$/,
  /^admin\/payments(\/[\w-]+\/(confirm|reject))?$/,
  /^admin\/settings\/(charges|payments|workers)$/,
  /^sale-points$/,
];

async function forward(req: Request, path: string[]) {
  const target = path.join("/");
  if (!ALLOWED.some((r) => r.test(target))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const token = getToken();
  if (!token)
    return NextResponse.json({ error: "Log in to continue." }, { status: 401 });

  const search = new URL(req.url).search;
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  let res: Response;
  try {
    res = await fetch(`${API_URL}/${target}${search}`, {
      method: req.method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
        ...forwardHeaders(),
      },
      body: hasBody ? await req.text() : undefined,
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
  return NextResponse.json(data);
}

type Ctx = { params: { path: string[] } };
export const GET = (req: Request, { params }: Ctx) => forward(req, params.path);
export const POST = (req: Request, { params }: Ctx) =>
  forward(req, params.path);
export const PUT = (req: Request, { params }: Ctx) => forward(req, params.path);
