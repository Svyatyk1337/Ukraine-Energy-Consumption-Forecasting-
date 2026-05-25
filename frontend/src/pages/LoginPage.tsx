import { useState, useEffect } from "react";

interface LoginPageProps {
  onSuccess: (user: { email: string; fullName: string; role: string; token: string }) => void;
}

export default function LoginPage({ onSuccess }: LoginPageProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  const handleSubmit = async () => {
    if (!username || !password) {
      setError("Заповніть усі поля");
      return;
    }

    if (mode === "register" && !fullName) {
      setError("Вкажіть ім'я та прізвище");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const endpoint = mode === "register" ? "http://localhost:8000/v1/auth/register" : "http://localhost:8000/v1/auth/token";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "register"
            ? { username, password, full_name: fullName, email: email || null }
            : { username, password },
        ),
      });

      if (!response.ok) {
        setError(mode === "register" ? "Не вдалося створити акаунт" : "Невірне ім'я користувача або пароль");
        setLoading(false);
        return;
      }

      const data = await response.json();
      const token = data.access_token;

      // Get user info
      const userResponse = await fetch("http://localhost:8000/v1/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!userResponse.ok) {
        setError("Помилка завантаження профілю");
        setLoading(false);
        return;
      }

      const userData = await userResponse.json();
      onSuccess({
        email: userData.email || userData.username,
        fullName: userData.full_name || userData.fullName || userData.username,
        role: userData.role,
        token,
      });
    } catch (err) {
      setError("Помилка підключення до сервера");
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSubmit();
  };

  const toggleMode = () => {
    setMode(mode === "login" ? "register" : "login");
    setError("");
    setVisible(false);
  };

  return (
    <div style={styles.root}>
      <style>{css}</style>

      <div style={styles.left}>
        <div style={styles.leftInner}>
          <div style={styles.logo}>
            <span style={styles.bolt}>⚡</span>
            <span style={styles.logoText}>EnergyForecast</span>
            <span style={styles.ua}>UA</span>
          </div>
          <div style={styles.quote}>
            "Передбачити — значить<br />
            <span style={styles.quoteAccent}>керувати.</span>"
          </div>
          <div style={styles.sparklines}>
            {[60, 75, 45, 88, 70, 95, 65, 80, 72, 91].map((v, i) => (
              <div
                key={i}
                style={{
                  ...styles.sparkBar,
                  height: `${v * 0.5}px`,
                  opacity: 0.2 + (i / 10) * 0.6,
                  transition: `height .4s ease ${i * 40}ms`,
                }}
              />
            ))}
          </div>
          <div style={styles.leftStats}>
            <div style={styles.lstat}>
              <div style={styles.lstatVal}>24/7</div>
              <div style={styles.lstatLbl}>оновлення</div>
            </div>
            <div style={styles.lstatDiv} />
            <div style={styles.lstat}>
              <div style={styles.lstatVal}>95%</div>
              <div style={styles.lstatLbl}>точність</div>
            </div>
            <div style={styles.lstatDiv} />
            <div style={styles.lstat}>
              <div style={styles.lstatVal}>+24 год</div>
              <div style={styles.lstatLbl}>горизонт</div>
            </div>
          </div>
        </div>
      </div>

      <div style={styles.right}>
        <div
          style={{
            ...styles.card,
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(20px)",
            transition: "opacity .45s ease, transform .45s ease",
          }}
        >
          <div style={styles.cardHead}>
            <h2 style={styles.cardTitle}>{mode === "login" ? "Увійти" : "Реєстрація"}</h2>
            <p style={styles.cardSub}>
              {mode === "login" ? "Доступ до прогнозів та аналітики" : "Створіть акаунт для доступу до системи"}
            </p>
          </div>

          <div style={styles.fields}>
            {mode === "register" && (
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Ім&apos;я та прізвище</label>
                <input
                  style={styles.input}
                  type="text"
                  placeholder="Іван Петренко"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  onKeyDown={handleKey}
                  className="ef-input"
                  autoComplete="name"
                />
              </div>
            )}

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Ім'я користувача</label>
              <input
                style={styles.input}
                type="text"
                placeholder="alice"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={handleKey}
                className="ef-input"
                autoComplete="username"
              />
            </div>

            {mode === "register" && (
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Email</label>
                <input
                  style={styles.input}
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={handleKey}
                  className="ef-input"
                  autoComplete="email"
                />
              </div>
            )}

            <div style={styles.fieldGroup}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label style={styles.label}>Пароль</label>
              </div>
              <div style={{ position: "relative" }}>
                <input
                  style={styles.input}
                  type={visible ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={handleKey}
                  className="ef-input"
                  autoComplete="current-password"
                />
                <button
                  style={styles.eyeBtn}
                  onClick={() => setVisible(!visible)}
                  tabIndex={-1}
                  type="button"
                >
                  {visible ? "🙈" : "👁"}
                </button>
              </div>
            </div>

            {error && (
              <div style={styles.errorMsg}>
                <span style={{ color: "#e05252" }}>⚠ </span>{error}
              </div>
            )}

            <button
              style={{
                ...styles.submitBtn,
                opacity: loading ? 0.7 : 1,
                cursor: loading ? "not-allowed" : "pointer",
              }}
              onClick={handleSubmit}
              disabled={loading}
              className="submit-btn"
            >
              {loading ? (
                <span style={styles.spinner} className="spinner" />
              ) : mode === "login" ? (
                "Увійти →"
              ) : (
                "Зареєструватися →"
              )}
            </button>

            <button type="button" style={styles.switchBtn} onClick={toggleMode} className="switch-btn">
              {mode === "login" ? "Ще немає акаунта? Зареєструватися" : "Вже є акаунт? Увійти"}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: "100vh",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif",
    background: "#0e0e0f",
  },
  left: {
    background: "#111112",
    borderRight: "0.5px solid #1e1e1e",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "40px",
  },
  leftInner: {
    display: "flex",
    flexDirection: "column",
    gap: "40px",
    maxWidth: "340px",
    width: "100%",
  },
  logo: { display: "flex", alignItems: "center", gap: "7px" },
  bolt: { fontSize: "18px" },
  logoText: { fontSize: "16px", fontWeight: 500, color: "#e8e4dc", letterSpacing: "-.02em" },
  ua: {
    fontSize: "11px",
    background: "#EA9328",
    color: "#0e0e0f",
    padding: "1px 7px",
    borderRadius: "99px",
    fontWeight: 600,
    letterSpacing: ".04em",
  },
  quote: {
    fontSize: "26px",
    fontWeight: 500,
    color: "#555",
    lineHeight: 1.3,
    letterSpacing: "-.02em",
  },
  quoteAccent: { color: "#EA9328" },
  sparklines: {
    display: "flex",
    alignItems: "flex-end",
    gap: "4px",
    height: "52px",
  },
  sparkBar: {
    flex: 1,
    background: "#EA9328",
    borderRadius: "3px 3px 0 0",
    minHeight: "4px",
  },
  leftStats: { display: "flex", alignItems: "center", gap: "20px" },
  lstat: { display: "flex", flexDirection: "column", gap: "2px" },
  lstatVal: { fontSize: "20px", fontWeight: 500, color: "#e8e4dc", letterSpacing: "-.02em" },
  lstatLbl: { fontSize: "11px", color: "#555" },
  lstatDiv: { width: "0.5px", height: "32px", background: "#2a2a2a" },
  right: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "40px",
    background: "#0e0e0f",
  },
  card: {
    width: "100%",
    maxWidth: "360px",
    display: "flex",
    flexDirection: "column",
    gap: "28px",
  },
  cardHead: { display: "flex", flexDirection: "column", gap: "6px" },
  cardTitle: {
    fontSize: "28px",
    fontWeight: 500,
    color: "#f0ece4",
    letterSpacing: "-.03em",
    margin: 0,
  },
  cardSub: { fontSize: "14px", color: "#666", margin: 0 },
  fields: { display: "flex", flexDirection: "column", gap: "16px" },
  fieldGroup: { display: "flex", flexDirection: "column", gap: "6px" },
  label: { fontSize: "12px", color: "#888", letterSpacing: ".02em" },
  input: {
    width: "100%",
    padding: "11px 14px",
    background: "#141415",
    border: "0.5px solid #2a2a2a",
    borderRadius: "10px",
    color: "#f0ece4",
    fontSize: "14px",
    outline: "none",
    transition: "border-color .2s",
    boxSizing: "border-box",
  },
  eyeBtn: {
    position: "absolute",
    right: "12px",
    top: "50%",
    transform: "translateY(-50%)",
    background: "none",
    border: "none",
    cursor: "pointer",
    fontSize: "14px",
    padding: "4px",
    color: "#555",
  },
  errorMsg: {
    fontSize: "13px",
    color: "#aaa",
    background: "#1e1212",
    border: "0.5px solid #3a2222",
    borderRadius: "8px",
    padding: "10px 14px",
  },
  submitBtn: {
    width: "100%",
    padding: "13px",
    background: "#EA9328",
    color: "#0e0e0f",
    border: "none",
    borderRadius: "10px",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    letterSpacing: ".01em",
    transition: "background .2s",
  },
  switchBtn: {
    width: "100%",
    background: "transparent",
    border: "none",
    color: "#EA9328",
    fontSize: "13px",
    cursor: "pointer",
    padding: "4px 0 0",
  },
  spinner: {
    width: "16px",
    height: "16px",
    border: "2px solid rgba(14,14,15,.3)",
    borderTop: "2px solid #0e0e0f",
    borderRadius: "50%",
    display: "inline-block",
  },
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&display=swap');
  .ef-input:focus { border-color: #EA9328 !important; }
  .submit-btn:hover { background: #f5a84a !important; }
  .switch-btn:hover { text-decoration: underline; }
  .spinner { animation: spin .7s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
`;