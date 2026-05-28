# Claude Code Skill Showcase

一个展示 Claude Code 所有可用技能和 MCP 服务器配置的仪表板。

## 功能

- 展示 128+ 个 Claude Code 技能，按 12 个分类组织
- 搜索和筛选：按名称、描述、分类、来源筛选
- MCP 服务器面板：显示已激活和可用的 MCP 服务器
- 统计概览：按分类和来源的分布图表
- 深色/浅色主题切换，支持系统偏好检测
- 键盘快捷键：`/` 聚焦搜索，`Esc` 清除筛选

## 使用方法

```bash
# 安装依赖并启动
npx serve .

# 重新生成数据（当技能更新后）
node scripts/extract.mjs
```

## 项目结构

```
├── index.html              # 独立仪表板（HTML + CSS + JS）
├── scripts/
│   └── extract.mjs         # 数据提取脚本
├── data/
│   ├── skills.json         # 技能数据
│   ├── mcp-servers.json    # MCP 配置
│   └── stats.json          # 统计数据
└── README.md
```

## 数据来源

- `~/.claude/skills/*/SKILL.md` — 技能元数据
- `~/.claude/settings.json` — 已激活的 MCP 服务器
- 插件市场的 `.mcp.json` 文件 — 可用的 MCP 插件
