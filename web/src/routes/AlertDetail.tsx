import { useNavigate, useParams } from "react-router";
import { MapPin, ArrowLeft } from "lucide-react";
import { useCities } from "@/hooks/useCities";
import { useWeather } from "@/hooks/useWeather";
import { useMergedAlerts } from "@/hooks/useAlerts";
import { useMutedAlertsStore } from "@/stores/cityStore";
import { DynamicBackground } from "@/components/theme";
import { useTheme } from "@/hooks/useTheme";
import { alertBackground, alertColors, alertSeverityLabel } from "@shared/constants/theme";

export default function AlertDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { activeCity } = useCities();
  const { isDark } = useTheme();
  const { data: weather } = useWeather(activeCity.lat, activeCity.lon, activeCity.name);
  const alerts = useMergedAlerts(weather, activeCity);
  const mutedIds = useMutedAlertsStore((s) => s.mutedIds);
  const toggleMute = useMutedAlertsStore((s) => s.toggleMute);

  const alert = alerts.find((a) => a.id === id);

  if (!alert) {
    return (
      <DynamicBackground isDark={isDark}>
        <div className="flex min-h-0 flex-1 flex-col px-4 pt-4">
          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-lg">
              <button onClick={() => navigate(-1)} style={backStyle}>
                <ArrowLeft size={20} /> {activeCity.name}
              </button>
              <p className="ds-muted">Alerta no encontrada.</p>
            </div>
          </div>
        </div>
      </DynamicBackground>
    );
  }

  const muted = mutedIds.includes(alert.id);

  const color = alertColors[alert.severity];
  const sev = alertSeverityLabel[alert.severity];

  return (
    <DynamicBackground isDark={isDark}>
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto">
          <header style={{ background: alertBackground[alert.severity], width: "100%", padding: "20px 16px" }}>
            <div className="mx-auto flex max-w-lg flex-col" style={{ gap: 10 }}>
              <button onClick={() => navigate(-1)} style={{ ...backStyle, color: "#12222B" }}>
                <ArrowLeft size={20} /> {activeCity.name}
              </button>
              <span style={{ fontSize: 14, fontWeight: 600, color: "#12222B" }}>
                {levelLabel(alert.source, sev)} · {riskLabel(alert.severity)}
              </span>
              <h1 className="ds-display" style={{ margin: 0, fontSize: 36, lineHeight: 1.05, fontWeight: 700, color: "#12222B" }}>
                {alert.title}
              </h1>
            </div>
          </header>

          <main className="mx-auto max-w-lg" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 16, flexGrow: 1 }}>
              <section className="ds-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                  <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{timeRange(alert.startTime, alert.endTime)}</h2>
                  <span className="ds-label" style={{ fontSize: 13 }}>{startsIn(alert.startTime)}</span>
                </div>
                <div style={{ position: "relative", height: 10, borderRadius: 5, background: "var(--surface)" }}>
                  <div style={{ position: "absolute", left: `${leftPct(alert.startTime)}%`, width: `${Math.max(widthPct(alert.startTime, alert.endTime), 2)}%`, top: 0, bottom: 0, borderRadius: 5, background: color }} />
                  <div style={{ position: "absolute", left: `${nowPct()}%`, top: -4, width: 3, height: 18, borderRadius: 2, background: "var(--ink)" }} />
                </div>
                <div style={{ position: "relative", height: 16, fontSize: 12, color: "var(--muted)" }}>
                  {[0, 6, 12, 18, 24].map((h) => (
                    <span key={h} style={{ position: "absolute", left: `${(h / 24) * 100}%`, transform: h === 0 ? undefined : h === 24 ? "translateX(-100%)" : "translateX(-50%)" }}>
                      {String(h).padStart(2, "0")}
                    </span>
                  ))}
                </div>
                <span className="ds-label" style={{ fontSize: 12 }}>La raya marca la hora actual, {nowClock()}.</span>
              </section>

              <section className="ds-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Zona del aviso</h2>
                  <span className="ds-label" style={{ fontSize: 13 }}>{activeCity.name} está dentro</span>
                </div>
                <ZoneMap
                  polygons={alert.polygons}
                  point={alert.point}
                  color={color}
                  cityName={activeCity.name}
                />
                <span className="ds-label" style={{ fontSize: 12 }}>
                  {alert.source === "local"
                    ? `Aviso calculado con los datos de Open-Meteo para ${activeCity.name}.`
                    : alert.polygons && alert.polygons.length > 0
                      ? "Contorno de la zona según AEMET."
                      : `Zona AEMET: ${alert.zone ?? "consultar avisos"}.`}
                </span>
              </section>

              <section className="ds-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Qué se espera</h2>
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.4 }}>{alert.detail ?? alert.description}</p>
                {alert.type === "rain" && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6, fontSize: 12 }}>
                    <Threshold
                      bg={alert.severity === "yellow" ? alertColors.yellow : "#FFF4B8"}
                      label={alert.severity === "yellow" ? "Amarillo, este aviso" : "Amarillo"}
                      value="15 mm/h"
                    />
                    <Threshold
                      bg={alert.severity === "orange" ? alertColors.orange : "#FFE2B8"}
                      label={alert.severity === "orange" ? "Naranja, este aviso" : "Naranja"}
                      value="30 mm/h"
                    />
                    <Threshold
                      bg={alert.severity === "red" ? alertColors.red : "#FFD9D6"}
                      label={alert.severity === "red" ? "Rojo, este aviso" : "Rojo"}
                      value="60 mm/h"
                    />
                  </div>
                )}
              </section>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginTop: "auto" }}>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span className="ds-label" style={{ fontSize: 12, lineHeight: 1.35 }}>
                    {alert.source === "local" ? "Fuente: Open-Meteo. Calculado con la previsión actual." : "Fuente: AEMET. Emitido hoy."}
                  </span>
                  <a href="https://www.aemet.es/es/eltiempo/prediccion/avisos" target="_blank" rel="noreferrer" className="ds-accent" style={{ minHeight: 44, display: "flex", alignItems: "center", fontSize: 13, fontWeight: 600, textDecoration: "underline" }}>
                    {alert.source === "local" ? "Ver avisos en AEMET" : "Ver en AEMET"}
                  </a>
                </div>
                <button
                  onClick={() => toggleMute(alert.id)}
                  style={{ minHeight: 44, padding: "0 16px", borderRadius: 22, background: "var(--ink)", color: "var(--surface)", fontSize: 14, fontWeight: 600, whiteSpace: "nowrap" }}
                >
                  {muted ? "Reactivar este aviso" : "Silenciar este aviso"}
                </button>
              </div>
          </main>
        </div>
      </div>
    </DynamicBackground>
  );
}

const backStyle: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 4, minHeight: 44, fontSize: 15, fontWeight: 600, alignSelf: "flex-start",
};

function Threshold({ bg, label, value }: { bg: string; label: string; value: string }) {
  return (
    <div style={{ borderRadius: 10, padding: 8, background: bg, color: "#12222B", display: "flex", flexDirection: "column", gap: 2 }}>
      <span>{label}</span>
      <span style={{ fontSize: 15, fontWeight: 600 }}>{value}</span>
    </div>
  );
}

function ZoneMap({ polygons, point, color, cityName }: { polygons?: [number, number][][]; point?: { lat: number; lon: number }; color: string; cityName: string }) {
  const all = polygons?.flat() ?? [];
  if (all.length < 3) {
    return (
      <div style={{ height: 130, borderRadius: 14, background: "var(--surface)", display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>
        <div style={{ width: 46, height: 46, borderRadius: "50%", background: `${color}33`, display: "grid", placeItems: "center" }}>
          <MapPin size={24} color={color} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span style={{ fontSize: 17, fontWeight: 600 }}>{cityName}</span>
          <span className="ds-label" style={{ fontSize: 12 }}>Aviso local para esta ciudad</span>
        </div>
      </div>
    );
  }
  const lats = all.map((p) => p[0]);
  const lons = all.map((p) => p[1]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const latR = maxLat - minLat || 1;
  const lonR = maxLon - minLon || 1;
  const px = (lat: number, lon: number) => `${16 + ((lon - minLon) / lonR) * 294},${174 - ((lat - minLat) / latR) * 158}`;
  const paths = polygons!.map((poly) => `M ${poly.map(([lat, lon]) => px(lat, lon)).join(" L ")} Z`);
  return (
    <svg viewBox="0 0 326 190" width="100%" role="img" aria-label="Zona del aviso" style={{ display: "block", height: "auto" }}>
      {paths.map((d, i) => <path key={i} d={d} fill={color} fillOpacity={0.55} stroke={color} strokeWidth={2} />)}
      {point && <circle cx={Number(px(point.lat, point.lon).split(",")[0])} cy={Number(px(point.lat, point.lon).split(",")[1])} r={5} fill="var(--ink)" />}
    </svg>
  );
}

function todayBoundsMs(): [number, number] {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
  return [start, start + 24 * 3600000];
}

function leftPct(iso: string): number {
  const [dayStart, dayEnd] = todayBoundsMs();
  const t = Math.min(dayEnd, Math.max(dayStart, new Date(iso).getTime()));
  return ((t - dayStart) / (dayEnd - dayStart)) * 100;
}

function widthPct(start: string, end: string): number {
  const [dayStart, dayEnd] = todayBoundsMs();
  const s = Math.min(dayEnd, Math.max(dayStart, new Date(start).getTime()));
  const e = Math.min(dayEnd, Math.max(dayStart, new Date(end).getTime()));
  return Math.max(0, ((e - s) / (dayEnd - dayStart)) * 100);
}

function nowPct(): number {
  const d = new Date();
  return ((d.getHours() + d.getMinutes() / 60) / 24) * 100;
}

function nowClock(): string {
  return new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}

function startsIn(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "En vigor";
  const mins = Math.round(diff / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `Empieza en ${h} h ${m} min` : `Empieza en ${m} min`;
}

function timeRange(start: string, end: string): string {
  const fmt = (d: Date) => d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  const day = (d: Date) => {
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return "hoy";
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (d.toDateString() === tomorrow.toDateString()) return "mañana";
    return d.toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });
  };
  try {
    const s = new Date(start);
    const e = new Date(end);
    const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
    if (s.toDateString() === e.toDateString()) return `${cap(day(s))}, de ${fmt(s)} a ${fmt(e)}`;
    return `${cap(day(s))}, ${fmt(s)} → ${day(e)}, ${fmt(e)}`;
  } catch {
    return `${start} — ${end}`;
  }
}

/** "Previsión amarilla" para avisos propios, "Aviso naranja" para los oficiales. */
function levelLabel(source: string | undefined, severity: string): string {
  if (source === "local") {
    const fem = severity === "Amarillo" ? "amarilla" : severity === "Rojo" ? "roja" : severity.toLowerCase();
    return `Previsión ${fem}`;
  }
  return `Aviso ${severity.toLowerCase()}`;
}

function riskLabel(severity: "yellow" | "orange" | "red"): string {
  if (severity === "red") return "riesgo extremo";
  if (severity === "orange") return "riesgo importante";
  return "riesgo";
}
