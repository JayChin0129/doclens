import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function extractPdfMarkdown(buffer) {
  return new Promise((resolve, reject) => {
    const py = spawn('python', [path.join(__dirname, 'pdf_fallback.py')], {
      windowsHide: true, env: { ...process.env, PYTHONUTF8: '1' },
      stdio: ['pipe', 'pipe', 'pipe']
    });

    const timer = setTimeout(() => {
      py.kill();
      reject(new Error('PDF 备用解析超过 90 秒，请拆分文档后重试'));
    }, 90_000);
    // The interpreter can exit before reading stdin (e.g. missing pdfplumber).
    py.stdin.on('error', (error) => {
      if (error.code !== 'EPIPE') reject(error);
    });
    const chunks = [];
    let err = '';

    py.stdout.on('data', (d) => chunks.push(d));
    py.stderr.on('data', (d) => { err += d.toString(); });

    py.on('error', (e) => {
      reject(new Error('未找到 Python 环境：' + e.message));
    });

    py.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        const msg = err.trim() || ('PDF 解析失败 (python exit ' + code + ')');
        if (msg.includes('ModuleNotFoundError') || msg.includes('No module named')) {
          reject(new Error('缺少 pdfplumber，请运行: pip install pdfplumber'));
        } else {
          reject(new Error(msg));
        }
        return;
      }
      const text = Buffer.concat(chunks).toString('utf-8').trim();
      if (!text) {
        reject(new Error('PDF 未提取到文字内容（可能是扫描版，需 OCR）'));
        return;
      }
      resolve(text);
    });

    py.stdin.write(buffer);
    py.stdin.end();
  });
}