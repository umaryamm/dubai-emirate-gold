import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { Logo } from "@/components/Logo";
import { getMe } from "@/lib/server";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string };
}) {
  // Only allow redirects inside this site
  const next =
    searchParams.next?.startsWith("/") && !searchParams.next.startsWith("//")
      ? searchParams.next
      : "/account";
  if (await getMe()) redirect(next);

  return (
    <section className="container-site grid min-h-[70vh] items-center gap-10 py-12 lg:grid-cols-2">
      <div className="hidden flex-col items-center justify-center rounded-2xl bg-emerald p-10 text-center lg:flex">
        <div className="animate-float">
          <Logo variant="mark" height={180} />
        </div>
        <p className="mt-6 font-serif text-2xl text-gold-light">
          Original gold. Verified ownership.
        </p>
        <p className="mt-2 max-w-sm text-sm text-emerald-soft">
          See your gold, your certificates and your earnings in one place.
        </p>
      </div>
      <div className="mx-auto w-full max-w-md">
        <LoginForm next={next} />
      </div>
    </section>
  );
}
