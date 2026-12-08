/** Plain GET form, so it works without JavaScript and from a QR link: /verify?code=... */
export function VerifyForm({ defaultValue = '' }: { defaultValue?: string }) {
  return (
    <form action="/verify" method="get" className="flex flex-wrap gap-2.5">
      <label htmlFor="verify-code" className="sr-only">
        Serial or certificate number
      </label>
      <input
        id="verify-code"
        name="code"
        required
        minLength={6}
        defaultValue={defaultValue}
        placeholder="DEG-B24-000123"
        className="input flex-1 basis-56"
      />
      <button type="submit" className="btn-gold">
        Verify
      </button>
    </form>
  );
}
