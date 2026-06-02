import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';

const styles = {
  container: { flex: 1, display: 'flex', flexDirection: 'column' },
  header: { marginBottom: 24 },
  title: { fontSize: 22, fontWeight: 700, marginBottom: 6 },
  desc: { fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 },
  content: { flex: 1, display: 'flex', gap: 24 },
  leftPanel: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
  rightPanel: { flex: 1, display: 'flex', flexDirection: 'column' },
  qrContainer: {
    background: '#fff', padding: 20, borderRadius: 'var(--radius)',
    border: '2px solid var(--accent)', boxShadow: '0 0 30px var(--accent-glow)',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
  },
  qrPlaceholder: {
    width: 220, height: 220, display: 'flex', alignItems: 'center',
    justifyContent: 'center', color: 'var(--text-muted)', fontSize: 14,
    border: '2px dashed var(--border)', borderRadius: 'var(--radius)',
  },
  qrCaption: { fontSize: 13, color: '#333', fontWeight: 500, textAlign: 'center' },
  qrHint: { fontSize: 12, color: '#666', textAlign: 'center' },
  statusBox: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', padding: 16, marginBottom: 12,
  },
  statusTitle: { fontSize: 14, fontWeight: 600, marginBottom: 8 },
  statusText: { fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 },
  steps: { display: 'flex', flexDirection: 'column', gap: 8 },
  stepItem: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 },
  stepNum: {
    width: 22, height: 22, borderRadius: '50%', display: 'flex',
    alignItems: 'center', justifyContent: 'center', fontSize: 11,
    fontWeight: 600, flexShrink: 0,
  },
  actions: { display: 'flex', gap: 10, marginTop: 'auto', paddingTop: 20 },
};

export default function StepWechatBind({ projectName, data, setData, onNext, onPrev }) {
  const [status, setStatus] = useState('idle'); // idle | setting-up | waiting-scan | scanned | done | error
  const [terminalLines, setTerminalLines] = useState([]);
  const [qrUrl, setQrUrl] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const canvasRef = useRef(null);

  // 监听终端输出
  useEffect(() => {
    const unsub = window.electronAPI.onTerminalOutput((data) => {
      setTerminalLines(prev => [...prev.slice(-100), data]);
    });
    return unsub;
  }, []);

  // 监听二维码就绪事件
  useEffect(() => {
    const unsub = window.electronAPI.onQRCodeReady((qrData) => {
      console.log('QR Code data received:', qrData);
      if (qrData.type === 'url') {
        setQrUrl(qrData.data);
        setStatus('waiting-scan');
      } else if (qrData.type === 'ascii') {
        // ASCII 二维码 — 已经作为文本显示在终端中
        setStatus('waiting-scan');
      } else if (qrData.type === 'base64') {
        setQrUrl(qrData.data);
        setStatus('waiting-scan');
      }
    });
    return unsub;
  }, []);

  // 当 qrUrl 变化时渲染二维码
  useEffect(() => {
    if (qrUrl && canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, qrUrl, {
        width: 220,
        margin: 2,
        color: { dark: '#000', light: '#fff' },
      }).catch(err => {
        console.error('QR render error:', err);
      });
    }
  }, [qrUrl]);

  const handleSetup = async () => {
    setStatus('setting-up');
    setTerminalLines([]);
    setQrUrl(null);
    setErrorMsg(null);

    try {
      const result = await window.electronAPI.setupWechat(projectName);
      setData(result);

      if (result.success) {
        setStatus('done');
      } else {
        setStatus('error');
        setErrorMsg(result.error || '微信绑定设置失败');
      }
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message);
    }
  };

  const handleStartService = async () => {
    try {
      await window.electronAPI.startCCConnect();
    } catch (err) {
      setErrorMsg('启动服务失败: ' + err.message);
    }
  };

  const isDone = status === 'done';
  const isProcessing = status === 'setting-up' || status === 'waiting-scan';

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>📱 微信扫码绑定</h2>
        <p style={styles.desc}>
          运行 cc-connect 微信设置命令，扫描二维码将微信 Bot 与 Claude Code 连接。
          这是唯一需要你拿出手机操作的步骤。
        </p>
      </div>

      <div style={styles.content}>
        {/* 左侧：二维码 */}
        <div style={styles.leftPanel}>
          {qrUrl ? (
            <div style={styles.qrContainer}>
              <canvas ref={canvasRef} />
              <div style={styles.qrCaption}>📷 请使用微信扫描二维码</div>
              <div style={styles.qrHint}>扫描后给 Bot 发送任意消息完成绑定</div>
            </div>
          ) : (
            <div style={{ ...styles.qrContainer, border: '2px dashed var(--border)', boxShadow: 'none' }}>
              <div style={styles.qrPlaceholder}>
                {isProcessing ? (
                  <div style={{ textAlign: 'center' }}>
                    <span className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} />
                    <div style={{ marginTop: 12 }}>生成二维码中...</div>
                  </div>
                ) : isDone ? (
                  <div style={{ textAlign: 'center', color: 'var(--success)' }}>
                    <div style={{ fontSize: 48 }}>✅</div>
                    <div style={{ marginTop: 8 }}>绑定完成!</div>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 48 }}>📱</div>
                    <div style={{ marginTop: 8 }}>点击右侧按钮生成二维码</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 右侧：状态和操作 */}
        <div style={styles.rightPanel}>
          {/* 操作步骤 */}
          <div style={styles.statusBox}>
            <div style={styles.statusTitle}>📋 操作步骤</div>
            <div style={styles.steps}>
              {[
                { num: 1, text: '点击「生成二维码」按钮', done: status !== 'idle' },
                { num: 2, text: '用手机微信扫描左侧二维码', done: status === 'waiting-scan' || status === 'done' },
                { num: 3, text: '在微信上给 Bot 发送任意消息', done: status === 'done' },
                { num: 4, text: '确认绑定成功后继续下一步', done: status === 'done' },
              ].map(step => (
                <div key={step.num} style={styles.stepItem}>
                  <div style={{
                    ...styles.stepNum,
                    background: step.done ? 'var(--success)' : 'var(--bg-hover)',
                    color: step.done ? '#fff' : 'var(--text-muted)',
                  }}>
                    {step.done ? '✓' : step.num}
                  </div>
                  <span style={{ color: step.done ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                    {step.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 当前状态 */}
          {status !== 'idle' && (
            <div style={styles.statusBox}>
              <div style={styles.statusTitle}>
                状态：
                <span className={`badge ${
                  status === 'done' ? 'badge-success' :
                  status === 'error' ? 'badge-error' :
                  'badge-info'
                }`}>
                  {status === 'setting-up' ? '设置中' :
                   status === 'waiting-scan' ? '等待扫码' :
                   status === 'done' ? '已完成' :
                   status === 'error' ? '失败' : status}
                </span>
              </div>
              {errorMsg && (
                <div style={{ ...styles.statusText, color: 'var(--error)' }}>❌ {errorMsg}</div>
              )}
            </div>
          )}

          {/* 终端输出 */}
          {terminalLines.length > 0 && (
            <div className="terminal" style={{ flex: 1 }}>
              {terminalLines.map((line, i) => (
                <div key={i} className={line.type}>{line.text}</div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 操作按钮 */}
      <div style={styles.actions}>
        <button className="btn btn-secondary" onClick={onPrev} disabled={isProcessing}>
          ← 上一步
        </button>
        <div style={{ flex: 1 }} />
        {!isDone && (
          <button
            className="btn btn-primary btn-lg"
            onClick={handleSetup}
            disabled={isProcessing}
          >
            {isProcessing ? <><span className="spinner" /> 设置中</> : '📱 生成二维码'}
          </button>
        )}
        {isDone && (
          <button className="btn btn-secondary" onClick={handleStartService}>
            ▶️ 启动 cc-connect 服务
          </button>
        )}
        <button
          className="btn btn-primary btn-lg"
          onClick={onNext}
          disabled={!isDone}
        >
          下一步 →
        </button>
      </div>
    </div>
  );
}
