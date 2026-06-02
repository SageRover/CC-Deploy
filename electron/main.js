const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const { spawn, exec } = require('child_process');
const fs = require('fs');
const os = require('os');

// ── 服务模块 ──
const checker = require('./services/checker');
const installer = require('./services/installer');
const ccswitchConfig = require('./services/ccswitch');
const ccconnectConfig = require('./services/cconnect');
const daemonManager = require('./services/daemon');
const { getQRCodeData } = require('./services/qrcode');
const { getEnhancedEnv } = require('./services/env');

let mainWindow = null;
let ccconnectProcess = null;

// ── 窗口创建 ──
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 860,
    height: 720,
    minWidth: 760,
    minHeight: 640,
    title: 'CC 一键部署向导',
    icon: path.join(__dirname, '..', 'resources', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    frame: true,
    autoHideMenuBar: true,
    backgroundColor: '#0f172a',
  });

  // 开发模式加载 Vite dev server，生产模式加载打包文件
  if (process.env.NODE_ENV === 'development' || process.argv.includes('--dev')) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
    // 清理子进程
    if (ccconnectProcess) {
      ccconnectProcess.kill();
      ccconnectProcess = null;
    }
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// ═══════════════════════════════════════════
//  IPC 通信处理
// ═══════════════════════════════════════════

// ── 环境检测 ──
ipcMain.handle('check-environment', async () => {
  return await checker.checkAll();
});

// ── 安装 Node.js ──
ipcMain.handle('install-nodejs', async () => {
  return await installer.installNodeJS((data) => {
    mainWindow?.webContents.send('install-progress', data);
  });
});

// ── 安装 cc-connect ──
ipcMain.handle('install-cconnect', async () => {
  return await installer.installCCConnect((data) => {
    mainWindow?.webContents.send('install-progress', data);
  });
});

// ── 安装 CC-Switch ──
ipcMain.handle('install-ccswitch', async () => {
  return await installer.installCCSwitch((data) => {
    mainWindow?.webContents.send('install-progress', data);
  });
});

// ── 保存模型配置 ──
ipcMain.handle('save-model-config', async (_event, config) => {
  return await ccswitchConfig.saveConfig(config);
});

// ── 获取已有模型配置 ──
ipcMain.handle('load-model-config', async () => {
  return await ccswitchConfig.loadConfig();
});

// ── 保存项目配置 ──
ipcMain.handle('save-project-config', async (_event, config) => {
  return await ccconnectConfig.saveProjectConfig(config);
});

// ── 获取已有项目配置 ──
ipcMain.handle('load-project-config', async () => {
  return await ccconnectConfig.loadProjectConfig();
});

// ── 微信扫码设置 ──
ipcMain.handle('setup-wechat', async (_event, projectName) => {
  return new Promise((resolve) => {
    mainWindow?.webContents.send('terminal-output', {
      type: 'info',
      text: `正在初始化微信绑定，项目: ${projectName}...`,
    });

    const child = spawn('cc-connect', ['weixin', 'setup', '--project', projectName], {
      shell: true,
      cwd: os.homedir(),
      env: { ...getEnhancedEnv(), FORCE_COLOR: '1' },
    });

    let output = '';
    let qrData = null;

    child.stdout.on('data', (data) => {
      const text = data.toString();
      output += text;
      mainWindow?.webContents.send('terminal-output', { type: 'stdout', text });

      // 尝试解析二维码数据
      if (!qrData) {
        qrData = getQRCodeData(output);
        if (qrData) {
          mainWindow?.webContents.send('qrcode-ready', qrData);
        }
      }
    });

    child.stderr.on('data', (data) => {
      const text = data.toString();
      output += text;
      mainWindow?.webContents.send('terminal-output', { type: 'stderr', text });

      if (!qrData) {
        qrData = getQRCodeData(output);
        if (qrData) {
          mainWindow?.webContents.send('qrcode-ready', qrData);
        }
      }
    });

    child.on('close', (code) => {
      resolve({ success: code === 0, output, qrData });
    });

    child.on('error', (err) => {
      resolve({ success: false, output: output + '\n' + err.message, qrData: null });
    });

    // 超时处理（60 秒）
    setTimeout(() => {
      if (child.exitCode === null) {
        child.kill();
        resolve({ success: false, output, qrData, error: '操作超时（60秒）' });
      }
    }, 60000);
  });
});

// ── 启动 cc-connect 服务 ──
ipcMain.handle('start-cconnect', async () => {
  return new Promise((resolve) => {
    if (ccconnectProcess && ccconnectProcess.exitCode === null) {
      resolve({ success: true, alreadyRunning: true });
      return;
    }

    mainWindow?.webContents.send('terminal-output', {
      type: 'info',
      text: '正在启动 cc-connect 服务...',
    });

    ccconnectProcess = spawn('cc-connect', [], {
      shell: true,
      cwd: os.homedir(),
      env: getEnhancedEnv(),
    });

    let output = '';

    ccconnectProcess.stdout.on('data', (data) => {
      const text = data.toString();
      output += text;
      mainWindow?.webContents.send('terminal-output', { type: 'stdout', text });
      mainWindow?.webContents.send('service-status', { running: true, output: text });
    });

    ccconnectProcess.stderr.on('data', (data) => {
      const text = data.toString();
      output += text;
      mainWindow?.webContents.send('terminal-output', { type: 'stderr', text });
    });

    ccconnectProcess.on('error', (err) => {
      mainWindow?.webContents.send('service-status', { running: false, error: err.message });
      resolve({ success: false, error: err.message });
    });

    // 给 2 秒看是否立即崩溃
    setTimeout(() => {
      if (ccconnectProcess && ccconnectProcess.exitCode === null) {
        resolve({ success: true, output });
      } else if (ccconnectProcess && ccconnectProcess.exitCode !== null) {
        resolve({ success: false, output, error: `进程退出，代码: ${cconnectProcess.exitCode}` });
      }
    }, 2000);
  });
});

// ── 停止 cc-connect 服务 ──
ipcMain.handle('stop-cconnect', async () => {
  if (cconnectProcess && ccconnectProcess.exitCode === null) {
    ccconnectProcess.kill();
    ccconnectProcess = null;
    mainWindow?.webContents.send('service-status', { running: false });
    return { success: true };
  }
  return { success: true, message: '服务未在运行' };
});

// ── 检查 cc-connect 服务状态 ──
ipcMain.handle('check-cconnect-status', async () => {
  const running = ccconnectProcess && ccconnectProcess.exitCode === null;
  return { running };
});

// ── 守护进程：安装 ──
ipcMain.handle('daemon-install', async () => {
  const configPath = path.join(os.homedir(), '.cc-connect', 'config.toml');
  return await daemonManager.install(configPath, (data) => {
    mainWindow?.webContents.send('terminal-output', data);
  });
});

// ── 守护进程：启动 ──
ipcMain.handle('daemon-start', async () => {
  return await daemonManager.start((data) => {
    mainWindow?.webContents.send('terminal-output', data);
  });
});

// ── 守护进程：停止 ──
ipcMain.handle('daemon-stop', async () => {
  return await daemonManager.stop((data) => {
    mainWindow?.webContents.send('terminal-output', data);
  });
});

// ── 守护进程：状态 ──
ipcMain.handle('daemon-status', async () => {
  return await daemonManager.status((data) => {
    mainWindow?.webContents.send('terminal-output', data);
  });
});

// ── 守护进程：重启 ──
ipcMain.handle('daemon-restart', async () => {
  return await daemonManager.restart((data) => {
    mainWindow?.webContents.send('terminal-output', data);
  });
});

// ── 选择目录对话框 ──
ipcMain.handle('select-directory', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: '选择工作目录',
    defaultPath: os.homedir(),
  });
  return result.canceled ? null : result.filePaths[0];
});

// ── 打开外部链接 ──
ipcMain.handle('open-external', async (_event, url) => {
  await shell.openExternal(url);
});

// ── 读取文件 ──
ipcMain.handle('read-file', async (_event, filePath) => {
  try {
    return { success: true, content: fs.readFileSync(filePath, 'utf-8') };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// ── 写入文件 ──
ipcMain.handle('write-file', async (_event, filePath, content) => {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, content, 'utf-8');
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// ── 检查文件是否存在 ──
ipcMain.handle('file-exists', async (_event, filePath) => {
  return fs.existsSync(filePath);
});
