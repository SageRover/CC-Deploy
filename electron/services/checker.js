const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { getEnhancedEnv, getEnhancedPath, resolveCommand } = require('./env');

/**
 * 运行命令并返回结果（使用增强 PATH）
 */
function runCommand(cmd, timeout = 15000) {
  return new Promise((resolve) => {
    exec(cmd, { timeout, windowsHide: true, env: getEnhancedEnv() }, (error, stdout, stderr) => {
      resolve({
        success: !error,
        output: (stdout + stderr).trim(),
        error: error?.message || null,
      });
    });
  });
}

/**
 * 检查命令是否可用
 */
async function checkCommand(cmd, versionFlag = '--version') {
  const result = await runCommand(`${cmd} ${versionFlag}`);
  if (result.success) {
    // 提取版本号
    const versionMatch = result.output.match(/(\d+\.\d+\.\d+)/);
    return {
      installed: true,
      version: versionMatch ? versionMatch[1] : result.output.split('\n')[0],
    };
  }
  return { installed: false, version: null };
}

/**
 * 检查 Node.js
 */
async function checkNodeJS() {
  return await checkCommand('node', '--version');
}

/**
 * 检查 npm
 */
async function checkNPM() {
  return await checkCommand('npm', '--version');
}

/**
 * 检查 Claude Code
 */
async function checkClaudeCode() {
  // 先尝试 claude 命令
  let result = await checkCommand('claude', '--version');
  if (!result.installed) {
    // 也尝试 npx 方式
    result = await runCommand('npx @anthropic-ai/claude-code --version');
    result.installed = result.success;
    if (result.success) {
      const m = result.output.match(/(\d+\.\d+\.\d+)/);
      result.version = m ? m[1] : 'unknown';
    }
  }
  return result;
}

/**
 * 检查 cc-connect（多重检测策略）
 */
async function checkCCConnect() {
  // 策略1：直接尝试 --version
  let result = await checkCommand('cc-connect', '--version');
  if (result.installed) return result;

  // 策略2：尝试 -v
  result = await checkCommand('cc-connect', '-v');
  if (result.installed) return result;

  // 策略3：通过 resolveCommand 找到完整路径再执行
  const resolvedPath = resolveCommand('cc-connect');
  if (resolvedPath) {
    // Windows 上需要用引号包裹路径（防止空格问题）
    const quotedPath = `"${resolvedPath}"`;
    result = await runCommand(`${quotedPath} --version`);
    if (result.success) {
      const m = result.output.match(/(\d+\.\d+\.\d+)/);
      return {
        installed: true,
        version: m ? m[1] : result.output.split('\n')[0],
      };
    }
  }

  // 策略4：检查配置文件是否存在（至少运行过一次 cc-connect）
  const configPath = path.join(os.homedir(), '.cc-connect', 'config.toml');
  if (fs.existsSync(configPath)) {
    return { installed: true, version: '已安装（通过配置文件检测）' };
  }

  // 策略5：直接运行 cc-connect 看是否能执行
  result = await runCommand('cc-connect');
  if (result.success || (result.output && result.output.includes('cc-connect'))) {
    return { installed: true, version: '已安装' };
  }

  return { installed: false, version: null };
}

/**
 * 检查 CC-Switch
 * CC-Switch 是桌面应用，检查安装目录
 */
async function checkCCSwitch() {
  // Windows 常见安装路径
  const possiblePaths = [
    path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'cc-switch'),
    path.join(os.homedir(), 'AppData', 'Local', 'cc-switch'),
    path.join(os.homedir(), 'AppData', 'Roaming', 'cc-switch'),
    'C:\\Program Files\\cc-switch',
    path.join(os.homedir(), '.cc-switch'),
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      return { installed: true, path: p };
    }
  }

  // 也尝试检查是否有可执行文件
  const result = await runCommand('where cc-switch');
  if (result.success && result.output) {
    return { installed: true, path: result.output.trim() };
  }

  return { installed: false, path: null };
}

/**
 * 检查 Git
 */
async function checkGit() {
  return await checkCommand('git', '--version');
}

/**
 * 全面环境检测
 */
async function checkAll() {
  const [nodejs, npm, claudeCode, ccconnect, ccswitch, git] = await Promise.all([
    checkNodeJS(),
    checkNPM(),
    checkClaudeCode(),
    checkCCConnect(),
    checkCCSwitch(),
    checkGit(),
  ]);

  const allInstalled = nodejs.installed && npm.installed && claudeCode.installed
    && ccconnect.installed && ccswitch.installed;

  return {
    nodejs,
    npm,
    claudeCode,
    ccconnect,
    ccswitch,
    git,
    allInstalled,
  };
}

module.exports = { checkAll, checkNodeJS, checkNPM, checkClaudeCode, checkCCConnect, checkCCSwitch, checkGit };
