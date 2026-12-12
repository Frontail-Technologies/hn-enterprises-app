/**
 * A customer's fittings & accessories are a list of stock-master materials by name
 * (`fittingsAccessories.materials`, e.g. { '1/2" GI TEE': "2" }). Records made before carry one
 * fixed field per fitting; those read as the matching material (same table as the backend's
 * customer-fittings.ts).
 */

export const LEGACY_FITTING_NAMES: Record<string, string> = {
  clampHalfInch: '1/2" GI CLAMP',
  clampThreeQuarterInch: '3/4" GI CLAMP',
  clampOneInch: '1" GI CLAMP',
  clamp3InchToHalfInch: 'HEIGHT CLAMP 1/2"x3"',
  heightClampHalfBy4Inch: 'HEIGHT CLAMP 1/2"x4"',
  heightClampHalfBy6Inch: 'HEIGHT CLAMP 1/2"x6"',
  elbowHalfInch: '1/2" GI ELBOW',
  elbowThreeQuarterInch: '3/4" GI ELBOW',
  elbowOneInch: '1" GI ELBOW',
  mfElbowHalfInch: '1/2" M/F ELBOW',
  mfElbowThreeQuarterInch: '3/4" M/F ELBOW',
  socketHalfInch: '1/2" GI COUPLING',
  socketThreeQuarterInch: '3/4" GI COUPLING',
  socketOneInch: '1" GI COUPLING',
  teeHalfInch: '1/2" GI TEE',
  teeThreeQuarterInch: '3/4" GI TEE',
  teeOneInch: '1" GI TEE',
  unionHalfInch: '1/2" UNION',
  unionThreeQuarterInch: '3/4" UNION',
  unionOneInch: '1" UNION',
  plugHalfInch: '1/2" PLUG',
  plugThreeQuarterInch: '3/4" PLUG',
  plugOneInch: '1" PLUG',
  nipple2Inch: 'GI NIPPLE 1/2"x2"',
  nipple3Inch: 'GI NIPPLE 1/2"x3"',
  nipple4Inch: 'GI NIPPLE 1/2"x4"',
  nippleThreeQuarterBy2Inch: 'GI NIPPLE 3/4"x2"',
  nippleThreeQuarterBy3Inch: 'GI NIPPLE 3/4"x3"',
  // The MASTER SHEET's "3/4''-3''" column is the 3/4" x 3" nipple.
  threeQuarterInchTo3Inch: 'GI NIPPLE 3/4"x3"',
  nippleThreeQuarterBy4Inch: 'GI NIPPLE 3/4"x4"',
  nippleThreeQuarterBy6Inch: 'GI NIPPLE 3/4"x6"',
  nippleOneBy2Inch: 'GI NIPPLE 1"x2"',
  nippleOneBy3Inch: 'GI NIPPLE 1"x3"',
  nippleOneBy4Inch: 'GI NIPPLE 1"x4"',
  nippleOneBy5Inch: 'GI NIPPLE 1"x5"',
  nippleOneHalfBy2Inch: 'GI NIPPLE 1.5"x2"',
  reducerElbowThreeQuarterToHalfInch: '3/4" - 1/2" REDUCER ELBOW',
  reducerElbowOneToHalfInch: '1" - 1/2" REDUCER ELBOW',
  reducerTeeThreeQuarterToHalfInch: '3/4" - 1/2" REDUCER TEE',
  reducerTeeThreeQuarterToOneInch: '3/4" X 1" REDUCER TEE',
  redTeeOneByHalfInch: '1X1/2" GI RED TEE',
  redTeeOneByThreeQuarterInch: '1X3/4" GI RED TEE',
  reducerCouplerThreeQuarterToHalfInch: '3/4" - 1/2" REDUCER COUPLER',
  reducerSocketOneToThreeQuarterInch: '1" - 3/4" REDUCER SOCKET',
  reducerSocketOneToHalfInch: '1" - 1/2" REDUCER SOCKET',
  reducerSocketOneHalfToThreeQuarterInch: 'REDUCER SOCKET 1.5"-3/4"',
  meterAdapterSet: "METER ADAPTER G 1.6 (SET)",
  meterClamp: "METER CLAMP",
  gutkaHalfInch: 'GUTKA 1/2"',
  gutkaThreeQuarterInch: 'GUTKA 3/4"',
  gutkaOneInch: 'GUTKA 1"',
  regulatorBushing: "REGULATOR BRASS BUSHING G 1.6",
  regulatorAdaptor: "REGULATOR ADAPTOR 2.5 G",
  rccGuard: "RCC GUARD",
};

// Old apps wrote checkbox values into some quantities: false / "false" is none, true / "true" is one.
const text = (value: unknown) => {
  if (value === null || value === undefined || value === false || String(value).trim() === "false") return "";
  if (value === true || String(value).trim() === "true") return "1";
  return String(value).trim();
};
const round = (value: number) => String(Math.round(value * 1000) / 1000);
export const materialKey = (name: string) => name.replace(/\s+/g, "").toLowerCase();

/** The materials list (name -> qty) of a raw section: its own list, else read from the old fields. */
export function fittingMaterials(section: Record<string, unknown> | null | undefined): Record<string, string> {
  const own = section?.materials;
  if (own && typeof own === "object" && !Array.isArray(own)) {
    return Object.fromEntries(
      Object.entries(own as Record<string, unknown>)
        .map(([name, qty]) => [name, text(qty)] as const)
        .filter(([name, qty]) => name.trim() && qty),
    );
  }
  const out: Record<string, string> = {};
  for (const [key, name] of Object.entries(LEGACY_FITTING_NAMES)) {
    const qty = text(section?.[key]);
    // Blank and 0 are no fitting (older apps filled some fields with "0").
    if (!qty || Number(qty) === 0) continue;
    // Two old fields for one material (3/4" x 3" nipple) are the same count written twice: the larger.
    out[name] = out[name] && Number.isFinite(Number(qty)) && Number.isFinite(Number(out[name])) ? round(Math.max(Number(out[name]), Number(qty))) : out[name] || qty;
  }
  return out;
}

/** Qty of one material (by name, case and spacing ignored), "" when none. */
export function materialQty(materials: Record<string, string>, name: string) {
  const key = materialKey(name);
  return Object.entries(materials).find(([material]) => materialKey(material) === key)?.[1] ?? "";
}

/** Stock materials that are fittings: not GI pipe (GI measurements) nor valves / regulators / warning plate (their own section). */
export function isFittingMaterial(name: string) {
  const upper = name.toUpperCase();
  if (/GI PIPE/.test(upper)) return false;
  if (/BALL VALVE|GAS TAP|ISOLATION VALVE|APPLIANCE VALVE|WARNING PLATE/.test(upper)) return false;
  if (/REGULATOR/.test(upper) && !/BUSHING|ADAPTOR|ADAPTER/.test(upper)) return false;
  if (upper === "METER") return false;
  return true;
}

/**
 * MDPE fittings (main to TF) are a list of stock materials too (`mdpeFittings.materials`); the old
 * fixed fields read as these names (same table as the backend).
 */
export const LEGACY_MDPE_NAMES: Record<string, string> = {
  saddle90To32Mm: "SADDLE 90X32 MM",
  saddle90Mm: "SADDLE 90 MM",
  saddle63To32Mm: "SADDLE 63X32 MM",
  saddle32To20Mm: "SADDLE 32X20 MM",
  tee90Mm: "TEE 90 MM",
  tee32Mm: "TEE 32 MM",
  tee20Mm: "TEE 20 MM",
  reducerCoupler90To63Mm: "REDUCER COUPLER 90X63 MM",
  reducerCoupler63To32Mm: "REDUCER COUPLER 63X32 MM",
  reducerCoupler32To20Mm: "REDUCER COUPLER 32X20 MM",
  coupler90Mm: "COUPLER 90 MM",
  coupler32Mm: "COUPLER 32 MM",
  coupler20Mm: "COUPLER 20 MM",
  endCap90Mm: "END CAP 90 MM",
};

/** The MDPE materials list of a raw section: its own list, else read from the old fields. */
export function mdpeMaterials(section: Record<string, unknown> | null | undefined): Record<string, string> {
  const own = section?.materials;
  if (own && typeof own === "object" && !Array.isArray(own)) return fittingMaterials(section);
  const out: Record<string, string> = {};
  for (const [key, name] of Object.entries(LEGACY_MDPE_NAMES)) {
    const qty = text(section?.[key]);
    if (qty && Number(qty) !== 0) out[name] = qty;
  }
  return out;
}

/** An MDPE fitting's kind + sizes ("MDPE SADDLE 63MM X 32MM" -> "saddle:63x32"); null: not one. */
export function mdpeSignature(name: string) {
  const upper = name.toUpperCase();
  const kind = /SADDLE/.test(upper)
    ? "saddle"
    : /END\s*CAP/.test(upper)
      ? "endcap"
      : /REDUC/.test(upper) && /COUPL|SOCKET/.test(upper)
        ? "reducer"
        : /TEE/.test(upper)
          ? "tee"
          : /ELBOW|BEND/.test(upper)
            ? "elbow"
            : /COUPL|SOCKET/.test(upper)
              ? "coupler"
              : /VALVE/.test(upper)
                ? "valve"
                : null;
  if (!kind) return null;
  const bare = upper.replace(/\b(?:PE|SDR|PN)\s*-?\s*\d+(?:\.\d+)?/g, " ");
  const sizes = [...new Set((bare.match(/\d+(?:\.\d+)?/g) ?? []).map(Number))].sort((a, b) => b - a);
  if (!sizes.length) return null;
  return `${kind === "coupler" && sizes.length > 1 ? "reducer" : kind}:${sizes.join("x")}`;
}

/** A stock material that is an MDPE fitting (category "MDPE ...", or sized in mm). MDPE pipe is measured on its own. */
export function isMdpeMaterial(item: { name: string; category?: string | null }) {
  const upper = item.name.toUpperCase();
  if (/PIPE|WARNING PLATE/.test(upper)) return false;
  if (/MDPE/i.test(item.category ?? "") || /MDPE|SADDLE|END\s*CAP/.test(upper)) return true;
  return /\d\s*MM\b/.test(upper) && !!mdpeSignature(upper);
}
