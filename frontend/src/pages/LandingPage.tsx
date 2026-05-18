import { useEffect, useRef, useState } from "react";

const STATS = [
  { value: "412", unit: "МВт·год", label: "прогноз сьогодні" },
  { value: "±18", unit: "МВт·год", label: "довірчий інтервал 95%" },
  { value: "137.46", unit: "MAE", label: "точність (тест)" },
];

const SPARKS = [58, 72, 45, 80, 63, 91, 55, 78, 66, 85, 70, 95, 60, 74, 88];

export default function LandingPage({ onLogin }: { onLogin: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [modal, setModal] = useState<null | "methodology" | "about">(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 80);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    const W = canvas.width;
    const H = canvas.height;

    const pts = SPARKS.map((v, i) => ({
      x: (i / (SPARKS.length - 1)) * W,
      y: H - (v / 100) * H * 0.7 - H * 0.1,
      v,
    }));

    ctx.clearRect(0, 0, W, H);

    ctx.beginPath();
    ctx.moveTo(pts[0].x, H);
    pts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(pts[pts.length - 1].x, H);
    ctx.closePath();
    ctx.fillStyle = "rgba(234,147,40,0.08)";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    pts.forEach((p, i) => {
      if (i === 0) return;
      const prev = pts[i - 1];
      const cpx = (prev.x + p.x) / 2;
      ctx.bezierCurveTo(cpx, prev.y, cpx, p.y, p.x, p.y);
    });
    ctx.strokeStyle = "#EA9328";
    ctx.lineWidth = 2;
    ctx.stroke();

    pts.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = "#EA9328";
      ctx.fill();
    });
  }, [loaded]);

  return (
    <div style={styles.root}>
      <style>{css}</style>

      <nav style={styles.nav}>
        <div style={styles.logo}>
          <span style={styles.logoBolt}>⚡</span>
          <span style={styles.logoText}>EnergyForecast</span>
          <span style={styles.logoSub}>UA</span>
        </div>
        <div style={styles.navLinks}>
          <button
            style={styles.navLink}
            onClick={() => setModal("methodology")}
            className="nav-link-btn"
          >
            Методологія
          </button>
          <button
            style={styles.navLink}
            onClick={() => setModal("about")}
            className="nav-link-btn"
          >
            Про проєкт
          </button>
        </div>
        <button style={styles.navBtn} onClick={onLogin} className="nav-btn">
          Увійти
        </button>
      </nav>

      <main style={styles.main}>
        <div
          style={{
            ...styles.heroBlock,
            opacity: loaded ? 1 : 0,
            transform: loaded ? "translateY(0)" : "translateY(16px)",
            transition: "opacity .5s ease, transform .5s ease",
          }}
        >
          <div style={styles.tag}>Прогноз з довірчими інтервалами</div>
          <h1 style={styles.h1}>
            Прогноз<br />
            <span style={styles.h1Accent}>енергоспоживання</span><br />
            України
          </h1>
          <p style={styles.sub}>
            Погодинні та щоденні прогнози з довірчими інтервалами
            на основі машинного навчання.
          </p>
          <div style={styles.btnRow}>
            <button style={styles.btnPrimary} onClick={onLogin} className="btn-primary">
              Увійти до системи
            </button>
            <button style={styles.btnGhost} onClick={() => setModal("about")} className="btn-ghost">
              Дізнатись більше
            </button>
          </div>
        </div>

        <div
          style={{
            ...styles.chartBlock,
            opacity: loaded ? 1 : 0,
            transition: "opacity .7s ease .2s",
          }}
        >
          <div style={styles.chartHeader}>
            <span style={styles.chartTitle}>Зразок прогнозу (демо)</span>
            <span style={styles.chartLock}>🔒 повний доступ після входу</span>
          </div>
          <div style={styles.canvasWrap}>
            <canvas ref={canvasRef} style={styles.canvas} />
            <div style={styles.axisRow}>
              {["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22"].map((h) => (
                <span key={h} style={styles.axisLabel}>{h}:00</span>
              ))}
            </div>
          </div>

          <div style={styles.statsRow}>
            {STATS.map((s, i) => (
              <div
                key={i}
                style={{
                  ...styles.statCard,
                  opacity: loaded ? 1 : 0,
                  transform: loaded ? "translateY(0)" : "translateY(8px)",
                  transition: `opacity .5s ease ${0.3 + i * 0.1}s, transform .5s ease ${0.3 + i * 0.1}s`,
                }}
              >
                <div style={styles.statVal}>
                  {s.value}
                  <span style={styles.statUnit}> {s.unit}</span>
                </div>
                <div style={styles.statLabel}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer style={styles.footer}>
        <span style={{ color: "#6b6b6b" }}>Дані: UKRENERGO</span>
      </footer>

      {modal && (
        <div
          style={styles.modalOverlay}
          onClick={() => setModal(null)}
        >
          <div
            style={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            {modal === "methodology" && (
              <>
                <div style={styles.modalHeader}>
                  <h2 style={styles.modalTitle}>Методологія</h2>
                  <button
                    style={styles.modalClose}
                    onClick={() => setModal(null)}
                    className="modal-close-btn"
                  >
                    ✕
                  </button>
                </div>
                <div style={styles.modalBody}>
                  <section style={styles.section}>
                    <h3 style={styles.sectionTitle}>Модель передбачення</h3>
                    <p style={styles.sectionText}>
                      Система використовує градієнтний бустинг (XGBoost) для прогнозування
                      енергоспоживання України з горизонтом 24 години. Модель тренується на
                      історичних даних UKRENERGO з 2015 року.
                    </p>
                  </section>

                  <section style={styles.section}>
                    <h3 style={styles.sectionTitle}>Довірчі інтервали</h3>
                    <p style={styles.sectionText}>
                      Для кількісної оцінки невизначеності використовується метод EnbPI
                      (Ensemble Bootstrap Prediction Intervals) з рухомим блоком (moving-block bootstrap).
                      Це забезпечує коректне врахування часових залежностей у даних та дає надійні
                      інтервали з рівнем довіри 80%, 90% і 95%.
                    </p>
                  </section>

                  <section style={styles.section}>
                    <h3 style={styles.sectionTitle}>Ознаки моделі</h3>
                    <p style={styles.sectionText}>
                      Модель використовує 50+ ознак:
                    </p>
                    <ul style={styles.featureList}>
                      <li>Часові (година, день тижня, місяць, вихідні)</li>
                      <li>Авторегресійні (лаги за 1, 24, 168 годин)</li>
                      <li>Статистичні (ковзні середні, волатильність)</li>
                      <li>Частотні (FFT аналіз домінуючих періодів)</li>
                    </ul>
                  </section>

                  <section style={styles.section}>
                    <h3 style={styles.sectionTitle}>Якість моделі</h3>
                    <p style={styles.sectionText}>
                      Середня абсолютна помилка (MAE): <strong>137.46 МВт·год</strong> на тестовому наборі.
                      Модель регулярно переоцінюється при надходженні нових даних.
                    </p>
                  </section>

                  <section style={styles.section}>
                    <h3 style={styles.sectionTitle}>Джерела даних</h3>
                    <ul style={styles.featureList}>
                      <li><strong>UKRENERGO</strong> — фактичне споживання та генерація</li>
                    </ul>
                  </section>
                </div>
              </>
            )}

            {modal === "about" && (
              <>
                <div style={styles.modalHeader}>
                  <h2 style={styles.modalTitle}>Про проєкт</h2>
                  <button
                    style={styles.modalClose}
                    onClick={() => setModal(null)}
                    className="modal-close-btn"
                  >
                    ✕
                  </button>
                </div>
                <div style={styles.modalBody}>
                  <section style={styles.section}>
                    <h3 style={styles.sectionTitle}>Що це?</h3>
                    <p style={styles.sectionText}>
                      EnergyForecast UA — це система передбачення енергоспоживання України,
                      розроблена для підтримки операційних рішень енергетичного комплексу.
                      Система надає погодинні та щоденні прогнози з кількісною оцінкою невизначеності.
                    </p>
                  </section>

                  <section style={styles.section}>
                    <h3 style={styles.sectionTitle}>Для кого?</h3>
                    <p style={styles.sectionText}>
                      Проєкт розроблений для:
                    </p>
                    <ul style={styles.featureList}>
                      <li>Диспетчерів та операторів енергомережі</li>
                      <li>Аналітиків енергетичних компаній</li>
                      <li>Плануючих органів та регуляторів</li>
                      <li>Дослідників енергетичного сектора</li>
                    </ul>
                  </section>

                  <section style={styles.section}>
                    <h3 style={styles.sectionTitle}>Переваги</h3>
                    <ul style={styles.featureList}>
                      <li>✓ Погодинні прогнози з горизонтом 24 години</li>
                      <li>✓ Довірчі інтервали на різних рівнях (80%, 90%, 95%)</li>
                      <li>✓ Реальний час оновлення даних</li>
                      <li>✓ Контроль якості моделі</li>
                    </ul>
                  </section>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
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
    padding: "16px 32px",
    borderBottom: "0.5px solid #222",
    backdropFilter: "blur(8px)",
    position: "sticky",
    top: 0,
    zIndex: 10,
    background: "rgba(14,14,15,0.9)",
  },
  logo: { display: "flex", alignItems: "center", gap: "6px" },
  logoBolt: { fontSize: "16px" },
  logoText: { fontSize: "15px", fontWeight: 500, letterSpacing: "-.02em" },
  logoSub: {
    fontSize: "10px",
    background: "#EA9328",
    color: "#0e0e0f",
    padding: "1px 6px",
    borderRadius: "99px",
    fontWeight: 600,
    letterSpacing: ".04em",
  },
  navLinks: { display: "flex", gap: "24px" },
  navLink: {
    fontSize: "13px",
    color: "#888",
    background: "none",
    border: "none",
    cursor: "pointer",
    transition: "color .2s",
    padding: 0,
  },
  navBtn: {
    fontSize: "13px",
    padding: "7px 18px",
    background: "#EA9328",
    color: "#0e0e0f",
    border: "none",
    borderRadius: "8px",
    fontWeight: 600,
    cursor: "pointer",
    letterSpacing: ".01em",
  },
  main: {
    flex: 1,
    display: "grid",
    gridTemplateColumns: "1fr 1.4fr",
    gap: "48px",
    padding: "64px 32px 48px",
    maxWidth: "1200px",
    margin: "0 auto",
    width: "100%",
    alignItems: "start",
  },
  heroBlock: { display: "flex", flexDirection: "column", gap: "20px", paddingTop: "12px" },
  tag: {
    display: "inline-block",
    fontSize: "11px",
    color: "#EA9328",
    border: "0.5px solid #EA932840",
    borderRadius: "99px",
    padding: "4px 12px",
    letterSpacing: ".04em",
    width: "fit-content",
  },
  h1: {
    fontSize: "clamp(32px, 4vw, 52px)",
    fontWeight: 500,
    lineHeight: 1.1,
    letterSpacing: "-.03em",
    color: "#f0ece4",
  },
  h1Accent: { color: "#EA9328" },
  sub: {
    fontSize: "14px",
    color: "#888",
    lineHeight: 1.65,
    maxWidth: "340px",
  },
  btnRow: { display: "flex", gap: "10px", flexWrap: "wrap" },
  btnPrimary: {
    fontSize: "13px",
    padding: "10px 22px",
    background: "#EA9328",
    color: "#0e0e0f",
    border: "none",
    borderRadius: "8px",
    fontWeight: 600,
    cursor: "pointer",
  },
  btnGhost: {
    fontSize: "13px",
    padding: "10px 22px",
    background: "transparent",
    color: "#888",
    border: "0.5px solid #333",
    borderRadius: "8px",
    cursor: "pointer",
  },
  chartBlock: {
    background: "#141415",
    border: "0.5px solid #222",
    borderRadius: "16px",
    padding: "20px 20px 16px",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  chartHeader: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  chartTitle: { fontSize: "12px", fontWeight: 500, color: "#aaa", letterSpacing: ".02em" },
  chartLock: { fontSize: "11px", color: "#555" },
  canvasWrap: { display: "flex", flexDirection: "column", gap: "6px" },
  canvas: { width: "100%", height: "120px", display: "block" },
  axisRow: {
    display: "flex",
    justifyContent: "space-between",
    paddingTop: "2px",
  },
  axisLabel: { fontSize: "10px", color: "#444" },
  statsRow: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "8px" },
  statCard: {
    background: "#1a1a1b",
    border: "0.5px solid #2a2a2a",
    borderRadius: "10px",
    padding: "12px 14px",
  },
  statVal: { fontSize: "18px", fontWeight: 500, color: "#f0ece4", lineHeight: 1.2 },
  statUnit: { fontSize: "12px", color: "#EA9328", fontWeight: 400 },
  statLabel: { fontSize: "11px", color: "#555", marginTop: "4px" },
  footer: {
    display: "flex",
    justifyContent: "space-between",
    padding: "16px 32px",
    borderTop: "0.5px solid #1a1a1a",
    fontSize: "11px",
    letterSpacing: ".02em",
  },
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "rgba(0,0,0,0.6)",
    backdropFilter: "blur(4px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
  },
  modalContent: {
    background: "#141415",
    border: "0.5px solid #222",
    borderRadius: "12px",
    maxWidth: "600px",
    maxHeight: "80vh",
    overflowY: "auto",
    width: "90%",
  },
  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "20px 24px",
    borderBottom: "0.5px solid #222",
    position: "sticky",
    top: 0,
    background: "#141415",
  },
  modalTitle: {
    fontSize: "18px",
    fontWeight: 600,
    margin: 0,
    color: "#f0ece4",
  },
  modalClose: {
    background: "none",
    border: "none",
    color: "#666",
    fontSize: "18px",
    cursor: "pointer",
    padding: 0,
    width: "24px",
    height: "24px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  modalBody: {
    padding: "24px",
  },
  section: {
    marginBottom: "20px",
  },
  sectionTitle: {
    fontSize: "14px",
    fontWeight: 600,
    color: "#EA9328",
    margin: "0 0 10px 0",
    letterSpacing: ".01em",
  },
  sectionText: {
    fontSize: "13px",
    color: "#aaa",
    lineHeight: 1.65,
    margin: 0,
  },
  featureList: {
    fontSize: "13px",
    color: "#aaa",
    lineHeight: 1.8,
    marginLeft: "20px",
    margin: "10px 0 0 20px",
    padding: 0,
  },
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&display=swap');
  .nav-btn:hover { background: #f5a84a !important; }
  .nav-link-btn:hover { color: #ccc !important; }
  .btn-primary:hover { background: #f5a84a !important; }
  .btn-ghost:hover { border-color: #555 !important; color: #ccc !important; }
  .modal-close-btn:hover { color: #aaa !important; }
  .modal-content::-webkit-scrollbar {
    width: 6px;
  }
  .modal-content::-webkit-scrollbar-track {
    background: transparent;
  }
  .modal-content::-webkit-scrollbar-thumb {
    background: #333;
    border-radius: 3px;
  }
  .modal-content::-webkit-scrollbar-thumb:hover {
    background: #444;
  }
`;