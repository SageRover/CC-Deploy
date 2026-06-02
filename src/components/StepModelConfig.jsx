import React, { useState } from 'react';

const PROVIDERS = [
  { value: 'deepseek', label: 'DeepSeek', apiBase: 'https://api.deepseek.com/v1' },
  { value: 'openai', label: 'OpenAI', apiBase: 'https://api.openai.com/v1' },
  { value: 'zhipu', label: '智谱 GLM', apiBase: 'https://open.bigmodel.cn/api/paas/v4' },
  { value: 'qwen', label: '千问 (Qwen)', apiBase: 'https://dashscope.aliyuncs.com/compatible-mode/v1' },
  { value: 'moonshot', label: 'Moonshot (Kimi)', apiBase: 'https://api.moonshot.cn/v1' },
  { value: 'anthropic', label: 'Anthropic', apiBase: 'https://api.anthropic.com' },
  { value: 'google', label: 'Google Gemini', apiBase: 'https://generativelanguage.googleapis.com/v1beta' },
  { value: 'siliconflow', label: '硅基流动', apiBase: 'https://api.siliconflow.cn/v1' },
  { value: 'doubao', label: '字节豆包', apiBase: 'https://ark.cn-beijing.volces.com/api/v3' },
  { value: 'custom', label: '自定义', apiBase: '' },
];

const styles = {
  container: { flex: 1, display: 'flex', flexDirection: 'column' },
  header: { marginBottom: 24 },
  title: { fontSize: 22, fontWeight: 700, marginBottom: 6 },
  desc: { fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 },
  form: { display: 'flex', flexDirection: 'column', gap: 16, flex: 1 },
  field: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' },
  hint: { fontSize: 12, color: 'var(--text-muted)' },
  row: { display: 'flex', gap: 16 },
  col: { flex: 1, display: 'flex', flexDirection: 'column', gap: 6 },
  card: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', padding: 18,
  },
  mappingTable: { width: '100%', borderCollapse: 'collapse', marginTop: 8 },
  th: {
    textAlign: 'left', padding: '8px 12px', borderBottom: '1px solid var(--border)',
    fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)',
  },
  td: { padding: '8px 12px', borderBottom: '1px solid var(--border)', fontSize: 13 },
  actions: { display: 'flex', gap: 10, marginTop: 'auto', paddingTop: 20 },
};

export default function StepModelConfig({ config, setConfig, onNext, onPrev }) {
  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState(null);

  const updateField = (field, value) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleProviderChange = (value) => {
    const provider = PROVIDERS.find(p => p.value === value);
    setConfig(prev => ({
      ...prev,
      provider: value,
      apiBase: provider ? provider.apiBase : prev.apiBase,
    }));
  };

  const handleSave = async () => {
    if (!config.apiKey.trim()) {
      setSaveResult({ type: 'error', text: '请输入 API Key' });
      return;
    }
    setSaving(true);
    setSaveResult(null);
    try {
      const result = await window.electronAPI.saveModelConfig({
        provider: config.provider,
        apiKey: config.apiKey.trim(),
        apiBase: config.apiBase.trim(),
        modelMapping: {
          haiku: config.haikuModel.trim(),
          sonnet: config.sonnetModel.trim(),
          opus: config.opusModel.trim(),
        },
      });
      if (result.success) {
        setSaveResult({ type: 'success', text: `✅ 配置已保存到 CC-Switch` });
      } else {
        setSaveResult({ type: 'error', text: `❌ 保存失败: ${result.error}` });
      }
    } catch (err) {
      setSaveResult({ type: 'error', text: `❌ 错误: ${err.message}` });
    }
    setSaving(false);
  };

  const isValid = config.apiKey.trim() && config.haikuModel.trim()
    && config.sonnetModel.trim() && config.opusModel.trim();

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>⚙️ 模型配置</h2>
        <p style={styles.desc}>
          配置 CC-Switch 模型路由。选择你的模型供应商并填写 API Key，
          设置 Claude Code 三类模型到供应商模型的映射关系。
        </p>
      </div>

      <div style={styles.form}>
        {/* 供应商选择 */}
        <div style={styles.row}>
          <div style={styles.col}>
            <div style={styles.field}>
              <label style={styles.label}>模型供应商</label>
              <select
                className="select"
                value={config.provider}
                onChange={e => handleProviderChange(e.target.value)}
              >
                {PROVIDERS.map(p => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={styles.col}>
            <div style={styles.field}>
              <label style={styles.label}>API 端点</label>
              <input
                className="input"
                type="text"
                placeholder="https://api.xxx.com/v1"
                value={config.apiBase}
                onChange={e => updateField('apiBase', e.target.value)}
              />
              <span style={styles.hint}>选择供应商后自动填充，可手动修改</span>
            </div>
          </div>
        </div>

        {/* API Key */}
        <div style={styles.field}>
          <label style={styles.label}>API Key</label>
          <input
            className="input"
            type="password"
            placeholder="sk-xxxxxxxx"
            value={config.apiKey}
            onChange={e => updateField('apiKey', e.target.value)}
          />
          <span style={styles.hint}>
            密钥仅存储在本地配置文件中，不会上传
          </span>
        </div>

        {/* 模型映射 */}
        <div style={styles.card}>
          <label style={{ ...styles.label, marginBottom: 8, display: 'block' }}>
            模型映射关系
          </label>
          <span style={styles.hint}>
            将 Claude Code 的三类内置模型映射到你的供应商模型
          </span>
          <table style={styles.mappingTable}>
            <thead>
              <tr>
                <th style={styles.th}>Claude Code 模型</th>
                <th style={styles.th}>用途</th>
                <th style={styles.th}>映射到供应商模型</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={styles.td}><code>Haiku</code></td>
                <td style={styles.td}>快速轻量任务</td>
                <td style={styles.td}>
                  <input
                    className="input"
                    type="text"
                    placeholder="如 deepseek-v4-flash"
                    value={config.haikuModel}
                    onChange={e => updateField('haikuModel', e.target.value)}
                    style={{ maxWidth: 240 }}
                  />
                </td>
              </tr>
              <tr>
                <td style={styles.td}><code>Sonnet</code></td>
                <td style={styles.td}>日常编程主力</td>
                <td style={styles.td}>
                  <input
                    className="input"
                    type="text"
                    placeholder="如 deepseek-v4-pro"
                    value={config.sonnetModel}
                    onChange={e => updateField('sonnetModel', e.target.value)}
                    style={{ maxWidth: 240 }}
                  />
                </td>
              </tr>
              <tr>
                <td style={styles.td}><code>Opus</code></td>
                <td style={styles.td}>复杂推理任务</td>
                <td style={styles.td}>
                  <input
                    className="input"
                    type="text"
                    placeholder="如 deepseek-v4-pro"
                    value={config.opusModel}
                    onChange={e => updateField('opusModel', e.target.value)}
                    style={{ maxWidth: 240 }}
                  />
                </td>
              </tr>
            </tbody>
          </table>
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
          {saving ? <><span className="spinner" /> 保存中</> : '💾 保存配置到 CC-Switch'}
        </button>
        <button className="btn btn-primary btn-lg" onClick={onNext}>
          下一步 →
        </button>
      </div>
    </div>
  );
}
