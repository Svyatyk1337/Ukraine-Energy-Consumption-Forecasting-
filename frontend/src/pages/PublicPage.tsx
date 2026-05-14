import React, { useState, useEffect } from 'react';
import { apiClient } from '../lib/api/client';

export const PublicPage: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [trends, setTrends] = useState<any>(null);
  const [patterns, setPatterns] = useState<any>(null);
  const [forecast, setForecast] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadPublicData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [overviewData, trendsData, patternsData, forecastData] = await Promise.all([
          apiClient.getPublicOverview(),
          apiClient.getPublicWeeklyTrends(),
          apiClient.getPublicSeasonalPatterns(),
          apiClient.getPublicBaselineForecast(),
        ]);
        setOverview(overviewData);
        setTrends(trendsData);
        setPatterns(patternsData);
        setForecast(forecastData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load public data');
      } finally {
        setLoading(false);
      }
    };
    loadPublicData();
  }, []);

  const formatNumber = (n: number) => n.toFixed(2);

  return (
    <div className="public-root">
      <div className="public-bg-grid" />

      {/* Header */}
      <header className="public-header">
        <div className="public-header-inner">
          <div className="header-brand">
            <span className="header-dot" />
            <span className="header-logo">EnergyML</span>
          </div>
          <h1 className="header-title">Публічна панель</h1>
          <div style={{ width: '200px' }} />
        </div>
      </header>

      <main className="public-main">
        <div className="public-inner">

          {/* Title section */}
          <section className="hero-section">
            <h1 className="hero-title">Прогнозування енергоспоживання</h1>
            <p className="hero-desc">
              Публічно доступні дані тенденцій, сезонних патернів та прогнозів енергоспоживання
            </p>
          </section>

          {loading ? (
            <div className="loading-state">
              <div className="spinner-large" />
              <p>Завантаження даних...</p>
            </div>
          ) : error ? (
            <div className="error-panel">
              <span className="error-icon">⚠</span>
              <p>{error}</p>
            </div>
          ) : (
            <>
              {/* Overview cards */}
              {overview && (
                <section className="section">
                  <h2 className="section-title">Огляд</h2>
                  <div className="overview-grid">
                    <div className="card stat-card">
                      <p className="card-label">Середнє енергоспоживання</p>
                      <p className="stat-value">{formatNumber(overview.avg_consumption)} MWh</p>
                      <p className="card-sub">за останні 7 днів</p>
                    </div>
                    <div className="card stat-card">
                      <p className="card-label">Максимум</p>
                      <p className="stat-value">{formatNumber(overview.max_consumption)} MWh</p>
                      <p className="card-sub">пікове значення</p>
                    </div>
                    <div className="card stat-card">
                      <p className="card-label">Мінімум</p>
                      <p className="stat-value">{formatNumber(overview.min_consumption)} MWh</p>
                      <p className="card-sub">мінімальне значення</p>
                    </div>
                  </div>
                </section>
              )}

              {/* Trends */}
              {trends && (
                <section className="section">
                  <h2 className="section-title">Тижневі тренди</h2>
                  <div className="card">
                    <div className="card-inner">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>День</th>
                            <th>Оспо. (MWh)</th>
                            <th>Тренд</th>
                          </tr>
                        </thead>
                        <tbody>
                          {trends.daily_data?.map((d: any, i: number) => (
                            <tr key={i}>
                              <td className="td-label">{d.day || `День ${i + 1}`}</td>
                              <td className="td-value">{formatNumber(d.consumption)}</td>
                              <td className="td-trend">
                                {d.change > 0 ? '📈 +' : d.change < 0 ? '📉 ' : '➡️ '}
                                {Math.abs(d.change).toFixed(1)}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              )}

              {/* Seasonal patterns */}
              {patterns && (
                <section className="section">
                  <h2 className="section-title">Сезонні паттерни</h2>
                  <div className="grid-2">
                    <div className="card">
                      <p className="card-eyebrow">Години доби</p>
                      <div className="pattern-bars">
                        {patterns.hourly_pattern?.map((val: number, idx: number) => (
                          <div
                            key={idx}
                            className="pattern-bar"
                            style={{
                              height: `${(val / Math.max(...patterns.hourly_pattern)) * 120}px`,
                            }}
                            title={`${idx}:00 → ${formatNumber(val)} MWh`}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="card">
                      <p className="card-eyebrow">Дні тижня</p>
                      <div className="pattern-bars">
                        {patterns.daily_pattern?.map((val: number, idx: number) => {
                          const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
                          return (
                            <div key={idx} className="pattern-item">
                              <div
                                className="pattern-bar"
                                style={{
                                  height: `${(val / Math.max(...patterns.daily_pattern)) * 120}px`,
                                }}
                              />
                              <span className="pattern-label">{days[idx]}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Baseline forecast */}
              {forecast && (
                <section className="section">
                  <h2 className="section-title">Базовий прогноз</h2>
                  <div className="card">
                    <div className="card-inner">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Період</th>
                            <th>Прогноз (MWh)</th>
                            <th>Довірчий інтервал</th>
                          </tr>
                        </thead>
                        <tbody>
                          {forecast.forecast_points?.slice(0, 10).map((f: any, i: number) => (
                            <tr key={i}>
                              <td className="td-label">{f.period || `Період ${i + 1}`}</td>
                              <td className="td-value">{formatNumber(f.value)}</td>
                              <td className="td-ci">
                                [{formatNumber(f.lower)}, {formatNumber(f.upper)}]
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              )}

              {/* Footer */}
              <section className="section footer-section">
                <p className="footer-text">
                  Дані оновлюються щогодини. Публічна панель не вимагає аутентифікації.
                </p>
              </section>
            </>
          )}
        </div>
      </main>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display&display=swap');

        * { margin: 0; padding: 0; box-sizing: border-box; }

        .public-root {
          min-height: 100vh;
          background: #F5F3EF;
          font-family: 'DM Sans', sans-serif;
          color: #1A1A18;
          position: relative;
        }

        .public-bg-grid {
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
        .public-header {
          position: sticky;
          top: 0;
          z-index: 100;
          background: rgba(245,243,239,0.85);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid rgba(0,0,0,0.07);
        }

        .public-header-inner {
          max-width: 1180px;
          margin: 0 auto;
          padding: 0 2rem;
          height: 60px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .header-brand {
          display: flex;
          align-items: center;
          gap: 8px;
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
        }

        /* Main */
        .public-main {
          position: relative;
          z-index: 1;
          padding: 2rem 1.5rem 4rem;
        }

        .public-inner {
          max-width: 1180px;
          margin: 0 auto;
        }

        /* Hero */
        .hero-section {
          margin-bottom: 3rem;
          text-align: center;
        }

        .hero-title {
          font-family: 'DM Serif Display', serif;
          font-size: 2.2rem;
          color: #1A1A18;
          line-height: 1.2;
          margin-bottom: 1rem;
        }

        .hero-desc {
          font-size: 16px;
          color: #8A8A82;
          max-width: 600px;
          margin: 0 auto;
          line-height: 1.6;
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

        /* Overview grid */
        .overview-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1.5rem;
        }

        @media (max-width: 900px) {
          .overview-grid { grid-template-columns: 1fr; }
        }

        .stat-card { display: flex; flex-direction: column; justify-content: space-between; }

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

        .td-label { color: #6A6A64; font-weight: 500; }
        .td-value { font-weight: 600; color: #1A1A18; }
        .td-trend { font-size: 13px; color: #5A7FA8; }
        .td-ci { font-size: 12px; color: #9A9A92; }

        /* Patterns */
        .grid-2 {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1.5rem;
        }

        @media (max-width: 900px) {
          .grid-2 { grid-template-columns: 1fr; }
        }

        .pattern-bars {
          display: flex;
          align-items: flex-end;
          gap: 4px;
          height: 150px;
        }

        .pattern-item { display: flex; flex-direction: column; align-items: center; gap: 8px; flex: 1; }

        .pattern-bar {
          width: 100%;
          background: linear-gradient(180deg, #5A7FA8 0%, #7A9FC4 100%);
          border-radius: 4px 4px 0 0;
          min-height: 2px;
          transition: background 0.2s;
          cursor: pointer;
        }

        .pattern-bar:hover { background: linear-gradient(180deg, #4A6FA8 0%, #6A8FC4 100%); }

        .pattern-label { font-size: 11px; color: #9A9A92; }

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

        @keyframes spin { to { transform: rotate(360deg); } }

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

        /* Footer */
        .footer-section { text-align: center; padding: 2rem 0; }

        .footer-text { font-size: 12px; color: #B0ADA6; }
      `}</style>
    </div>
  );
};
