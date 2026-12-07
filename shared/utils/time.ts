/**
 * Índice de la hora actual en un array `hourly.time` de Open-Meteo (horas locales de la
 * ciudad, "YYYY-MM-DDTHH:mm"). No vale `new Date().getHours()`: el navegador puede estar
 * en otra zona (Canarias, extranjero) y el día del cambio de hora tiene 23 o 25 horas.
 */
export function currentHourIndex(times: string[], timeZone?: string, now: Date = new Date()): number {
  const prefix = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  })
    .format(now)
    .replace(" ", "T");
  const idx = times.findIndex((t) => t.startsWith(prefix));
  return idx >= 0 ? idx : 0;
}
