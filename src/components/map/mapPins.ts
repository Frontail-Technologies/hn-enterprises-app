/** Same glossy teardrop pins as the admin map: house (all customers), tick (done), clock (pending). */
export type PinKind = "customer" | "done" | "pending";

export const PIN_STYLE: Record<PinKind, { label: string; color: string }> = {
  customer: { label: "Customer", color: "#f97316" },
  done: { label: "Done", color: "#16a34a" },
  pending: { label: "Pending", color: "#94a3b8" },
};

function shade(hex: string, amount: number) {
  const value = parseInt(hex.slice(1), 16);
  const mix = (channel: number) => {
    const target = amount < 0 ? 0 : 255;
    return Math.round(channel + (target - channel) * Math.abs(amount));
  };
  const r = mix((value >> 16) & 255);
  const g = mix((value >> 8) & 255);
  const b = mix(value & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const GLYPHS: Record<PinKind, string> = {
  customer: `<path d="M5.5 11.5L12 6l6.5 5.5" fill="none"/><path d="M7.5 10v8h9v-8" fill="none"/><path d="M10.5 18v-4h3v4" fill="none"/>`,
  done: `<path d="M6.5 12.5l3.6 3.6 7.4-8" fill="none"/>`,
  pending: `<circle cx="12" cy="12" r="6" fill="none"/><path d="M12 8.6V12l2.4 1.6" fill="none"/>`,
};

export function pinSvg(kind: PinKind) {
  const base = PIN_STYLE[kind].color;
  const light = shade(base, 0.35);
  const dark = shade(base, -0.38);
  const id = `hnpin-${kind}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="46" viewBox="0 0 34 46"><defs><linearGradient id="${id}-b" x1="0.15" y1="0" x2="0.85" y2="1"><stop offset="0%" stop-color="${light}"/><stop offset="55%" stop-color="${base}"/><stop offset="100%" stop-color="${dark}"/></linearGradient><radialGradient id="${id}-s" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#0f172a" stop-opacity="0.38"/><stop offset="100%" stop-color="#0f172a" stop-opacity="0"/></radialGradient><linearGradient id="${id}-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff" stop-opacity="0.55"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><ellipse cx="17" cy="43.2" rx="7.5" ry="2.4" fill="url(#${id}-s)"/><path d="M17 42.5C17 42.5 3.5 27.6 3.5 17A13.5 13.5 0 0 1 30.5 17C30.5 27.6 17 42.5 17 42.5Z" fill="url(#${id}-b)" stroke="${dark}" stroke-width="1"/><path d="M7.2 12.8A11 11 0 0 1 26.8 12.8C24 9.4 20.7 8 17 8S10 9.4 7.2 12.8Z" fill="url(#${id}-g)"/><circle cx="17" cy="17" r="9.6" fill="#fff"/><g transform="translate(5 5)" stroke="${dark}" fill="${dark}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[kind]}</g></svg>`;
}
