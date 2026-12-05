import type { City } from "../types/weather";

const KNOWN_COASTAL_CITIES = new Set([
  "barcelona", "valencia", "málaga", "malaga", "cádiz", "cadiz",
  "san sebastián", "san sebastian", "bilbao", "santander", "gijón", "gijon",
  "a coruña", "coruna", "vigo", "alicante", "cartagena",
  "palma de mallorca", "palma", "santa cruz de tenerife",
  "las palmas de gran canaria", "las palmas", "huelva", "almería", "almeria",
  "tarragona", "castellón", "castellon", "pontevedra", "lugo-costera",
  "ceuta", "melilla", "motril", "fuengirola", "marbella", "benidorm",
  "torrevieja", "elche", "hondarribia", "getxo", "castro-urdiales", "castro urdiales",
  "villaviciosa", "llanes", "ribadesella", "cudillero", "avilés", "aviles",
  "ferrol", "nazare", "cangas", "baiona", "nigran",
]);

const KNOWN_INLAND_CITIES = new Set([
  "madrid", "zaragoza", "valladolid", "burgos", "pamplona",
  "teruel", "cuenca", "guadalajara", "toledo", "ciudad real",
  "albacete", "jaén", "jaen", "granada", "córdoba", "cordoba",
  "badajoz", "cáceres", "caceres", "salamanca", "león", "leon",
  "palencia", "zamora", "ávila", "avila", "segovia", "soria",
]);

function normCityName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function isCoastalCity(city: City): boolean {
  if (city.isCoastal != null) return city.isCoastal;

  const nameNorm = normCityName(city.name);
  if (KNOWN_COASTAL_CITIES.has(nameNorm)) return true;
  if (KNOWN_INLAND_CITIES.has(nameNorm)) return false;

  const distToCoast = distanceToNearestCoast(city.lat, city.lon);
  return distToCoast < 25;
}

function distanceToNearestCoast(lat: number, lon: number): number {
  const coastlinePoints: [number, number][] = [
    // Cantábrico y País Vasco
    [43.36, -1.79], [43.32, -1.98], [43.35, -3.01], [43.46, -3.81],
    [43.42, -4.75], [43.54, -5.66], [43.55, -6.54], [43.54, -7.04],
    // Galicia
    [43.73, -7.87], [43.37, -8.40], [42.91, -9.26], [42.43, -8.64], [42.24, -8.72],
    // Portugal atlántico
    [41.15, -8.68], [40.20, -8.87], [38.71, -9.14], [37.02, -8.99], [37.02, -7.93],
    // Golfo de Cádiz y Estrecho
    [37.26, -6.95], [36.53, -6.29], [36.01, -5.60], [36.14, -5.45],
    // Costa del Sol, Almería, Murcia
    [36.51, -4.88], [36.72, -4.42], [36.75, -3.52], [36.84, -2.46],
    [37.00, -1.90], [37.60, -0.98], [37.82, -0.78],
    // Comunidad Valenciana y Cataluña (longitudes positivas al este de 0°)
    [38.35, -0.48], [38.54, -0.13], [38.84, 0.11], [39.47, -0.33],
    [39.98, 0.01], [40.47, 0.47], [41.12, 1.25], [41.38, 2.18],
    [41.72, 2.93], [42.26, 3.18],
    // Baleares
    [38.91, 1.43], [39.57, 2.65], [39.85, 3.13], [39.95, 4.10],
    // Canarias
    [28.96, -13.55], [28.50, -13.86], [28.12, -15.43], [27.76, -15.58],
    [28.47, -16.25], [28.05, -16.71], [28.68, -17.76], [28.09, -17.11], [27.81, -17.91],
    // Ceuta y Melilla
    [35.89, -5.32], [35.29, -2.94],
  ];

  let minDist = Infinity;
  for (const [clat, clon] of coastlinePoints) {
    const d = haversineKm(lat, lon, clat, clon);
    if (d < minDist) minDist = d;
  }
  return minDist;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}
