# Contributing

感谢你对 Doc2Markdown 的关注。

## 开始开发

```bash
npm install
npm run dev
```

提交前建议运行：

```bash
npm --workspace web exec tsc -- --noEmit
npm run build
git diff --check
```

## 提交规范

- 一个提交尽量只解决一个问题。
- 不要提交 API Key、个人文档、`node_modules` 或构建产物。
- UI 变更请附截图或 GIF。
- 文档解析、AI 流式处理和引用逻辑变更请补充复现步骤。

## Issue / Pull Request

Issue 请包含操作系统、Node.js 版本、文件类型、完整错误信息和最小复现步骤。Pull Request 请说明改动动机、验证方式和已知限制。
