import Image from "next/image";

/**
 * Client's logo (gold on transparent, works on white and on emerald).
 * full = emblem + Arabic + English name; mark = round emblem only.
 */
export function Logo({
  variant = "full",
  height = 52,
}: {
  variant?: "full" | "mark";
  height?: number;
}) {
  if (variant === "mark") {
    return (
      <Image
        src="/logo-mark.png"
        alt="Dubai Emirate Gold"
        width={Math.round(height * (409 / 449))}
        height={height}
        priority
      />
    );
  }
  return (
    <Image
      src="/logo-full.png"
      alt="Dubai Emirate Gold"
      width={Math.round(height * (1258 / 449))}
      height={height}
      priority
    />
  );
}
