import React from 'react';

const styles = {
  container: {
    display: 'flex',
    minHeight: '100vh',
  },
  sidebar: {
    width: 240,
    background: 'var(--bg-secondary)',
    borderRight: '1px solid var(--border)',
    padding: '28px 0',
    display: 'flex',
    flexDirection: 'column',
    flexShrink: 0,
  },
  logo: {
    padding: '0 24px 24px',
    borderBottom: '1px solid var(--border)',
    marginBottom: 16,
  },
  logoText: {
    fontSize: 18,
    fontWeight: 700,
    background: 'linear-gradient(135deg, #6366f1, #a855f7)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  logoSub: {
    fontSize: 11,
    color: 'var(--text-muted)',
    marginTop: 4,
  },
  stepList: {
    listStyle: 'none',
    padding: '0 12px',
  },
  stepItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '10px 12px',
    borderRadius: 'var(--radius-sm)',
    cursor: 'pointer',
    transition: 'all var(--transition)',
    marginBottom: 2,
    position: 'relative',
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 12,
    fontWeight: 600,
    flexShrink: 0,
    transition: 'all var(--transition)',
  },
  stepInfo: {
    display: 'flex',
    flexDirection: 'column',
  },
  stepTitle: {
    fontSize: 13,
    fontWeight: 500,
    lineHeight: 1.3,
  },
  stepSubtitle: {
    fontSize: 11,
    lineHeight: 1.3,
  },
  content: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    padding: '32px 40px',
    overflow: 'auto',
  },
};

export default function Wizard({ steps, currentStep, onStepClick, children }) {
  const getStepStyle = (index) => {
    const isActive = index === currentStep;
    const isDone = index < currentStep;

    let bg = 'transparent';
    let numBg = 'var(--bg-hover)';
    let numColor = 'var(--text-muted)';
    let titleColor = 'var(--text-muted)';
    let subColor = 'var(--text-muted)';

    if (isActive) {
      bg = 'var(--accent-glow)';
      numBg = 'var(--accent)';
      numColor = '#fff';
      titleColor = 'var(--text-primary)';
      subColor = 'var(--accent-hover)';
    } else if (isDone) {
      numBg = 'var(--success)';
      numColor = '#fff';
      titleColor = 'var(--text-secondary)';
      subColor = 'var(--text-muted)';
    }

    return {
      stepItem: { ...styles.stepItem, background: bg },
      stepNumber: { ...styles.stepNumber, background: numBg, color: numColor },
      stepTitle: { ...styles.stepTitle, color: titleColor },
      stepSubtitle: { ...styles.stepSubtitle, color: subColor },
    };
  };

  return (
    <div style={styles.container}>
      {/* 左侧步骤导航 */}
      <nav style={styles.sidebar}>
        <div style={styles.logo}>
          <div style={styles.logoText}>⚡ CC 一键部署</div>
          <div style={styles.logoSub}>Claude Code 链路自动化配置</div>
        </div>
        <ul style={styles.stepList}>
          {steps.map((step, index) => {
            const s = getStepStyle(index);
            const isDone = index < currentStep;
            return (
              <li
                key={step.id}
                style={s.stepItem}
                onClick={() => onStepClick(index)}
                title={step.subtitle}
              >
                <div style={s.stepNumber}>
                  {isDone ? '✓' : index + 1}
                </div>
                <div style={styles.stepInfo}>
                  <span style={s.stepTitle}>{step.title}</span>
                  <span style={s.stepSubtitle}>{step.subtitle}</span>
                </div>
              </li>
            );
          })}
        </ul>

        {/* 底部版本信息 */}
        <div style={{ marginTop: 'auto', padding: '16px 24px', fontSize: 11, color: 'var(--text-muted)' }}>
          v1.0.0 · Made with ❤️
        </div>
      </nav>

      {/* 右侧内容区 */}
      <main style={styles.content}>
        {children}
      </main>
    </div>
  );
}
