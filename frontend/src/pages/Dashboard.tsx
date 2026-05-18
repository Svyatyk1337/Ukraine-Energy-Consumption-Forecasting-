import { useState, useEffect, useRef } from "react";

interface User {
  email: string;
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
  lower_ci_95: number;
  upper_ci_95: number;
}

interface WeeklyData {
  day: string;
  date: string;
  value: number;
  lower_ci_95: number;
  upper_ci_95: number;
  delta_percent: number;
}

const TABS = ["Дашборд", "Погодинно", "Щоденно", "Порівняння", "Експорт"];
const CI_LEVELS = [80, 90, 95];

const DEFAULT_HOURLY: HourlyData[] = [
  { hour: "00", value: 310, lower_ci_95: 292, upper_ci_95: 328 },
  { hour: "01", value: 295, lower_ci_95: 278, upper_ci_95: 314 },
  { hour: "02", value: 280, lower_ci_95: 265, upper_ci_95: 297 },
  { hour: "03", value: 272, lower_ci_95: 256, upper_ci_95: 291 },
  { hour: "04", value: 268, lower_ci_95: 251, upper_ci_95: 287 },
  { hour: "05", value: 285, lower_ci_95: 268, upper_ci_95: 303 },
  { hour: "06", value: 330, lower_ci_95: 311, upper_ci_95: 351 },
  { hour: "07", value: 395, lower_ci_95: 374, upper_ci_95: 418 },
  { hour: "08", value: 442, lower_ci_95: 419, upper_ci_95: 467 },
  { hour: "09", value: 460, lower_ci_95: 436, upper_ci_95: 485 },
  { hour: "10", value: 475, lower_ci_95: 450, upper_ci_95: 502 },
  { hour: "11", value: 480, lower_ci_95: 455, upper_ci_95: 507 },
  { hour: "12", value: 472, lower_ci_95: 447, upper_ci_95: 499 },
  { hour: "13", value: 465, lower_ci_95: 441, upper_ci_95: 491 },
  { hour: "14", value: 458, lower_ci_95: 434, upper_ci_95: 484 },
  { hour: "15", value: 450, lower_ci_95: 427, upper_ci_95: 475 },
  { hour: "16", value: 440, lower_ci_95: 417, upper_ci_95: 465 },
  { hour: "17", value: 455, lower_ci_95: 431, upper_ci_95: 481 },
  { hour: "18", value: 468, lower_ci_95: 443, upper_ci_95: 495 },
  { hour: "19", value: 452, lower_ci_95: 428, upper_ci_95: 478 },
  { hour: "20", value: 430, lower_ci_95: 407, upper_ci_95: 455 },
  { hour: "21", value: 405, lower_ci_95: 383, upper_ci_95: 429 },
  { hour: "22", value: 375, lower_ci_95: 354, upper_ci_95: 398 },
  { hour: "23", value: 340, lower_ci_95: 321, upper_ci_95: 361 },
];

const DEFAULT_WEEKLY: WeeklyData[] = [
  { day: "Пн", date: "18.05", value: 412, lower_ci_95: 394, upper_ci_95: 430, delta_percent: 3.2 },
  { day: "Вт", date: "19.05", value: 398, lower_ci_95: 377, upper_ci_95: 419, delta_percent: -3.4 },
  { day: "Ср", date: "20.05", value: 425, lower_ci_95: 406, upper_ci_95: 444, delta_percent: 6.8 },
  { day: "Чт", date: "21.05", value: 440, lower_ci_95: 412, upper_ci_95: 468, delta_percent: 3.5 },
  { day: "Пт", date: "22.05", value: 419, lower_ci_95: 397, upper_ci_95: 441, delta_percent: -4.8 },
  { day: "Сб", date: "23.05", value: 380, lower_ci_95: 361, upper_ci_95: 399, delta_percent: -9.3 },
  { day: "Нд", date: "24.05", value: 365, lower_ci_95: 347, upper_ci_95: 383, delta_percent: -3.9 },
];

export default function Dashboard({ user, onLogout }: DashboardProps) {
  const [tab, setTab] = useState(0);
  const [ciLevel, setCiLevel] = useState(95);
  const [mounted, setMounted] = useState(false);
  const [hourlyData, setHourlyData] = useState<HourlyData[]>(DEFAULT_HOURLY);
  const [weeklyData, setWeeklyData] = useState<WeeklyData[]>(DEFAULT_WEEKLY);
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
  }, [mounted, ciLevel, hourlyData]);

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

    const factor = ciLevel === 80 ? 0.6 : ciLevel === 90 ? 0.8 : 1.0;

    const allVals = hourlyData.flatMap((d) => [
      d.lower_ci_95 * factor + d.value * (1 - factor),
      d.upper_ci_95 * factor + d.value * (1 - factor),
    ]);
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
      const lo = d.lower_ci_95 * factor + d.value * (1 - factor);
      const x = xScale(i);
      const y = yScale(lo);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    for (let i = hourlyData.length - 1; i >= 0; i--) {
      const d = hourlyData[i];
      const hi = d.upper_ci_95 * factor + d.value * (1 - factor);
      ctx.lineTo(xScale(i), yScale(hi));
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(234,147,40,0.1)";
    ctx.fill();

    // CI border lines
    ["lo", "hi"].forEach((side) => {
      ctx.beginPath();
      hourlyData.forEach((d, i) => {
        const raw = side === "lo"
          ? d.lower_ci_95 * factor + d.value * (1 - factor)
          : d.upper_ci_95 * factor + d.value * (1 - factor);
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

  const initials = (user.email || "?").slice(0, 2).toUpperCase();
  const displayName = user.email;
  const displayRole = user.role === "admin" ? "Адміністратор" : "Користувач";
  const today = hourlyData[Math.min(9, hourlyData.length - 1)];
  const ciW = today.upper_ci_95 - today.lower_ci_95;
  const dailySum = hourlyData.reduce((sum, d) => sum + d.value, 0);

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
              { label: "Прогноз зараз", val: `${today.value}`, unit: " МВт·год", sub: "09:00–10:00", accent: true },
              { label: `Інтервал ${ciLevel}%`, val: `±${Math.round(ciW / 2)}`, unit: " МВт·год", sub: `${today.lower_ci_95}–${today.upper_ci_95} МВт·год`, accent: false },
              { label: "MAE моделі", val: "137.46", unit: " МВт·год", sub: "тестовий набір", accent: false },
              { label: "Прогноз на добу", val: `${dailySum}`, unit: " МВт·год", sub: "сума 24 год", accent: false },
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
                  const ciHalf = Math.round(((d.upper_ci_95 - d.lower_ci_95) / 2) * (ciLevel === 80 ? 0.6 : ciLevel === 90 ? 0.8 : 1));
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
                            width: `${((d.value - 300) / 200) * 100}%`,
                            background: isToday ? "#EA9328" : "#2a2a2a",
                          }}
                        />
                      </div>
                      <div style={S.weekVal}>{d.value}</div>
                      <div style={S.weekCi}>±{ciHalf}</div>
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
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  .logout-btn:hover { background: rgba(234,147,40,0.3) !important; }
  .tab-btn:hover { background: rgba(255,255,255,0.04) !important; }
`;
