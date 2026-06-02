import React, { useEffect, useState, useCallback } from 'react';

const styles = {
  container: { flex: 1, display: 'flex', flexDirection: 'column' },
  header: { marginBottom: 24 },
  title: { fontSize: 22, fontWeight: 700, marginBottom: 6 },
  desc: { fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 },
  checkGrid: { display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 },
  checkItem: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '12px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)', transition: 'all var(--transition)',
  },
  checkLeft: { display: 'flex', alignItems: 'center', gap: 12 },
  checkIcon: { fontSize: 20, width: 24, textAlign: 'center' },
  checkName: { fontSize: 14, fontWeight: 500 },
  checkVersion: { fontSize: 12, color: 'var(--text-muted)', marginTop: 2 },
  actions: { display: 'flex', gap: 10, marginTop: 'auto', paddingTop: 20 },
  terminalBox: { marginBottom: 16 },
  statusText: { fontSize: 13, color: 'var(--text-secondary)', marginTop: 8 },
};

// 组件定义
const ITEMS = [
  { key: 'nodejs', name: 'Node.js', desc: 'JavaScript 运行时，cc-connect 依赖', required: true },
  { key: 'npm', name: 'npm', desc: 'Node.js 包管理器', required: true },
  { key: 'claudeCode', name: 'Claude Code', desc: 'Anthropic AI 编程助手 CLI', required: true },
  { key: 'ccconnect', name: 'cc-connect', desc: 'IM 桥接服务', required: true },
  { key: 'ccswitch', name: 'CC-Switch', desc: '模型路由桌面工具', required: false },
  { key: 'git', name: 'Git', desc: '版本控制（建议安装）', required: false },
];

export default function StepEnvCheck({ envData, setEnvData, onNext }) {
  const [checking, setChecking] = useState(false);
  const [installing, setInstalling] = useState(null); // 正在安装的组件 key
  const [terminalLines, setTerminalLines] = useState([]);

  const runCheck = useCallback(async () => {
    setChecking(true);
    setTerminalLines([]);
    try {
      const result = await window.electronAPI.checkEnvironment();
      setEnvData(result);
    } catch (err) {
      setTerminalLines(prev => [...prev, { type: 'stderr', text: `检测失败: ${err.message}` }]);
    }
    setChecking(false);
  }, [setEnvData]);

  useEffect(() => {
    if (!envData) runCheck();
  }, [envData, runCheck]);

  // 监听安装进度
  useEffect(() => {
    const unsub = window.electronAPI.onTerminalOutput((data) => {
      setTerminalLines(prev => [...prev.slice(-50), data]);
    });
    return unsub;
  }, []);

  const handleInstall = async (key) => {
    setInstalling(key);
    setTerminalLines([]);
    try {
      if (key === 'nodejs') await window.electronAPI.installNodeJS();
      else if (key === 'ccconnect') await window.electronAPI.installCCConnect();
      else if (key === 'ccswitch') await window.electronAPI.installCCSwitch();
      // 安装完成后重新检测
      await runCheck();
    } catch (err) {
      setTerminalLines(prev => [...prev, { type: 'stderr', text: `安装失败: ${err.message}` }]);
    }
    setInstalling(null);
  };

  const getStatusIcon = (item) => {
    if (!envData) return '⏳';
    const info = envData[item.key];
    if (!info || !info.installed) {
      return item.required ? '❌' : '⚠️';
    }
    return '✅';
  };

  const getStatusBadge = (item) => {
    if (!envData) return null;
    const info = envData[item.key];
    if (!info || !info.installed) {
      return item.required
        ? { text: '未安装', className: 'badge-error' }
        : { text: '未安装', className: 'badge-warning' };
    }
    return { text: info.version || '已安装', className: 'badge-success' };
  };

  const canInstall = (key) => {
    if (key === 'git') return false; // git 建议手动安装
    return true;
  };

  const getInstallLabel = (key) => {
    if (key === 'nodejs') return '安装 Node.js';
    if (key === 'ccconnect') return '安装 cc-connect';
    if (key === 'ccswitch') return '下载 CC-Switch';
    return '安装';
  };

  const allRequiredInstalled = envData
    && ITEMS.filter(i => i.required).every(i => envData[i.key]?.installed);

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>🔍 环境检测</h2>
        <p style={styles.desc}>
          检测你的系统是否已安装完整的 Claude Code 工作链路所需组件。
          标记为 <span style={{ color: 'var(--error)' }}>❌</span> 的为必需，<span style={{ color: 'var(--warning)' }}>⚠️</span> 的为建议安装。
        </p>
      </div>

      {/* 检测项列表 */}
      <div style={styles.checkGrid}>
        {ITEMS.map(item => {
          const badge = getStatusBadge(item);
          const isMissing = envData && (!envData[item.key] || !envData[item.key].installed);
          return (
            <div key={item.key} style={styles.checkItem}>
              <div style={styles.checkLeft}>
                <span style={styles.checkIcon}>{getStatusIcon(item)}</span>
                <div>
                  <div style={styles.checkName}>{item.name}</div>
                  <div style={styles.checkVersion}>{item.desc}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {badge && <span className={`badge ${badge.className}`}>{badge.text}</span>}
                {isMissing && canInstall(item.key) && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleInstall(item.key)}
                    disabled={installing === item.key}
                  >
                    {installing === item.key ? (
                      <><span className="spinner" /> 安装中</>
                    ) : getInstallLabel(item.key)}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 终端输出 */}
      {terminalLines.length > 0 && (
        <div style={styles.terminalBox}>
          <div className="terminal">
            {terminalLines.map((line, i) => (
              <div key={i} className={line.type}>{line.text}</div>
            ))}
          </div>
        </div>
      )}

      {/* 操作按钮 */}
      <div style={styles.actions}>
        <button
          className="btn btn-secondary"
          onClick={runCheck}
          disabled={checking}
        >
          {checking ? <><span className="spinner" /> 检测中</> : '🔄 重新检测'}
        </button>
        <div style={{ flex: 1 }} />
        <button
          className="btn btn-primary btn-lg"
          onClick={onNext}
          disabled={!allRequiredInstalled}
        >
          {allRequiredInstalled ? '下一步 →' : '请先安装必需组件'}
        </button>
      </div>
    </div>
  );
}
