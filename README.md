<div align="center">

# Doc2Markdown

### 本地优先的文档转 Markdown 与 AI 工作台

把 PDF、Word、PPT、Excel 等文件转换成可编辑 Markdown，再用你自己的 AI 完成总结、翻译、对比和追问。

<p>
  <a href="https://github.com/JayChin0129/doclens/stargazers"><img src="https://img.shields.io/github/stars/JayChin0129/doclens?style=flat-square" alt="GitHub stars"></a>
  <a href="https://github.com/JayChin0129/doclens/blob/main/LICENSE"><img src="https://img.shields.io/github/license/JayChin0129/doclens?style=flat-square" alt="License"></a>
  <img src="https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 18+">
  <img src="https://img.shields.io/badge/AI-OpenAI%20compatible-0969da?style=flat-square" alt="OpenAI compatible">
</p>

<p>
  <a href="#快速开始">快速开始</a> ·
  <a href="#核心能力">核心能力</a> ·
  <a href="#使用流程">使用流程</a> ·
  <a href="#技术架构">技术架构</a> ·
  <a href="https://github.com/JayChin0129/doclens/issues">反馈问题</a>
</p>

</div>

## 为什么做它

多数“文档 AI”直接把文件上传后交给模型，用户看不到模型实际读到了什么。Doc2Markdown 把中间过程公开出来：

```text
文档  →  本地转换  →  可编辑 Markdown  →  选择任务  →  带引用的结果
```

你可以先检查转换质量、修正乱码或公式，再决定哪些内容发送给云端模型。文件默认留在本机，AI 只接收你确认后的 Markdown。

## 演示

![Doc2Markdown 工作台截图](docs/screenshot.png)

<div align="center">

![Doc2Markdown 使用流程](docs/demo.gif)

</div>

## 核心能力

| 能力 | 适合解决的问题 |
| --- | --- |
| 文档转 Markdown | 把 PDF、Word、PPT、Excel、RTF、EPUB、CSV 统一成可编辑文本 |
| 质量自检 | 标记乱码字符、疑似公式错乱，避免直接把脏文本交给 AI |
| 结果型任务 | 中文总结、提取要点、结构化拆解、中文/英文翻译、表格提取 |
| 多文档工作流 | 两版对比、多文档差异分析、跨文档综述 |
| 可溯源回答 | `[§N]` 引用可跳回原文片段并高亮，方便核对依据 |
| 自定义任务 | 保存自己的 Prompt，把重复办公动作变成一个按钮 |
| 可控 AI | OpenAI 兼容接口、流式输出、停止生成、连接测试和错误提示 |
| 本地结果历史 | 最近 12 条结果和源 Markdown 保存在浏览器，可恢复整个工作区 |

### 适用场景

- 学生：论文总结、章节翻译、研究方法和结论提取
- 个人办公：会议材料、产品需求、项目报告、邮件和简历整理
- 中小企业：合同条款、版本对比、投标文件、表格和批量归档
- 开发者：接入 DeepSeek、OpenAI、Ollama、通义、智谱、Moonshot、SiliconFlow 等服务

## 支持格式

`.pdf` `.doc` `.docx` `.docm` `.ppt` `.pptx` `.xls` `.xlsx` `.odt` `.ods` `.odp` `.rtf` `.epub` `.csv`

文字版 PDF 使用本地转换引擎；遇到知网等非标准 PDF 时，会自动尝试 Python `pdfplumber` 兜底。扫描版 PDF 的 OCR 仍属于后续路线图。

## 快速开始

### Windows 一键启动

需要 [Node.js 18+](https://nodejs.org/)。双击项目根目录的 `start.bat`，首次会自动安装依赖并打开浏览器：

```text
D:\桌面\firecrawl_anydoc\doc-lens\start.bat
```

打开：<http://localhost:5173>

### 命令行启动

```bash
git clone https://github.com/JayChin0129/doclens.git
cd doclens
npm install
npm run dev
```

生产模式：

```bash
npm run build
npm start
```

生产服务地址：<http://localhost:3001>

### PDF 兜底依赖（可选）

只有在处理异常 PDF 时才需要 Python：

```bash
python -m pip install pdfplumber
```

## 使用流程

### 1. 配置 AI

点击右上角“设置”，选择服务商预设，填写 Base URL、API Key 和模型，然后点击“测试连接”。

也可以选择 Ollama 等本地 OpenAI 兼容服务，不填写 API Key。只做文档转 Markdown 和本地表格提取时，不需要 AI 配置。

### 2. 导入并检查文档

把文件拖入上传区域。转换完成后，在“预览 / 编辑”之间切换，检查标题、表格、公式和乱码。黄色质量提示出现时，建议先修正 Markdown，再运行 AI 任务。

### 3. 选择任务并导出

点击中文总结、提取要点、结构化拆解、翻译或表格提取。结果会流式显示；总结、要点和拆解中的 `[§N]` 可点击跳回原文。结果支持复制和导出 `.md`。

### 4. 对比、追问和复用

在“额外文档”区域添加一份或多份文件，即可进行版本对比、多文档对比和综述。结果下方可以继续追问，也可以保存自定义任务供下次复用。

## 隐私与安全

- 文件读取和 Markdown 转换默认在本机完成。
- 只有运行云端 AI 任务时，确认后的 Markdown 才会发送到你填写的服务商。
- v0.2.0 仅将模型名和地址保存在 localStorage。API Key 只保留在页面内存，刷新或更换地址后重新输入。测试连接和调用模型时，本地服务会将密钥转发给所选服务商。
- 最近 12 条任务及原文保存在当前站点的 IndexedDB。旧历史写入成功后才会移除 localStorage 副本。共用设备上请及时清空历史。
- PDF 主解析失败、正文为空或疑似乱码时尝试 pdfplumber，最长等待 90 秒。初始质量分按乱码与排版特征估算，不能验证公式、阅读顺序或内容完整性。
- 本项目不提供账号系统、不采集遥测、不托管你的 API Key。
- 使用第三方模型时，请自行确认对应服务商的数据保留和隐私政策。

## 技术架构

```mermaid
flowchart LR
    A[浏览器 React + TypeScript] -->|上传文件| B[Node.js + Express]
    B --> C[@firecrawl/anydoc]
    B --> D[pdfplumber PDF 兜底]
    C --> E[Markdown + 质量检查]
    D --> E
    E -->|用户确认后的 Markdown| F[OpenAI 兼容 AI API]
    F -->|SSE / JSON 流式结果| A
```

| 层 | 技术 | 作用 |
| --- | --- | --- |
| 前端 | React、TypeScript、Vite、react-markdown | 上传、编辑、预览、任务和结果交互 |
| 后端 | Node.js、Express、Multer | 文件接收、转换编排、AI 流式代理 |
| 转换 | `@firecrawl/anydoc` | 本地多格式文档解析，底层为 Rust 原生模块 |
| PDF 兜底 | Python、`pdfplumber` | 处理部分非标准 PDF |
| AI | OpenAI 兼容 HTTP API、SSE | 对接云端或本地模型 |

本项目是独立产品，与 Firecrawl / anydoc 官方无关联；anydoc 仅作为 MIT 许可的第三方转换库使用，详见 [NOTICE](NOTICE)。

## 项目结构

```text
doc-lens/
├── server/                 # Node 后端：转换、AI、质量检查、表格提取
│   └── src/
├── web/                    # React + TypeScript 前端
│   └── src/
├── docs/                   # 截图、GIF、产品与架构说明
├── examples/               # 可用于快速试用的示例文件
├── start.bat               # Windows 一键启动
├── LICENSE
└── NOTICE
```

## 常见问题

### 连接成功，但 AI 未返回内容

连接测试只验证 Base URL、鉴权和模型可访问。请确认模型支持 Chat Completions 和流式输出，检查 Base URL 是否包含正确的 `/v1` 路径，并重启开发服务。服务端会在结果区显示具体 HTTP 状态、模型或接口错误。

### PDF 提示 `invalid file trailer`

这是部分非标准 PDF 的内部结构问题。安装 `pdfplumber` 后，项目会自动切换到 PDF 兜底解析：

```bash
python -m pip install pdfplumber
```

### 结果中的公式或中文显示异常

先查看转换质量提示，在 Markdown 编辑模式手动修正异常片段，再运行 AI。扫描版 PDF 目前没有内置 OCR。

## 开发与贡献

```bash
npm install
npm run dev

# 类型检查
npm --workspace web exec tsc -- --noEmit

# 前端生产构建
npm run build
```

欢迎提交 Issue、改进文档或 Pull Request。提交代码前请确保没有将 API Key、个人文件或本地配置加入 Git。贡献方式见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## Roadmap

- [x] 多格式转换、可编辑 Markdown、质量自检
- [x] 总结、要点、结构化拆解、翻译、表格、对比、综述、追问
- [x] 多文档工作流、结果历史、服务商预设、连接测试、流式停止
- [ ] 扫描版 PDF OCR 插件
- [ ] 更完整的导出格式和报告模板
- [ ] 自动化测试与跨平台发布包
- [ ] 可选桌面版打包

## License

本项目使用 [MIT License](LICENSE)。项目使用的 `@firecrawl/anydoc` 同样为 MIT 许可，第三方声明见 [NOTICE](NOTICE)。
