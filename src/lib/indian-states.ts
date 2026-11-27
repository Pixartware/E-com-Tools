export interface IndianStateInfo {
  code: string;
  name: string;
  capital: string;
  ewayIntraThreshold: number; // ₹ threshold for intra-state E-way bill
  coords: [number, number]; // [lat, lng] of capital/hub for road distance estimation
  zone: "North" | "West" | "South" | "East" | "Central" | "NorthEast";
}

export const INDIAN_STATES: IndianStateInfo[] = [
  { code: "01", name: "Jammu & Kashmir", capital: "Srinagar", ewayIntraThreshold: 50000, coords: [34.0837, 74.7973], zone: "North" },
  { code: "02", name: "Himachal Pradesh", capital: "Shimla", ewayIntraThreshold: 50000, coords: [31.1048, 77.1734], zone: "North" },
  { code: "03", name: "Punjab", capital: "Chandigarh", ewayIntraThreshold: 100000, coords: [30.7333, 76.7794], zone: "North" },
  { code: "04", name: "Chandigarh", capital: "Chandigarh", ewayIntraThreshold: 50000, coords: [30.7333, 76.7794], zone: "North" },
  { code: "05", name: "Uttarakhand", capital: "Dehradun", ewayIntraThreshold: 50000, coords: [30.3165, 78.0322], zone: "North" },
  { code: "06", name: "Haryana", capital: "Chandigarh", ewayIntraThreshold: 50000, coords: [30.7333, 76.7794], zone: "North" },
  { code: "07", name: "Delhi", capital: "New Delhi", ewayIntraThreshold: 100000, coords: [28.6139, 77.209], zone: "North" },
  { code: "08", name: "Rajasthan", capital: "Jaipur", ewayIntraThreshold: 100000, coords: [26.9124, 75.7873], zone: "North" },
  { code: "09", name: "Uttar Pradesh", capital: "Lucknow", ewayIntraThreshold: 50000, coords: [26.8467, 80.9462], zone: "North" },
  { code: "10", name: "Bihar", capital: "Patna", ewayIntraThreshold: 100000, coords: [25.5941, 85.1376], zone: "East" },
  { code: "11", name: "Sikkim", capital: "Gangtok", ewayIntraThreshold: 50000, coords: [27.3389, 88.6065], zone: "NorthEast" },
  { code: "12", name: "Arunachal Pradesh", capital: "Itanagar", ewayIntraThreshold: 50000, coords: [27.0844, 93.6053], zone: "NorthEast" },
  { code: "13", name: "Nagaland", capital: "Kohima", ewayIntraThreshold: 50000, coords: [25.6751, 94.1086], zone: "NorthEast" },
  { code: "14", name: "Manipur", capital: "Imphal", ewayIntraThreshold: 50000, coords: [24.817, 93.9368], zone: "NorthEast" },
  { code: "15", name: "Mizoram", capital: "Aizawl", ewayIntraThreshold: 50000, coords: [23.7271, 92.7176], zone: "NorthEast" },
  { code: "16", name: "Tripura", capital: "Agartala", ewayIntraThreshold: 50000, coords: [23.8315, 91.2868], zone: "NorthEast" },
  { code: "17", name: "Meghalaya", capital: "Shillong", ewayIntraThreshold: 50000, coords: [25.5788, 91.8933], zone: "NorthEast" },
  { code: "18", name: "Assam", capital: "Dispur", ewayIntraThreshold: 50000, coords: [26.1433, 91.7898], zone: "NorthEast" },
  { code: "19", name: "West Bengal", capital: "Kolkata", ewayIntraThreshold: 50000, coords: [22.5726, 88.3639], zone: "East" },
  { code: "20", name: "Jharkhand", capital: "Ranchi", ewayIntraThreshold: 100000, coords: [23.3441, 85.3096], zone: "East" },
  { code: "21", name: "Odisha", capital: "Bhubaneswar", ewayIntraThreshold: 50000, coords: [20.2961, 85.8245], zone: "East" },
  { code: "22", name: "Chhattisgarh", capital: "Raipur", ewayIntraThreshold: 50000, coords: [21.2514, 81.6296], zone: "Central" },
  { code: "23", name: "Madhya Pradesh", capital: "Bhopal", ewayIntraThreshold: 100000, coords: [23.2599, 77.4126], zone: "Central" },
  { code: "24", name: "Gujarat", capital: "Gandhinagar", ewayIntraThreshold: 50000, coords: [23.2156, 72.6369], zone: "West" },
  { code: "26", name: "Dadra & Nagar Haveli and Daman & Diu", capital: "Daman", ewayIntraThreshold: 50000, coords: [20.3974, 72.8328], zone: "West" },
  { code: "27", name: "Maharashtra", capital: "Mumbai", ewayIntraThreshold: 100000, coords: [19.076, 72.8777], zone: "West" },
  { code: "29", name: "Karnataka", capital: "Bengaluru", ewayIntraThreshold: 50000, coords: [12.9716, 77.5946], zone: "South" },
  { code: "30", name: "Goa", capital: "Panaji", ewayIntraThreshold: 50000, coords: [15.4909, 73.8278], zone: "West" },
  { code: "31", name: "Lakshadweep", capital: "Kavaratti", ewayIntraThreshold: 50000, coords: [10.5593, 72.6358], zone: "South" },
  { code: "32", name: "Kerala", capital: "Thiruvananthapuram", ewayIntraThreshold: 50000, coords: [8.5241, 76.9366], zone: "South" },
  { code: "33", name: "Tamil Nadu", capital: "Chennai", ewayIntraThreshold: 100000, coords: [13.0827, 80.2707], zone: "South" },
  { code: "34", name: "Puducherry", capital: "Puducherry", ewayIntraThreshold: 50000, coords: [11.9416, 79.8083], zone: "South" },
  { code: "35", name: "Andaman & Nicobar Islands", capital: "Port Blair", ewayIntraThreshold: 50000, coords: [11.6234, 92.7265], zone: "South" },
  { code: "36", name: "Telangana", capital: "Hyderabad", ewayIntraThreshold: 50000, coords: [17.385, 78.4867], zone: "South" },
  { code: "37", name: "Andhra Pradesh", capital: "Amaravati", ewayIntraThreshold: 50000, coords: [16.5062, 80.648], zone: "South" },
  { code: "38", name: "Ladakh", capital: "Leh", ewayIntraThreshold: 50000, coords: [34.1526, 77.5771], zone: "North" },
];

export function getStateByCode(code: string): IndianStateInfo | undefined {
  return INDIAN_STATES.find((s) => s.code === code.padStart(2, "0"));
}

export function getStateByName(name: string): IndianStateInfo | undefined {
  const normalized = name.trim().toLowerCase();
  return INDIAN_STATES.find(
    (s) =>
      s.name.toLowerCase() === normalized ||
      s.name.toLowerCase().includes(normalized)
  );
}

/** Estimate road distance in km between two Indian state capitals (~1.22× Haversine) */
export function estimateRoadDistanceKm(fromCode: string, toCode: string): number {
  if (fromCode === toCode) return 45;
  const from = getStateByCode(fromCode);
  const to = getStateByCode(toCode);
  if (!from || !to) return 500;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(to.coords[0] - from.coords[0]);
  const dLon = toRad(to.coords[1] - from.coords[1]);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.coords[0])) *
      Math.cos(toRad(to.coords[0])) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const roadKm = Math.round(R * c * 1.22);
  return Math.max(25, roadKm);
}

const GSTIN_CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function computeGstinChecksum(first14: string): string {
  const input = first14.toUpperCase();
  let factor = 2;
  let sum = 0;
  const n = GSTIN_CHARSET.length; // 36
  for (let i = input.length - 1; i >= 0; i--) {
    const codePoint = GSTIN_CHARSET.indexOf(input[i]);
    if (codePoint === -1) return "";
    let addend = factor * codePoint;
    factor = factor === 2 ? 1 : 2;
    addend = Math.floor(addend / n) + (addend % n);
    sum += addend;
  }
  const remainder = sum % n;
  const checkCodePoint = (n - remainder) % n;
  return GSTIN_CHARSET[checkCodePoint];
}

export interface GstinDecodeResult {
  validFormat: boolean;
  checksumValid: boolean;
  expectedChecksum: string;
  gstin: string;
  stateCode: string;
  stateName: string;
  pan: string;
  entityTypeCode: string;
  entityTypeLabel: string;
  registrationNumber: string;
  error?: string;
}

const PAN_ENTITY_MAP: Record<string, string> = {
  P: "Individual / Sole Proprietorship",
  C: "Private / Public Limited Company",
  H: "Hindu Undivided Family (HUF)",
  F: "Partnership Firm / LLP",
  A: "Association of Persons (AOP)",
  T: "Trust",
  B: "Body of Individuals (BOI)",
  L: "Local Authority",
  J: "Artificial Juridical Person",
  G: "Government Entity",
};

export function decodeAndValidateGstin(raw: string): GstinDecodeResult {
  const gstin = raw.trim().toUpperCase().replace(/\s+/g, "");
  const regex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  if (gstin.length !== 15) {
    return {
      validFormat: false,
      checksumValid: false,
      expectedChecksum: "",
      gstin,
      stateCode: "",
      stateName: "",
      pan: "",
      entityTypeCode: "",
      entityTypeLabel: "",
      registrationNumber: "",
      error: `GSTIN must be 15 characters (got ${gstin.length}).`,
    };
  }
  if (!regex.test(gstin)) {
    return {
      validFormat: false,
      checksumValid: false,
      expectedChecksum: "",
      gstin,
      stateCode: "",
      stateName: "",
      pan: "",
      entityTypeCode: "",
      entityTypeLabel: "",
      registrationNumber: "",
      error: "Invalid GSTIN structure. Expected: 2-digit State + 10-char PAN + Entity No + Z + Checksum.",
    };
  }
  const stateCode = gstin.slice(0, 2);
  const stateInfo = getStateByCode(stateCode);
  const pan = gstin.slice(2, 12);
  const entityTypeCode = pan[3];
  const entityTypeLabel = PAN_ENTITY_MAP[entityTypeCode] || "Other Registered Entity";
  const registrationNumber = gstin[12];
  const expectedChecksum = computeGstinChecksum(gstin.slice(0, 14));
  const checksumValid = expectedChecksum === gstin[14];

  return {
    validFormat: true,
    checksumValid,
    expectedChecksum,
    gstin,
    stateCode,
    stateName: stateInfo ? stateInfo.name : `Unknown State Code (${stateCode})`,
    pan,
    entityTypeCode,
    entityTypeLabel,
    registrationNumber,
    error: !stateInfo
      ? `State code ${stateCode} is not a recognized GST state/UT code.`
      : !checksumValid
        ? `Checksum mismatch at 15th character: expected '${expectedChecksum}', got '${gstin[14]}'.`
        : undefined,
  };
}
