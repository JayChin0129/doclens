# Doc2Markdown · 文档转 Markdown

把 PDF / Word / PPT / Excel / RTF / EPUB / CSV 等任意办公文档，**毫秒级**转成干净的 Markdown（可编辑），再一键总结、拆解、翻译、提取、对比，自由接入你自己的 AI。

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg) ![Node](https://img.shields.io/badge/Node-%3E%3D18-green.svg)

## 演示

![界面截图](docs/screenshot.png)


## 特性

- **本地处理**：文件默认不出本机，只在运行任务时把确认后的 Markdown 发给所选模型
- **毫秒级转换**：由 anydoc 驱动，纯本地、无 OCR 依赖（文字版 PDF 内置支持）
- **可溯源**：AI 结论带 `[§N]` 引用，点击跳回原文对应段落并高亮
- **任务模板**：中文总结 / 提取要点 / 结构化拆解 / 翻译成中文 / 翻译成英文 / 提取表格 / 对比 / 多文档综述
- **追问（带引用）**：对结果继续提问，同样可溯源
- **结果历史**：最近 12 条分析结果和源 Markdown 保存在浏览器本地，可随时恢复、复制或导出
- **自定义任务**：保存自己的提示词，一键复用
- **批量转换**：多文件统一转 Markdown、合并导出；对比任务可一次添加多份文档
- **质量自检**：自动标记乱码与疑似公式错乱
- **自由接 AI**：OpenAI 兼容接口，支持 OpenAI / DeepSeek / Ollama / Moonshot / 通义千问 / 智谱 / SiliconFlow
- **服务商预设 + 连接测试**：错误信息会明确显示 Base URL、鉴权或模型问题
- **可控生成**：AI 流式输出支持停止，网络错误会在结果区明确提示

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

## 使用步骤

### 第 1 步：启动应用

- **Windows（最简单）**：双击项目根目录的 `start.bat`，首次会自动安装依赖，随后自动打开浏览器 http://localhost:5173
- **命令行**：
  ```bash
  cd doc-lens
  npm install
  npm run dev
  ```

### 第 2 步：配置 AI（首次必做）

1. 点击页面右上角「⚙ 设置」
2. 在「预设服务商」下拉框里选一个，会自动填好 Base URL 和默认模型：
   - DeepSeek、OpenAI、Ollama（本地）、Moonshot Kimi、通义千问、智谱 GLM、SiliconFlow
3. 填入该服务商的 API Key（本地 Ollama 可留空）
4. 点「测试连接」，看到绿色「连接成功 ✓」即可使用

如果显示“连接成功”但任务提示“AI 未返回内容”，请先停止旧的开发服务并重新双击 `start.bat`。连接测试只验证鉴权和模型接口可访问，实际分析还需要服务商支持流式 Chat Completions；当前版本同时兼容标准 SSE 和部分服务商返回的普通 JSON 格式。若仍失败，设置中会显示具体的 HTTP 状态码、模型名或接口路径错误。

### 第 3 步：拖入文档，转成 Markdown

1. 把文件拖到左侧虚线框，或点击框内选择文件
2. 支持格式：`.doc .docx .ppt .pptx .xls .xlsx .odt .ods .odp .rtf .epub .csv .pdf`
3. 转换在本地毫秒级完成，左侧立刻显示 Markdown
4. 若顶部出现黄色「⚠」警告（乱码或公式错乱），请人工核对
5. 可点「预览 / 编辑」切换，手动修改 Markdown；修改后 AI 会按**修改后的内容**进行分析

### 第 4 步：选任务，得到结果

任务区各按钮说明：

| 任务 | 说明 |
|---|---|
| 中文总结 | 三句话总览 + 分点核心内容 |
| 提取要点 | 以 Markdown 列表输出关键要点 |
| 结构化拆解 | 按文档类型自动拆解（论文 / 合同 / 报告等） |
| 翻译成中文 / 英文 | 保留 Markdown 结构整篇翻译 |
| 提取表格 | 本地把所有表格转成 CSV（不消耗 AI） |
| 对比两版文档 | 需先添加第二份文档 |
| 多文档对比 / 综述 | 需先添加多份额外文档 |

点击任务后：

- 结果以**流式输出**（打字机效果），可展开查看「思考过程」
- 生成过程中可以点「停止」；已经收到的内容仍可复制或导出
- 「总结 / 要点 / 拆解」结果里的 `[§N]` 可点击，跳回左侧原文对应段落并高亮
- 结果可「复制」或「导出 .md」，复制成功会显示即时反馈
- 页面底部的「最近结果」会保留当前浏览器中的最近 12 条结果和源 Markdown，点击后可恢复整个文档工作区，不会上传到服务器

### 第 5 步：追问与自定义任务

- 在结果下方输入框继续提问，回车或点「追问」（同样带引用）
- 点「＋ 新建任务」，填写「任务名 + 提示词」并保存，之后一键复用

### 第 6 步：批量转换（可选）

1. 顶部切换到「批量」
2. 一次选择多个文档，统一转成 Markdown
3. 可逐个下载，或「合并导出为一个 .md」

在单文档模式下，也可以在「额外文档」区域一次选择或拖入多份文件，用于两版对比、多文档对比和综述。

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

## 声明

本项目为独立开源项目，与 Firecrawl / anydoc 官方无关联、亦非其官方背书；仅使用了其开源的 anydoc 库（MIT 许可）。项目名称 Doc2Markdown（文档转 Markdown）为独立命名。

## License

MIT。本项目使用的 anydoc（Firecrawl）同样为 MIT 许可，详见 NOTICE。
