const fs = require('fs');
const path = require('path');
const os = require('os');
const toml = require('toml');

/**
 * cc-connect 配置文件管理
 *
 * cc-connect 使用 TOML 格式的配置文件，默认位于 ~/.cc-connect/config.toml
 */

const CC_CONNECT_DIR = path.join(os.homedir(), '.cc-connect');
const CONFIG_FILE = path.join(CC_CONNECT_DIR, 'config.toml');

/**
 * 确保 cc-connect 配置目录存在
 */
function ensureConfigDir() {
  if (!fs.existsSync(CC_CONNECT_DIR)) {
    fs.mkdirSync(CC_CONNECT_DIR, { recursive: true });
  }
  return CC_CONNECT_DIR;
}

/**
 * 读取现有配置
 */
function readConfig() {
  if (!fs.existsSync(CONFIG_FILE)) {
    return null;
  }
  try {
    const content = fs.readFileSync(CONFIG_FILE, 'utf-8');
    return toml.parse(content);
  } catch (err) {
    console.error('解析 config.toml 失败:', err.message);
    return null;
  }
}

/**
 * 保存项目配置
 *
 * @param {Object} config - 项目配置
 * @param {string} config.projectName - 项目名称
 * @param {string} config.workDir - 工作目录
 * @param {string} [config.model] - 默认模型
 */
async function saveProjectConfig(config) {
  try {
    ensureConfigDir();

    let existingConfig = readConfig() || {};

    // 确保 projects 节存在
    if (!existingConfig.projects) {
      existingConfig.projects = {};
    }

    // 设置项目配置
    existingConfig.projects[config.projectName] = {
      ...(existingConfig.projects[config.projectName] || {}),
      work_dir: config.workDir,
      ...(config.model ? { model: config.model } : {}),
    };

    // 将配置写回 TOML 格式
    const tomlContent = tomlify(existingConfig);
    fs.writeFileSync(CONFIG_FILE, tomlContent, 'utf-8');

    return {
      success: true,
      configFile: CONFIG_FILE,
      message: `项目配置已保存到 ${CONFIG_FILE}`,
    };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/**
 * 读取项目配置
 */
async function loadProjectConfig() {
  try {
    const config = readConfig();
    if (!config || !config.projects) {
      return { success: true, projects: {}, message: '暂无项目配置' };
    }
    return { success: true, projects: config.projects, config };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/**
 * 简易 TOML 序列化（支持嵌套对象）
 * 注：对于复杂场景应使用完整的 toml 库，这里做一个轻量实现
 */
function tomlify(obj, prefix = '') {
  let result = '';

  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;

    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      // 检查是否是叶子对象（所有值都是基本类型）
      const isLeaf = Object.values(value).every(
        v => typeof v !== 'object' || v === null
      );

      if (isLeaf && prefix) {
        // 已经是嵌套路径，展开为 [section]
        result += `[${fullKey}]\n`;
        for (const [k, v] of Object.entries(value)) {
          result += `${k} = ${formatTOMLValue(v)}\n`;
        }
        result += '\n';
      } else if (isLeaf) {
        // 顶层 section
        result += `[${key}]\n`;
        for (const [k, v] of Object.entries(value)) {
          result += `${k} = ${formatTOMLValue(v)}\n`;
        }
        result += '\n';
      } else {
        // 嵌套 section
        result += tomlify(value, fullKey);
      }
    } else {
      // 顶层简单值
      result += `${key} = ${formatTOMLValue(value)}\n`;
    }
  }

  return result;
}

function formatTOMLValue(value) {
  if (typeof value === 'string') {
    // 转义反斜杠（Windows 路径）
    const escaped = value.replace(/\\/g, '\\\\');
    return `"${escaped}"`;
  }
  if (typeof value === 'boolean') return String(value);
  if (typeof value === 'number') return String(value);
  if (value === null) return '""';
  if (Array.isArray(value)) {
    return '[' + value.map(formatTOMLValue).join(', ') + ']';
  }
  return `"${String(value)}"`;
}

module.exports = { saveProjectConfig, loadProjectConfig, readConfig, ensureConfigDir, CONFIG_FILE };
