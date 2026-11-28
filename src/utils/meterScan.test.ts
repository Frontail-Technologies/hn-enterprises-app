import { matchMeterType, readingCandidate, serialCandidates, serialFromCode } from "./meterScan";

describe("serialCandidates", () => {
  it("prefers a labelled serial and skips type / rating codes", () => {
    const text = "RECHEM G1.6\nQmax 2.5 m3/h\nSr. No: RG2391045\nPmax 0.5 bar\n2024";
    expect(serialCandidates(text)[0]).toBe("RG2391045");
    expect(serialCandidates(text)).not.toContain("G16");
  });

  it("finds an unlabelled long code with many digits", () => {
    expect(serialCandidates("GAS METER\n 23110458721 \nMADE IN INDIA")[0]).toBe("23110458721");
  });

  it("returns nothing for text without codes", () => {
    expect(serialCandidates("GAS METER\nMADE IN INDIA")).toEqual([]);
  });
});

describe("readingCandidate", () => {
  it("takes the biggest digit group (counter) over smaller print", () => {
    const elements = [
      { text: "00123", height: 60 },
      { text: "23110458", height: 14 },
      { text: "2024", height: 14 },
    ];
    expect(readingCandidate(elements, "")).toBe("00123");
  });

  it("falls back to the longest 4-8 digit group in the text", () => {
    expect(readingCandidate([], "Reading 004521 m3\nYear 2024")).toBe("004521");
  });
});

describe("matchMeterType", () => {
  it("matches a master meter type ignoring spaces and comma decimals", () => {
    expect(matchMeterType("RECHEM G 1,6 Qmax", ["G1.6", "G2.5"])).toBe("G1.6");
    expect(matchMeterType("no type here", ["G1.6"])).toBeNull();
  });
});

describe("serialFromCode", () => {
  it("keeps a plain barcode as it is", () => {
    expect(serialFromCode("rg2391045")).toBe("RG2391045");
  });
  it("picks the serial out of a QR with several fields", () => {
    expect(serialFromCode("Make: RECHEM; Model: G1.6; SN: RG2391045; Year: 2024")).toBe("RG2391045");
  });
  it("reads a serial from a QR link", () => {
    expect(serialFromCode("https://meters.example.com/m?sn=23110458721&x=1")).toBe("23110458721");
  });
});
