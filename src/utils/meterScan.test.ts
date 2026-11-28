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

  it("drops the red litre wheels (5 black + 3 red)", () => {
    expect(readingCandidate([{ text: "43922", height: 50 }, { text: "037", height: 48 }], "")).toBe("43922");
    expect(readingCandidate([{ text: "43922037", height: 50 }, { text: "002539812099", height: 10 }], "")).toBe("43922");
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

describe("Honeywell BK-G4M sample (text as ML Kit reads such a face)", () => {
  const text = [
    "Honeywell BK-G4M",
    "2020 DE-07-MI002-PTB001 7 ELS25 3981 2099",
    "Qmax 6 m3/h Klasse 1,5 Eigentum GB",
    "Qmin 0,04 m3/h",
    "V 2,0 dm3 NO-4701BM0443 DIN EN 1359:2007",
    "pmax 0,1bar",
    "M20 0102",
    "43922 037 m3",
    "S/N: 002539812099 1 imp = 0,01m3",
  ].join("\n");

  it("finds the labelled serial", () => {
    expect(serialCandidates(text)[0]).toBe("002539812099");
  });
  it("reads 43922 from the counter", () => {
    const elements = [
      { text: "43922", height: 46 },
      { text: "037", height: 46 },
      { text: "0102", height: 12 },
      { text: "2020", height: 10 },
    ];
    expect(readingCandidate(elements, text)).toBe("43922");
  });
  it("matches the G4 meter type", () => {
    expect(matchMeterType(text, ["G1.6", "G2.5", "G4", "G6"])).toBe("G4");
  });
});
