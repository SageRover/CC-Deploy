const os = require('os');
const path = require('path');
const fs = require('fs');

/**
 * 获取增强的 PATH 环境变量
 *
 * 问题：npm/pnpm 全局安装的工具（如 cc-connect）可能不在系统 PATH 中，
 * 只在 bash/zsh 配置文件里添加了路径。Electron 继承的是系统 PATH，
 * 需要手动补充常见包管理器的全局 bin 目录。
 */
function getEnhancedPath() {
  const home = os.homedir();
  const separator = process.platform === 'win32' ? ';' : ':';
  const currentPath = process.env.PATH || '';

  // Windows 上常见的包管理器全局 bin 目录
  const extraPaths = [];

  if (process.platform === 'win32') {
    // npm 全局目录
    extraPaths.push(path.join(home, 'AppData', 'Roaming', 'npm'));

    // pnpm 全局目录
    extraPaths.push(path.join(home, 'AppData', 'Local', 'pnpm', 'bin'));
    extraPaths.push(path.join(home, 'AppData', 'Roaming', 'pnpm', 'bin'));

    // yarn 全局目录
    extraPaths.push(path.join(home, 'AppData', 'Local', 'Yarn', 'bin'));
    extraPaths.push(path.join(home, 'AppData', 'Roaming', 'Yarn', 'bin'));

    // npx 缓存（有时 claude 装在这里）
    extraPaths.push(path.join(home, 'AppData', 'Local', 'npx-cache'));

    // 通过 npm config 获取的实际 prefix
    try {
      const { execSync } = require('child_process');
      const npmPrefix = execSync('npm config get prefix', {
        encoding: 'utf-8',
        timeout: 3000,
        windowsHide: true,
        env: { ...process.env },
      }).trim();
      if (npmPrefix && fs.existsSync(npmPrefix)) {
        extraPaths.push(npmPrefix);
      }
    } catch (_) { /* npm 不可用时忽略 */ }

    // 通过 pnpm bin -g 获取
    try {
      const { execSync } = require('child_process');
      const pnpmBin = execSync('pnpm bin -g', {
        encoding: 'utf-8',
        timeout: 3000,
        windowsHide: true,
        env: { ...process.env },
      }).trim();
      if (pnpmBin && fs.existsSync(pnpmBin)) {
        extraPaths.push(pnpmBin);
      }
    } catch (_) { /* pnpm 不可用时忽略 */ }
  } else {
    // macOS / Linux
    extraPaths.push(
      path.join(home, '.npm-global', 'bin'),
      path.join(home, '.local', 'bin'),
      path.join(home, '.pnpm-global', 'bin'),
      '/usr/local/bin',
      '/opt/homebrew/bin',
    );
  }

  // 去重，只保留存在的目录
  const seen = new Set();
  const allPaths = [];
  for (const p of [...extraPaths, ...currentPath.split(separator)]) {
    const normalized = path.normalize(p);
    if (!seen.has(normalized) && normalized) {
      seen.add(normalized);
      // 对于额外路径，只保留确实存在的目录
      if (extraPaths.includes(p)) {
        if (fs.existsSync(p)) allPaths.push(p);
      } else {
        allPaths.push(p);
      }
    }
  }

  return allPaths.join(separator);
}

/**
 * 获取增强的环境变量对象（用于 spawn/exec）
 */
function getEnhancedEnv() {
  return {
    ...process.env,
    PATH: getEnhancedPath(),
  };
}

/**
 * 查找命令的完整路径
 * @param {string} cmd - 命令名
 * @returns {string|null} 完整路径或 null
 */
function resolveCommand(cmd) {
  const pathDirs = getEnhancedPath().split(process.platform === 'win32' ? ';' : ':');

  // Windows 上可能需要尝试多个扩展名
  const extensions = process.platform === 'win32'
    ? ['.cmd', '.exe', '.bat', '.ps1', '']
    : [''];

  for (const dir of pathDirs) {
    for (const ext of extensions) {
      const fullPath = path.join(dir, cmd + ext);
      try {
        if (fs.existsSync(fullPath)) {
          return fullPath;
        }
      } catch (_) {}
    }
  }

  return null;
}

module.exports = { getEnhancedPath, getEnhancedEnv, resolveCommand };
