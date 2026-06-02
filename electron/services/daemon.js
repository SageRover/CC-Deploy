const { spawn } = require('child_process');
const { getEnhancedEnv } = require('./env');

/**
 * cc-connect 守护进程管理
 */

/**
 * 执行守护进程命令
 */
function runDaemonCommand(args, onProgress, timeout = 30000) {
  return new Promise((resolve) => {
    onProgress({ type: 'info', text: `cc-connect daemon ${args.join(' ')}` });

    const child = spawn('cc-connect', ['daemon', ...args], {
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
 * 安装守护进程
 */
async function install(configPath, onProgress) {
  onProgress({ type: 'info', text: '正在安装 cc-connect 守护进程...' });
  return await runDaemonCommand(['install', '--config', configPath], onProgress, 60000);
}

/**
 * 启动守护进程
 */
async function start(onProgress) {
  onProgress({ type: 'info', text: '正在启动 cc-connect 守护进程...' });
  return await runDaemonCommand(['start'], onProgress, 30000);
}

/**
 * 停止守护进程
 */
async function stop(onProgress) {
  onProgress({ type: 'info', text: '正在停止 cc-connect 守护进程...' });
  return await runDaemonCommand(['stop'], onProgress, 30000);
}

/**
 * 查看守护进程状态
 */
async function status(onProgress) {
  return await runDaemonCommand(['status'], onProgress, 15000);
}

/**
 * 重启守护进程
 */
async function restart(onProgress) {
  onProgress({ type: 'info', text: '正在重启 cc-connect 守护进程...' });
  return await runDaemonCommand(['restart'], onProgress, 30000);
}

module.exports = { install, start, stop, status, restart };
