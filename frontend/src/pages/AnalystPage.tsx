 import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../lib/api/client';

export const AnalystPage: React.FC = () => {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('access_token'));
  const [identifier, setIdentifier] = useState('bob');
  const [password, setPassword] = useState('analystpass');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // PELT tuning
  const [penalty, setPenalty] = useState(1.0);
  const [peltResult, setPeltResult] = useState<any>(null);

  useEffect(() => {
    if (isLoggedIn) {
      loadDashboard();
    }
  }, [isLoggedIn]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoginLoading(true);
      setLoginError(null);
      await apiClient.analystLogin(identifier, password);
      setIsLoggedIn(true);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoginLoading(false);
    }
  };

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiClient.getAnalystDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handlePeltTune = async () => {
    try {
      setError(null);
      const result = await apiClient.analystPeltTune(penalty, 'final_xgb_model');
      setPeltResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PELT tuning failed');
    }
  };

  const handleExportCSV = async () => {
    try {
      const blob = await apiClient.exportAnalystCSV();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'analyst_export.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    }
  };

  const handleLogout = () => {
    apiClient.clearToken();
    setIsLoggedIn(false);
    setDashboard(null);
    setPeltResult(null);
  };

  if (!isLoggedIn) {
    return (
      <div className="analyst-root">
        <div className="analyst-bg-grid" />
        <div className="login-layout">
          <aside className="login-hero">
            <div className="login-hero-inner">
              <div className="login-tags">
                <span className="tag tag-blue">Analyst</span>
                <span className="tag tag-sage">Email Login</span>
                <span className="tag tag-stone">Attack Analytics</span>
              </div>

              <div className="login-headline">
                <p className="login-label">Аналітична платформа</p>
                <h1 className="login-h1">
                  Глибокий аналіз атак енергосистеми.
                </h1>
                <p className="login-desc">
                  Детальний моніторинг подій атак, тюнінг алгоритмів PELT та експорт аналітичних звітів.
                </p>
              </div>

              <div className="demo-block">
                <p className="demo-title">Тестова сесія</p>
                <button
                  type="button"
                  className="demo-btn"
                  onClick={() => { setIdentifier('bob'); setPassword('analystpass'); }}
                >
                  <span className="demo-avatar">B</span>
                  <span className="demo-info">
                    <span className="demo-name">bob</span>
                    <span className="demo-role">Analyst</span>
                  </span>
                  <span className="demo-arrow">→</span>
                </button>
              </div>
            </div>
          </aside>

          <main className="login-form-panel">
            <div className="login-form-inner">
              <div className="login-form-header">
                <div className="login-logo">
                  <span className="logo-dot" />
                  <span className="logo-text">EnergyML</span>
                </div>
                <h2 className="login-form-title">Аналітик</h2>
                <p className="login-form-sub">
                  Увійдіть за допомогою емейлу або імені користувача.
                </p>
              </div>

              <form onSubmit={handleLogin} className="login-form">
                <div className="field">
                  <label htmlFor="identifier" className="field-label">Email чи користувач</label>
                  <input
                    type="text"
                    id="identifier"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="field-input"
                    placeholder="bob"
                    disabled={loginLoading}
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
                    disabled={loginLoading}
                  />
                </div>

                {loginError && (
                  <div className="form-error">
                    <span className="error-dot" />
                    {loginError}
                  </div>
                )}

                <button type="submit" disabled={loginLoading} className="submit-btn">
                  {loginLoading ? (
                    <>
                      <span className="spinner" />
                      Вхід…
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
                Тільки для ролі Analyst · Email або username
              </p>
            </div>
          </main>
        </div>

        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display&display=swap');
          .analyst-root { min-height: 100vh; background: #F5F3EF; font-family: 'DM Sans', sans-serif; position: relative; overflow: hidden; }
          .analyst-bg-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(0,0,0,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.04) 1px, transparent 1px); background-size: 48px 48px; pointer-events: none; }
          .login-layout { position: relative; z-index: 1; min-height: 100vh; display: grid; grid-template-columns: 1fr 1fr; }
          @media (max-width: 900px) { .login-layout { grid-template-columns: 1fr; } .login-hero { display: none; } }
          .login-hero { background: #1A1A18; padding: 3rem; display: flex; align-items: center; }
          .login-hero-inner { max-width: 520px; width: 100%; }
          .login-tags { display: flex; gap: 8px; flex-wrap: wrap; }
          .tag { font-size: 11px; font-weight: 500; letter-spacing: 0.08em; text-transform: uppercase; padding: 4px 12px; border-radius: 999px; border: 1px solid transparent; }
          .tag-blue { background: rgba(96,165,250,0.12); color: #93C5FD; border-color: rgba(96,165,250,0.2); }
          .tag-sage { background: rgba(134,187,148,0.12); color: #86BB94; border-color: rgba(134,187,148,0.2); }
          .tag-stone { background: rgba(200,196,188,0.12); color: #C8C4BC; border-color: rgba(200,196,188,0.2); }
          .login-label { font-size: 11px; font-weight: 500; letter-spacing: 0.15em; text-transform: uppercase; color: #7A7A72; margin-top: 2.5rem; margin-bottom: 0.75rem; }
          .login-h1 { font-family: 'DM Serif Display', serif; font-size: clamp(2rem, 3.5vw, 2.8rem); line-height: 1.15; color: #F0EDE8; margin: 0 0 1.25rem; }
          .login-desc { font-size: 15px; line-height: 1.75; color: #8A8A82; max-width: 400px; }
          .demo-block { margin-top: 2rem; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 1.75rem; }
          .demo-title { font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #6A6A64; margin-bottom: 1rem; }
          .demo-btn { display: flex; align-items: center; gap: 12px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07); border-radius: 10px; padding: 10px 14px; cursor: pointer; transition: background 0.15s, border-color 0.15s; text-align: left; color: inherit; }
          .demo-btn:hover { background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.14); }
          .demo-avatar { width: 32px; height: 32px; border-radius: 8px; background: rgba(96,165,250,0.15); display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 600; color: #93C5FD; flex-shrink: 0; }
          .demo-info { flex: 1; display: flex; flex-direction: column; gap: 2px; }
          .demo-name { font-size: 14px; font-weight: 500; color: #D8D5D0; }
          .demo-role { font-size: 12px; color: #6A6A64; }
          .demo-arrow { color: #4A4A44; font-size: 14px; }
          .login-form-panel { display: flex; align-items: center; justify-content: center; padding: 3rem 2rem; background: #F5F3EF; }
          .login-form-inner { width: 100%; max-width: 400px; }
          .login-form-header { margin-bottom: 2.5rem; }
          .login-logo { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 2rem; }
          .logo-dot { width: 8px; height: 8px; border-radius: 50%; background: #1A1A18; }
          .logo-text { font-size: 13px; font-weight: 600; letter-spacing: 0.05em; color: #1A1A18; }
          .login-form-title { font-family: 'DM Serif Display', serif; font-size: 2rem; color: #1A1A18; margin: 0 0 0.5rem; line-height: 1.2; }
          .login-form-sub { font-size: 14px; color: #8A8A82; line-height: 1.6; }
          .login-form { display: flex; flex-direction: column; gap: 1.25rem; }
          .field { display: flex; flex-direction: column; gap: 6px; }
          .field-label { font-size: 13px; font-weight: 500; color: #3A3A34; letter-spacing: 0.01em; }
          .field-input { font-family: 'DM Sans', sans-serif; font-size: 15px; color: #1A1A18; background: #FFFFFF; border: 1.5px solid #E0DDD6; border-radius: 10px; padding: 12px 16px; outline: none; transition: border-color 0.15s, box-shadow 0.15s; }
          .field-input::placeholder { color: #C0BDB6; }
          .field-input:focus { border-color: #1A1A18; box-shadow: 0 0 0 3px rgba(26,26,24,0.06); }
          .field-input:disabled { opacity: 0.5; cursor: not-allowed; }
          .form-error { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #B84040; background: #FDF2F2; border: 1px solid #F5CECE; border-radius: 8px; padding: 10px 14px; }
          .error-dot { width: 6px; height: 6px; border-radius: 50%; background: #B84040; flex-shrink: 0; }
          .submit-btn { display: flex; align-items: center; justify-content: center; gap: 8px; background: #1A1A18; color: #F0EDE8; border: none; border-radius: 10px; padding: 14px 24px; font-family: 'DM Sans', sans-serif; font-size: 15px; font-weight: 500; cursor: pointer; transition: background 0.15s, transform 0.1s; margin-top: 0.25rem; }
          .submit-btn:hover:not(:disabled) { background: #2E2E2A; transform: translateY(-1px); }
          .submit-btn:active:not(:disabled) { transform: translateY(0); }
          .submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }
          .btn-arrow { font-size: 16px; transition: transform 0.15s; }
          .submit-btn:hover .btn-arrow { transform: translateX(3px); }
          .spinner { width: 16px; height: 16px; border: 2px solid rgba(240,237,232,0.3); border-top-color: #F0EDE8; border-radius: 50%; animation: spin 0.7s linear infinite; }
          @keyframes spin { to { transform: rotate(360deg); } }
          .form-footer { margin-top: 1.5rem; font-size: 12px; color: #B0ADA6; text-align: center; letter-spacing: 0.03em; }
        `}</style>
      </div>
    );
  }

  return (
    <div className="analyst-root">
      <div className="analyst-bg-grid" />

      {/* Header */}
      <header className="analyst-header">
        <div className="analyst-header-inner">
          <div className="header-brand">
            <span className="header-dot" />
            <span className="header-logo">EnergyML</span>
          </div>
          <h1 className="header-title">Аналітик</h1>
          <div className="header-nav" style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button onClick={loadDashboard} className="nav-btn nav-btn-icon" title="Оновити">
              ↻
            </button>
            <button 
              onClick={() => navigate('/')}
              className="nav-btn nav-btn-secondary"
              style={{ fontSize: '12px', padding: '7px 14px' }}
            >
              ← Портали
            </button>
            <button 
              onClick={() => navigate('/public')}
              className="nav-btn"
              style={{ fontSize: '12px', padding: '7px 14px' }}
            >
              Публічна
            </button>
            <button 
              onClick={() => navigate('/planner')}
              className="nav-btn"
              style={{ fontSize: '12px', padding: '7px 14px' }}
            >
              Планувальник
            </button>
            <button onClick={handleLogout} className="nav-btn nav-btn-logout">
              Вийти
            </button>
          </div>
        </div>
      </header>

      <main className="analyst-main">
        <div className="analyst-inner">

          {loading ? (
            <div className="loading-state">
              <div className="spinner-large" />
              <p>Завантаження панелі...</p>
            </div>
          ) : error ? (
            <div className="error-panel">
              <span className="error-icon">⚠</span>
              <p>{error}</p>
            </div>
          ) : (
            <>
              {/* Dashboard */}
              {dashboard && (
                <section className="section">
                  <h2 className="section-title">Панель контролю</h2>
                  <div className="grid-3">
                    <div className="card stat-card">
                      <p className="card-label">Виявлених подій</p>
                      <p className="stat-value">{dashboard.total_events || 0}</p>
                      <p className="card-sub">атак за період</p>
                    </div>
                    <div className="card stat-card">
                      <p className="card-label">Критичних</p>
                      <p className="stat-value" style={{ color: '#B84040' }}>{dashboard.critical_count || 0}</p>
                      <p className="card-sub">найбільш серйозні</p>
                    </div>
                    <div className="card stat-card">
                      <p className="card-label">Тривалість</p>
                      <p className="stat-value">{dashboard.avg_duration || 0}</p>
                      <p className="card-sub">годин (середня)</p>
                    </div>
                  </div>
                </section>
              )}

              {/* Attack events table */}
              {dashboard?.events && (
                <section className="section">
                  <div className="section-header">
                    <h2 className="section-title">Очищені падіння (Events)</h2>
                    <button onClick={handleExportCSV} className="export-btn">
                      ⬇ CSV
                    </button>
                  </div>
                  <div className="card">
                    <div className="card-inner">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Тип</th>
                            <th>Час</th>
                            <th>Тривалість</th>
                            <th>Статус</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dashboard.events.slice(0, 8).map((evt: any, i: number) => (
                            <tr key={i}>
                              <td className="td-index">{String(i + 1).padStart(2, '0')}</td>
                              <td className="td-label">{evt.type || 'Attack'}</td>
                              <td className="td-time">{evt.timestamp || '—'}</td>
                              <td className="td-duration">{evt.duration || '—'} h</td>
                              <td className="td-status">
                                <span className={`badge badge-${evt.severity || 'info'}`}>
                                  {evt.severity || 'info'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              )}

              {/* PELT Tuning */}
              <section className="section">
                <h2 className="section-title">Тюнінг PELT</h2>
                <div className="grid-2">
                  <div className="card">
                    <p className="card-eyebrow">Параметри</p>
                    <div className="controls-body">
                      <div className="field">
                        <div className="field-row">
                          <label className="field-label">Penalty</label>
                          <span className="field-value">{penalty.toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min="0.1"
                          max="10"
                          step="0.1"
                          value={penalty}
                          onChange={(e) => setPenalty(parseFloat(e.target.value))}
                          className="range-input"
                        />
                      </div>

                      <button onClick={handlePeltTune} className="run-btn">
                        Обчислити
                        <span className="btn-arrow">→</span>
                      </button>
                    </div>
                  </div>

                  {peltResult && (
                    <div className="card">
                      <p className="card-eyebrow">Результат</p>
                      <div className="result-info">
                        <div className="info-row">
                          <span className="info-label">Точок розриву</span>
                          <span className="info-value">{peltResult.change_points?.length || 0}</span>
                        </div>
                        <div className="info-row">
                          <span className="info-label">Усього ознак</span>
                          <span className="info-value">{peltResult.n_features || '—'}</span>
                        </div>
                        <div className="info-row">
                          <span className="info-label">Якість</span>
                          <span className="info-value">{(peltResult.quality * 100).toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Footer */}
              <section className="section footer-section">
                <p className="footer-text">
                  Дані оновлюються щогодини. Експорт обмежений до 100,000 рядків.
                </p>
              </section>
            </>
          )}
        </div>
      </main>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display&display=swap');

        * { margin: 0; padding: 0; box-sizing: border-box; }

        .analyst-root {
          min-height: 100vh;
          background: #F5F3EF;
          font-family: 'DM Sans', sans-serif;
          color: #1A1A18;
          position: relative;
        }

        .analyst-bg-grid {
          position: fixed;
          inset: 0;
          background-image:
            linear-gradient(rgba(0,0,0,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,0,0,0.03) 1px, transparent 1px);
          background-size: 48px 48px;
          pointer-events: none;
          z-index: 0;
        }

        /* Header */
        .analyst-header {
          position: sticky;
          top: 0;
          z-index: 100;
          background: rgba(245,243,239,0.85);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid rgba(0,0,0,0.07);
        }

        .analyst-header-inner {
          max-width: 1180px;
          margin: 0 auto;
          padding: 0 2rem;
          height: 60px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
        }

        .header-brand {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1;
        }

        .header-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #1A1A18;
        }

        .header-logo {
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.05em;
          color: #1A1A18;
        }

        .header-title {
          font-size: 14px;
          font-weight: 500;
          color: #6A6A64;
          letter-spacing: 0.03em;
          flex: 1;
          text-align: center;
        }

        .refresh-btn, .logout-btn {
          font-family: 'DM Sans', sans-serif;
          font-size: 13px;
          font-weight: 500;
          color: #6A6A64;
          background: transparent;
          border: 1px solid #E0DDD6;
          border-radius: 8px;
          padding: 7px 14px;
          cursor: pointer;
          transition: color 0.15s, border-color 0.15s, background 0.15s;
        }

        .refresh-btn:hover, .logout-btn:hover {
          color: #B84040;
          border-color: #F5CECE;
          background: #FDF2F2;
        }

        .nav-btn {
          padding: 7px 14px;
          font-size: 12px;
          font-weight: 500;
          border: 1px solid #1A1A18;
          background: transparent;
          color: #1A1A18;
          border-radius: 4px;
          cursor: pointer;
          transition: all 0.15s ease;
          font-family: 'DM Sans', sans-serif;
        }

        .nav-btn:hover {
          background: #1A1A18;
          color: #F5F3EF;
          transform: translateY(-1px);
        }

        .nav-btn-secondary {
          border-color: #CCC;
          color: #666;
        }

        .nav-btn-secondary:hover {
          background: #666;
          border-color: #666;
          color: #F5F3EF;
        }

        .nav-btn-icon {
          border: none;
          background: transparent;
          padding: 6px 12px;
          min-width: unset;
          width: auto;
        }

        .nav-btn-icon:hover {
          background: #F5F3EF;
          transform: rotate(180deg);
          color: #1A1A18;
        }

        .nav-btn-logout {
          background: #F5CECE;
          border-color: #B84040;
          color: #B84040;
        }

        .nav-btn-logout:hover {
          background: #B84040;
          border-color: #B84040;
          color: #F5F3EF;
        }

        /* Main */
        .analyst-main {
          position: relative;
          z-index: 1;
          padding: 2rem 1.5rem 4rem;
        }

        .analyst-inner {
          max-width: 1180px;
          margin: 0 auto;
        }

        /* Section */
        .section {
          margin-bottom: 2.5rem;
        }

        .section-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1.25rem;
        }

        .section-title {
          font-family: 'DM Serif Display', serif;
          font-size: 1.5rem;
          color: #1A1A18;
          line-height: 1.25;
        }

        .export-btn {
          font-family: 'DM Sans', sans-serif;
          font-size: 13px;
          font-weight: 500;
          color: #F0EDE8;
          background: #1A1A18;
          border: none;
          border-radius: 8px;
          padding: 8px 14px;
          cursor: pointer;
          transition: background 0.15s;
        }

        .export-btn:hover { background: #2E2E2A; }

        /* Cards */
        .card {
          background: #FFFFFF;
          border: 1px solid #E8E5DE;
          border-radius: 16px;
          padding: 1.75rem;
        }

        .card-inner { overflow-x: auto; }

        .card-label {
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #9A9A92;
          margin-bottom: 0.5rem;
        }

        .card-eyebrow {
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #9A9A92;
          margin-bottom: 1.5rem;
        }

        .card-sub {
          font-size: 12px;
          color: #B0ADA6;
          margin-top: 0.35rem;
        }

        .stat-value {
          font-size: 1.75rem;
          font-weight: 600;
          color: #1A1A18;
          line-height: 1.1;
          margin-bottom: 0.5rem;
        }

        .stat-card { display: flex; flex-direction: column; justify-content: space-between; }

        /* Grids */
        .grid-3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1.5rem;
        }

        .grid-2 {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1.5rem;
        }

        @media (max-width: 900px) {
          .grid-3 { grid-template-columns: 1fr; }
          .grid-2 { grid-template-columns: 1fr; }
        }

        /* Data table */
        .data-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
        }

        .data-table thead tr { background: #FAFAF8; border-bottom: 1px solid #E8E5DE; }

        .data-table th {
          text-align: left;
          padding: 10px 14px;
          font-size: 11px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #9A9A92;
        }

        .data-table tbody tr {
          border-bottom: 1px solid #F5F3EF;
          transition: background 0.1s;
        }

        .data-table tbody tr:hover { background: #FAFAF8; }
        .data-table tbody tr:last-child { border-bottom: none; }

        .data-table td { padding: 12px 14px; vertical-align: middle; }

        .td-index { color: #C0BDB6; font-weight: 500; width: 40px; }
        .td-label { font-weight: 500; color: #1A1A18; }
        .td-time { color: #9A9A92; font-size: 13px; }
        .td-duration { color: #6A6A64; }
        .td-status { }

        .badge {
          display: inline-block;
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .badge-critical { background: #FDF2F2; color: #B84040; }
        .badge-warning { background: #FEF6ED; color: #C67617; }
        .badge-info { background: #F0F4F8; color: #5A7FA8; }

        /* Controls */
        .controls-body {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .field { display: flex; flex-direction: column; gap: 6px; }

        .field-row {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
        }

        .field-label {
          font-size: 13px;
          font-weight: 500;
          color: #3A3A34;
        }

        .field-value {
          font-size: 13px;
          color: #6A6A64;
        }

        .range-input {
          width: 100%;
          height: 4px;
          border-radius: 2px;
          background: #E8E5DE;
          accent-color: #1A1A18;
          cursor: pointer;
          outline: none;
          appearance: none;
          -webkit-appearance: none;
        }

        .range-input::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #1A1A18;
          cursor: pointer;
          border: 2px solid #FFFFFF;
          box-shadow: 0 1px 4px rgba(0,0,0,0.2);
        }

        .run-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          background: #1A1A18;
          color: #F0EDE8;
          border: none;
          border-radius: 10px;
          padding: 12px 24px;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s, transform 0.1s;
        }

        .run-btn:hover:not(:disabled) {
          background: #2E2E2A;
          transform: translateY(-1px);
        }

        .btn-arrow { transition: transform 0.15s; }
        .run-btn:hover .btn-arrow { transform: translateX(3px); }

        /* Result info */
        .result-info { display: flex; flex-direction: column; gap: 1rem; }

        .info-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem;
          background: #FAFAF8;
          border-radius: 8px;
          border: 1px solid #E8E5DE;
        }

        .info-label { font-size: 13px; color: #8A8A82; }
        .info-value { font-size: 14px; font-weight: 600; color: #1A1A18; }

        /* Loading & Error */
        .loading-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          padding: 3rem;
          color: #8A8A82;
        }

        .spinner-large {
          width: 32px;
          height: 32px;
          border: 3px solid rgba(26,26,24,0.1);
          border-top-color: #1A1A18;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        .error-panel {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #FDF2F2;
          border: 1px solid #F5CECE;
          border-radius: 12px;
          padding: 1.5rem;
          color: #B84040;
        }

        .error-icon { font-size: 20px; }

        @keyframes spin { to { transform: rotate(360deg); } }

        /* Footer */
        .footer-section { text-align: center; padding: 2rem 0; }
        .footer-text { font-size: 12px; color: #B0ADA6; }
      `}</style>
    </div>
  );
};
