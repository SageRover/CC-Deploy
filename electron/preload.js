const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // 环境检测
  checkEnvironment: () => ipcRenderer.invoke('check-environment'),

  // 安装
  installNodeJS: () => ipcRenderer.invoke('install-nodejs'),
  installCCConnect: () => ipcRenderer.invoke('install-cconnect'),
  installCCSwitch: () => ipcRenderer.invoke('install-ccswitch'),

  // 模型配置
  saveModelConfig: (config) => ipcRenderer.invoke('save-model-config', config),
  loadModelConfig: () => ipcRenderer.invoke('load-model-config'),

  // 项目配置
  saveProjectConfig: (config) => ipcRenderer.invoke('save-project-config', config),
  loadProjectConfig: () => ipcRenderer.invoke('load-project-config'),

  // 微信扫码
  setupWechat: (projectName) => ipcRenderer.invoke('setup-wechat', projectName),

  // 服务管理
  startCCConnect: () => ipcRenderer.invoke('start-cconnect'),
  stopCCConnect: () => ipcRenderer.invoke('stop-cconnect'),
  checkCCConnectStatus: () => ipcRenderer.invoke('check-cconnect-status'),

  // 守护进程
  daemonInstall: () => ipcRenderer.invoke('daemon-install'),
  daemonStart: () => ipcRenderer.invoke('daemon-start'),
  daemonStop: () => ipcRenderer.invoke('daemon-stop'),
  daemonStatus: () => ipcRenderer.invoke('daemon-status'),
  daemonRestart: () => ipcRenderer.invoke('daemon-restart'),

  // 工具
  selectDirectory: () => ipcRenderer.invoke('select-directory'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),
  writeFile: (filePath, content) => ipcRenderer.invoke('write-file', filePath, content),
  fileExists: (filePath) => ipcRenderer.invoke('file-exists', filePath),

  // 事件监听（主进程 → 渲染进程）
  onInstallProgress: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('install-progress', handler);
    return () => ipcRenderer.removeListener('install-progress', handler);
  },
  onTerminalOutput: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('terminal-output', handler);
    return () => ipcRenderer.removeListener('terminal-output', handler);
  },
  onQRCodeReady: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('qrcode-ready', handler);
    return () => ipcRenderer.removeListener('qrcode-ready', handler);
  },
  onServiceStatus: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('service-status', handler);
    return () => ipcRenderer.removeListener('service-status', handler);
  },
});
