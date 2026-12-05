const SYNODIC_MONTH = 29.53058867;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14, 0);

export interface LunarCalcResult {
  phaseIndex: number;
  phase: string;
  illumination: number;
}

const PHASE_NAMES = [
  "Luna nueva",
  "Creciente",
  "Cuarto creciente",
  "Gibosa creciente",
  "Luna llena",
  "Gibosa menguante",
  "Cuarto menguante",
  "Menguante",
];

export function calculateMoonPhase(date: Date): LunarCalcResult {
  const diffMs = date.getTime() - KNOWN_NEW_MOON;
  const diffDays = diffMs / 86400000;
  const age = ((diffDays % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;

  const phaseIndex = Math.floor((age / SYNODIC_MONTH) * 8) % 8;
  const illumination = Math.round((1 - Math.cos((2 * Math.PI * age) / SYNODIC_MONTH)) / 2 * 100);

  return {
    phaseIndex,
    phase: PHASE_NAMES[phaseIndex],
    illumination,
  };
}

const RAD = Math.PI / 180;
const OBLIQUITY = RAD * 23.4397;
const MOON_HORIZON = RAD * 0.133;

function moonAltitude(dateMs: number, lat: number, lon: number): number {
  const d = dateMs / 86400000 - 10957.5;
  const L = RAD * (218.316 + 13.176396 * d);
  const M = RAD * (134.963 + 13.064993 * d);
  const F = RAD * (93.272 + 13.229350 * d);

  const l = L + RAD * 6.289 * Math.sin(M);
  const b = RAD * 5.128 * Math.sin(F);

  const ra = Math.atan2(
    Math.sin(l) * Math.cos(OBLIQUITY) - Math.tan(b) * Math.sin(OBLIQUITY),
    Math.cos(l),
  );
  const dec = Math.asin(
    Math.sin(b) * Math.cos(OBLIQUITY) + Math.cos(b) * Math.sin(OBLIQUITY) * Math.sin(l),
  );

  const phi = RAD * lat;
  const H = RAD * (280.16 + 360.9856235 * d + lon) - ra;
  return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
}

export function calculateMoonTimes(
  date: Date,
  lat: number,
  lon: number,
): { moonrise?: string; moonset?: string } {
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0).getTime();
  const formatMs = (ms: number): string => {
    const d = new Date(ms);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };

  let moonrise: string | undefined;
  let moonset: string | undefined;
  let prev = moonAltitude(startOfDay, lat, lon) - MOON_HORIZON;

  for (let h = 1; h <= 24; h++) {
    const curr = moonAltitude(startOfDay + h * 3600000, lat, lon) - MOON_HORIZON;
    if (prev < 0 && curr >= 0 && !moonrise) {
      const frac = -prev / (curr - prev);
      moonrise = formatMs(startOfDay + (h - 1 + frac) * 3600000);
    } else if (prev > 0 && curr <= 0 && !moonset) {
      const frac = prev / (prev - curr);
      moonset = formatMs(startOfDay + (h - 1 + frac) * 3600000);
    }
    prev = curr;
  }

  return { moonrise, moonset };
}
