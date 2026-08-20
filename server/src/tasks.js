export const TASKS = {
  summarize: {
    label: '中文总结',
    system: '你是一个专业的文档助手，擅长提炼与总结。',
    prompt: (md) => `请用中文总结下面这份文档。要求：\n1. 先用不超过三句话给出总览；\n2. 再分点列出核心内容；\n3. 简洁、准确、不编造；\n4. 为每条关键结论标注来源编号，例如 [§2]。\n\n<document>\n${md}\n</document>`
  },
  keypoints: {
    label: '提取要点',
    system: '你是一个专业的文档助手。',
    prompt: (md) => `请提取下面文档的关键要点，以 Markdown 无序列表的形式输出，每条一句话，并在每条要点末尾标注来源编号，例如 [§3]。\n\n<document>\n${md}\n</document>`
  },
  analyze: {
    label: '结构化拆解',
    system: '你是一个专业的文档分析助手。',
    prompt: (md) => `请先判断这份文档的类型，然后按该类型用中文输出一份结构化拆解报告：\n- 学术论文：研究问题、方法、结论、创新点、局限\n- 合同协议：主体、关键条款、义务、风险、期限\n- 报告新闻：背景、核心内容、结论、影响\n- 其他：目标、要点、结论、建议\n并为主要结论标注来源编号，例如 [§2]。\n\n<document>\n${md}\n</document>`
  },
  translate: {
    label: '翻译成中文',
    system: '你是一个专业的翻译助手。',
    prompt: (md) => `请将下面这份文档完整翻译成中文，并保留原有的 Markdown 结构（标题、列表、表格等），不要遗漏内容。\n\n<document>\n${md}\n</document>`
  },
  translate_en: {
    label: '翻译成英文',
    system: '你是一个专业的翻译助手。',
    prompt: (md) => `请将下面这份文档完整翻译成英文，并保留原有的 Markdown 结构（标题、列表、表格等），不要遗漏内容。\n\n<document>\n${md}\n</document>`
  },
  compare: {
    label: '对比两版文档',
    system: '你是一个专业的文档审阅助手。',
    prompt: (a, b) => `请对比下面两份文档，用中文输出差异：\n1. 先概述两版的核心变化；\n2. 再分点列出新增、删除、修改的内容，尽量引用原文。\n\n<文档A>\n${a}\n</文档A>\n\n<文档B>\n${b}\n</文档B>`
  }
};