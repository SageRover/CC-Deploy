const fs = require('fs');
const path = require('path');
const os = require('os');

/**
 * CC-Switch 配置文件管理
 *
 * CC-Switch 的配置通常存储在用户目录下的特定位置。
 * 支持多种可能的路径，自动探测。
 */

// CC-Switch 可能的配置目录
const CONFIG_DIRS = [
  path.join(os.homedir(), 'AppData', 'Roaming', 'cc-switch'),
  path.join(os.homedir(), 'AppData', 'Local', 'cc-switch'),
  path.join(os.homedir(), '.cc-switch'),
  path.join(os.homedir(), 'AppData', 'Roaming', 'CC-Switch'),
  path.join(os.homedir(), 'AppData', 'Local', 'CC-Switch'),
];

/**
 * 查找 CC-Switch 配置目录
 */
function findConfigDir() {
  for (const dir of CONFIG_DIRS) {
    if (fs.existsSync(dir)) {
      return dir;
    }
  }
  // 返回默认路径（即使不存在，后续创建）
  return CONFIG_DIRS[0];
}

/**
 * 查找配置文件
 */
function findConfigFile() {
  const dir = findConfigDir();
  const candidates = ['config.json', 'settings.json', 'cc-switch.json', 'model-config.json'];

  for (const name of candidates) {
    const filePath = path.join(dir, name);
    if (fs.existsSync(filePath)) {
      return filePath;
    }
  }

  // 扫描目录中所有 JSON 文件
  if (fs.existsSync(dir)) {
    try {
      const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
      if (files.length > 0) {
        return path.join(dir, files[0]);
      }
    } catch (_) {}
  }

  // 默认配置文件名
  return path.join(dir, 'config.json');
}

/**
 * 保存模型配置到 CC-Switch
 *
 * @param {Object} config - 模型配置
 * @param {string} config.provider - 供应商名称
 * @param {string} config.apiKey - API Key
 * @param {string} config.apiBase - API 端点
 * @param {Object} config.modelMapping - 模型映射 { haiku, sonnet, opus }
 */
async function saveConfig(config) {
  try {
    const configDir = findConfigDir();
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }

    const configFile = findConfigFile();
    let existingConfig = {};

    // 读取已有配置
    if (fs.existsSync(configFile)) {
      try {
        existingConfig = JSON.parse(fs.readFileSync(configFile, 'utf-8'));
      } catch (_) {}
    }

    // 构建 CC-Switch 兼容的配置格式
    // 注：实际格式根据 CC-Switch 源码调整，这里提供合理的默认结构
    const newConfig = {
      ...existingConfig,
      enabled: true,
      providers: {
        ...(existingConfig.providers || {}),
        [config.provider.toLowerCase()]: {
          name: config.provider,
          apiKey: config.apiKey,
          apiBase: config.apiBase || getDefaultAPIBase(config.provider),
          enabled: true,
        },
      },
      activeProvider: config.provider.toLowerCase(),
      modelMapping: {
        haiku: config.modelMapping?.haiku || 'deepseek-v4-flash',
        sonnet: config.modelMapping?.sonnet || 'deepseek-v4-pro',
        opus: config.modelMapping?.opus || 'deepseek-v4-pro',
      },
    };

    fs.writeFileSync(configFile, JSON.stringify(newConfig, null, 2), 'utf-8');

    return {
      success: true,
      configFile,
      configDir,
      message: `配置已保存到 ${configFile}`,
    };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/**
 * 读取已有配置
 */
async function loadConfig() {
  try {
    const configFile = findConfigFile();
    if (!fs.existsSync(configFile)) {
      return { success: true, config: null, message: '未找到已有配置' };
    }

    const config = JSON.parse(fs.readFileSync(configFile, 'utf-8'));
    return { success: true, config, configFile };
  } catch (err) {
    return { success: false, error: err.message, config: null };
  }
}

/**
 * 获取供应商默认 API 端点
 */
function getDefaultAPIBase(provider) {
  const bases = {
    'deepseek': 'https://api.deepseek.com/v1',
    'openai': 'https://api.openai.com/v1',
    'zhipu': 'https://open.bigmodel.cn/api/paas/v4',
    'qwen': 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    'moonshot': 'https://api.moonshot.cn/v1',
    'anthropic': 'https://api.anthropic.com',
    'google': 'https://generativelanguage.googleapis.com/v1beta',
    'baidu': 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop',
    'doubao': 'https://ark.cn-beijing.volces.com/api/v3',
    'siliconflow': 'https://api.siliconflow.cn/v1',
  };
  return bases[provider.toLowerCase()] || '';
}

module.exports = { saveConfig, loadConfig, findConfigDir, findConfigFile, getDefaultAPIBase };
