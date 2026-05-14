import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { apiClient } from '../lib/api/client';
import type { PredictResponse } from '../types/index';

export const PlaygroundPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [models, setModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [instanceCount, setInstanceCount] = useState(1);
  const [predictions, setPredictions] = useState<number[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadModels = async () => {
      try {
        const modelList = await apiClient.listModels();
        setModels(modelList);
        if (modelList.length > 0) setSelectedModel(modelList[0]);
      } catch {
        setError('Failed to load models');
      }
    };
    loadModels();
  }, []);

  const generateRandomData = () => {
    const featureCount = selectedModel === 'daily_mapie_model' ? 19 : 47;
    const instances: number[][] = [];
    for (let i = 0; i < instanceCount; i++) {
      instances.push(Array.from({ length: featureCount }, () => Math.random() * 1000));
    }
    return instances;
  };

  const handlePredict = async () => {
    try {
      setLoading(true);
      setError(null);
      const instances = generateRandomData();
      const response: PredictResponse = await apiClient.predict(selectedModel, instances);
      setPredictions(response.predictions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const featureCount = selectedModel === 'daily_mapie_model' ? 19 : 47;

  const getRoleColor = (role?: string) => {
    if (role === 'operator') return '#4A8C6F';
    if (role === 'analyst') return '#5A7FA8';
    return '#8A6FAA';
  };

  return (
    <div className="pg-root">
      <div className="pg-bg-grid" />

      {/* Header */}
      <header className="pg-header">
        <div className="pg-header-inner">
          <div className="header-brand">
            <span className="header-dot" />
            <span className="header-logo">EnergyML</span>
          </div>
          <div className="header-center">
            <h1 className="header-title">Playground</h1>
          </div>
          <div className="header-right">
            <div className="user-chip">
              <span
                className="user-avatar"
                style={{ background: `${getRoleColor(user?.role)}22`, color: getRoleColor(user?.role) }}
              >
                {user?.username?.[0]?.toUpperCase()}
              </span>
              <span className="user-name">{user?.username}</span>
              <span className="user-role">{user?.role}</span>
            </div>
            <button onClick={logout} className="logout-btn">
              Вийти
            </button>
          </div>
        </div>
      </header>

      <main className="pg-main">
        <div className="pg-inner">

          {/* Top row */}
          <div className="pg-grid-top">

            {/* Controls card */}
            <section className="card card-controls">
              <div className="card-header">
                <p className="card-eyebrow">Конфігурація</p>
                <h2 className="card-title">Запуск прогнозу</h2>
                <p className="card-desc">
                  Оберіть модель, вкажіть розмір батчу та відправте синтетичні вектори до API.
                </p>
              </div>

              <div className="controls-body">
                <div className="field">
                  <label className="field-label">Модель</label>
                  <div className="select-wrap">
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="field-select"
                    >
                      {models.map((model) => (
                        <option key={model} value={model}>{model}</option>
                      ))}
                    </select>
                    <span className="select-arrow">▾</span>
                  </div>
                </div>

                <div className="field">
                  <div className="field-row">
                    <label className="field-label">Розмір батчу</label>
                    <span className="field-value">{instanceCount} записів</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={instanceCount}
                    onChange={(e) => setInstanceCount(parseInt(e.target.value))}
                    className="range-input"
                  />
                  <div className="range-ticks">
                    {[1,2,3,4,5,6,7,8,9,10].map(n => (
                      <span key={n} className={`tick ${n === instanceCount ? 'active' : ''}`}>{n}</span>
                    ))}
                  </div>
                </div>

                <div className="meta-strip">
                  <div className="meta-item">
                    <span className="meta-label">Тип моделі</span>
                    <span className="meta-value">{selectedModel || '—'}</span>
                  </div>
                  <div className="meta-divider" />
                  <div className="meta-item">
                    <span className="meta-label">Ознак</span>
                    <span className="meta-value">{featureCount}</span>
                  </div>
                  <div className="meta-divider" />
                  <div className="meta-item">
                    <span className="meta-label">Рядків</span>
                    <span className="meta-value">{instanceCount}</span>
                  </div>
                </div>

                <div className="hint-box">
                  <span className="hint-dot" />
                  {selectedModel === 'daily_mapie_model'
                    ? 'Daily модель очікує 19 ознак на вхід.'
                    : 'Hourly та final моделі очікують 47 ознак на вхід.'}
                </div>

                {error && (
                  <div className="error-box">
                    <span className="error-icon">!</span>
                    {error}
                  </div>
                )}

                <button
                  onClick={handlePredict}
                  disabled={loading || !selectedModel}
                  className="run-btn"
                >
                  {loading ? (
                    <>
                      <span className="spinner" />
                      Виконання…
                    </>
                  ) : (
                    <>
                      Запустити прогноз
                      <span className="btn-arrow">→</span>
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Side panel */}
            <aside className="pg-sidebar">
              <div className="card card-profile">
                <div className="profile-top">
                  <div
                    className="profile-avatar"
                    style={{ background: `${getRoleColor(user?.role)}18`, color: getRoleColor(user?.role) }}
                  >
                    {user?.username?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="profile-name">{user?.username}</p>
                    <p className="profile-role" style={{ color: getRoleColor(user?.role) }}>
                      {user?.role}
                    </p>
                  </div>
                </div>
                <p className="profile-note">
                  Доступ обмежено RBAC та матрицями політик.
                </p>
              </div>

              <div className="card card-stats">
                <p className="card-eyebrow" style={{ marginBottom: '1rem' }}>Статистика</p>
                {[
                  { label: 'Доступно моделей', value: models.length },
                  { label: 'Результатів', value: predictions?.length ?? 0 },
                  { label: 'Ширина вектора', value: featureCount },
                ].map((s) => (
                  <div key={s.label} className="stat-row">
                    <span className="stat-label">{s.label}</span>
                    <span className="stat-num">{s.value}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>

          {/* Results */}
          <section className="card card-results">
            <div className="results-header">
              <div>
                <p className="card-eyebrow">Вивід</p>
                <h2 className="card-title">Результати прогнозу</h2>
              </div>
              <span className="results-count">
                {predictions ? `${predictions.length} значень` : 'Немає даних'}
              </span>
            </div>

            {predictions ? (
              <div className="table-wrap">
                <table className="results-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Точне значення</th>
                      <th>Округлено</th>
                      <th>Візуалізація</th>
                    </tr>
                  </thead>
                  <tbody>
                    {predictions.map((pred, idx) => {
                      const max = Math.max(...predictions);
                      const pct = max > 0 ? (pred / max) * 100 : 0;
                      return (
                        <tr key={idx}>
                          <td className="td-index">{String(idx + 1).padStart(2, '0')}</td>
                          <td className="td-mono">{pred.toFixed(6)}</td>
                          <td className="td-bold">{pred.toFixed(2)}</td>
                          <td className="td-bar">
                            <div className="bar-track">
                              <div className="bar-fill" style={{ width: `${pct}%` }} />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">◎</div>
                <p className="empty-title">Немає результатів</p>
                <p className="empty-sub">Оберіть модель і запустіть прогноз, щоб побачити вивід тут.</p>
              </div>
            )}
          </section>

        </div>
      </main>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .pg-root {
          min-height: 100vh;
          background: #F5F3EF;
          font-family: 'DM Sans', sans-serif;
          color: #1A1A18;
          position: relative;
        }

        .pg-bg-grid {
          position: fixed;
          inset: 0;
          background-image:
            linear-gradient(rgba(0,0,0,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,0,0,0.03) 1px, transparent 1px);
          background-size: 48px 48px;
          pointer-events: none;
          z-index: 0;
        }

        /* ── Header ── */
        .pg-header {
          position: sticky;
          top: 0;
          z-index: 100;
          background: rgba(245,243,239,0.85);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid rgba(0,0,0,0.07);
        }

        .pg-header-inner {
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

        .header-center {
          flex: 1;
          text-align: center;
        }

        .header-title {
          font-size: 14px;
          font-weight: 500;
          color: #6A6A64;
          letter-spacing: 0.03em;
        }

        .header-right {
          display: flex;
          align-items: center;
          gap: 12px;
          flex: 1;
          justify-content: flex-end;
        }

        .user-chip {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #FFFFFF;
          border: 1px solid #E0DDD6;
          border-radius: 8px;
          padding: 6px 12px;
        }

        .user-avatar {
          width: 24px;
          height: 24px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 600;
          flex-shrink: 0;
        }

        .user-name {
          font-size: 13px;
          font-weight: 500;
          color: #1A1A18;
        }

        .user-role {
          font-size: 11px;
          color: #9A9A92;
        }

        .logout-btn {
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

        .logout-btn:hover {
          color: #B84040;
          border-color: #F5CECE;
          background: #FDF2F2;
        }

        /* ── Main ── */
        .pg-main {
          position: relative;
          z-index: 1;
          padding: 2rem 1.5rem 4rem;
        }

        .pg-inner {
          max-width: 1180px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .pg-grid-top {
          display: grid;
          grid-template-columns: 1.4fr 0.6fr;
          gap: 1.5rem;
        }

        @media (max-width: 860px) {
          .pg-grid-top { grid-template-columns: 1fr; }
        }

        .pg-sidebar {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        /* ── Cards ── */
        .card {
          background: #FFFFFF;
          border: 1px solid #E8E5DE;
          border-radius: 16px;
          padding: 1.75rem;
        }

        .card-header { margin-bottom: 1.75rem; }

        .card-eyebrow {
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #9A9A92;
          margin-bottom: 0.5rem;
        }

        .card-title {
          font-family: 'DM Serif Display', serif;
          font-size: 1.5rem;
          color: #1A1A18;
          line-height: 1.25;
          margin-bottom: 0.5rem;
        }

        .card-desc {
          font-size: 14px;
          color: #8A8A82;
          line-height: 1.6;
        }

        /* ── Controls ── */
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

        .select-wrap {
          position: relative;
        }

        .field-select {
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          color: #1A1A18;
          background: #FAFAF8;
          border: 1.5px solid #E0DDD6;
          border-radius: 10px;
          padding: 10px 36px 10px 14px;
          width: 100%;
          appearance: none;
          outline: none;
          cursor: pointer;
          transition: border-color 0.15s;
        }

        .field-select:focus { border-color: #1A1A18; }

        .select-arrow {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          font-size: 11px;
          color: #9A9A92;
          pointer-events: none;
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

        .range-ticks {
          display: flex;
          justify-content: space-between;
          margin-top: 4px;
        }

        .tick {
          font-size: 10px;
          color: #C0BDB6;
          width: 18px;
          text-align: center;
          transition: color 0.15s;
        }

        .tick.active { color: #1A1A18; font-weight: 500; }

        .meta-strip {
          display: flex;
          align-items: center;
          background: #FAFAF8;
          border: 1px solid #E8E5DE;
          border-radius: 10px;
          padding: 1rem;
          gap: 0;
        }

        .meta-item {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;
          text-align: center;
        }

        .meta-divider {
          width: 1px;
          height: 32px;
          background: #E8E5DE;
          flex-shrink: 0;
        }

        .meta-label {
          font-size: 11px;
          color: #9A9A92;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }

        .meta-value {
          font-size: 13px;
          font-weight: 500;
          color: #1A1A18;
          word-break: break-all;
        }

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

        .error-box {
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

        .error-icon {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #B84040;
          color: white;
          font-size: 11px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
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
          padding: 13px 24px;
          font-family: 'DM Sans', sans-serif;
          font-size: 15px;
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

        .spinner {
          width: 15px;
          height: 15px;
          border: 2px solid rgba(240,237,232,0.3);
          border-top-color: #F0EDE8;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── Profile card ── */
        .card-profile { }

        .profile-top {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 1rem;
        }

        .profile-avatar {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          font-size: 18px;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .profile-name {
          font-size: 16px;
          font-weight: 600;
          color: #1A1A18;
        }

        .profile-role {
          font-size: 13px;
          font-weight: 500;
          text-transform: capitalize;
          margin-top: 2px;
        }

        .profile-note {
          font-size: 13px;
          color: #9A9A92;
          line-height: 1.5;
          border-top: 1px solid #F0EDE8;
          padding-top: 0.875rem;
        }

        /* ── Stats card ── */
        .card-stats { }

        .stat-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 0;
          border-bottom: 1px solid #F5F3EF;
        }

        .stat-row:last-child { border-bottom: none; }

        .stat-label { font-size: 13px; color: #8A8A82; }

        .stat-num {
          font-size: 16px;
          font-weight: 600;
          color: #1A1A18;
        }

        /* ── Results ── */
        .card-results { }

        .results-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          margin-bottom: 1.5rem;
        }

        .results-count {
          font-size: 13px;
          color: #9A9A92;
        }

        .table-wrap {
          overflow-x: auto;
          border-radius: 10px;
          border: 1px solid #E8E5DE;
        }

        .results-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
        }

        .results-table thead tr {
          background: #FAFAF8;
          border-bottom: 1px solid #E8E5DE;
        }

        .results-table th {
          text-align: left;
          padding: 10px 16px;
          font-size: 11px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #9A9A92;
          white-space: nowrap;
        }

        .results-table tbody tr {
          border-bottom: 1px solid #F5F3EF;
          transition: background 0.1s;
        }

        .results-table tbody tr:last-child { border-bottom: none; }
        .results-table tbody tr:hover { background: #FAFAF8; }

        .results-table td {
          padding: 10px 16px;
          vertical-align: middle;
        }

        .td-index { color: #C0BDB6; font-weight: 500; width: 40px; }
        .td-mono { font-family: 'DM Mono', 'Courier New', monospace; color: #5A7FA8; font-size: 13px; }
        .td-bold { font-weight: 600; color: #1A1A18; }

        .td-bar { width: 140px; }

        .bar-track {
          height: 6px;
          background: #F0EDE8;
          border-radius: 3px;
          overflow: hidden;
        }

        .bar-fill {
          height: 100%;
          background: #1A1A18;
          border-radius: 3px;
          transition: width 0.3s ease;
          min-width: 4px;
        }

        /* ── Empty state ── */
        .empty-state {
          padding: 3rem 2rem;
          text-align: center;
          border: 1.5px dashed #E0DDD6;
          border-radius: 12px;
        }

        .empty-icon {
          font-size: 2rem;
          color: #D0CDB6;
          margin-bottom: 1rem;
        }

        .empty-title {
          font-size: 15px;
          font-weight: 500;
          color: #6A6A64;
          margin-bottom: 0.5rem;
        }

        .empty-sub {
          font-size: 13px;
          color: #A0A098;
          max-width: 340px;
          margin: 0 auto;
          line-height: 1.6;
        }
      `}</style>
    </div>
  );
};