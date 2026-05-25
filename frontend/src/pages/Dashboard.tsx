import { useState, useEffect, useRef } from "react";

interface User {
  email: string;
  fullName: string;
  role: string;
  token: string;
}

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

interface HourlyData {
  hour: string;
  value: number;
  lower_ci_80?: number;
  upper_ci_80?: number;
  lower_ci_90?: number;
  upper_ci_90?: number;
  lower_ci_95: number;
  upper_ci_95: number;
}

interface WeeklyData {
  day: string;
  date: string;
  value: number;
  lower_ci_80?: number;
  upper_ci_80?: number;
  lower_ci_90?: number;
  upper_ci_90?: number;
  lower_ci_95: number;
  upper_ci_95: number;
  delta_percent: number;
}

const TABS = ["Дашборд", "Експорт"];
const CI_LEVELS = [80, 90, 95];

const DEFAULT_HOURLY: HourlyData[] = [
  { hour: "00", value: 18100, lower_ci_95: 17464, upper_ci_95: 18736 },
  { hour: "01", value: 18350, lower_ci_95: 17707, upper_ci_95: 18993 },
  { hour: "02", value: 18620, lower_ci_95: 17968, upper_ci_95: 19272 },
  { hour: "03", value: 18880, lower_ci_95: 18220, upper_ci_95: 19540 },
  { hour: "04", value: 19040, lower_ci_95: 18373, upper_ci_95: 19707 },
  { hour: "05", value: 19310, lower_ci_95: 18635, upper_ci_95: 19985 },
  { hour: "06", value: 19820, lower_ci_95: 19126, upper_ci_95: 20514 },
  { hour: "07", value: 20480, lower_ci_95: 19763, upper_ci_95: 21197 },
  { hour: "08", value: 21040, lower_ci_95: 20304, upper_ci_95: 21776 },
  { hour: "09", value: 21560, lower_ci_95: 20805, upper_ci_95: 22315 },
  { hour: "10", value: 21980, lower_ci_95: 21210, upper_ci_95: 22750 },
  { hour: "11", value: 22150, lower_ci_95: 21374, upper_ci_95: 22926 },
  { hour: "12", value: 22240, lower_ci_95: 21461, upper_ci_95: 23019 },
  { hour: "13", value: 22310, lower_ci_95: 21529, upper_ci_95: 23091 },
  { hour: "14", value: 22420, lower_ci_95: 21634, upper_ci_95: 23206 },
  { hour: "15", value: 22360, lower_ci_95: 21576, upper_ci_95: 23144 },
  { hour: "16", value: 22210, lower_ci_95: 21433, upper_ci_95: 22987 },
  { hour: "17", value: 22140, lower_ci_95: 21365, upper_ci_95: 22915 },
  { hour: "18", value: 21990, lower_ci_95: 21220, upper_ci_95: 22760 },
  { hour: "19", value: 21680, lower_ci_95: 20922, upper_ci_95: 22438 },
  { hour: "20", value: 21290, lower_ci_95: 20544, upper_ci_95: 22036 },
  { hour: "21", value: 20670, lower_ci_95: 19947, upper_ci_95: 21393 },
  { hour: "22", value: 19980, lower_ci_95: 19280, upper_ci_95: 20680 },
  { hour: "23", value: 19240, lower_ci_95: 18566, upper_ci_95: 19914 },
];

const DEFAULT_WEEKLY: WeeklyData[] = [
  { day: "Пн", date: "18.05", value: 452000, lower_ci_95: 438440, upper_ci_95: 465560, delta_percent: 0.0 },
  { day: "Вт", date: "19.05", value: 439500, lower_ci_95: 426315, upper_ci_95: 452685, delta_percent: -2.8 },
  { day: "Ср", date: "20.05", value: 447800, lower_ci_95: 434366, upper_ci_95: 461234, delta_percent: 1.9 },
  { day: "Чт", date: "21.05", value: 455200, lower_ci_95: 441544, upper_ci_95: 468856, delta_percent: 1.7 },
  { day: "Пт", date: "22.05", value: 443900, lower_ci_95: 430583, upper_ci_95: 457217, delta_percent: -2.5 },
  { day: "Сб", date: "23.05", value: 421300, lower_ci_95: 408661, upper_ci_95: 433939, delta_percent: -5.1 },
  { day: "Нд", date: "24.05", value: 414800, lower_ci_95: 402356, upper_ci_95: 427244, delta_percent: -1.5 },
];

export default function Dashboard({ user, onLogout }: DashboardProps) {
  const [tab, setTab] = useState(0);
  const [ciLevel, setCiLevel] = useState(95);
  const [mounted, setMounted] = useState(false);
  const [hourlyData, setHourlyData] = useState<HourlyData[]>(DEFAULT_HOURLY);
  const [weeklyData, setWeeklyData] = useState<WeeklyData[]>(DEFAULT_WEEKLY);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const getCiBounds = (value: { lower_ci_80?: number; upper_ci_80?: number; lower_ci_90?: number; upper_ci_90?: number; lower_ci_95: number; upper_ci_95: number }) => {
    if (ciLevel === 80 && value.lower_ci_80 != null && value.upper_ci_80 != null) {
      return { lower: value.lower_ci_80, upper: value.upper_ci_80 };
    }
    if (ciLevel === 90 && value.lower_ci_90 != null && value.upper_ci_90 != null) {
      return { lower: value.lower_ci_90, upper: value.upper_ci_90 };
    }
    return { lower: value.lower_ci_95, upper: value.upper_ci_95 };
  };

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 80);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const fetchForecastData = async () => {
      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (user.token) {
          headers["Authorization"] = `Bearer ${user.token}`;
        }

        const [hourlyRes, weeklyRes] = await Promise.all([
          fetch("http://localhost:8000/v1/forecast/hourly", { headers }),
          fetch("http://localhost:8000/v1/forecast/weekly", { headers }),
        ]);

        if (hourlyRes.ok) {
          const data = await hourlyRes.json();
          setHourlyData(data.data);
        }
        if (weeklyRes.ok) {
          const data = await weeklyRes.json();
          setWeeklyData(data.data);
        }
      } catch (error) {
        console.error("Failed to fetch forecast data:", error);
      }
    };

    fetchForecastData();
  }, [user.token]);

  useEffect(() => {
    drawChart();
  }, [mounted, ciLevel, hourlyData, tab]);

  const drawChart = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth;
    const H = canvas.offsetHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const PAD = { top: 12, right: 16, bottom: 28, left: 40 };
    const cw = W - PAD.left - PAD.right;
    const ch = H - PAD.top - PAD.bottom;

    const allVals = hourlyData.flatMap((d) => {
      const bounds = getCiBounds(d);
      return [bounds.lower, bounds.upper];
    });
    const minV = Math.min(...allVals) - 10;
    const maxV = Math.max(...allVals) + 10;

    const xScale = (i: number) => PAD.left + (i / (hourlyData.length - 1)) * cw;
    const yScale = (v: number) => PAD.top + ch - ((v - minV) / (maxV - minV)) * ch;

    ctx.clearRect(0, 0, W, H);

    // grid lines
    const gridVals = [300, 350, 400, 450, 500];
    ctx.setLineDash([]);
    gridVals.forEach((gv) => {
      if (gv < minV || gv > maxV) return;
      const y = yScale(gv);
      ctx.beginPath();
      ctx.moveTo(PAD.left, y);
      ctx.lineTo(W - PAD.right, y);
      ctx.strokeStyle = "#1e1e1e";
      ctx.lineWidth = 0.5;
      ctx.stroke();
      ctx.fillStyle = "#444";
      ctx.font = "10px DM Sans, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`${gv}`, PAD.left - 6, y + 3);
    });

    // CI band
    ctx.beginPath();
    hourlyData.forEach((d, i) => {
      const lo = getCiBounds(d).lower;
      const x = xScale(i);
      const y = yScale(lo);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    for (let i = hourlyData.length - 1; i >= 0; i--) {
      const d = hourlyData[i];
      const hi = getCiBounds(d).upper;
      ctx.lineTo(xScale(i), yScale(hi));
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(234,147,40,0.1)";
    ctx.fill();

    // CI border lines
    ["lo", "hi"].forEach((side) => {
      ctx.beginPath();
      hourlyData.forEach((d, i) => {
        const bounds = getCiBounds(d);
        const raw = side === "lo" ? bounds.lower : bounds.upper;
        const x = xScale(i);
        const y = yScale(raw);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.strokeStyle = "rgba(234,147,40,0.3)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // main line
    ctx.beginPath();
    hourlyData.forEach((d, i) => {
      const x = xScale(i);
      const y = yScale(d.value);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        const prev = hourlyData[i - 1];
        const cpx = (xScale(i - 1) + x) / 2;
        ctx.bezierCurveTo(cpx, yScale(prev.value), cpx, y, x, y);
      }
    });
    ctx.strokeStyle = "#EA9328";
    ctx.lineWidth = 2;
    ctx.stroke();

    // current time marker
    const nowIdx = Math.min(9, hourlyData.length - 1);
    ctx.beginPath();
    ctx.moveTo(xScale(nowIdx), PAD.top);
    ctx.lineTo(xScale(nowIdx), PAD.top + ch);
    ctx.strokeStyle = "#EA932850";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // dot at current
    ctx.beginPath();
    ctx.arc(xScale(nowIdx), yScale(hourlyData[nowIdx].value), 5, 0, Math.PI * 2);
    ctx.fillStyle = "#EA9328";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(xScale(nowIdx), yScale(hourlyData[nowIdx].value), 3, 0, Math.PI * 2);
    ctx.fillStyle = "#0e0e0f";
    ctx.fill();

    // x-axis labels
    ctx.fillStyle = "#444";
    ctx.font = "10px DM Sans, sans-serif";
    ctx.textAlign = "center";
    [0, 4, 8, 12, 16, 20, 23].forEach((i) => {
      if (i < hourlyData.length) {
        ctx.fillText(`${hourlyData[i].hour}:00`, xScale(i), H - 6);
      }
    });
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const exportCSV = (data: any[], filename: string) => {
    if (!data || data.length === 0) return;
    const keys = Object.keys(data[0]);
    const header = keys.join(",") + "\n";
    const rows = data.map((row) => keys.map((k) => `${row[k] ?? ""}`).join(",")).join("\n");
    const csv = header + rows;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    downloadBlob(blob, filename);
  };

  const exportJSON = (payload: any, filename: string) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    downloadBlob(blob, filename);
  };

  const initials = (user.email || "?").slice(0, 2).toUpperCase();
  const displayName = user.fullName || user.email;
  const displayRole = user.role === "admin" ? "Адміністратор" : "Користувач";
  const currentHour = new Date().getHours();
  const today = hourlyData[Math.min(currentHour, hourlyData.length - 1)];
  const dailySum = hourlyData.reduce((sum, d) => sum + d.value, 0);
  const numberFmt = new Intl.NumberFormat("uk-UA");
  const selectedHourlyBounds = getCiBounds(today);
  const nextHour = (currentHour + 1) % 24;
  const currentWindow = `${String(currentHour).padStart(2, "0")}:00–${String(nextHour).padStart(2, "0")}:00`;

  return (
    <div style={S.root}>
      <style>{css}</style>

      <nav style={S.nav}>
        <div style={S.logo}>
          <span style={S.bolt}>⚡</span>
          <span style={S.logoTxt}>EnergyForecast</span>
          <span style={S.ua}>UA</span>
        </div>
        <div style={S.tabs}>
          {TABS.map((t, i) => (
            <button
              key={t}
              style={{ ...S.tab, ...(tab === i ? S.tabActive : {}) }}
              onClick={() => setTab(i)}
              className={tab === i ? "tab-active" : "tab-btn"}
            >
              {t}
            </button>
          ))}
        </div>
        <div style={S.userArea}>
          <div style={S.avatar}>{initials}</div>
          <div style={S.userInfo}>
            <span style={S.userEmail}>{displayName}</span>
            <span style={S.userRole}>{displayRole}</span>
          </div>
          <button style={S.logoutBtn} onClick={onLogout} className="logout-btn">
            Вийти
          </button>
        </div>
      </nav>

      <div style={S.body}>
        <div
          style={{
            ...S.content,
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(10px)",
            transition: "opacity .4s ease, transform .4s ease",
          }}
        >
          <div style={S.pageHead}>
            <div>
              <h1 style={S.pageTitle}>Дашборд</h1>
              <p style={S.pageSub}>Понеділок, 18 травня 2026 · оновлено 09:12</p>
            </div>
            <div style={S.ciSelector}>
              <span style={S.ciLabel}>Довірчий інтервал</span>
              <div style={S.ciButtons}>
                {CI_LEVELS.map((l) => (
                  <button
                    key={l}
                    style={{ ...S.ciBtn, ...(ciLevel === l ? S.ciBtnActive : {}) }}
                    onClick={() => setCiLevel(l)}
                    className={ciLevel === l ? "ci-active" : "ci-btn"}
                  >
                    {l}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={S.metrics}>
            {[
              { label: `Прогноз на ${String(currentHour).padStart(2, "0")}:00`, val: numberFmt.format(today.value), unit: " МВт·год", sub: currentWindow, accent: true },
              { label: `Інтервал ${ciLevel}%`, val: `±${numberFmt.format(Math.round((selectedHourlyBounds.upper - selectedHourlyBounds.lower) / 2))}`, unit: " МВт·год", sub: `${numberFmt.format(selectedHourlyBounds.lower)}–${numberFmt.format(selectedHourlyBounds.upper)} МВт·год`, accent: false },
              { label: "MAE моделі", val: "137.46", unit: " МВт·год", sub: "тестовий набір", accent: false },
              { label: "Прогноз на добу", val: numberFmt.format(dailySum), unit: " МВт·год", sub: "сума 24 год", accent: false },
            ].map((m, i) => (
              <div key={i} style={{ ...S.metricCard, ...(m.accent ? S.metricAccent : {}) }}>
                <div style={S.metricLabel}>{m.label}</div>
                <div style={S.metricVal}>
                  {m.val}
                  <span style={{ ...S.metricUnit, color: m.accent ? "#0e0e0f" : "#EA9328" }}>
                    {m.unit}
                  </span>
                </div>
                <div style={{ ...S.metricSub, color: m.accent ? "rgba(14,14,15,.5)" : "#444" }}>
                  {m.sub}
                </div>
              </div>
            ))}
          </div>

          {tab === 0 && (
            <div style={S.mainGrid}>
            <div style={S.chartCard}>
              <div style={S.chartHead}>
                <div>
                  <div style={S.chartTitle}>Погодинний прогноз</div>
                  <div style={S.chartSub}>сьогодні · МВт·год</div>
                </div>
                <div style={S.chartLegend}>
                  <div style={S.legItem}>
                    <div style={{ ...S.legDot, background: "#EA9328" }} />
                    <span>прогноз</span>
                  </div>
                  <div style={S.legItem}>
                    <div style={{ ...S.legDot, background: "rgba(234,147,40,0.25)", borderRadius: "2px", width: "14px", height: "10px" }} />
                    <span>CI {ciLevel}%</span>
                  </div>
                </div>
              </div>
              <div style={S.canvasWrap}>
                <canvas ref={canvasRef} style={S.canvas} />
              </div>
            </div>

            <div style={S.weekCard}>
              <div style={S.weekHead}>
                <div style={S.chartTitle}>Тижневий прогноз</div>
                <div style={S.chartSub}>щоденна модель</div>
              </div>
              <div style={S.weekRows}>
                {weeklyData.map((d, i) => {
                  const isToday = i === 0;
                  const bounds = getCiBounds(d);
                  const ciHalf = Math.round((bounds.upper - bounds.lower) / 2);
                  return (
                    <div key={i} style={{ ...S.weekRow, ...(isToday ? S.weekRowToday : {}) }}>
                      <div style={S.weekDay}>
                        <span style={{ ...S.weekDayName, color: isToday ? "#EA9328" : "#888" }}>
                          {d.day}
                        </span>
                        <span style={S.weekDate}>{d.date}</span>
                      </div>
                      <div style={S.weekBar}>
                        <div
                          style={{
                            ...S.weekBarFill,
                            width: `${Math.max(0, Math.min(100, ((d.value - 180000) / 300000) * 100))}%`,
                            background: isToday ? "#EA9328" : "#2a2a2a",
                          }}
                        />
                      </div>
                      <div style={S.weekVal}>{numberFmt.format(d.value)}</div>
                      <div style={S.weekCi}>±{numberFmt.format(ciHalf)}</div>
                      <div style={{
                        ...S.weekDelta,
                        color: d.delta_percent > 0 ? "#6DB56D" : "#e07070",
                      }}>
                        {d.delta_percent > 0 ? "+" : ""}{d.delta_percent}%
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            </div>
          )}

          {tab === 1 && (
            <div style={{ display: "flex", gap: 16, flexDirection: "column" }}>
              <div style={S.exportCard}>
                <h3 style={{ margin: 0, marginBottom: 8 }}>Експорт прогнозів</h3>
                <p style={{ margin: 0, color: "#888", marginBottom: 12 }}>Експортуйте погодинні або щоденні прогнози у CSV або JSON.</p>
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <button style={S.exportBtn} onClick={() => exportCSV(hourlyData, "hourly_forecast.csv")}>Експорт CSV (погодинні)</button>
                    <button style={S.exportBtn} onClick={() => exportCSV(weeklyData, "weekly_forecast.csv")}>Експорт CSV (щоденні)</button>
                  <button style={S.exportBtn} onClick={() => exportJSON({ hourly: hourlyData, weekly: weeklyData }, "forecasts.json")}>Експорт JSON (всі)</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const S: Record<string, React.CSSProperties> = {
  root: {
    minHeight: "100vh",
    background: "#0e0e0f",
    color: "#e8e4dc",
    fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif",
    display: "flex",
    flexDirection: "column",
  },
  nav: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 24px",
    height: "52px",
    borderBottom: "0.5px solid #1e1e1e",
    background: "rgba(14,14,15,0.95)",
    position: "sticky",
    top: 0,
    zIndex: 10,
    gap: "16px",
  },
  logo: { display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 },
  bolt: { fontSize: "15px" },
  logoTxt: { fontSize: "14px", fontWeight: 500, letterSpacing: "-.02em", color: "#e8e4dc" },
  ua: {
    fontSize: "10px",
    background: "#EA9328",
    color: "#0e0e0f",
    padding: "1px 6px",
    borderRadius: "99px",
    fontWeight: 600,
  },
  tabs: { display: "flex", gap: "2px", flex: 1, justifyContent: "center" },
  tab: {
    fontSize: "13px",
    padding: "6px 14px",
    borderRadius: "7px",
    color: "#666",
    background: "transparent",
    border: "none",
    cursor: "pointer",
    transition: "color .2s, background .2s",
  },
  tabActive: { color: "#EA9328", background: "rgba(234,147,40,0.1)" },
  userArea: { display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 },
  avatar: {
    width: "32px",
    height: "32px",
    borderRadius: "8px",
    background: "rgba(234,147,40,0.2)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "12px",
    fontWeight: 600,
    color: "#EA9328",
  },
  userInfo: { display: "flex", flexDirection: "column", gap: "1px", minWidth: "100px" },
  userEmail: { fontSize: "12px", color: "#e8e4dc", fontWeight: 500 },
  userRole: { fontSize: "11px", color: "#666" },
  logoutBtn: {
    fontSize: "12px",
    padding: "6px 12px",
    background: "rgba(234,147,40,0.15)",
    border: "0.5px solid rgba(234,147,40,0.3)",
    color: "#EA9328",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "all .2s",
  },
  body: { flex: 1, overflowY: "auto", padding: "24px" },
  content: { maxWidth: "1400px", margin: "0 auto", width: "100%" },
  pageHead: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "24px",
  },
  pageTitle: { fontSize: "28px", fontWeight: 600, margin: 0, marginBottom: "4px" },
  pageSub: { fontSize: "13px", color: "#666", margin: 0 },
  ciSelector: { display: "flex", alignItems: "center", gap: "12px" },
  ciLabel: { fontSize: "12px", color: "#888" },
  ciButtons: { display: "flex", gap: "6px" },
  ciBtn: {
    fontSize: "12px",
    padding: "5px 11px",
    background: "rgba(255,255,255,0.04)",
    border: "0.5px solid rgba(255,255,255,0.1)",
    color: "#888",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "all .2s",
  },
  ciBtnActive: { background: "rgba(234,147,40,0.2)", color: "#EA9328", borderColor: "rgba(234,147,40,0.4)" },
  metrics: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px", marginBottom: "24px" },
  metricCard: {
    background: "rgba(255,255,255,0.02)",
    border: "0.5px solid rgba(255,255,255,0.06)",
    borderRadius: "10px",
    padding: "14px",
  },
  metricAccent: { background: "#EA9328", color: "#0e0e0f" },
  metricLabel: { fontSize: "11px", color: "#888", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px" },
  metricVal: { fontSize: "20px", fontWeight: 600, marginBottom: "4px" },
  metricUnit: { fontSize: "14px", marginLeft: "4px" },
  metricSub: { fontSize: "11px", color: "#666" },
  mainGrid: { display: "grid", gridTemplateColumns: "2fr 1fr", gap: "16px" },
  chartCard: {
    background: "rgba(255,255,255,0.02)",
    border: "0.5px solid rgba(255,255,255,0.06)",
    borderRadius: "10px",
    padding: "16px",
  },
  chartHead: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" },
  chartTitle: { fontSize: "14px", fontWeight: 600 },
  chartSub: { fontSize: "12px", color: "#666", marginTop: "2px" },
  chartLegend: { display: "flex", gap: "12px", fontSize: "12px" },
  legItem: { display: "flex", alignItems: "center", gap: "6px", color: "#888" },
  legDot: { width: "8px", height: "8px", borderRadius: "50%", background: "#EA9328" },
  canvasWrap: { width: "100%", height: "240px", position: "relative" },
  canvas: { width: "100%", height: "100%" },
  weekCard: {
    background: "rgba(255,255,255,0.02)",
    border: "0.5px solid rgba(255,255,255,0.06)",
    borderRadius: "10px",
    padding: "16px",
  },
  weekHead: { marginBottom: "12px" },
  weekRows: { display: "flex", flexDirection: "column", gap: "8px" },
  weekRow: { display: "grid", gridTemplateColumns: "60px 1fr 50px 50px 50px", gap: "8px", alignItems: "center", fontSize: "12px", padding: "8px", borderRadius: "6px" },
  weekRowToday: { background: "rgba(234,147,40,0.1)" },
  weekDay: { display: "flex", flexDirection: "column", gap: "2px" },
  weekDayName: { fontWeight: 600, fontSize: "13px" },
  weekDate: { fontSize: "10px", color: "#666" },
  weekBar: { height: "12px", background: "rgba(255,255,255,0.04)", borderRadius: "99px", overflow: "hidden" },
  weekBarFill: { height: "100%", background: "#2a2a2a", transition: "width .2s" },
  weekVal: { fontWeight: 600, textAlign: "center" },
  weekCi: { fontSize: "11px", color: "#666", textAlign: "center" },
  weekDelta: { fontWeight: 600, textAlign: "right" },
  exportCard: {
    background: "rgba(255,255,255,0.02)",
    border: "0.5px solid rgba(255,255,255,0.06)",
    borderRadius: "10px",
    padding: "16px",
  },
  exportBtn: {
    background: "#EA9328",
    color: "#0e0e0f",
    border: "none",
    padding: "8px 12px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: 600,
  },
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  .logout-btn:hover { background: rgba(234,147,40,0.3) !important; }
  .tab-btn:hover { background: rgba(255,255,255,0.04) !important; }
`;
