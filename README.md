# VSCode IDE Translate Plugin

🔤 一个强大的VSCode和Cursor IDE翻译插件，支持悬浮翻译、多引擎支持、历史记录和缓存功能。

## ✨ 功能特性

- **悬浮翻译**: 选中文本即可显示翻译结果，支持复制
- **右键菜单**: 选中文本右键菜单提供翻译选项
- **快捷键**: `Ctrl+Shift+T` (Mac: `Cmd+Shift+T`) 快速翻译
- **多引擎支持**: 
  - Google Translate (免费)
  - SimplyTranslate AI (免费)
  - OpenAI GPT (可选，需要API Key)
- **智能缓存**: 自动缓存翻译结果，加速重复查询
- **历史记录**: 侧边栏显示翻译历史，支持搜索和导出
- **自动检测**: 自动检测源语言
- **多语言支持**: 支持所有主流语言互译

## 🚀 快速开始

### 安装方式

#### 方式一: 从源码安装 (推荐)

```bash
# 克隆项目
git clone https://github.com/yangyaohui/vscode-ide-translate-plugin.git
cd vscode-ide-translate-plugin

# 安装依赖
npm install

# 编译项目
npm run compile

# 打包插件
npm run package

# 在VSCode中安装
# 1. 打开VSCode
# 2. 按 Ctrl+Shift+P
# 3. 输入 "Extensions: Install from VSIX"
# 4. 选择生成的 .vsix 文件
```

#### 方式二: 直接调试运行

```bash
# 在VSCode中按 F5 启动扩展开发宿主
```

### 使用方法

1. **快速翻译**:
   - 选中要翻译的文本
   - 按 `Ctrl+Shift+T` (Mac: `Cmd+Shift+T`)
   - 或者右键选择 "Translate Selection"

2. **查看历史**:
   - 点击左侧活动栏的"Translation"图标
   - 查看历史翻译记录
   - 可以搜索、复制或删除历史记录

3. **设置目标语言**:
   - 按 `Ctrl+Shift+P`
   - 输入 "Translate: Set Target Language"
   - 选择目标语言

## ⚙️ 配置选项

在 VSCode 设置中搜索 `ide-translate`:

| 设置项 | 描述 | 默认值 |
|--------|------|--------|
| `ide-translate.defaultEngine` | 默认翻译引擎 | `google` |
| `ide-translate.defaultSourceLanguage` | 默认源语言 | `auto` (自动检测) |
| `ide-translate.defaultTargetLanguage` | 默认目标语言 | `zh-cn` |
| `ide-translate.autoDetectLanguage` | 自动检测语言 | `true` |
| `ide-translate.enableCache` | 启用翻译缓存 | `true` |
| `ide-translate.cacheExpiration` | 缓存过期时间(天) | `7` |
| `ide-translate.showConfidence` | 显示翻译置信度 | `false` |
| `ide-translate.maxHistoryItems` | 最大历史记录数 | `100` |
| `ide-translate.openaiApiKey` | OpenAI API Key | 空 |

### 设置示例

```json
{
  "ide-translate.defaultEngine": "google",
  "ide-translate.defaultTargetLanguage": "zh-cn",
  "ide-translate.autoDetectLanguage": true,
  "ide-translate.enableCache": true
}
```

## 🏗️ 项目结构

```
vscode-ide-translate-plugin/
├── src/
│   ├── extension.ts           # 插件入口
│   ├── commands/
│   │   └── translate.ts       # 翻译命令
│   ├── services/
│   │   ├── translationService.ts  # 翻译服务
│   │   ├── cache.ts           # 缓存管理
│   │   ├── historyManager.ts  # 历史记录管理
│   │   └── engines/
│   │       ├── googleEngine.ts    # Google翻译引擎
│   │       ├── simplyTranslate.ts # SimplyTranslate引擎
│   │       └── openaiEngine.ts    # OpenAI引擎
│   ├── providers/
│   │   ├── hoverProvider.ts   # 悬浮提示
│   │   └── webviewProvider.ts # 侧边栏Webview
│   ├── utils/
│   │   ├── configManager.ts   # 配置管理
│   │   └── languageDetector.ts # 语言检测
│   └── types/
│       └── index.ts           # 类型定义
├── webview/
│   ├── index.html             # Webview HTML
│   ├── styles.css             # Webview样式
│   └── main.ts                # Webview脚本
├── package.json               # 插件配置
├── tsconfig.json              # TypeScript配置
└── README.md                  # 本文档
```

## 🧪 开发

### 常用命令

```bash
# 安装依赖
npm install

# 编译项目
npm run compile

# 监听模式编译
npm run watch

# 代码检查
npm run lint

# 代码格式化
npm run format

# 打包插件
npm run package

# 发布插件 (需要配置)
npm run publish
```

### 添加新翻译引擎

1. 在 `src/services/engines/` 创建新的引擎文件
2. 实现 `translate()` 方法
3. 在 `translationService.ts` 中注册引擎
4. 更新 `package.json` 的引擎配置

## 📝 许可

MIT License - 详见 LICENSE 文件

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📧 联系

- GitHub Issues: [报告问题](https://github.com/yangyaohui/vscode-ide-translate-plugin/issues)
- Email: support@example.com

---

⭐ 如果这个插件对你有帮助，请给个Star支持一下！
