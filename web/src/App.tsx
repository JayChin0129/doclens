import { type DragEvent, useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { chunkMarkdown, addCitationLinks } from './lib';

import { readHistory, saveHistory } from './history';

type AiConfig = { baseURL: string; apiKey: string; model: string };
type BatchItem = { name: string; markdown: string; ms?: number | null; error?: string };
type TestState = { status: 'idle' | 'testing' | 'ok' | 'error'; message: string };
type ExtraDoc = { name: string; markdown: string };
type CustomTask = { id: string; name: string; prompt: string };
type ResultHistory = {
  id: string;
  task: string;
  label: string;
  fileName: string;
  markdown: string;
  extraDocs?: ExtraDoc[];
  result: string;
  createdAt: number;
};

const DEFAULT_CONFIG: AiConfig = {
  baseURL: 'https://api.deepseek.com',
  apiKey: '',
  model: 'deepseek-v4-pro'
};

const ACCEPT = '.pdf,.doc,.docx,.docm,.ppt,.pptx,.pptm,.ppsx,.ppsm,.pps,.pot,.xls,.xlsx,.xlsm,.xlsb,.odt,.ods,.odp,.rtf,.epub,.csv';

const PROVIDERS = [
  { id: 'deepseek', name: 'DeepSeek', baseURL: 'https://api.deepseek.com', model: 'deepseek-v4-pro' },
  { id: 'openai', name: 'OpenAI', baseURL: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { id: 'ollama', name: 'Ollama（本地）', baseURL: 'http://localhost:11434/v1', model: 'qwen2.5' },
  { id: 'moonshot', name: 'Moonshot Kimi', baseURL: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
  { id: 'qwen', name: '通义千问', baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
  { id: 'glm', name: '智谱 GLM', baseURL: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
  { id: 'siliconflow', name: 'SiliconFlow', baseURL: 'https://api.siliconflow.cn/v1', model: 'deepseek-ai/DeepSeek-V3' }
];

const TASKS = [
  { id: 'summarize', label: '中文总结', desc: '三句话总览 + 分点核心内容' },
  { id: 'keypoints', label: '提取要点', desc: '以 Markdown 列表输出关键要点' },
  { id: 'analyze', label: '结构化拆解', desc: '按文档类型自动拆解（条款/结论/风险等）' },
  { id: 'translate', label: '翻译成中文', desc: '保留 Markdown 结构完整翻译' },
  { id: 'translate_en', label: '翻译成英文', desc: '保留 Markdown 结构完整翻译' },
  { id: 'tables', label: '提取表格', desc: '本地提取所有表格为 CSV（不消耗 AI）' },
  { id: 'compare', label: '对比两版文档', desc: '需先添加第二份文档' },
  { id: 'compare_multi', label: '多文档对比', desc: '对比多份文档的共同点与差异' },
  { id: 'synthesize', label: '多文档综述', desc: '综合多份文档生成综述' }
] as const;

const CITATION_TASKS = ['summarize', 'keypoints', 'analyze'];

function loadConfig(): AiConfig {
  try {
    const raw = localStorage.getItem('doclens:config');
    if (raw) return { ...DEFAULT_CONFIG, ...JSON.parse(raw), apiKey: '' };
  } catch {
    /* ignore */
  }
  return DEFAULT_CONFIG;
}

function loadCustomTasks(): CustomTask[] {
  try {
    const raw = localStorage.getItem('doclens:custom');
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return [];
}

function loadHistory(): ResultHistory[] {
  try {
    const raw = localStorage.getItem('doclens:history');
    if (raw) {
      const items = JSON.parse(raw);
      if (Array.isArray(items)) return items.map((item) => ({ ...item, markdown: item.markdown || '' }));
    }
  } catch {
    /* ignore */
  }
  return [];
}

export default function App() {
  const [markdown, setMarkdown] = useState('');
  const [fileName, setFileName] = useState('');
  const [format, setFormat] = useState('');
  const [ms, setMs] = useState<number | null>(null);
  const [report, setReport] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [extraDocs, setExtraDocs] = useState<ExtraDoc[]>([]);
  const [busy, setBusy] = useState<'convert' | 'run' | null>(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState(''); const [reasoning, setReasoning] = useState('');
  const [activeTask, setActiveTask] = useState('');
  const [view, setView] = useState<'preview' | 'edit'>('preview');
  const [config, setConfig] = useState<AiConfig>(loadConfig);
  const [showSettings, setShowSettings] = useState(false);
  const [drag, setDrag] = useState(false);
  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [batchBusy, setBatchBusy] = useState(false);
  const [providerId, setProviderId] = useState('');
  const [testState, setTestState] = useState<TestState>({ status: 'idle', message: '' });
  const [customTasks, setCustomTasks] = useState<CustomTask[]>(loadCustomTasks);
  const [showCustom, setShowCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [history, setHistory] = useState<ResultHistory[]>([]);
  const [historyReady, setHistoryReady] = useState(false);
  const [copied, setCopied] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const { baseURL, model } = config;
      localStorage.setItem('doclens:config', JSON.stringify({ baseURL, model }));
    } catch { setError('无法保存模型配置，请检查浏览器存储权限'); }
  }, [config]);

  useEffect(() => {
    try { localStorage.setItem('doclens:custom', JSON.stringify(customTasks)); }
    catch { setError('无法保存自定义任务，请检查浏览器存储空间'); }
  }, [customTasks]);

  useEffect(() => {
    let active = true;
    readHistory<ResultHistory>().then((saved) => {
      if (!active) return;
      const previous = saved ?? loadHistory();
      setHistory((current) => [...current, ...previous].slice(0, 12));
      setHistoryReady(true);
    }).catch(() => {
      if (active) setError('历史记录无法读取，新记录仅在本页保留');
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!historyReady) return;
    saveHistory(history)
      .then(() => localStorage.removeItem('doclens:history'))
      .catch(() => setError('历史记录未能保存，请检查浏览器存储空间'));
  }, [history, historyReady]);

  const applyProvider = useCallback((id: string) => {
    setProviderId(id);
    const p = PROVIDERS.find((x) => x.id === id);
    if (p) setConfig((c) => ({ ...c, apiKey: '', baseURL: p.baseURL, model: p.model }));
  }, []);

  const testConnection = useCallback(async () => {
    setTestState({ status: 'testing', message: '正在测试…' });
    try {
      const res = await fetch('/api/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config) });
      const data = await res.json();
      setTestState({ status: data.ok ? 'ok' : 'error', message: data.message || (data.ok ? '连接成功' : '连接失败') });
    } catch (e) {
      setTestState({ status: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  }, [config]);

  const convertFile = useCallback(async (file: File, target: 'a' | 'extra') => {
    setBusy('convert');
    setError('');
    if (target === 'a') { setResult(''); setReasoning(''); setActiveTask(''); }
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/convert', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '转换失败');
      if (target === 'a') {
        setMarkdown(data.markdown || '');
        setFileName(data.filename || file.name);
        setFormat(data.format || '');
        setMs(typeof data.ms === 'number' ? data.ms : null);
        setReport((data.fallback || 'anydoc') + ' · 初始质量 ' + data.score + '/100 · ' + data.markdown.length.toLocaleString() + ' 字符');
        setWarnings(data.warnings || []);
      } else {
        setExtraDocs((ds) => [...ds, { name: data.filename || file.name, markdown: data.markdown || '' }]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }, []);

  const convertBatch = useCallback(async (files: File[]) => {
    setBatchBusy(true);
    setError('');
    const list: BatchItem[] = [];
    for (const file of files) {
      try {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/convert', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '转换失败');
        list.push({ name: data.filename || file.name, markdown: data.markdown || '', ms: data.ms ?? null });
      } catch (e) {
        list.push({ name: file.name, markdown: '', error: e instanceof Error ? e.message : String(e) });
      }
    }
    setBatchItems(list);
    setBatchBusy(false);
  }, []);

  const stop = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      setError('已停止生成，当前已收到的内容仍可复制或导出');
    }
  }, []);

  const runStream = useCallback(
    async (task: string, bodyExtra: Record<string, unknown>, historyLabel?: string) => {
      setBusy('run');
      setError('');
      setResult('');
      setReasoning('');
      setActiveTask(task);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task, ...bodyExtra, ...config }),
          signal: controller.signal
        });

        if (!res.ok || !res.body) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || `任务失败 (${res.status})`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = '';
        let thinking = '';
        let streamError = '';
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';
          for (const ev of events) {
            for (const line of ev.split('\n')) {
              if (!line.startsWith('data:')) continue;
              const payload = line.slice(5).trim();
              if (payload === '[DONE]') continue;
              try {
                const j = JSON.parse(payload);
                if (j.delta) acc += j.delta;
                if (j.reasoning) thinking += j.reasoning;
                if (j.error) streamError = j.error;
              } catch {
                /* ignore */
              }
            }
          }
          setResult(acc);
          setReasoning(thinking);
        }

        if (streamError) {
          setError(streamError);
        } else if (!acc) {
          setError(thinking ? '模型只返回了思考过程，未给出最终答案' : 'AI 未返回内容');
        } else {
          setResult(acc);
          setHistory((items) => [{
            id: `${Date.now()}-${task}`,
            task,
            label: historyLabel || TASKS.find((item) => item.id === task)?.label || (task === 'ask' ? '追问' : 'AI 任务'),
            fileName: fileName || '未命名文档',
            markdown,
            extraDocs,
            result: acc,
            createdAt: Date.now()
          }, ...items].slice(0, 12));
        }
      } catch (e) {
        if ((e as DOMException).name !== 'AbortError') {
          setError(e instanceof Error ? e.message : String(e));
        }
      } finally {
        setBusy(null);
        abortRef.current = null;
      }
    },
    [config, customTasks, extraDocs, fileName, markdown]
  );

  const runLocalTables = useCallback(async () => {
    setBusy('run');
    setError('');
    setResult('');
    setReasoning('');
    setActiveTask('tables');
    try {
      const res = await fetch('/api/tables', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ markdown }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '提取失败');
      const text = data.result || '';
      setResult(text);
      if (text) {
        setHistory((items) => [{ id: `${Date.now()}-tables`, task: 'tables', label: '提取表格', fileName: fileName || '未命名文档', markdown, extraDocs, result: text, createdAt: Date.now() }, ...items].slice(0, 12));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }, [extraDocs, fileName, markdown]);

  const run = useCallback(
    (taskId: string) => {
      if (taskId === 'tables') {
        if (!markdown.trim()) { setError('请先拖入文档或粘贴 Markdown'); return; }
        runLocalTables();
        return;
      }
      if (taskId === 'compare') {
        if (!markdown.trim() || !extraDocs[0]) { setError('请先添加至少一份文档用于对比'); return; }
        runStream('compare', { markdown, secondMarkdown: extraDocs[0].markdown });
        return;
      }
      if (taskId === 'compare_multi' || taskId === 'synthesize') {
        if (!markdown.trim() || extraDocs.length === 0) { setError('请先添加额外文档'); return; }
        runStream(taskId, { markdown, documents: [markdown, ...extraDocs.map((d) => d.markdown)] });
        return;
      }
      if (!markdown.trim()) { setError('请先拖入文档或粘贴 Markdown'); return; }
      const md = CITATION_TASKS.includes(taskId) ? chunkMarkdown(markdown).annotated : markdown;
      runStream(taskId, { markdown: md });
    },
    [markdown, extraDocs, runLocalTables, runStream]
  );

  const runCustom = useCallback(
    (ct: CustomTask) => {
      if (!markdown.trim()) { setError('请先拖入文档或粘贴 Markdown'); return; }
      runStream('custom', { markdown, customPrompt: ct.prompt }, `自定义 · ${ct.name}`);
    },
    [markdown, runStream]
  );

  const runAsk = useCallback(() => {
    const q = followUp.trim();
    if (!q || !markdown.trim()) return;
    runStream('ask', { markdown: chunkMarkdown(markdown).annotated, question: q, previousResult: result });
    setFollowUp('');
  }, [followUp, markdown, result, runStream]);

  const addCustomTask = () => {
    const name = customName.trim();
    const prompt = customPrompt.trim();
    if (!name || !prompt) { setError('请填写任务名和提示词'); return; }
    setCustomTasks((ts) => [...ts, { id: 'c' + Date.now(), name, prompt }]);
    setCustomName('');
    setCustomPrompt('');
    setShowCustom(false);
    setError('');
  };

  const onDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f) convertFile(f, 'a');
  }, [convertFile]);

  const onDropBatch = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const fs = Array.from(e.dataTransfer.files || []);
    if (fs.length) convertBatch(fs);
  }, [convertBatch]);

  const addExtraFiles = useCallback(async (files: File[]) => {
    for (const file of files) await convertFile(file, 'extra');
  }, [convertFile]);

  const copyText = async (text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied('已复制');
      window.setTimeout(() => setCopied(''), 1600);
    } catch {
      setError('复制失败，请检查浏览器剪贴板权限');
    }
  };

  const downloadText = (name: string, text: string) => {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const downloadResult = () => { if (result) downloadText((fileName ? fileName.replace(/\.[^.]+$/, '') : 'result') + '.md', result); };
  const downloadCombined = () => { const md = batchItems.map((i) => `# ${i.name}\n\n${i.markdown}`).join('\n\n---\n\n'); downloadText('batch.md', md); };
  const loadHistoryItem = (item: ResultHistory) => {
    setResult(item.result);
    setActiveTask(item.task);
    setReasoning('');
    setView('preview');
    if (item.markdown) {
      setMarkdown(item.markdown);
      setFileName(item.fileName);
      setFormat('history');
      setMs(null);
      setReport(''); setWarnings([]);
      setExtraDocs(item.extraDocs || []);
      setError('');
    } else {
      setError('这条旧历史只保存了分析结果，没有保存原文。重新转换文档后，新记录会支持完整恢复。');
    }
  };
  const removeHistoryItem = (id: string) => setHistory((items) => items.filter((item) => item.id !== id));

  const placeholder = busy === 'convert' ? '转换中…' : '把 PDF / Word / PPT / Excel / RTF / EPUB / CSV 拖到这里，或点击选择文件';

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>DocLens</h1>
          <p>本地转换 · 检查解析质量，再选择要交给 AI 的内容</p>
        </div>
        <div className="mode-tabs">
          <button className={`btn${mode === 'single' ? ' active' : ''}`} onClick={() => setMode('single')}>单文档</button>
          <button className={`btn${mode === 'batch' ? ' active' : ''}`} onClick={() => setMode('batch')}>批量</button>
          <button className="btn ghost" onClick={() => setShowSettings((s) => !s)}>⚙ 设置</button>
        </div>
      </header>

      {showSettings && (
        <div className="settings">
          <div className="settings-top">
            <label className="provider">
              预设服务商
              <select value={providerId} onChange={(e) => applyProvider(e.target.value)}>
                <option value="">选择服务商…</option>
                {PROVIDERS.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
              </select>
            </label>
            <button className="btn" onClick={testConnection} disabled={testState.status === 'testing'}>
              {testState.status === 'testing' ? '测试中…' : '测试连接'}
            </button>
            {testState.message && (<span className={testState.status === 'ok' ? 'test-ok' : 'test-err'}>{testState.message}</span>)}
          </div>
          <label>Base URL（OpenAI 兼容）<input value={config.baseURL} onChange={(e) => setConfig({ ...config, apiKey: '', baseURL: e.target.value })} placeholder="https://api.deepseek.com" /></label>
          <label>API Key（仅本页有效，刷新后清除）<input type="password" value={config.apiKey} onChange={(e) => setConfig({ ...config, apiKey: e.target.value })} placeholder="sk-..." /></label>
          <label>模型<input value={config.model} onChange={(e) => setConfig({ ...config, model: e.target.value })} placeholder="deepseek-v4-pro / qwen-plus / ..." /></label>
          <p className="hint">支持 OpenAI / DeepSeek / Ollama / Moonshot / 通义千问 / 智谱 / SiliconFlow 等 OpenAI 兼容接口。</p>
        </div>
      )}

      {mode === 'batch' ? (
        <main className="batch">
          <section className="panel">
            <div className="panel-head"><h2>批量转换</h2></div>
            <div className="drop" onDragOver={(e) => e.preventDefault()} onDrop={onDropBatch} onClick={() => document.getElementById('files')?.click()}>
              <p>{batchBusy ? '转换中…' : '选择多个文档，统一转成 Markdown'}</p>
              <input id="files" type="file" hidden multiple accept={ACCEPT} onChange={(e) => { const fs = Array.from(e.target.files || []); if (fs.length) convertBatch(fs); e.target.value = ''; }} />
            </div>
            {batchItems.length > 0 && (
              <div className="batch-list">
                {batchItems.map((item) => (
                  <div key={item.name} className="batch-item">
                    <span className="batch-name">{item.name}</span>
                    {item.error ? <span className="error">{item.error}</span> : <span className="hint">{item.markdown.length} 字符{item.ms != null ? ` · ${item.ms}ms` : ''}</span>}
                    {!item.error && item.markdown && (<button className="btn" onClick={() => downloadText(item.name.replace(/\.[^.]+$/, '') + '.md', item.markdown)}>下载</button>)}
                  </div>
                ))}
                <div className="batch-actions"><button className="btn" onClick={downloadCombined} disabled={!batchItems.some((i) => i.markdown)}>合并导出为一个 .md</button></div>
              </div>
            )}
          </section>
        </main>
      ) : (
        <main className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2>1 · 文档 → Markdown</h2>
              <div className="panel-head-actions">
                {fileName && <span className="badge">{fileName} · {format}{ms != null ? ` · ${ms}ms` : ''}</span>}
                {markdown && <button className="btn" onClick={() => { setMarkdown(''); setFileName(''); setFormat(''); setMs(null); setReport(''); setWarnings([]); setResult(''); setError(''); }}>清空</button>}
              </div>
            </div>
            <div className={`drop${drag ? ' drag' : ''}`} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={onDrop} onClick={() => document.getElementById('file')?.click()}>
              <p>{placeholder}</p>
              <input id="file" type="file" hidden accept={ACCEPT} onChange={(e) => { const f = e.target.files?.[0]; if (f) convertFile(f, 'a'); e.target.value = ''; }} />
            </div>
            {report && <div className="hint" role="status">{report}（按乱码和排版特征估算）</div>}
            {warnings.length > 0 && (<div className="warnings">{warnings.map((w, i) => <p key={i}>⚠ {w}</p>)}</div>)}
            {markdown && (
              <div className="markdown-box">
                <div className="toolbar">
                  <button className={`btn${view === 'preview' ? ' active' : ''}`} onClick={() => setView('preview')}>预览</button>
                  <button className={`btn${view === 'edit' ? ' active' : ''}`} onClick={() => setView('edit')}>编辑</button>
                  <button className="btn" onClick={() => copyText(markdown)}>复制</button>
                  <span className="spacer" />
                  <span className="hint">下面就是 AI 将要读到的内容，可直接修改</span>
                </div>
                {view === 'preview' ? (
                  <div className="md-preview">
                    {chunkMarkdown(markdown).chunks.map((c) => <div key={c.id} id={c.id} className="src-chunk"><ReactMarkdown remarkPlugins={[remarkGfm]}>{c.text}</ReactMarkdown></div>)}
                  </div>
                ) : (
                  <textarea className="md-edit" value={markdown} onChange={(e) => setMarkdown(e.target.value)} />
                )}
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-head"><h2>2 · 选任务，出结果</h2></div>

            <div className="extra-docs" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addExtraFiles(Array.from(e.dataTransfer.files || [])); }}>
              <span className="hint">额外文档（可一次添加多份，用于对比 / 多文档）</span>
              <button className="btn" onClick={() => document.getElementById('extraFile')?.click()}>添加</button>
              <input id="extraFile" type="file" hidden multiple accept={ACCEPT} onChange={(e) => { const fs = Array.from(e.target.files || []); if (fs.length) addExtraFiles(fs); e.target.value = ''; }} />
              {extraDocs.map((d, i) => (
                <span key={i} className="badge">{d.name}<button className="x" onClick={() => setExtraDocs((ds) => ds.filter((_, j) => j !== i))}>×</button></span>
              ))}
            </div>

            <div className="tasks">
              {TASKS.map((t) => (
                <button key={t.id} className={`task${activeTask === t.id ? ' active' : ''}`} disabled={busy === 'run'} onClick={() => run(t.id)}>
                  <strong>{t.label}</strong><span>{t.desc}</span>
                </button>
              ))}
              {customTasks.map((ct) => (
                <button key={ct.id} className={`task${activeTask === ct.id ? ' active' : ''}`} disabled={busy === 'run'} onClick={() => runCustom(ct)}>
                  <strong>自定义 · {ct.name}</strong><span>{ct.prompt.slice(0, 30)}…</span>
                </button>
              ))}
              <button className="task new" onClick={() => setShowCustom((s) => !s)}>
                <strong>＋ 新建任务</strong><span>保存自己的提示词，一键复用</span>
              </button>
            </div>

            {showCustom && (
              <div className="custom-editor">
                <input placeholder="任务名" value={customName} onChange={(e) => setCustomName(e.target.value)} />
                <textarea placeholder="提示词（例如：把文档改写成一封正式邮件）" value={customPrompt} onChange={(e) => setCustomPrompt(e.target.value)} />
                <button className="btn primary" onClick={addCustomTask}>保存任务</button>
              </div>
            )}

            {busy === 'run' && (
              <div className="running-head" style={{ padding: '0 20px' }}>
                <span className="hint">AI 正在处理…（流式输出）</span>
                <button className="btn" onClick={stop}>停止</button>
              </div>
            )}
            {reasoning && (<details className="reasoning"><summary>思考过程（实时）</summary><pre>{reasoning}</pre></details>)}
            {error && <p className="error">{error}</p>}
            {result && (
              <div className="result">
                <div className="toolbar">
                  <button className="btn" onClick={() => copyText(result)}>复制{copied ? ` · ${copied}` : ''}</button>
                  <button className="btn" onClick={downloadResult}>导出 .md</button>
                </div>
                <div className="md-preview"><ReactMarkdown remarkPlugins={[remarkGfm]}>{addCitationLinks(result)}</ReactMarkdown></div>
                <div className="followup">
                  <input placeholder="对结果继续追问…" value={followUp} onChange={(e) => setFollowUp(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') runAsk(); }} />
                  <button className="btn" onClick={runAsk}>追问</button>
                </div>
              </div>
            )}
            {history.length > 0 && (
              <div className="history">
                <div className="history-head">
                  <div>
                    <strong>最近结果</strong>
                    <span className="hint">保存在当前浏览器，不会上传到服务器</span>
                  </div>
                  <button className="btn ghost" onClick={() => setHistory([])}>清空历史</button>
                </div>
                <div className="history-list">
                  {history.map((item) => (
                    <div className="history-item" key={item.id}>
                      <button className="history-load" onClick={() => loadHistoryItem(item)}>
                        <strong>{item.label}</strong>
                        <span>{item.fileName} · {new Date(item.createdAt).toLocaleString()}{item.markdown ? '' : ' · 仅保存结果'}</span>
                      </button>
                      <button className="history-remove" title="删除这条记录" onClick={() => removeHistoryItem(item.id)}>×</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </main>
      )}

      <footer className="footer">
        <span>🔒 本地处理 · 文件不出本机，仅在运行任务时把确认后的 Markdown 发给所选模型</span>
        <span>DocLens · 由 anydoc 驱动</span>
      </footer>
    </div>
  );
}
