# ⚡ CC-Deploy — CC 一键部署向导

自动化配置 **Claude Code + cc-connect + CC-Switch** 完整链路，让你在微信上指挥 AI 编程。

## 解决什么问题？

原本需要手动执行 10+ 条命令、打开浏览器配置、手动编辑 TOML/JSON 配置文件的过程，现在变成：

> 打开 App → 填 API Key → 扫码 → 点「开始」→ 完成 ✅

## 功能

- 🔍 **环境检测** — 自动检测 Node.js、Claude Code、cc-connect、CC-Switch、Git
- 📦 **一键安装** — 缺什么装什么，自动调用 winget/npm
- ⚙️ **模型配置** — 可视化配置 CC-Switch 供应商和模型映射，支持 10+ 预设供应商
- 📁 **项目配置** — 图形化设置 cc-connect 工作目录
- 📱 **微信扫码** — 内嵌二维码显示，手机扫码完成绑定
- 🚀 **服务管理** — 启动/停止 cc-connect 服务，管理守护进程
- 💻 **开机自启** — 一键注册 Windows 守护进程

## 技术栈

| 层 | 技术 |
|:---|:---|
| 桌面框架 | Electron 33 |
| UI 渲染 | React 18 + Vite 6 |
| 样式 | 纯 CSS（暗色主题） |
| 打包 | electron-builder (NSIS) |
| 二维码 | qrcode 库 |
| 配置解析 | toml 库 |

## 项目结构

```
CC-Deploy/
├── electron/
│   ├── main.js              # Electron 主进程，IPC 通信
│   ├── preload.js           # 安全的 contextBridge API
│   └── services/
│       ├── checker.js       # 环境检测（Node.js/Claude/cc-connect/CC-Switch/Git）
│       ├── installer.js     # 组件安装器
│       ├── ccswitch.js      # CC-Switch 配置文件读写
│       ├── ccconnect.js     # cc-connect TOML 配置文件读写
│       ├── daemon.js        # 守护进程管理
│       └── qrcode.js        # 二维码数据解析
├── src/
│   ├── index.html           # HTML 入口
│   ├── main.jsx             # React 入口
│   ├── App.jsx              # 主应用 + 向导状态管理
│   ├── styles/
│   │   └── global.css       # 全局样式（暗色主题）
│   └── components/
│       ├── Wizard.jsx           # 向导布局（左侧步骤导航 + 右侧内容）
│       ├── StepEnvCheck.jsx     # 步骤 1: 环境检测
│       ├── StepModelConfig.jsx  # 步骤 2: 模型配置
│       ├── StepProjectConfig.jsx# 步骤 3: 项目配置
│       ├── StepWechatBind.jsx   # 步骤 4: 微信扫码绑定
│       ├── StepServiceStart.jsx # 步骤 5: 服务启动
│       └── StepFinish.jsx       # 步骤 6: 完成
├── resources/
│   └── icon.svg             # 应用图标
├── package.json             # 项目配置 + electron-builder
└── vite.config.js           # Vite 构建配置
```

## 开发

```bash
# 安装依赖
npm install

# 启动开发模式（Vite + Electron 热重载）
npm run dev

# 构建生产版本
npm run build
```

## 打包

```bash
# 构建渲染进程 + 打包为 .exe 安装程序
npm run build
```

输出在 `release/` 目录。

## 许可

MIT
