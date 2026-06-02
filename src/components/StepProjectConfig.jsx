import React, { useState } from 'react';

const styles = {
  container: { flex: 1, display: 'flex', flexDirection: 'column' },
  header: { marginBottom: 24 },
  title: { fontSize: 22, fontWeight: 700, marginBottom: 6 },
  desc: { fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 },
  form: { display: 'flex', flexDirection: 'column', gap: 16, flex: 1 },
  field: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' },
  hint: { fontSize: 12, color: 'var(--text-muted)' },
  dirRow: { display: 'flex', gap: 8, alignItems: 'flex-end' },
  dirInput: { flex: 1 },
  card: {
    background: 'var(--info-bg)', border: '1px solid rgba(59,130,246,0.3)',
    borderRadius: 'var(--radius)', padding: 16, marginTop: 8,
  },
  cardTitle: { fontSize: 13, fontWeight: 600, color: 'var(--info)', marginBottom: 6 },
  cardText: { fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 },
  actions: { display: 'flex', gap: 10, marginTop: 'auto', paddingTop: 20 },
};

export default function StepProjectConfig({ config, setConfig, onNext, onPrev }) {
  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState(null);

  const updateField = (field, value) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleSelectDir = async () => {
    const dir = await window.electronAPI.selectDirectory();
    if (dir) updateField('workDir', dir);
  };

  const handleSave = async () => {
    if (!config.projectName.trim() || !config.workDir.trim()) {
      setSaveResult({ type: 'error', text: '请填写项目名和工作目录' });
      return;
    }
    setSaving(true);
    setSaveResult(null);
    try {
      const result = await window.electronAPI.saveProjectConfig({
        projectName: config.projectName.trim(),
        workDir: config.workDir.trim(),
      });
      if (result.success) {
        setSaveResult({ type: 'success', text: `✅ 项目配置已保存到 ${result.configFile}` });
      } else {
        setSaveResult({ type: 'error', text: `❌ 保存失败: ${result.error}` });
      }
    } catch (err) {
      setSaveResult({ type: 'error', text: `❌ 错误: ${err.message}` });
    }
    setSaving(false);
  };

  const isValid = config.projectName.trim() && config.workDir.trim();

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>📁 项目配置</h2>
        <p style={styles.desc}>
          配置 cc-connect 项目信息。工作目录是 Claude Code 执行命令时的根目录，
          通常设置为你的用户目录或项目目录。
        </p>
      </div>

      <div style={styles.form}>
        {/* 项目名 */}
        <div style={styles.field}>
          <label style={styles.label}>项目名称</label>
          <input
            className="input"
            type="text"
            placeholder="my-project"
            value={config.projectName}
            onChange={e => updateField('projectName', e.target.value)}
          />
          <span style={styles.hint}>用于在 cc-connect 中标识此项目，支持英文、数字和连字符</span>
        </div>

        {/* 工作目录 */}
        <div style={styles.field}>
          <label style={styles.label}>工作目录</label>
          <div style={styles.dirRow}>
            <div style={styles.dirInput}>
              <input
                className="input"
                type="text"
                placeholder="C:\Users\YourName"
                value={config.workDir}
                onChange={e => updateField('workDir', e.target.value)}
              />
            </div>
            <button className="btn btn-secondary" onClick={handleSelectDir}>
              📂 浏览
            </button>
          </div>
          <span style={styles.hint}>
            Claude Code 将在此目录下执行命令和读写文件
          </span>
        </div>

        {/* 说明卡片 */}
        <div style={styles.card}>
          <div style={styles.cardTitle}>💡 工作目录说明</div>
          <div style={styles.cardText}>
            <strong>推荐设置：</strong>设置为你的用户目录（如 <code>C:\Users\Sage</code>），
            这样在微信中可以通过自然语言让 Claude Code 访问你目录下的任意项目。
            <br /><br />
            当然也可以设置为具体项目的路径（如 <code>D:\MyProject\my-app</code>），
            限制 Claude Code 仅在该项目范围内工作。
          </div>
        </div>

        {/* 保存结果 */}
        {saveResult && (
          <div className={`badge ${saveResult.type === 'success' ? 'badge-success' : 'badge-error'}`}
               style={{ padding: '8px 14px' }}>
            {saveResult.text}
          </div>
        )}
      </div>

      {/* 操作按钮 */}
      <div style={styles.actions}>
        <button className="btn btn-secondary" onClick={onPrev}>← 上一步</button>
        <div style={{ flex: 1 }} />
        <button
          className="btn btn-secondary"
          onClick={handleSave}
          disabled={saving || !isValid}
        >
          {saving ? <><span className="spinner" /> 保存中</> : '💾 保存到 cc-connect'}
        </button>
        <button className="btn btn-primary btn-lg" onClick={onNext}>
          下一步 →
        </button>
      </div>
    </div>
  );
}
