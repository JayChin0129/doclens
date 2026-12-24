import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { convertBuffer } from './anydoc.js';
import { streamTask, testConnection } from './ai.js';
import { extractTablesAsText } from './tables.js';
import { TASKS } from './tasks.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

function contentToText(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map((part) => contentToText(part)).join('');
  if (value && typeof value === 'object') return contentToText(value.text ?? value.content ?? '');
  return '';
}

function writeCompletionEvent(res, payload) {
  if (payload === '[DONE]') {
    res.write('data: [DONE]\n\n');
    return true;
  }

  try {
    const data = JSON.parse(payload);
    if (data?.error) {
      const message = typeof data.error === 'string' ? data.error : data.error.message;
      if (message) res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      return false;
    }
    const choice = data?.choices?.[0] || {};
    const delta = choice.delta || choice.message || {};
    const content = contentToText(delta.content ?? choice.text ?? data.output_text);
    const reasoning = contentToText(delta.reasoning_content ?? delta.reasoning ?? choice.reasoning_content);
    if (content) res.write(`data: ${JSON.stringify({ delta: content })}\n\n`);
    if (reasoning) res.write(`data: ${JSON.stringify({ reasoning })}\n\n`);
  } catch {
    // Ignore provider keep-alives and malformed SSE fragments.
  }
  return false;
}

app.use('/api', (req, res, next) => {
  const origin = req.get('origin');
  if (origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return res.status(403).json({ error: '仅允许本地页面访问' });
  }
  next();
});
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/tasks', (_req, res) => res.json(Object.keys(TASKS).map((id) => ({ id, label: TASKS[id].label }))));

app.post('/api/convert', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: '未收到文件' });
    const originalName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
    const start = performance.now();
    const { markdown, format, fallback, score, warnings } = await convertBuffer(req.file.buffer, originalName);
    const ms = Math.round((performance.now() - start) * 10) / 10;
    res.json({ markdown, format, fallback, filename: originalName, ms, score, warnings });
  } catch (e) {
    res.status(422).json({ error: e?.message || '转换失败', code: e?.code });
  }
});

app.post('/api/tables', (req, res) => {
  const { markdown } = req.body || {};
  if (!markdown) return res.status(400).json({ error: '缺少文档内容' });
  res.json({ result: extractTablesAsText(markdown) });
});

app.post('/api/test', async (req, res) => {
  try {
    const { baseURL, apiKey, model } = req.body || {};
    const result = await testConnection({ baseURL, apiKey, model });
    res.json(result);
  } catch (e) {
    res.json({ ok: false, message: e?.message || '测试失败' });
  }
});

app.post('/api/run', async (req, res) => {
  const requestAbort = new AbortController();
  const abortWhenClientLeaves = () => {
    if (!res.writableEnded) requestAbort.abort();
  };
  res.on('close', abortWhenClientLeaves);

  try {
    const { markdown, documents, secondMarkdown, question, previousResult, customPrompt, task, baseURL, apiKey, model } = req.body || {};
    if (!markdown) return res.status(400).json({ error: '缺少文档内容' });

    const upstream = await streamTask({ markdown, documents, secondMarkdown, question, previousResult, customPrompt, task, baseURL, apiKey, model }, requestAbort.signal);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const contentType = upstream.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('text/event-stream')) {
      const payload = await upstream.text();
      let data;
      try {
        data = JSON.parse(payload);
      } catch {
        throw new Error('AI 返回了无法识别的内容格式');
      }
      writeCompletionEvent(res, JSON.stringify(data));
      res.write('data: [DONE]\n\n');
      res.end();
      return;
    }

    const reader = upstream.body?.getReader();
    if (!reader) {
      res.status(502).json({ error: 'AI 未返回内容流' });
      return;
    }

    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() ?? '';
      for (const line of lines) {
        const s = line.trim();
        if (!s.startsWith('data:')) continue;
        const payload = s.slice(5).trim();
        if (writeCompletionEvent(res, payload)) {
          res.end();
          return;
        }
      }
    }

    const finalLine = buf.trim();
    if (finalLine.startsWith('data:') && writeCompletionEvent(res, finalLine.slice(5).trim())) {
      res.end();
      return;
    }
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (e) {
    if (e?.name === 'AbortError' || requestAbort.signal.aborted) {
      if (!res.writableEnded) res.end();
    } else if (!res.headersSent) {
      res.status(502).json({ error: e?.message || 'AI 调用失败' });
    } else {
      // Once SSE headers are sent, return a structured event instead of silently closing.
      res.write(`data: ${JSON.stringify({ error: e?.message || 'AI 调用失败' })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  } finally {
    res.off('close', abortWhenClientLeaves);
  }
});

app.use((err, _req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: '文件超过 50 MB，请拆分后重试' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: '请求超过 10 MB，请缩短文档' });
  next(err);
});

const dist = path.resolve(__dirname, '../../web/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, '127.0.0.1', () => console.log(`DocLens server on http://localhost:${PORT}`));
