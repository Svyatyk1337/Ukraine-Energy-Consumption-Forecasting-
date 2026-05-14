import React from 'react';
import { useNavigate } from 'react-router-dom';

export const PortalNavigationPage: React.FC = () => {
  const navigate = useNavigate();

  const portals = [
    {
      title: 'Публічна панель',
      description: 'Загальнодоступні дані про тренди енергоспоживання, сезонні паттерни та базові прогнози.',
      icon: '🌍',
      path: '/public',
      color: 'blue',
      features: ['Тренди', 'Сезонні паттерни', 'Базовий прогноз'],
    },
    {
      title: 'Аналітик',
      description: 'Детальний аналіз атак, тюнінг PELT алгоритмів та експорт звітів до CSV.',
      icon: '📊',
      path: '/analyst',
      color: 'indigo',
      features: ['Email вхід', 'Атак evento', 'PELT тюнінг', 'CSV експорт'],
    },
    {
      title: 'Планувальник',
      description: 'KPI панель з 2FA захистом, моніторинг, прогнози з довірчими інтервалами та сценарне моделювання.',
      icon: '🎯',
      path: '/planner',
      color: 'emerald',
      features: ['2FA автентифікація', 'KPI моніторинг', 'Конфіденційні інтервали', 'Сценарії', 'PDF звіти'],
    },
    {
      title: 'Playground',
      description: 'Інтерактивне тестування моделей з вибором, батчірованнямом та візуалізацією результатів.',
      icon: '🧪',
      path: '/playground',
      color: 'purple',
      features: ['Вибір моделі', 'Батч інференс', 'Результати', 'Статистика'],
      requiresAuth: true,
    },
  ];

  const getColorStyles = (color: string) => {
    const colors: Record<string, { bg: string; accent: string; text: string }> = {
      blue: { bg: 'rgba(59,130,246,0.1)', accent: '#3B82F6', text: '#1E40AF' },
      indigo: { bg: 'rgba(79,70,229,0.1)', accent: '#4F46E5', text: '#312E81' },
      emerald: { bg: 'rgba(5,150,105,0.1)', accent: '#059669', text: '#065F46' },
      purple: { bg: 'rgba(168,85,247,0.1)', accent: '#A855F7', text: '#581C87' },
    };
    return colors[color] || colors.blue;
  };

  return (
    <div className="nav-root">
      <div className="nav-bg-grid" />

      <div className="nav-container">
        {/* Header */}
        <header className="nav-header">
          <div className="header-content">
            <div className="logo-section">
              <div className="logo-icon">⚡</div>
              <div>
                <h1 className="logo-title">EnergyML</h1>
                <p className="logo-sub">Платформа прогнозування енергіï</p>
              </div>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="nav-main">
          <section className="hero-banner">
            <h2 className="hero-title">Доступні портали</h2>
            <p className="hero-desc">
              Оберіть потрібний портал для доступу до його функціоналу. Кожен портал адаптований для різних ролей і завдань.
            </p>
          </section>

          <div className="portals-grid">
            {portals.map((portal) => {
              const colors = getColorStyles(portal.color);
              return (
                <div
                  key={portal.path}
                  className="portal-card"
                  onClick={() => navigate(portal.path)}
                  style={{
                    background: colors.bg,
                    borderLeftColor: colors.accent,
                  }}
                >
                  <div className="portal-icon" style={{ color: colors.accent }}>
                    {portal.icon}
                  </div>

                  <h3 className="portal-title">{portal.title}</h3>

                  <p className="portal-desc">{portal.description}</p>

                  <div className="portal-features">
                    {portal.features.map((feature, i) => (
                      <span key={i} className="feature-tag" style={{ borderColor: colors.accent, color: colors.text }}>
                        {feature}
                      </span>
                    ))}
                  </div>

                  <div className="portal-footer">
                    {portal.requiresAuth && <span className="auth-badge">🔐 Вимагає автентифікації</span>}
                    <span className="link-arrow" style={{ color: colors.accent }}>→</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Info section */}
          <section className="info-section">
            <div className="info-card">
              <h3 className="info-title">🔐 Безпека</h3>
              <p className="info-text">
                Публічна панель доступна без аутентифікації. Аналітик використовує email-вхід. Планувальник захищений 2FA.
              </p>
            </div>

            <div className="info-card">
              <h3 className="info-title">📊 Дані</h3>
              <p className="info-text">
                Дані оновлюються щогодини. Публічна панель показує історичні дані. Аналітик та Планувальник мають доступ до реальних прогнозів.
              </p>
            </div>

            <div className="info-card">
              <h3 className="info-title">🚀 API</h3>
              <p className="info-text">
                Усі портали побудовані на FastAPI. Всі дані доступні через RESTful API з JWT автентифікацією.
              </p>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="nav-footer">
          <p className="footer-text">
            Backend: <strong>http://127.0.0.1:8000</strong> • Frontend: <strong>http://127.0.0.1:5173</strong>
          </p>
          <p className="footer-sub">
            Демо-облікові: alice (operator), bob (analyst), carol (researcher), diana (planner)
          </p>
        </footer>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display&display=swap');

        * { margin: 0; padding: 0; box-sizing: border-box; }

        html, body, #root { height: 100%; }

        .nav-root {
          min-height: 100vh;
          background:
            radial-gradient(circle at top left, rgba(59, 130, 246, 0.15), transparent 35%),
            radial-gradient(circle at top right, rgba(168, 85, 247, 0.15), transparent 30%),
            linear-gradient(180deg, #020617 0%, #0f172a 40%, #111827 100%);
          font-family: 'DM Sans', sans-serif;
          color: #e5e7eb;
          position: relative;
          overflow: hidden;
        }

        .nav-bg-grid {
          position: fixed;
          inset: 0;
          background-image:
            linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px);
          background-size: 50px 50px;
          pointer-events: none;
          z-index: 0;
        }

        .nav-container {
          position: relative;
          z-index: 1;
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 2rem;
          display: flex;
          flex-direction: column;
          min-height: 100vh;
        }

        /* Header */
        .nav-header {
          padding: 3rem 0 2rem;
          border-bottom: 1px solid rgba(255,255,255,0.1);
        }

        .header-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .logo-section {
          display: flex;
          align-items: center;
          gap: 1.5rem;
        }

        .logo-icon {
          font-size: 3rem;
          background: linear-gradient(135deg, #60A5FA, #A855F7);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .logo-title {
          font-family: 'DM Serif Display', serif;
          font-size: 2rem;
          font-weight: 600;
          background: linear-gradient(135deg, #93C5FD, #D8B4FE);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          line-height: 1.2;
        }

        .logo-sub {
          font-size: 12px;
          color: #9CA3AF;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          margin-top: 0.35rem;
        }

        /* Main */
        .nav-main {
          flex: 1;
          padding: 3rem 0;
        }

        /* Hero */
        .hero-banner {
          text-align: center;
          margin-bottom: 3rem;
        }

        .hero-title {
          font-family: 'DM Serif Display', serif;
          font-size: clamp(1.75rem, 5vw, 2.5rem);
          background: linear-gradient(135deg, #DBEAFE, #E9D5FF);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          line-height: 1.2;
          margin-bottom: 1rem;
        }

        .hero-desc {
          font-size: 16px;
          color: #D1D5DB;
          max-width: 600px;
          margin: 0 auto;
          line-height: 1.6;
        }

        /* Portals grid */
        .portals-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 1.75rem;
          margin-bottom: 3rem;
        }

        .portal-card {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.1);
          border-left: 4px solid;
          border-radius: 12px;
          padding: 1.75rem;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          backdrop-filter: blur(10px);
          display: flex;
          flex-direction: column;
        }

        .portal-card:hover {
          background: rgba(255,255,255,0.06);
          border-color: rgba(255,255,255,0.2);
          transform: translateY(-4px);
          box-shadow: 0 20px 25px -5px rgba(0,0,0,0.3);
        }

        .portal-icon {
          font-size: 2.5rem;
          margin-bottom: 1rem;
          display: inline-block;
          width: fit-content;
        }

        .portal-title {
          font-family: 'DM Serif Display', serif;
          font-size: 1.5rem;
          color: #F3F4F6;
          margin-bottom: 0.75rem;
          line-height: 1.25;
        }

        .portal-desc {
          font-size: 14px;
          color: #D1D5DB;
          line-height: 1.6;
          margin-bottom: 1.5rem;
          flex: 1;
        }

        .portal-features {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
        }

        .feature-tag {
          font-size: 11px;
          padding: 4px 10px;
          border: 1px solid;
          border-radius: 16px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-weight: 500;
        }

        .portal-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-top: 1rem;
          border-top: 1px solid rgba(255,255,255,0.1);
        }

        .auth-badge {
          font-size: 11px;
          color: #9CA3AF;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .link-arrow {
          font-size: 1.25rem;
          transition: transform 0.3s;
        }

        .portal-card:hover .link-arrow {
          transform: translateX(4px);
        }

        /* Info section */
        .info-section {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 1.5rem;
          margin-bottom: 2rem;
        }

        .info-card {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 12px;
          padding: 1.5rem;
          backdrop-filter: blur(10px);
        }

        .info-title {
          font-size: 1.1rem;
          color: #F3F4F6;
          margin-bottom: 0.75rem;
          font-weight: 500;
        }

        .info-text {
          font-size: 13px;
          color: #D1D5DB;
          line-height: 1.6;
        }

        /* Footer */
        .nav-footer {
          padding: 2rem 0;
          border-top: 1px solid rgba(255,255,255,0.1);
          text-align: center;
        }

        .footer-text {
          font-size: 12px;
          color: #9CA3AF;
          margin-bottom: 0.5rem;
        }

        .footer-sub {
          font-size: 11px;
          color: #6B7280;
          letter-spacing: 0.03em;
        }

        @media (max-width: 768px) {
          .nav-container { padding: 0 1.5rem; }
          .logo-section { flex-direction: column; text-align: center; }
          .portals-grid { grid-template-columns: 1fr; }
          .info-section { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
};
