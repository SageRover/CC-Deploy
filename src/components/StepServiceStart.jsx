import React, { useState, useEffect, useCallback } from 'react';

const styles = {
  container: { flex: 1, display: 'flex', flexDirection: 'column' },
  header: { marginBottom: 24 },
  title: { fontSize: 22, fontWeight: 700, marginBottom: 6 },
  desc: { fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, flex: 1 },
  card: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', padding: 20, display: 'flex', flexDirection: 'column', gap: 12,
  },
  cardHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 15, fontWeight: 600 },
  cardDesc: { fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 },
  cardActions: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto' },
  statusDot: {
    width: 10, height: 10, borderRadius: '50%', display: 'inline-block',
  },
  terminalBox: { marginTop: 16 },
  actions: { display: 'flex', gap: 10, marginTop: 20, paddingTop: 16 },
  logLabel: { fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8 },
};

export default function StepServiceStart({ data, setData, onNext, onPrev }) {
  const [serviceRunning, setServiceRunning] = useState(false);
  const [daemonStatus, setDaemonStatus] = useState('unknown'); // unknown | installed | running | stopped
  const [terminalLines, setTerminalLines] = useState([]);
  const [processing, setProcessing] = useState(null); // 正在进行的操作

  useEffect(() => {
    const unsub = window.electronAPI.onTerminalOutput((data) => {
      setTerminalLines(prev => [...prev.slice(-80), data]);
    });
    return unsub;
  }, []);

  // 监听服务状态
  useEffect(() => {
    const unsub = window.electronAPI.onServiceStatus((data) => {
      setServiceRunning(data.running);
    });
    return unsub;
  }, []);

  // 初始化检查守护进程状态
  useEffect(() => {
    checkDaemonStatus();
    checkServiceStatus();
  }, []);

  const checkServiceStatus = async () => {
    try {
      const result = await window.electronAPI.checkCCConnectStatus();
      setServiceRunning(result.running);
    } catch (_) {}
  };

  const checkDaemonStatus = async () => {
    try {
      const result = await window.electronAPI.daemonStatus();
      if (result.success) {
        const out = result.output || '';
        if (out.includes('running') || out.includes('Running')) {
          setDaemonStatus('running');
        } else if (out.includes('stopped') || out.includes('Stopped')) {
          setDaemonStatus('stopped');
        } else if (out.includes('installed')) {
          setDaemonStatus('installed');
        } else {
          setDaemonStatus('installed');
        }
      } else {
        setDaemonStatus('unknown');
      }
    } catch (_) {
      setDaemonStatus('unknown');
    }
  };

  const handleStartService = async () => {
    setProcessing('start-service');
    try {
      const result = await window.electronAPI.startCCConnect();
      if (result.success) {
        setServiceRunning(true);
      }
    } catch (_) {}
    setProcessing(null);
  };

  const handleStopService = async () => {
    setProcessing('stop-service');
    try {
      await window.electronAPI.stopCCConnect();
      setServiceRunning(false);
    } catch (_) {}
    setProcessing(null);
  };

  const handleInstallDaemon = async () => {
    setProcessing('install-daemon');
    try {
      const result = await window.electronAPI.daemonInstall();
      if (result.success) {
        setDaemonStatus('installed');
      }
    } catch (_) {}
    setProcessing(null);
  };

  const handleStartDaemon = async () => {
    setProcessing('start-daemon');
    try {
      await window.electronAPI.daemonStart();
      setDaemonStatus('running');
    } catch (_) {}
    setProcessing(null);
  };

  const handleStopDaemon = async () => {
    setProcessing('stop-daemon');
    try {
      await window.electronAPI.daemonStop();
      setDaemonStatus('stopped');
    } catch (_) {}
    setProcessing(null);
  };

  const getStatusColor = (status) => {
    if (status === 'running') return 'var(--success)';
    if (status === 'stopped' || status === 'installed') return 'var(--warning)';
    return 'var(--text-muted)';
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>🚀 服务启动</h2>
        <p style={styles.desc}>
          启动 cc-connect 服务和守护进程。守护进程可配置开机自启，让服务长期稳定运行。
        </p>
      </div>

      <div style={styles.grid}>
        {/* cc-connect 实时服务 */}
        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <div style={styles.cardTitle}>
              <span style={{ ...styles.statusDot, background: serviceRunning ? 'var(--success)' : 'var(--text-muted)', marginRight: 8 }} />
              cc-connect 服务
            </div>
            <span className={`badge ${serviceRunning ? 'badge-success' : 'badge-warning'}`}>
              {serviceRunning ? '运行中' : '已停止'}
            </span>
          </div>
          <div style={styles.cardDesc}>
            前台运行 cc-connect，保持终端连接。适合调试和临时使用。
            <br />关闭本应用后此服务会停止。
          </div>
          <div style={styles.cardActions}>
            {!serviceRunning ? (
              <button
                className="btn btn-primary btn-sm"
                onClick={handleStartService}
                disabled={processing === 'start-service'}
              >
                {processing === 'start-service' ? <><span className="spinner" /> 启动中</> : '▶️ 启动服务'}
              </button>
            ) : (
              <button
                className="btn btn-danger btn-sm"
                onClick={handleStopService}
                disabled={processing === 'stop-service'}
              >
                {processing === 'stop-service' ? <><span className="spinner" /> 停止中</> : '⏹️ 停止服务'}
              </button>
            )}
          </div>
        </div>

        {/* 守护进程 */}
        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <div style={styles.cardTitle}>
              <span style={{ ...styles.statusDot, background: getStatusColor(daemonStatus), marginRight: 8 }} />
              守护进程
            </div>
            <span className={`badge ${
              daemonStatus === 'running' ? 'badge-success' :
              daemonStatus === 'unknown' ? 'badge-error' :
              'badge-warning'
            }`}>
              {daemonStatus === 'running' ? '运行中' :
               daemonStatus === 'stopped' ? '已停止' :
               daemonStatus === 'installed' ? '已安装' : '未安装'}
            </span>
          </div>
          <div style={styles.cardDesc}>
            后台守护进程，支持开机自启。适合长期运行。
            <br />安装后会在系统注册为 Windows 服务/计划任务。
          </div>
          <div style={styles.cardActions}>
            {daemonStatus === 'unknown' && (
              <button
                className="btn btn-primary btn-sm"
                onClick={handleInstallDaemon}
                disabled={processing === 'install-daemon'}
              >
                {processing === 'install-daemon' ? <><span className="spinner" /> 安装中</> : '⚙️ 安装守护进程'}
              </button>
            )}
            {(daemonStatus === 'installed' || daemonStatus === 'stopped') && (
              <button
                className="btn btn-success btn-sm"
                onClick={handleStartDaemon}
                disabled={processing === 'start-daemon'}
              >
                {processing === 'start-daemon' ? <><span className="spinner" /> 启动中</> : '▶️ 启动守护进程'}
              </button>
            )}
            {daemonStatus === 'running' && (
              <>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={handleStopDaemon}
                  disabled={processing === 'stop-daemon'}
                >
                  ⏹️ 停止
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={async () => {
                    try { await window.electronAPI.daemonRestart(); } catch (_) {}
                  }}
                >
                  🔄 重启
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 终端日志 */}
      {terminalLines.length > 0 && (
        <div style={styles.terminalBox}>
          <div style={styles.logLabel}>📋 操作日志</div>
          <div className="terminal">
            {terminalLines.map((line, i) => (
              <div key={i} className={line.type}>{line.text}</div>
            ))}
          </div>
        </div>
      )}

      {/* 操作按钮 */}
      <div style={styles.actions}>
        <button className="btn btn-secondary" onClick={onPrev}>← 上一步</button>
        <div style={{ flex: 1 }} />
        <button className="btn btn-primary btn-lg" onClick={onNext}>
          下一步 →
        </button>
      </div>
    </div>
  );
}
