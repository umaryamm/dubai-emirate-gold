"use client";

import { useEffect, useRef, useState } from "react";

const STEPS = [
  {
    title: "Choose your gold",
    line: "Pick a bar, coin or piece of jewellery at the live rate.",
    icon: "M4 7h16l-1.5 11a2 2 0 01-2 1.7H7.5a2 2 0 01-2-1.7L4 7zM9 7V5a3 3 0 016 0v2",
  },
  {
    title: "Pay securely",
    line: "JazzCash, Easypaisa, bank transfer or card. Your price is locked while you pay.",
    icon: "M5 11V8a7 7 0 0114 0v3M4 11h16v10H4zM12 15v2",
  },
  {
    title: "Receive with a certificate",
    line: "Delivered to your door or collected from a sale point, with its own QR code.",
    icon: "M6 3h9l3 3v15H6zM9 12h6M9 16h4M15 3v3h3",
  },
  {
    title: "Verify or transfer anytime",
    line: "Scan to prove it is original. Selling it? Move it to the buyer’s name safely.",
    icon: "M12 3l8 4v5c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V7l8-4zM8.5 12l2.5 2.5 4.5-5",
  },
];

const STEP_DELAY = 450; // ms between steps lighting up, matched to the line drawing

export function HowItWorks() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(-1);

  // Start when the section is on screen
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // After the line has drawn, highlight each step in turn
  useEffect(() => {
    if (!visible) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(
      () => {
        setActive(0);
        timer = setInterval(
          () => setActive((a) => (a + 1) % STEPS.length),
          2600,
        );
      },
      STEP_DELAY * STEPS.length + 400,
    );
    return () => {
      clearTimeout(start);
      if (timer) clearInterval(timer);
    };
  }, [visible]);

  return (
    <div
      ref={ref}
      className={`hiw relative mt-12 ${visible ? "is-visible" : ""}`}
    >
      {/* desktop: horizontal line */}
      <div
        className="absolute left-[12.5%] right-[12.5%] top-8 hidden h-0.5 bg-sand md:block"
        aria-hidden="true"
      >
        <div className="hiw-line h-full bg-gold" />
      </div>
      {/* mobile: vertical line */}
      <div
        className="absolute bottom-8 left-8 top-8 w-0.5 bg-sand md:hidden"
        aria-hidden="true"
      >
        <div className="hiw-line-v h-full w-full bg-gold" />
      </div>

      <ol className="relative grid gap-10 md:grid-cols-4 md:gap-8">
        {STEPS.map((s, i) => {
          const isActive = active === i;
          return (
            <li
              key={s.title}
              className="flex gap-5 md:flex-col md:items-center md:text-center"
              onMouseEnter={() => setActive(i)}
            >
              <span className="relative shrink-0">
                {isActive && (
                  <span
                    className="absolute inset-0 animate-ping rounded-full bg-gold/40"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`hiw-dot relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-gold ${
                    isActive
                      ? "bg-gold text-night shadow-[0_0_30px_rgba(201,162,63,0.6)]"
                      : "bg-emerald text-gold-light"
                  }`}
                  style={{
                    transitionDelay:
                      visible && active === -1 ? `${i * STEP_DELAY}ms` : "0ms",
                  }}
                >
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d={s.icon} />
                  </svg>
                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-bold text-emerald shadow">
                    {i + 1}
                  </span>
                </span>
              </span>
              <div
                className="hiw-text pt-2 md:pt-4"
                style={{ transitionDelay: `${i * STEP_DELAY + 200}ms` }}
              >
                <h3
                  className={`text-lg font-semibold transition-colors ${isActive ? "text-emerald" : "text-ink"}`}
                >
                  {s.title}
                </h3>
                <p className="mt-1.5 text-sm text-muted">{s.line}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
