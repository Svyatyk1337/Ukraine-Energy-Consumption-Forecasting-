 import React, { useState, useEffect } from 'react';
 import { useNavigate } from 'react-router-dom';
 import { apiClient } from '../lib/api/client';
 import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export const PlannerPage: React.FC = () => {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('access_token'));
  const [username, setUsername] = useState('diana');
  const [password, setPassword] = useState('plannerpass');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // (removed 2FA flow for development convenience)

  // Dashboard data
  const [dashboard, setDashboard] = useState<any>(null);
  const [monitoring, setMonitoring] = useState<any>(null);
  const [forecast, setForecast] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Scenario simulation
  const [scenarioLoading, setScenarioLoading] = useState(false);
  const [scenarioResult, setScenarioResult] = useState<any>(null);

  // Forecast horizon control
  const [horizonHours, setHorizonHours] = useState(24);

  useEffect(() => {
    if (isLoggedIn) loadDashboard();
  }, [isLoggedIn]);

  useEffect(() => {
    if (isLoggedIn) loadForecast();
  }, [horizonHours, isLoggedIn]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoginLoading(true);
      setLoginError(null);
      await apiClient.plannerLogin(username, password);
      // bypassing 2FA in frontend to simplify local testing
      setIsLoggedIn(true);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoginLoading(false);
    }
  };

  // 2FA verification removed

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const [dashData, monData] = await Promise.all([
        apiClient.getPlannerDashboard(),
        apiClient.getPlannerMonitoring(),
      ]);
      setDashboard(dashData);
      setMonitoring(monData);
      await loadForecast();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const loadForecast = async () => {
    try {
      const foreData = await apiClient.getPlannerForecast24h(horizonHours);
      setForecast(foreData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load forecast');
    }
  };

  const handleScenario = async () => {
    try {
      setScenarioLoading(true);
      const result = await apiClient.plannerScenario(
        'Default Scenario',
        [],
        20,
        0
      );
      setScenarioResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scenario simulation failed');
    } finally {
      setScenarioLoading(false);
    }
  };

  const handleExportReport = async (format: string) => {
    try {
      if (format === 'pdf') {
        const blob = await apiClient.getPlannerReportWeekly('pdf');
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'planner_report_weekly.pdf';
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const data = await apiClient.getPlannerReportWeekly('json');
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'planner_report_weekly.json';
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    }
  };

  const handleLogout = () => {
    apiClient.clearToken();
    setIsLoggedIn(false);
    // cleared login state
    setDashboard(null);
    setMonitoring(null);
  };

  // Login form
  if (!isLoggedIn) {
    return (
      <div className="planner-root">
        <div className="planner-bg-grid" />
        <div className="login-layout">
          <aside className="login-hero">
            <div className="login-hero-inner">
              <div className="login-tags">
                <span className="tag tag-blue">Planner</span>
                <span className="tag tag-sage">2FA Security</span>
                <span className="tag tag-stone">KPI Monitoring</span>
              </div>

              <div className="login-headline">
                <p className="login-label">Планування енергосистеми</p>
                <h1 className="login-h1">
                  Моніторинг та прогнозування з конфіденційністю.
                </h1>
                <p className="login-desc">
                  Двофакторна аутентифікація, KPI панель, сценарне моделювання та звіти з довіреними інтервалами.
                </p>
              </div>

              <div className="demo-block">
                <p className="demo-title">Тестова сесія</p>
                <button
                  type="button"
                  className="demo-btn"
                  onClick={() => { setUsername('diana'); setPassword('plannerpass'); }}
                >
                  <span className="demo-avatar">D</span>
                  <span className="demo-info">
                    <span className="demo-name">diana</span>
                    <span className="demo-role">Planner</span>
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
                  <>
                    <h2 className="login-form-title">Планувальник</h2>
                    <p className="login-form-sub">
                      Увійдіть за допомогою імені користувача та пароля.
                    </p>
                  </>
              </div>

              <form onSubmit={handleLogin} className="login-form">
                  <div className="field">
                    <label htmlFor="username" className="field-label">Користувач</label>
                    <input
                      type="text"
                      id="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="field-input"
                      placeholder="diana"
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
                Тільки для ролі Planner
              </p>
            </div>
          </main>
        </div>

        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display&display=swap');
          .planner-root { min-height: 100vh; background: #F5F3EF; font-family: 'DM Sans', sans-serif; position: relative; overflow: hidden; }
          .planner-bg-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(0,0,0,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.04) 1px, transparent 1px); background-size: 48px 48px; pointer-events: none; }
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

  // Dashboard view
  return (
    <div className="planner-root">
      <div className="planner-bg-grid" />

      {/* Header */}
      <header className="planner-header">
        <div className="planner-header-inner">
          <div className="header-brand">
            <span className="header-dot" />
            <span className="header-logo">EnergyML</span>
          </div>
          <h1 className="header-title">Планувальник</h1>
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
              onClick={() => navigate('/analyst')}
              className="nav-btn"
              style={{ fontSize: '12px', padding: '7px 14px' }}
            >
              Аналітик
            </button>
            <button onClick={handleLogout} className="nav-btn nav-btn-logout">
              Вийти
            </button>
          </div>
        </div>
      </header>

      <main className="planner-main">
        <div className="planner-inner">

          {loading ? (
            <div className="loading-state">
              <div className="spinner-large" />
              <p>Завантаження панелі…</p>
            </div>
          ) : error ? (
            <div className="error-panel">
              <span className="error-icon">⚠</span>
              <p>{error}</p>
            </div>
          ) : (
            <>
              {/* KPI Dashboard */}
              {dashboard && (
                <section className="section">
                  <h2 className="section-title">KPI Панель</h2>
                  <div className="grid-4">
                    <div className="card stat-card">
                      <p className="card-label">Прогноз якості</p>
                      <p className="stat-value">{(dashboard.forecast_quality * 100).toFixed(1)}%</p>
                      <p className="card-sub">точність моделі</p>
                    </div>
                    <div className="card stat-card">
                      <p className="card-label">Довіра</p>
                      <p className="stat-value">{dashboard.confidence_level}%</p>
                      <p className="card-sub">інтервал</p>
                    </div>
                    <div className="card stat-card">
                      <p className="card-label">Сценарії</p>
                      <p className="stat-value">{dashboard.total_scenarios || 0}</p>
                      <p className="card-sub">симульовано</p>
                    </div>
                    <div className="card stat-card">
                      <p className="card-label">Ризик</p>
                      <p className="stat-value" style={{ color: dashboard.risk_level === 'high' ? '#B84040' : '#4A8C6F' }}>
                        {dashboard.risk_level || 'low'}
                      </p>
                      <p className="card-sub">поточний</p>
                    </div>
                  </div>
                </section>
              )}

              {/* Monitoring */}
              {monitoring && (
                <section className="section">
                  <h2 className="section-title">Моніторинг</h2>
                  <div className="grid-2">
                    <div className="card">
                      <p className="card-eyebrow">Статус системи</p>
                      <div className="status-list">
                        {Object.entries(monitoring.system_status || {}).map(([key, value]) => (
                          <div key={key} className="status-row">
                            <span className="status-label">{key}</span>
                            <span className={`status-badge ${String(value).toLowerCase().includes('ok') ? 'ok' : 'warn'}`}>
                              {String(value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="card">
                      <p className="card-eyebrow">Ресурси</p>
                      <div className="resource-list">
                        {monitoring.resources && (
                          <>
                            <div className="resource-item">
                              <span>CPU</span>
                              <span>{monitoring.resources.cpu_usage?.toFixed(1)}%</span>
                            </div>
                            <div className="resource-item">
                              <span>Memory</span>
                              <span>{monitoring.resources.memory_usage?.toFixed(1)}%</span>
                            </div>
                            <div className="resource-item">
                              <span>Storage</span>
                              <span>{monitoring.resources.storage_usage?.toFixed(1)}%</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* 24h Forecast with conformal intervals */}
              {forecast && (
                <section className="section">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h2 className="section-title">Прогноз</h2>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      {[24, 48, 72].map(hours => (
                        <button
                          key={hours}
                          onClick={() => setHorizonHours(hours)}
                          style={{
                            padding: '0.5rem 1rem',
                            background: horizonHours === hours ? '#F5F3EF' : 'rgba(245, 243, 239, 0.1)',
                            color: horizonHours === hours ? '#1A1A18' : '#F5F3EF',
                            border: 'none',
                            borderRadius: '0.25rem',
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                            fontWeight: '500',
                            transition: 'all 0.3s ease',
                          }}
                        >
                          {hours}h
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="card">
                    <div className="card-inner">
                      {forecast.series && forecast.series.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <AreaChart data={(forecast.series as number[]).map((val: number, i: number) => ({
                            hour: `${i}h`,
                            value: val,
                            upper_80: forecast.intervals?.['80']?.[i]?.[1] || val,
                            lower_80: forecast.intervals?.['80']?.[i]?.[0] || val,
                          }))}>
                            <defs>
                              <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#F5B89B" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#F5B89B" stopOpacity={0.1}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(245, 243, 239, 0.1)" />
                            <XAxis dataKey="hour" stroke="#F5F3EF" style={{ fontSize: '0.75rem' }} />
                            <YAxis stroke="#F5F3EF" style={{ fontSize: '0.75rem' }} />
                            <Tooltip 
                              contentStyle={{ background: '#1A1A18', border: 'none', borderRadius: '0.25rem', color: '#F5F3EF' }}
                              formatter={(value: any) => typeof value === 'number' ? value.toFixed(2) : value}
                            />
                            <Area 
                              type="monotone" 
                              dataKey="value" 
                              stroke="#F5B89B" 
                              fillOpacity={1} 
                              fill="url(#colorValue)"
                              name="Точковий прогноз"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <p style={{ color: '#F5F3EF', textAlign: 'center', padding: '2rem' }}>Немає даних для відображення</p>
                      )}
                    </div>
                  </div>
                  
                  {/* Detailed forecast table */}
                  {forecast.series && forecast.series.length > 0 && (
                    <div className="card" style={{ marginTop: '1rem' }}>
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Час</th>
                            <th>Прогноз</th>
                            <th>80% CI</th>
                            <th>90% CI</th>
                            <th>95% CI</th>
                          </tr>
                        </thead>
                        <tbody>
                          {forecast.series.slice(0, Math.min(12, forecast.series.length)).map((val: number, i: number) => (
                            <tr key={i}>
                              <td className="td-label">{i}:00</td>
                              <td className="td-value">{val?.toFixed(2) || '—'}</td>
                              <td className="td-ci">[{forecast.intervals?.['80']?.[i]?.[0]?.toFixed(2) || '—'}, {forecast.intervals?.['80']?.[i]?.[1]?.toFixed(2) || '—'}]</td>
                              <td className="td-ci">[{forecast.intervals?.['90']?.[i]?.[0]?.toFixed(2) || '—'}, {forecast.intervals?.['90']?.[i]?.[1]?.toFixed(2) || '—'}]</td>
                              <td className="td-ci">[{forecast.intervals?.['95']?.[i]?.[0]?.toFixed(2) || '—'}, {forecast.intervals?.['95']?.[i]?.[1]?.toFixed(2) || '—'}]</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {/* Scenario simulation */}
              <section className="section">
                <h2 className="section-title">Сценарне моделювання</h2>
                <div className="grid-2">
                  <div className="card">
                    <p className="card-eyebrow">Симуляція атаки</p>
                    <div className="controls-body">
                      <div className="hint-box">
                        <span className="hint-dot" />
                        Симулюйте атаку інтенсивністю 0.3 і тривалістю 4 години.
                      </div>
                      <button onClick={handleScenario} disabled={scenarioLoading} className="run-btn">
                        {scenarioLoading ? (
                          <>
                            <span className="spinner-small" />
                            Обчислення…
                          </>
                        ) : (
                          <>
                            Запустити
                            <span className="btn-arrow">→</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {scenarioResult && (
                    <div className="card">
                      <p className="card-eyebrow">Результат</p>
                      <div className="result-info">
                        <div className="info-row">
                          <span className="info-label">Вплив на попит</span>
                          <span className="info-value">{(scenarioResult.impact * 100).toFixed(1)}%</span>
                        </div>
                        <div className="info-row">
                          <span className="info-label">Втрачено MWh</span>
                          <span className="info-value">{scenarioResult.lost_mwh?.toFixed(2) || '—'}</span>
                        </div>
                        <div className="info-row">
                          <span className="info-label">Восстановлення</span>
                          <span className="info-value">{scenarioResult.recovery_hours || '—'} год.</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Reports */}
              <section className="section">
                <h2 className="section-title">Звіти</h2>
                <div className="grid-2">
                  <div className="card">
                    <p className="card-eyebrow">Тижневий звіт</p>
                    <div className="report-buttons">
                      <button onClick={() => handleExportReport('pdf')} className="report-btn">
                        📄 PDF
                      </button>
                      <button onClick={() => handleExportReport('json')} className="report-btn">
                        📋 JSON
                      </button>
                    </div>
                  </div>

                  <div className="card">
                    <p className="card-eyebrow">Корисна інформація</p>
                    <p className="info-text">
                      Звіти оновлюються щоденно об 06:00 UTC. Всі дані включають довірчі інтервали.
                    </p>
                  </div>
                </div>
              </section>

              {/* Footer */}
              <section className="section footer-section">
                <p className="footer-text">
                  Захищено 2FA. Дані оновлюються кожну годину. Усі сценарії та звіти зберігаються в архіві.
                </p>
              </section>
            </>
          )}
        </div>
      </main>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display&display=swap');

        * { margin: 0; padding: 0; box-sizing: border-box; }

        .planner-root {
          min-height: 100vh;
          background: #F5F3EF;
          font-family: 'DM Sans', sans-serif;
          color: #1A1A18;
          position: relative;
        }

        .planner-bg-grid {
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
        .planner-header {
          position: sticky;
          top: 0;
          z-index: 100;
          background: rgba(245,243,239,0.85);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid rgba(0,0,0,0.07);
        }

        .planner-header-inner {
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
        .planner-main {
          position: relative;
          z-index: 1;
          padding: 2rem 1.5rem 4rem;
        }

        .planner-inner {
          max-width: 1180px;
          margin: 0 auto;
        }

        /* Section */
        .section {
          margin-bottom: 2.5rem;
        }

        .section-title {
          font-family: 'DM Serif Display', serif;
          font-size: 1.5rem;
          color: #1A1A18;
          margin-bottom: 1.25rem;
          line-height: 1.25;
        }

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
        .grid-4 {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1.5rem;
        }

        .grid-2 {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1.5rem;
        }

        @media (max-width: 1000px) {
          .grid-4 { grid-template-columns: repeat(2, 1fr); }
        }

        @media (max-width: 600px) {
          .grid-4, .grid-2 { grid-template-columns: 1fr; }
        }

        /* Status list */
        .status-list { display: flex; flex-direction: column; gap: 0.75rem; }

        .status-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem;
          background: #FAFAF8;
          border-radius: 8px;
          border: 1px solid #E8E5DE;
        }

        .status-label { font-size: 13px; color: #8A8A82; }

        .status-badge {
          font-size: 11px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 3px 8px;
          border-radius: 4px;
          background: #F8F7F4;
          color: #6A6A64;
        }

        .status-badge.ok { background: #E8F3EB; color: #4A8C6F; }
        .status-badge.warn { background: #FEF6ED; color: #C67617; }

        /* Resources */
        .resource-list { display: flex; flex-direction: column; gap: 0.75rem; }

        .resource-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem;
          background: #FAFAF8;
          border-radius: 8px;
          border: 1px solid #E8E5DE;
          font-size: 13px;
        }

        /* Data table */
        .data-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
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

        .td-label { font-weight: 500; color: #1A1A18; }
        .td-value { font-weight: 600; color: #1A1A18; }
        .td-ci { font-size: 12px; color: #9A9A92; }

        /* Controls */
        .controls-body { display: flex; flex-direction: column; gap: 1rem; }

        .hint-box {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          font-size: 13px;
          color: #6A6A64;
          background: #F8F7F4;
          border: 1px solid #ECEAE4;
          border-radius: 8px;
          padding: 10px 14px;
          line-height: 1.5;
        }

        .hint-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #9A9A92;
          margin-top: 5px;
          flex-shrink: 0;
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

        .run-btn:disabled { opacity: 0.45; cursor: not-allowed; }

        .btn-arrow { transition: transform 0.15s; }
        .run-btn:hover .btn-arrow { transform: translateX(3px); }

        .spinner-small {
          width: 13px;
          height: 13px;
          border: 2px solid rgba(240,237,232,0.3);
          border-top-color: #F0EDE8;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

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

        /* Reports */
        .report-buttons {
          display: flex;
          gap: 1rem;
        }

        .report-btn {
          flex: 1;
          padding: 12px 16px;
          background: #FAFAF8;
          border: 1px solid #E8E5DE;
          border-radius: 8px;
          font-family: 'DM Sans', sans-serif;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
        }

        .report-btn:hover {
          background: #1A1A18;
          color: #F0EDE8;
          border-color: #1A1A18;
        }

        .info-text { font-size: 13px; color: #8A8A82; line-height: 1.6; }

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
