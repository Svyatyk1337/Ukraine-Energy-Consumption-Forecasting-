import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { login, error, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(username, password);
      navigate('/playground');
    } catch {
      // Error is handled by context
    }
  };

  const demoUsers = [
    { name: 'alice', pass: 'operatorpass', role: 'Operator' },
    { name: 'bob', pass: 'analystpass', role: 'Analyst' },
    { name: 'carol', pass: 'researchpass', role: 'Researcher' },
  ];

  return (
    <div className="login-root">
      <div className="login-bg-grid" />

      <div className="login-layout">
        {/* Left panel — hero */}
        <aside className="login-hero">
          <div className="login-hero-inner">
            <div className="login-tags">
              <span className="tag tag-blue">Energy ML</span>
              <span className="tag tag-sage">FastAPI</span>
              <span className="tag tag-stone">React</span>
            </div>

            <div className="login-headline">
              <p className="login-label">Forecast platform</p>
              <h1 className="login-h1">
                Прогнозування енергії — чисто та чітко.
              </h1>
              <p className="login-desc">
                Авторизація, моделі, політики доступу та інференс зібрані
                в один рафінований інтерфейс. Адаптивний дизайн від телефону до монітора.
              </p>
            </div>

            <div className="login-stat-row">
              {[
                { label: 'Користувачі', value: '3', sub: 'alice · bob · carol' },
                { label: 'Моделі', value: '3', sub: 'daily · hourly · final' },
                { label: 'Стек', value: 'AI', sub: 'FastAPI + React' },
              ].map((s) => (
                <div key={s.label} className="stat-card">
                  <p className="stat-label">{s.label}</p>
                  <p className="stat-value">{s.value}</p>
                  <p className="stat-sub">{s.sub}</p>
                </div>
              ))}
            </div>

            <div className="demo-block">
              <p className="demo-title">Демо доступи</p>
              <div className="demo-grid">
                {demoUsers.map((u) => (
                  <button
                    key={u.name}
                    type="button"
                    className="demo-btn"
                    onClick={() => { setUsername(u.name); setPassword(u.pass); }}
                  >
                    <span className="demo-avatar">{u.name[0].toUpperCase()}</span>
                    <span className="demo-info">
                      <span className="demo-name">{u.name}</span>
                      <span className="demo-role">{u.role}</span>
                    </span>
                    <span className="demo-arrow">→</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Right panel — form */}
        <main className="login-form-panel">
          <div className="login-form-inner">
            <div className="login-form-header">
              <div className="login-logo">
                <span className="logo-dot" />
                <span className="logo-text">EnergyML</span>
              </div>
              <h2 className="login-form-title">Увійдіть в кабінет</h2>
              <p className="login-form-sub">
                Використайте демо-обліковки або введіть дані вручну.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="login-form">
              <div className="field">
                <label htmlFor="username" className="field-label">Користувач</label>
                <input
                  type="text"
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="field-input"
                  placeholder="alice"
                  disabled={isLoading}
                  autoComplete="username"
                />
              </div>

              <div className="field">
                <label htmlFor="password" className="field-label">Пароль</label>
                <input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field-input"
                  placeholder="••••••••••"
                  disabled={isLoading}
                  autoComplete="current-password"
                />
              </div>

              {error && (
                <div className="form-error">
                  <span className="error-dot" />
                  {error}
                </div>
              )}

              <button type="submit" disabled={isLoading} className="submit-btn">
                {isLoading ? (
                  <>
                    <span className="spinner" />
                    Завантаження…
                  </>
                ) : (
                  <>
                    Увійти
                    <span className="btn-arrow">→</span>
                  </>
                )}
              </button>
            </form>

            <p className="form-footer">
              Захищено RBAC · Тільки локальні обліковки
            </p>
          </div>
        </main>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display&display=swap');

        .login-root {
          min-height: 100vh;
          background: #F5F3EF;
          font-family: 'DM Sans', sans-serif;
          position: relative;
          overflow: hidden;
        }

        .login-bg-grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(0,0,0,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,0,0,0.04) 1px, transparent 1px);
          background-size: 48px 48px;
          pointer-events: none;
        }

        .login-layout {
          position: relative;
          z-index: 1;
          min-height: 100vh;
          display: grid;
          grid-template-columns: 1fr 1fr;
        }

        @media (max-width: 900px) {
          .login-layout { grid-template-columns: 1fr; }
          .login-hero { display: none; }
        }

        /* ── Hero ── */
        .login-hero {
          background: #1A1A18;
          padding: 3rem;
          display: flex;
          align-items: center;
        }

        .login-hero-inner {
          max-width: 520px;
          width: 100%;
        }

        .login-tags {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .tag {
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 4px 12px;
          border-radius: 999px;
          border: 1px solid transparent;
        }

        .tag-blue  { background: rgba(96,165,250,0.12); color: #93C5FD; border-color: rgba(96,165,250,0.2); }
        .tag-sage  { background: rgba(134,187,148,0.12); color: #86BB94; border-color: rgba(134,187,148,0.2); }
        .tag-stone { background: rgba(200,196,188,0.12); color: #C8C4BC; border-color: rgba(200,196,188,0.2); }

        .login-label {
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: #7A7A72;
          margin-top: 2.5rem;
          margin-bottom: 0.75rem;
        }

        .login-h1 {
          font-family: 'DM Serif Display', serif;
          font-size: clamp(2rem, 3.5vw, 2.8rem);
          line-height: 1.15;
          color: #F0EDE8;
          margin: 0 0 1.25rem;
        }

        .login-desc {
          font-size: 15px;
          line-height: 1.75;
          color: #8A8A82;
          max-width: 400px;
        }

        .login-stat-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-top: 2.5rem;
        }

        .stat-card {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 12px;
          padding: 1rem;
        }

        .stat-label {
          font-size: 11px;
          color: #6A6A64;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-bottom: 0.5rem;
        }

        .stat-value {
          font-size: 1.75rem;
          font-weight: 600;
          color: #F0EDE8;
          line-height: 1;
          margin-bottom: 0.4rem;
        }

        .stat-sub {
          font-size: 11px;
          color: #5A5A54;
        }

        .demo-block {
          margin-top: 2rem;
          border-top: 1px solid rgba(255,255,255,0.06);
          padding-top: 1.75rem;
        }

        .demo-title {
          font-size: 11px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #6A6A64;
          margin-bottom: 1rem;
        }

        .demo-grid {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .demo-btn {
          display: flex;
          align-items: center;
          gap: 12px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 10px;
          padding: 10px 14px;
          cursor: pointer;
          transition: background 0.15s, border-color 0.15s;
          text-align: left;
          color: inherit;
        }

        .demo-btn:hover {
          background: rgba(255,255,255,0.08);
          border-color: rgba(255,255,255,0.14);
        }

        .demo-avatar {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: rgba(96,165,250,0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 13px;
          font-weight: 600;
          color: #93C5FD;
          flex-shrink: 0;
        }

        .demo-info {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .demo-name {
          font-size: 14px;
          font-weight: 500;
          color: #D8D5D0;
        }

        .demo-role {
          font-size: 12px;
          color: #6A6A64;
        }

        .demo-arrow {
          color: #4A4A44;
          font-size: 14px;
        }

        /* ── Form panel ── */
        .login-form-panel {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 3rem 2rem;
          background: #F5F3EF;
        }

        .login-form-inner {
          width: 100%;
          max-width: 400px;
        }

        .login-form-header {
          margin-bottom: 2.5rem;
        }

        .login-logo {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 2rem;
        }

        .logo-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #1A1A18;
        }

        .logo-text {
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.05em;
          color: #1A1A18;
        }

        .login-form-title {
          font-family: 'DM Serif Display', serif;
          font-size: 2rem;
          color: #1A1A18;
          margin: 0 0 0.5rem;
          line-height: 1.2;
        }

        .login-form-sub {
          font-size: 14px;
          color: #8A8A82;
          line-height: 1.6;
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .field-label {
          font-size: 13px;
          font-weight: 500;
          color: #3A3A34;
          letter-spacing: 0.01em;
        }

        .field-input {
          font-family: 'DM Sans', sans-serif;
          font-size: 15px;
          color: #1A1A18;
          background: #FFFFFF;
          border: 1.5px solid #E0DDD6;
          border-radius: 10px;
          padding: 12px 16px;
          outline: none;
          transition: border-color 0.15s, box-shadow 0.15s;
        }

        .field-input::placeholder {
          color: #C0BDB6;
        }

        .field-input:focus {
          border-color: #1A1A18;
          box-shadow: 0 0 0 3px rgba(26,26,24,0.06);
        }

        .field-input:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .form-error {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          color: #B84040;
          background: #FDF2F2;
          border: 1px solid #F5CECE;
          border-radius: 8px;
          padding: 10px 14px;
        }

        .error-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #B84040;
          flex-shrink: 0;
        }

        .submit-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          background: #1A1A18;
          color: #F0EDE8;
          border: none;
          border-radius: 10px;
          padding: 14px 24px;
          font-family: 'DM Sans', sans-serif;
          font-size: 15px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s, transform 0.1s;
          margin-top: 0.25rem;
        }

        .submit-btn:hover:not(:disabled) {
          background: #2E2E2A;
          transform: translateY(-1px);
        }

        .submit-btn:active:not(:disabled) {
          transform: translateY(0);
        }

        .submit-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .btn-arrow {
          font-size: 16px;
          transition: transform 0.15s;
        }

        .submit-btn:hover .btn-arrow {
          transform: translateX(3px);
        }

        .spinner {
          width: 16px;
          height: 16px;
          border: 2px solid rgba(240,237,232,0.3);
          border-top-color: #F0EDE8;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .form-footer {
          margin-top: 1.5rem;
          font-size: 12px;
          color: #B0ADA6;
          text-align: center;
          letter-spacing: 0.03em;
        }
      `}</style>
    </div>
  );
};