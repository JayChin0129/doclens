import { TASKS } from './tasks.js';

export async function streamTask({ markdown, documents, secondMarkdown, question, previousResult, customPrompt, task, baseURL, apiKey, model }, signal) {
  let system;
  let user;

  if (task === 'custom') {
    system = '你是一个专业的文档助手。';
    user = `${customPrompt || '请分析这份文档'}\n\n<document>\n${markdown}\n</document>`;
  } else if (task === 'ask') {
    system = '你是一个专业的文档助手，回答基于文档内容，并为关键结论标注来源编号 [§N]。';
    user = `请根据下面文档回答问题。\n\n<document>\n${markdown}\n</document>\n\n${previousResult ? '之前的回答：\n' + previousResult + '\n\n' : ''}问题：${question || ''}`;
  } else if (task === 'compare_multi' || task === 'synthesize') {
    const list = Array.isArray(documents) && documents.length ? documents : [markdown];
    const docs = list.map((d, i) => `<文档${i + 1}>\n${d}\n</文档${i + 1}>`).join('\n\n');
    if (task === 'compare_multi') {
      system = '你是一个专业的文档审阅助手。';
      user = `请对比下面 ${list.length} 份文档，用中文输出：1) 各自核心内容；2) 共同点；3) 差异点。\n\n${docs}`;
    } else {
      system = '你是一个专业的文档综述助手。';
      user = `请综合下面 ${list.length} 份文档，写一份中文综述，分主题归纳，不要遗漏重要信息。\n\n${docs}`;
    }
  } else {
    const t = TASKS[task];
    if (!t) throw new Error('未知任务: ' + task);
    system = t.system;
    user = t.prompt(markdown, secondMarkdown);
  }

  const base = (baseURL || '').trim().replace(/\/+$/, '');
  if (!base) throw new Error('请先在设置中填写 AI 的 Base URL');

  const url = `${base}/chat/completions`;
  const body = {
    model: (model || '').trim() || 'gpt-4o-mini',
    stream: true,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user }
    ]
  };

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey && apiKey.trim()) headers.Authorization = `Bearer ${apiKey.trim()}`;

  let resp;
  try {
    resp = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal });
  } catch (e) {
    const msg = e?.message || String(e);
    if (e?.name === 'AbortError') throw e;
    if (msg.includes('fetch failed') || msg.includes('ECONNREFUSED') || msg.includes('ENOTFOUND') || msg.includes('EAI_AGAIN')) {
      throw new Error('无法连接到 Base URL，请检查地址，或确认本地模型（如 Ollama）已启动');
    }
    throw new Error('AI 请求失败: ' + msg);
  }

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`AI 请求失败 (${resp.status}): ${text.slice(0, 300)}`);
  }
  return resp;
}

export async function testConnection({ baseURL, apiKey, model }) {
  const base = (baseURL || '').trim().replace(/\/+$/, '');
  if (!base) return { ok: false, message: '请先填写 Base URL' };

  const url = `${base}/chat/completions`;
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey && apiKey.trim()) headers.Authorization = `Bearer ${apiKey.trim()}`;

  let resp;
  try {
    resp = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model: (model || '').trim() || 'gpt-4o-mini', stream: true, max_tokens: 1, messages: [{ role: 'user', content: 'ping' }] })
    });
  } catch (e) {
    const msg = e?.message || String(e);
    if (msg.includes('fetch failed') || msg.includes('ECONNREFUSED') || msg.includes('ENOTFOUND') || msg.includes('EAI_AGAIN')) {
      return { ok: false, message: '无法连接到 Base URL，请检查地址或本地模型是否已启动' };
    }
    return { ok: false, message: '连接失败: ' + msg };
  }

  const text = await resp.text();
  if (resp.ok) return { ok: true, message: '连接成功 ✓' };
  if (resp.status === 401) return { ok: false, message: 'API Key 无效或未授权 (401)' };
  if (resp.status === 404) return { ok: false, message: '接口路径不存在 (404)，请确认 Base URL（通常以 /v1 结尾）' };
  if (resp.status === 400) return { ok: false, message: '请求被拒绝 (400)，可能是模型名无效：' + text.slice(0, 120) };
  return { ok: false, message: '请求失败 (' + resp.status + '): ' + text.slice(0, 120) };
}
