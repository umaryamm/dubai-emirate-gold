/** Decorative QR with a moving scan line. Not a real code. */
const PATTERN = [
  "1111111010111111",
  "1000001001100001",
  "1011101011101101",
  "1011101000101101",
  "1011101011001101",
  "1000001010100001",
  "1111111010111111",
  "0000000011000000",
  "1101011100101011",
  "0110100101110100",
  "1011011010011011",
  "0000000010100110",
  "1111111001101011",
  "1000001011010100",
  "1011101000111011",
  "1111111010101101",
];

export function QrVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[300px]" aria-hidden="true">
      <div className="animate-float rounded-2xl border-2 border-gold/60 bg-white p-6 shadow-[0_30px_60px_-30px_rgba(4,42,30,0.6)]">
        <div
          className="relative grid gap-[3px]"
          style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}
        >
          {PATTERN.join("")
            .split("")
            .map((c, i) => (
              <span
                key={i}
                className={`aspect-square rounded-[2px] ${c === "1" ? "bg-emerald" : "bg-transparent"}`}
              />
            ))}
          <span className="scan-line absolute left-[-6%] right-[-6%] h-[3px] rounded-full bg-gold shadow-[0_0_18px_4px_rgba(201,162,63,0.7)]" />
        </div>
        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="font-semibold text-emerald">DEG-B24-000123</span>
          <span className="rounded-full bg-[#E3F1E8] px-2 py-0.5 font-semibold text-[#1E7A4C]">
            Verified
          </span>
        </div>
      </div>
      {/* corner brackets like a camera viewfinder */}
      <span className="absolute -left-3 -top-3 h-8 w-8 rounded-tl-lg border-l-4 border-t-4 border-gold" />
      <span className="absolute -right-3 -top-3 h-8 w-8 rounded-tr-lg border-r-4 border-t-4 border-gold" />
      <span className="absolute -bottom-3 -left-3 h-8 w-8 rounded-bl-lg border-b-4 border-l-4 border-gold" />
      <span className="absolute -bottom-3 -right-3 h-8 w-8 rounded-br-lg border-b-4 border-r-4 border-gold" />
    </div>
  );
}
