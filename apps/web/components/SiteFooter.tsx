import Link from "next/link";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="bg-emerald text-sm text-emerald-soft">
      <div className="container-site grid gap-7 py-11 text-center md:grid-cols-3">
        <div>
          <div className="flex justify-center">
            <Logo height={64} />
          </div>
          <p className="mt-2">[CITY], Pakistan</p>
        </div>
        <div>
          <div className="mb-2 font-serif text-lg text-gold-light">Contact</div>
          <p>Email: [EMAIL] · Phone: [PHONE]</p>
          <p className="mt-1">[HEAD OFFICE ADDRESS]</p>
        </div>
        <div>
          <div className="mb-2 font-serif text-lg text-gold-light">
            Policies
          </div>
          <p className="flex flex-wrap justify-center gap-x-3">
            <Link
              href="/terms/customer"
              className="text-emerald-soft hover:text-white"
            >
              Customer terms
            </Link>
            <Link
              href="/terms/worker"
              className="text-emerald-soft hover:text-white"
            >
              Worker terms
            </Link>
            <Link
              href="/privacy"
              className="text-emerald-soft hover:text-white"
            >
              Privacy
            </Link>
            <Link
              href="/refunds"
              className="text-emerald-soft hover:text-white"
            >
              Refunds
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
