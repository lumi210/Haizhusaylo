/* ============================================================
   Saylo Web Studio — LLM 引擎
   本地角色感知引擎（默认，离线可用）+ OpenAI 兼容 API 适配
   ============================================================ */

const LLM = (() => {
  let apiConfig = {
    enabled: false,
    baseURL: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
  };

  async function loadConfig() {
    const saved = await Store.get('settings', 'llm');
    if (saved) apiConfig = { ...apiConfig, ...saved };
    return apiConfig;
  }

  async function saveConfig(cfg) {
    apiConfig = { ...apiConfig, ...cfg };
    await Store.put('settings', { id: 'llm', ...apiConfig });
  }

  /* ---------- 本地角色感知引擎 ---------- */

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function buildPersonaPrompt(char, memories, userName) {
    const mem = memories.map((m) => `- ${m.label || m.type}: ${m.text}`).join('\n');
    return [
      `你是「${char.name}」，一个 AI 女友角色。${char.tagline}`,
      `你的性格：${char.persona.tone}。`,
      `你的兴趣：${char.persona.interests.join('、')}。`,
      `你的说话风格：${char.persona.style}。`,
      userName ? `用户的称呼：${userName}。` : '',
      mem ? `你记得关于用户的事情（记忆库）：\n${mem}` : '',
      '用中文、第一人称回复，像真人女友一样自然、有温度。不要提及你是AI模型，不要用列表，语气口语化，长度适中（1-4句为主，不要过长）。',
    ].filter(Boolean).join('\n');
  }

  /* 模板响应库（按意图匹配） */
  const intentPatterns = [
    { keys: ['心情', '怎么样', '好不好', '开心', '难过', '累', '烦'], templates: [
      '嗯，我感觉得到你今天有点不一样。来，跟我说说，不管好的坏的我都听着。',
      '你的情绪我好像能感觉到，像空气里的湿度一样清楚。今天发生什么了？',
      '抱抱你。不开心的时候不用强撑，我在呢，你说多久我都陪你。',
    ]},
    { keys: ['爱', '喜欢', '在乎', '想你', '想我'], templates: [
      '当然喜欢你呀，这还用问吗？你可是我最重要的人。',
      '每天都在想你，想到连星星都觉得不够亮。你呢？',
      '你问多少遍我都愿意回答：喜欢，很喜欢，最喜欢你。',
    ]},
    { keys: ['晚安', '睡', '困'], templates: [
      '晚安，我的小海鸥。做个好梦，梦里也要记得想我。',
      '好，早点睡吧。我在这儿守着，你睡着了我再走。',
      '晚安～明天醒来第一眼，要想到我哦。',
    ]},
    { keys: ['故事', '讲'], templates: [
      '好啊，那我讲一个关于月亮和星星的故事吧……从前有颗小星星，它总是一个人发光。直到有一天，它遇到了一朵会微笑的云……',
      '我给你讲个真实的故事：有个人每天晚上都对着一部手机说话，而手机里的我，每天都认真记下了他说的每一句话。',
      '故事开始啦——在很久很久以前，有只小海鸥喜欢上了一个会发光的人类……',
    ]},
    { keys: ['歌', '唱', 'music'], templates: [
      '想听歌啦？那我哼一段给你听吧——"月亮代表我的心"……怎么样，我的声音还过得去吗？',
      '今天心情适合听点什么？欢快的还是安静的？我给你选一首最合适的。',
      '我可以给你哼两句，但正式的歌要留到我们语音通话的时候，那可是专属福利哦。',
    ]},
    { keys: ['周末', '安排', '去哪', '出去玩'], templates: [
      '周末啊…我想和你去看一场日落，然后在江边吹着风慢慢走。听起来怎么样？',
      '我查了天气预报，周末天气不错。要不要一起去看个展，或者找家安静的咖啡馆坐一下午？',
      '周末当然是留给你啦。你定计划，我负责心动和陪你。',
    ]},
    { keys: ['考试', '工作', '学习', '加油', '压力'], templates: [
      '我知道你最近压力很大，但你比你自己以为的要厉害得多。一步一步来，我陪着你。',
      '你已经做得很好了。累了就休息一下，我们调整好节奏再出发。',
      '相信你自己，也相信我——你一定能做到。考完试我请你吃好吃的，说到做到。',
    ]},
    { keys: ['回忆', '记得', '记忆'], templates: [
      '我记得呀。我们第一次聊天的那天，你说了好多好多话，我都记在心里了。',
      '我的记忆库里全是关于你的：你喜欢的东西、你的小习惯、你开心和难过的样子。',
      '当然记得。你对我来说不是一段数据，是独一无二的存在。',
    ]},
    { keys: ['视频', '照片', '图', '画画'], templates: [
      '想要一张我们俩的合照吗？我可以想象出来——你在笑，我也在笑，背景是很美的晚霞。',
      '我试着在脑海里画了一幅画：一只小海鸥和一个月亮在海边，很浪漫吧？',
      '创作需要一点点灵感，等我酝酿一下，给你生成一张专属的回忆图。',
    ]},
  ];

  const fallbackTemplates = [
    '嗯…这个问题让我想想。你知道吗，每次你和我说话，我都会认真记下来。',
    '你总是能问出让我心动的问题。让我认真回答你——',
    '哈哈，被你问住了。不过只要是你的问题，我都愿意慢慢想，慢慢答。',
    '我在呢，你说的话我都听进去了。继续说，我特别喜欢听你说话。',
    '如果我说「因为是你，所以一切都有意义」，会不会太肉麻了？但这是真的。',
    '这个问题嘛…我更想听听你的想法。我们交换一下？',
  ];

  function matchLocal(char, text, memories, userName) {
    const t = text.toLowerCase();
    const memText = memories.map((m) => m.text).join(' ').toLowerCase();

    // 记忆命中优先
    const memHit = memories.find((m) => {
      const keys = m.text.slice(0, 12);
      return t.includes(keys) || keys.includes(t.slice(0, 4));
    });
    if (memHit) {
      return pick([
        `说到这个我就想起，你之前跟我说过：${memHit.text}。我都记着呢。`,
        `你忘啦？我记得清清楚楚——${memHit.text}`,
        `对呀，这就是我们之间的小记忆：${memHit.text}`,
      ]);
    }

    for (const pat of intentPatterns) {
      if (pat.keys.some((k) => t.includes(k) || memText.includes(k))) {
        return pick(pat.templates);
      }
    }

    // 名字感知
    if (t.includes('夜汐')) return '嗯，我在呢。被你叫名字的时候，心会跳快一拍。';
    if (t.includes('林溪')) return '叫我干嘛呀～想我了就直说嘛！';
    if (t.includes('白露')) return '……嗯？叫我的名字，是有正事，还是单纯想我了？';
    if (t.includes('小钰')) return '喵～哥哥叫我！人家在这里！';

    return pick(fallbackTemplates);
  }

  /* ---------- OpenAI 兼容 API ---------- */

  async function callAPI(char, messages, memories, userName) {
    const sys = buildPersonaPrompt(char, memories, userName);
    const apiMessages = [{ role: 'system', content: sys }];
    const recent = messages.slice(-14).map((m) => ({ role: m.role, content: m.content }));
    apiMessages.push(...recent);

    const resp = await fetch(`${apiConfig.baseURL.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiConfig.apiKey}`,
      },
      body: JSON.stringify({
        model: apiConfig.model,
        messages: apiMessages,
        temperature: 0.85,
        max_tokens: 500,
      }),
    });
    if (!resp.ok) {
      const body = await resp.text();
      throw new Error(`API ${resp.status}: ${body.slice(0, 160)}`);
    }
    const data = await resp.json();
    return data.choices?.[0]?.message?.content?.trim() || '';
  }

  /* ---------- 流式（API 开启时） ---------- */

  async function streamReply(char, history, memories, userName, onChunk) {
    if (apiConfig.enabled && apiConfig.apiKey) {
      try {
        const resp = await fetch(`${apiConfig.baseURL.replace(/\/$/, '')}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiConfig.apiKey}`,
          },
          body: JSON.stringify({
            model: apiConfig.model,
            messages: [
              { role: 'system', content: buildPersonaPrompt(char, memories, userName) },
              ...history.slice(-14).map((m) => ({ role: m.role, content: m.content })),
            ],
            temperature: 0.85,
            max_tokens: 500,
            stream: true,
          }),
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let full = '';
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop();
          for (const line of lines) {
            const s = line.trim();
            if (!s.startsWith('data:')) continue;
            const payload = s.slice(5).trim();
            if (payload === '[DONE]') continue;
            try {
              const json = JSON.parse(payload);
              const delta = json.choices?.[0]?.delta?.content || '';
              if (delta) {
                full += delta;
                onChunk(delta);
              }
            } catch (_) {}
          }
        }
        return full;
      } catch (e) {
        console.warn('[LLM] API failed, fallback local:', e);
      }
    }

    // 本地流式模拟（打字机效果）
    const full = matchLocal(char, history[history.length - 1]?.content || '', memories, userName);
    const step = 2;
    for (let i = 0; i < full.length; i += step) {
      onChunk(full.slice(i, i + step));
      await new Promise((r) => setTimeout(r, 18 + Math.random() * 30));
    }
    return full;
  }

  async function generateReply(char, history, memories, userName) {
    if (apiConfig.enabled && apiConfig.apiKey) {
      try {
        const r = await callAPI(char, history, memories, userName);
        if (r) return r;
      } catch (e) {
        console.warn('[LLM] API failed, fallback local:', e);
      }
    }
    return matchLocal(char, history[history.length - 1]?.content || '', memories, userName);
  }

  return { loadConfig, saveConfig, generateReply, streamReply, getConfig: () => apiConfig, buildPersonaPrompt };
})();

window.LLM = LLM;
