const { exec, spawn } = require('child_process');
const os = require('os');
const { getEnhancedEnv } = require('./env');

/**
 * 执行命令并实时反馈进度
 */
function runWithProgress(cmd, args, onProgress, timeout = 300000) {
  return new Promise((resolve) => {
    onProgress({ type: 'info', text: `执行: ${cmd} ${args.join(' ')}` });

    const child = spawn(cmd, args, {
      shell: true,
      windowsHide: true,
      env: getEnhancedEnv(),
    });

    let output = '';

    child.stdout.on('data', (data) => {
      const text = data.toString();
      output += text;
      onProgress({ type: 'stdout', text });
    });

    child.stderr.on('data', (data) => {
      const text = data.toString();
      output += text;
      onProgress({ type: 'stderr', text });
    });

    const timer = setTimeout(() => {
      child.kill();
      resolve({ success: false, output, error: '操作超时' });
    }, timeout);

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ success: code === 0, output });
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ success: false, output, error: err.message });
    });
  });
}

/**
 * 安装 Node.js（通过 winget）
 */
async function installNodeJS(onProgress) {
  onProgress({ type: 'info', text: '正在通过 winget 安装 Node.js LTS...' });

  // Windows 优先用 winget
  if (os.platform() === 'win32') {
    const result = await runWithProgress(
      'winget', ['install', 'OpenJS.NodeJS.LTS', '--silent', '--accept-package-agreements'],
      onProgress, 600000
    );
    if (result.success) {
      onProgress({ type: 'info', text: '✅ Node.js 安装完成。请重启应用以确保环境变量生效。' });
    }
    return result;
  }

  // macOS
  if (os.platform() === 'darwin') {
    return await runWithProgress('brew', ['install', 'node@22'], onProgress, 600000);
  }

  return { success: false, error: '不支持的操作系统' };
}

/**
 * 安装 cc-connect
 */
async function installCCConnect(onProgress) {
  onProgress({ type: 'info', text: '正在安装 cc-connect@beta...' });
  return await runWithProgress('npm', ['install', '-g', 'cc-connect@beta'], onProgress, 300000);
}

/**
 * 安装 CC-Switch
 * CC-Switch 是 GUI 桌面应用，需要下载安装
 */
async function installCCSwitch(onProgress) {
  onProgress({ type: 'info', text: 'CC-Switch 需要从 GitHub 下载安装。' });
  onProgress({ type: 'info', text: '正在打开 CC-Switch Releases 页面...' });

  // 直接打开下载页面
  const { exec } = require('child_process');
  exec('start https://github.com/farion1231/cc-switch/releases', { windowsHide: true });

  onProgress({ type: 'info', text: '📋 请在打开的页面中下载 .msi 安装包并运行安装。' });
  onProgress({ type: 'info', text: '安装完成后请回到本向导继续。' });

  return { success: true, note: '需要用户手动下载安装' };
}

module.exports = { installNodeJS, installCCConnect, installCCSwitch, runWithProgress };
