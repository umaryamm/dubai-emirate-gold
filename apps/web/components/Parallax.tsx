"use client";

import { ReactNode, useEffect, useRef } from "react";

/**
 * Moves its content at a different speed from the page while scrolling.
 * speed > 0 moves down (slower than the page), speed < 0 moves up (faster).
 * fade = true fades the content out as it scrolls past the top.
 */
export function Parallax({
  children,
  speed = 0.2,
  fade = false,
  scale = 0,
  className = "",
}: {
  children: ReactNode;
  speed?: number;
  fade?: boolean;
  scale?: number; // e.g. 0.1 grows by up to 10% while scrolling past
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const parent = el.parentElement ?? el;
      const rect = parent.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return; // off screen
      // 0 when the section's top is at the top of the screen, 1 when it has scrolled one screen up
      const progress = Math.min(1, Math.max(0, -rect.top / window.innerHeight));
      const y = -rect.top * speed;
      el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${(1 + progress * scale).toFixed(3)})`;
      if (fade) el.style.opacity = String(Math.max(0, 1 - progress * 1.4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [speed, fade, scale]);

  return (
    <div ref={ref} className={className} style={{ willChange: "transform" }}>
      {children}
    </div>
  );
}
