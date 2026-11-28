/**
 * Turning the text ML Kit reads off a gas meter / regulator into field values.
 * Pure functions (unit tested); the camera screen shows the result for the
 * supervisor to confirm or fix before anything is filled in.
 */

export type OcrElement = { text: string; height?: number };

const SERIAL_LABEL = /\b(s\s*\/?\s*n|sr\.?\s*no|serial|meter\s*no|m\.?\s*no|no\.?)\b[:.\s-]*/i;
// Things printed on meters that look like codes but are not the serial.
const NOT_SERIAL = /^(g\d+([.,]\d+)?|q(max|min|t)\S*|pmax\S*|m3\S*|\d{1,3}(mbar|bar|kpa)|ce\d*|is\d*|19\d\d|20\d\d|class\S*)$/i;

const clean = (value: string) =>
  value
    .replace(/\$/g, "S")
    .replace(/[^A-Za-z0-9-/]/g, "")
    .replace(/^[-/]+|[-/]+$/g, "");

/** Likely serial numbers, best first: labelled ones, then long codes with many digits. */
export function serialCandidates(text: string): string[] {
  const found: { value: string; score: number }[] = [];
  const add = (raw: string, bonus: number) => {
    const value = clean(raw).toUpperCase();
    if (value.length < 6 || value.length > 20) return;
    const digits = (value.match(/\d/g) ?? []).length;
    if (digits < 4 || NOT_SERIAL.test(value)) return;
    const existing = found.find((item) => item.value === value);
    const score = bonus + digits + Math.min(value.length, 14) / 2;
    if (existing) existing.score = Math.max(existing.score, score);
    else found.push({ value, score });
  };

  for (const line of text.split(/\n+/)) {
    const labelled = line.match(SERIAL_LABEL);
    if (labelled) {
      const after = line.slice((labelled.index ?? 0) + labelled[0].length).trim().split(/\s+/)[0] ?? "";
      add(after, 20);
    }
    for (const token of line.split(/[\s,;:]+/)) add(token, 0);
    // Serials are often printed in groups: "7 ELS25 3981 2099" -> one code.
    const groups = line.trim().split(/\s+/);
    if (groups.length >= 2 && groups.length <= 5 && groups.every((group) => /^[A-Za-z0-9$]+$/.test(group))) {
      const digitGroups = groups.filter((group) => /\d{3,}/.test(group)).length;
      if (digitGroups >= 2) add(groups.join(""), 8);
    }
  }
  return found.sort((a, b) => b.score - a.score).map((item) => item.value);
}

/**
 * The counter reading in whole m3: the biggest digit print on the face (the
 * counter wheels). Domestic gas meters show 5 black wheels (m3) followed by 3
 * red ones (litres); the red part is dropped, whether OCR reads the two as one
 * group ("43922037") or as two ("43922" + "037"). Falls back to the longest
 * 4-8 digit group in the text.
 */
/** Whole m3 from a run of counter digits: 7-8 digits = 5 black + red litres. */
function wholeCubicMetres(digits: string) {
  return digits.length >= 7 ? digits.slice(0, 5) : digits;
}

/**
 * The counter line: digits (OCR often splits / garbles the wheels: "4392 2/0 3")
 * right before the "m3" unit.
 */
function counterFromUnitLine(text: string): string | null {
  for (const line of text.split(/\n+/)) {
    // Rating / pulse lines also end in m3: "Qmax 6 m3/h", "V 2,0 dm3", "1 imp = 0,01 m3".
    if (/q\s*(max|min)|imp|dm\s*3|\/\s*h|=|[.,]\d{2}\s*m/i.test(line)) continue;
    const unit = line.search(/\bm\s*[3³]?\s*$|\bm[3³]\b/i);
    if (unit <= 0) continue;
    const digits = line.slice(0, unit).replace(/\D/g, "");
    if (digits.length >= 4 && digits.length <= 9) return wholeCubicMetres(digits);
  }
  return null;
}

export function readingCandidate(elements: OcrElement[], text: string): string | null {
  const fromUnit = counterFromUnitLine(text);
  if (fromUnit) return fromUnit;
  const groups = elements
    .map((element) => ({ value: element.text.replace(/[\s.,]/g, ""), height: element.height ?? 0 }))
    .filter((element) => /^\d{3,8}$/.test(element.value) && !/^(19|20)\d\d$/.test(element.value));
  if (groups.some((element) => element.height > 0)) {
    const tallest = Math.max(...groups.map((element) => element.height));
    // Counter digits: within 25% of the tallest print.
    const counter = groups.filter((element) => element.height >= tallest * 0.75);
    const whole = counter.find((element) => element.value.length >= 4 && element.value.length <= 6);
    if (whole) return whole.value;
    const joined = counter.find((element) => element.value.length >= 7);
    if (joined) return joined.value.slice(0, joined.value.length - 3);
    return counter[0]?.value ?? null;
  }
  const fromText = (text.match(/\b\d{4,8}\b/g) ?? []).filter((value) => !/^(19|20)\d\d$/.test(value));
  const best = fromText.sort((a, b) => b.length - a.length)[0];
  if (!best) return null;
  return best.length >= 7 ? best.slice(0, best.length - 3) : best;
}

/** Letters OCR confuses with digits right after the "G" of a meter size. */
const DIGIT_LOOKALIKE: Record<string, string> = { A: "4", O: "0", D: "0", S: "5", I: "1", L: "1", B: "8", Z: "2" };

/**
 * A meter type from the master list (e.g. "G4", "G1.6") found in the text,
 * compared without spaces / case, with "1,6" as "1.6", and with OCR look-alikes
 * fixed after the G ("BK-GAM" -> G4).
 */
export function matchMeterType(text: string, meterTypes: string[]): string | null {
  const squash = (value: string) => value.toLowerCase().replace(/,/g, ".").replace(/\s/g, "");
  const sizes = new Set<string>();
  for (const match of text.toUpperCase().matchAll(/G\s?([0-9AODSILBZ])(?:[.,]\s?([0-9AODSILBZ]))?/g)) {
    const fix = (char?: string) => (char ? (DIGIT_LOOKALIKE[char] ?? char) : "");
    sizes.add(`g${fix(match[1])}${match[2] ? `.${fix(match[2])}` : ""}`);
  }
  const haystack = squash(text);
  // Longest first, so "G1.6" isn't taken as "G1" (or "G6").
  const ordered = [...meterTypes].filter((type) => type.trim()).sort((a, b) => b.length - a.length);
  return ordered.find((type) => sizes.has(squash(type))) ?? ordered.find((type) => haystack.includes(squash(type))) ?? null;
}

/**
 * The serial inside a barcode / QR. A plain code is used as it is; a QR that
 * carries several fields ("SN: RG2391045; Make: ...", a URL with ?sn=...) gives
 * its labelled / most code-like part.
 */
export function serialFromCode(raw: string): string {
  const value = raw.trim();
  if (/^[A-Za-z0-9-/]{4,24}$/.test(value)) return value.toUpperCase();
  const param = value.match(/[?&](sn|serial|meter(no)?|id)=([^&#]+)/i);
  if (param) return decodeURIComponent(param[3]).trim().toUpperCase();
  return serialCandidates(value.replace(/[;|,]/g, "\n"))[0] ?? value;
}
