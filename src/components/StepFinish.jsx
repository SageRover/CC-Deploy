import React, { useState } from 'react';

const styles = {
  container: {
    flex: 1, display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', textAlign: 'center',
  },
  icon: { fontSize: 64, marginBottom: 16 },
  title: {
    fontSize: 28, fontWeight: 700, marginBottom: 8,
    background: 'linear-gradient(135deg, #22c55e, #6366f1, #a855f7)',
    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
  },
  subtitle: { fontSize: 15, color: 'var(--text-secondary)', marginBottom: 32, lineHeight: 1.6 },
  summary: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', padding: 20, marginBottom: 32,
    textAlign: 'left', minWidth: 400,
  },
  summaryTitle: { fontSize: 14, fontWeight: 600, marginBottom: 12 },
  summaryRow: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13,
  },
  summaryLabel: { color: 'var(--text-secondary)' },
  summaryValue: { fontWeight: 500 },
  quickTips: {
    background: 'var(--info-bg)', border: '1px solid rgba(59,130,246,0.3)',
    borderRadius: 'var(--radius)', padding: 16, marginBottom: 32,
    textAlign: 'left', minWidth: 400,
  },
  tipsTitle: { fontSize: 14, fontWeight: 600, color: 'var(--info)', marginBottom: 10 },
  tipItem: {
    display: 'flex', alignItems: 'flex-start', gap: 8,
    padding: '4px 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5,
  },
  tipIcon: { flexShrink: 0, width: 20, textAlign: 'center' },
  actions: { display: 'flex', gap: 12 },
  wechatDemo: {
    background: 'var(--success-bg)', border: '1px solid rgba(34,197,94,0.3)',
    borderRadius: 'var(--radius)', padding: 16, marginBottom: 24,
    textAlign: 'left', minWidth: 400,
  },
  demoTitle: { fontSize: 14, fontWeight: 600, color: 'var(--success)', marginBottom: 10 },
  chatBubble: {
    padding: '8px 12px', borderRadius: 'var(--radius-sm)', marginBottom: 6,
    fontSize: 13, maxWidth: '80%',
  },
};

export default function StepFinish({ envData, modelConfig, projectConfig, serviceData, onRestart }) {
  const [showCopied, setShowCopied] = useState(false);

  const handleCopySummary = () => {
    const text = [
      'CC 一键部署 — 配置摘要',
      '━━━━━━━━━━━━━━━━━━',
      `模型供应商: ${modelConfig.provider}`,
      `模型映射: Haiku→${modelConfig.haikuModel}, Sonnet→${modelConfig.sonnetModel}, Opus→${modelConfig.opusModel}`,
      `项目名: ${projectConfig.projectName}`,
      `工作目录: ${projectConfig.workDir}`,
      '',
      '微信中使用:',
      '  发送消息给 Bot 即可指挥 Claude Code 编程',
      '  /new [名称] — 开启新会话',
      '  /list — 列出会话',
      '  /help — 查看所有命令',
      '',
      '管理命令:',
      '  cc-connect daemon status — 查看状态',
      '  cc-connect daemon logs -f — 查看日志',
    ].join('\n');

    navigator.clipboard.writeText(text).then(() => {
      setShowCopied(true);
      setTimeout(() => setShowCopied(false), 2000);
    });
  };

  const handleOpenDocs = (url) => {
    window.electronAPI.openExternal(url);
  };

  return (
    <div style={styles.container}>
      <div style={styles.icon}>🎉</div>
      <h2 style={styles.title}>部署完成！</h2>
      <p style={styles.subtitle}>
        你的 Claude Code 完整链路已配置就绪。<br />
        现在可以在微信上直接指挥 AI 编程助手了！
      </p>

      {/* 对话示例 */}
      <div style={styles.wechatDemo}>
        <div style={styles.demoTitle}>💬 微信中试试这样发消息：</div>
        <div style={{ ...styles.chatBubble, background: 'var(--bg-hover)', marginLeft: 'auto' }}>
          👤 帮我看看当前项目结构
        </div>
        <div style={{ ...styles.chatBubble, background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}>
          🤖 正在查看当前目录...（展示项目文件树）
        </div>
        <div style={{ ...styles.chatBubble, background: 'var(--bg-hover)', marginLeft: 'auto' }}>
          👤 /new bug-fix
        </div>
        <div style={{ ...styles.chatBubble, background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}>
          🤖 已创建新会话: bug-fix
        </div>
      </div>

      {/* 配置摘要 */}
      <div style={styles.summary}>
        <div style={styles.summaryTitle}>📋 配置摘要</div>
        <div style={styles.summaryRow}>
          <span style={styles.summaryLabel}>模型供应商</span>
          <span style={styles.summaryValue}>{modelConfig.provider}</span>
        </div>
        <div style={styles.summaryRow}>
          <span style={styles.summaryLabel}>Haiku →</span>
          <span style={styles.summaryValue}>{modelConfig.haikuModel}</span>
        </div>
        <div style={styles.summaryRow}>
          <span style={styles.summaryLabel}>Sonnet →</span>
          <span style={styles.summaryValue}>{modelConfig.sonnetModel}</span>
        </div>
        <div style={styles.summaryRow}>
          <span style={styles.summaryLabel}>Opus →</span>
          <span style={styles.summaryValue}>{modelConfig.opusModel}</span>
        </div>
        <div style={styles.summaryRow}>
          <span style={styles.summaryLabel}>项目名</span>
          <span style={styles.summaryValue}>{projectConfig.projectName}</span>
        </div>
        <div style={styles.summaryRow}>
          <span style={styles.summaryLabel}>工作目录</span>
          <span style={styles.summaryValue}>{projectConfig.workDir}</span>
        </div>
      </div>

      {/* 快捷提示 */}
      <div style={styles.quickTips}>
        <div style={styles.tipsTitle}>💡 常用微信命令速查</div>
        {[
          { icon: '💬', text: '直接发消息 — 让 Claude Code 执行任务' },
          { icon: '/', text: '/new [名称] — 开启新会话' },
          { icon: '/', text: '/list — 列出所有会话' },
          { icon: '/', text: '/switch — 切换活跃会话' },
          { icon: '/', text: '/help — 查看所有可用命令' },
          { icon: '🔧', text: '回复 allow / deny — 管理工具权限' },
        ].map((tip, i) => (
          <div key={i} style={styles.tipItem}>
            <span style={styles.tipIcon}>{tip.icon}</span>
            <span>{tip.text}</span>
          </div>
        ))}
      </div>

      {/* 操作按钮 */}
      <div style={styles.actions}>
        <button className="btn btn-secondary" onClick={handleCopySummary}>
          {showCopied ? '✅ 已复制' : '📋 复制配置摘要'}
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => handleOpenDocs('https://github.com/chenhg5/cc-connect/blob/main/INSTALL.md')}
        >
          📖 cc-connect 文档
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => handleOpenDocs('https://github.com/farion1231/cc-switch')}
        >
          📖 CC-Switch 文档
        </button>
        <button className="btn btn-primary" onClick={onRestart}>
          🔄 重新配置
        </button>
      </div>
    </div>
  );
}
