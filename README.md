# DocLens · 文镜

本地、透明、面向结果的办公文档 AI。拖入 PDF / Word / PPT / Excel / RTF / EPUB / CSV，**毫秒级**转成 Markdown（可编辑），再一键总结、拆解、翻译、提取、对比，自由接入你自己的 AI。

> 先看清 AI 读到了什么，再让它干活。

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg) ![Node](https://img.shields.io/badge/Node-%3E%3D18-green.svg)

## 特性

- **本地处理**：文件默认不出本机，只在运行任务时把确认后的 Markdown 发给所选模型
- **毫秒级转换**：由 anydoc 驱动，纯本地、无 OCR 依赖（文字版 PDF 内置支持）
- **透明可溯源**：AI 结论带 `[§N]` 引用，点击跳回原文对应段落并高亮
- **任务模板**：中文总结 / 提取要点 / 结构化拆解 / 翻译成中文 / 翻译成英文 / 提取表格 / 对比 / 多文档综述
- **追问（带引用）**：对结果继续提问，同样可溯源
- **自定义任务**：保存自己的提示词，一键复用
- **批量转换**：多文件统一转 Markdown、合并导出
- **质量自检**：自动标记乱码与疑似公式错乱
- **自由接 AI**：OpenAI 兼容接口，支持 OpenAI / DeepSeek / Ollama / Moonshot / 通义千问 / 智谱 / SiliconFlow
- **服务商预设 + 连接测试**

## 快速开始

需要 Node.js 18+（PDF 兜底需要 Python + pdfplumber）。

```bash
npm install
npm run dev
# 打开 http://localhost:5173
```

Windows 用户可双击 `start.bat` 一键启动（首次自动装依赖、自动开浏览器）。

生产模式：

```bash
npm run build
npm start
# 打开 http://localhost:3001
```

## 使用

1. 拖入或点击选择一份文档（`examples/` 里有示例）
2. 查看 / 编辑转换出的 Markdown（带质量警告）
3. 右上角「⚙ 设置」选择服务商、填 Base URL / API Key / 模型，点「测试连接」
4. 选一个任务，流式输出结果
5. 总结/要点/拆解结果里的 `[§N]` 可点击跳回原文

## 技术栈

- 前端：React + TypeScript + Vite + react-markdown
- 后端：Node.js + Express + Multer
- 转换引擎：`@firecrawl/anydoc`（Rust N-API 原生模块）
- PDF 兜底：pdfplumber（Python）
- AI：OpenAI 兼容接口（SSE 流式）

## 目录结构

```
doc-lens/
├── server/          # Node 后端（转换 + AI 流式 + 质量自检）
├── web/             # React 前端
├── examples/        # 示例文档
├── docs/            # 产品与架构白皮书
├── start.bat        # Windows 一键启动
├── LICENSE
└── NOTICE
```

## Roadmap

- [x] 转换 + 可编辑预览 + 引用溯源
- [x] 总结 / 要点 / 拆解 / 翻译 / 表格 / 对比 / 综述 / 追问 / 自定义任务
- [x] 批量转换、质量自检、服务商预设、连接测试
- [ ] OCR 插件位（扫描版 PDF）
- [ ] Tauri 桌面版打包
- [ ] 自动化测试与 CI

## License

MIT。本项目使用的 anydoc（Firecrawl）同样为 MIT 许可，详见 NOTICE。
## 声明

本项目为独立开源项目，与 Firecrawl / anydoc 官方无关联、亦非其官方背书；仅使用了其开源的 anydoc 库（MIT 许可）。项目名称 DocLens（文镜）为独立命名。