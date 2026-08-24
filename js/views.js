/* ============================================================
   Saylo Web Studio — 页面视图渲染
   ============================================================ */

const Views = (() => {
  let root = null;
  let current = 'explore';
  let onNav = null;

  function setNav(fn) { onNav = fn; }

  function render(name) {
    root = document.getElementById('view-root');
    if (!root) return;
    current = name;
    root.innerHTML = '';
    root.className = `view view-${name} fade-in`;
    const map = {
      explore: renderExplore,
      chat: renderChat,
      membership: renderMembership,
      memory: renderMemory,
      create: renderCreate,
      wallet: renderWallet,
      moments: renderMoments,
      settings: renderSettings,
    };
    (map[name] || renderExplore)();
    if (name !== 'chat') root.scrollTop = 0;
  }

  /* ---------- Explore ---------- */
  function renderExplore() {
    root.append(pageHead('发现', '遇见你的专属 AI 女友，每个角色都有自己的灵魂'));

    const hero = UI.el('div', { class: 'explore-hero' });
    hero.innerHTML = `
      <h1>在 <span class="grad-text">Saylo</span>，<br/>遇见你命中注定的她</h1>
      <p>12+ 位 AI 女友角色在线等你。已解锁高级版 · Saylo+ Pro，全部高级模型、语音、创作功能无限使用。</p>
      <div class="explore-hero-actions">
        <button class="btn btn-primary btn-lg" id="btn-hero-chat">${UI.icon('chat')} 开始聊天</button>
        <button class="btn" id="btn-hero-create">${UI.icon('sparkle')} 创建角色</button>
      </div>
    `;
    root.append(hero);
    hero.querySelector('#btn-hero-chat').onclick = () => startFirstChat();
    hero.querySelector('#btn-hero-create').onclick = () => openCreateModal();

    // 搜索
    const searchRow = UI.el('div', { class: 'section-head' });
    searchRow.append(UI.el('div', { class: 'section-title' }, '热门角色'));
    const search = UI.el('div', { class: 'search-box' });
    search.innerHTML = `${UI.icon('search')}<input type="text" placeholder="搜索角色名 / 标签…" id="char-search">`;
    searchRow.append(search);
    root.append(searchRow);

    const grid = UI.el('div', { class: 'char-grid' }, SEED.characters.map((c) => {
      const card = UI.el('div', { class: 'card card-hover char-card', dataset: { id: c.id }, style: `--char-glow:${c.glow}` });

      const top = UI.el('div', { class: 'char-card-top' });
      const av = UI.avatar(c);
      const nameBlock = UI.el('div');
      nameBlock.append(UI.el('div', { class: 'char-name' }, c.name));
      const tagLine = UI.el('div', { class: 'char-tagline' }, c.tagline);
      nameBlock.append(tagLine);
      top.append(av, nameBlock);
      card.append(top);

      const tags = UI.el('div', { class: 'char-tags' });
      c.tags.forEach((t) => tags.append(UI.el('span', { class: 'char-tag' }, t)));
      card.append(tags);

      const stats = UI.el('div', { class: 'char-stats' });
      stats.innerHTML = `
        <span class="char-stat">${UI.icon('chat')} ${c.messages}</span>
        <span class="char-stat">${UI.icon('heart')} ${c.likes}</span>
        ${c.voice ? `<span class="char-stat" style="color:var(--accent-3)">${UI.icon('phone')} 语音</span>` : ''}
      `;
      card.append(stats);

      const actions = UI.el('div', { class: 'char-actions' });
      const chatBtn = UI.el('button', { class: 'btn btn-sm btn-primary' });
      chatBtn.innerHTML = `${UI.icon('chat')} 聊天`;
      chatBtn.onclick = (e) => { e.stopPropagation(); startChat(c.id); };
      actions.append(chatBtn);
      if (c.voice) {
        const callBtn = UI.el('button', { class: 'btn btn-sm btn-love' });
        callBtn.innerHTML = `${UI.icon('phone')} 语音`;
        callBtn.onclick = (e) => { e.stopPropagation(); VoiceCall.start(c, () => {}); };
        actions.append(callBtn);
      }
      card.append(actions);

      card.onclick = () => openCharDetail(c);
      return card;
    }));
    root.append(grid);

    search.querySelector('input').addEventListener('input', UI.debounce((e) => {
      const q = e.target.value.trim().toLowerCase();
      grid.querySelectorAll('.char-card').forEach((card) => {
        const c = SEED.characters.find((x) => x.id === card.dataset.id);
        const hit = !q || c.name.toLowerCase().includes(q) || c.tags.some((t) => t.toLowerCase().includes(q)) || c.tagline.toLowerCase().includes(q);
        card.style.display = hit ? '' : 'none';
      });
    }, 150));
  }

  async function startFirstChat() {
    const convs = await Store.all('conversations');
    if (convs.length) {
      await Chat.openConversation(convs[0].id);
    } else {
      await Chat.newConversation(SEED.characters[0].id);
    }
    onNav('chat');
  }

  async function startChat(charId) {
    const conv = await Chat.newConversation(charId);
    onNav('chat');
  }

  function openCharDetail(c) {
    const body = UI.el('div', { class: 'char-detail' });
    body.innerHTML = `
      <div style="display:flex;gap:16px;align-items:center;margin-bottom:16px">
        <div class="char-avatar" style="width:72px;height:72px;font-size:32px;background:${c.gradient}">${c.emoji}</div>
        <div>
          <div style="font-size:20px;font-weight:800">${c.name}</div>
          <div style="color:var(--text-3);font-size:13px">${c.tagline}</div>
        </div>
      </div>
      <div class="divider" style="margin-bottom:16px"></div>
      <div style="color:var(--text-2);font-size:14px;line-height:1.8;margin-bottom:16px">
        性格：${c.persona.tone}<br/>
        兴趣：${c.persona.interests.join('、')}<br/>
        说话风格：${c.persona.style}
      </div>
      <div style="display:flex;gap:12px">
        <button class="btn btn-primary" id="detail-chat">${UI.icon('chat')} 开始聊天</button>
        ${c.voice ? `<button class="btn btn-love" id="detail-call">${UI.icon('phone')} 语音通话</button>` : ''}
      </div>
    `;
    UI.modal({ title: `关于 ${c.name}`, body, onClose: null });
    document.querySelector('#detail-chat').onclick = () => { document.querySelector('.modal-scrim')?.remove(); startChat(c.id); };
    const callBtn = document.querySelector('#detail-call');
    if (callBtn) callBtn.onclick = () => { document.querySelector('.modal-scrim')?.remove(); VoiceCall.start(c, () => {}); };
  }

  /* ---------- Chat ---------- */
  function renderChat() {
    root.className = 'view view-chat';
    const wrap = UI.el('div', { class: 'chat-wrap' });
    const st = Chat.getState();
    const conv = st.conversations.find((c) => c.id === st.currentConvId);
    const char = conv ? Chat.findChar(conv.charId) : SEED.characters[0];

    // header
    const header = UI.el('div', { class: 'chat-header' });
    const backBtn = UI.el('button', { class: 'btn btn-ghost btn-icon mobile-menu-btn', title: '菜单' });
    backBtn.innerHTML = UI.icon('menu');
    backBtn.onclick = () => onNav('explore');
    header.append(backBtn);

    const av = UI.el('div', { class: 'chat-header-avatar', style: `background:${char.gradient}` });
    av.textContent = char.emoji;
    const dot = UI.el('span', { class: 'online-dot' });
    av.append(dot);
    header.append(av);

    const info = UI.el('div', { class: 'chat-header-info' });
    const nameRow = UI.el('div', { class: 'chat-header-name' });
    nameRow.append(UI.el('span', {}, char.name));
    nameRow.append(UI.el('span', { class: 'badge badge-pro' }, 'PRO'));
    info.append(nameRow);
    info.append(UI.el('div', { class: 'chat-header-status' }, '在线 · 高级模型已启用'));
    header.append(info);

    const actions = UI.el('div', { class: 'topbar-actions' });
    const callBtn = UI.el('button', { class: 'btn btn-ghost btn-icon', title: '语音通话' });
    callBtn.innerHTML = UI.icon('phone');
    callBtn.onclick = () => VoiceCall.start(char, () => {});
    const moreBtn = UI.el('button', { class: 'btn btn-ghost btn-icon', title: '更多' });
    moreBtn.innerHTML = UI.icon('more');
    moreBtn.onclick = (e) => showChatMenu(e, conv);
    actions.append(callBtn, moreBtn);
    header.append(actions);
    wrap.append(header);

    // messages
    const messages = UI.el('div', { class: 'chat-messages' });
    wrap.append(messages);

    // memory bar
    const memoryBar = UI.el('div', { class: 'memory-bar' });
    wrap.append(memoryBar);

    // composer
    const composerWrap = UI.el('div', { class: 'composer-wrap' });
    const composer = UI.el('div', { class: 'composer' });

    const tools = UI.el('div', { class: 'composer-tools' });
    const imgBtn = UI.el('button', { class: 'composer-tool', title: '发送图片' });
    imgBtn.innerHTML = UI.icon('image');
    imgBtn.onclick = () => UI.toast('图片功能已解锁（Pro）· 演示环境使用占位图', 'success');
    const micBtn = UI.el('button', { class: 'composer-tool', title: '语音输入' });
    micBtn.innerHTML = UI.icon('mic');
    micBtn.onclick = () => UI.toast('语音输入演示：请直接输入文字', 'info');
    const modelBtn = UI.el('button', { class: 'model-switch pro', id: 'model-switch' });
    modelBtn.innerHTML = `${UI.icon('bolt')} 高级模型`;
    modelBtn.onclick = () => {
      if (!st.proModel) {
        Chat.setProModel(true);
        modelBtn.classList.add('pro');
        modelBtn.innerHTML = `${UI.icon('bolt')} 高级模型`;
        UI.toast('已切换到高级模型（Pro 无限制）', 'success');
      } else {
        UI.toast('高级模型已启用 · Saylo+ Pro 无限制', 'success');
      }
    };
    tools.append(imgBtn, micBtn, UI.el('div', { style: 'flex:1' }), modelBtn);
    composer.append(tools);

    const main = UI.el('div', { class: 'composer-main' });
    const ta = UI.el('textarea', { class: 'composer-textarea', placeholder: '跟 ' + char.name + ' 说点什么…', rows: '1' });
    const sendBtn = UI.el('button', { class: 'composer-send', disabled: '' });
    sendBtn.innerHTML = UI.icon('send');
    main.append(ta, sendBtn);
    composer.append(main);

    const footer = UI.el('div', { class: 'composer-footer' });
    footer.innerHTML = `<span>${UI.icon('sparkle')} Saylo+ Pro 已解锁 · 高级模型无限制</span>`;
    composer.append(footer);
    composerWrap.append(composer);
    wrap.append(composerWrap);
    root.append(wrap);

    // 自动高度
    ta.addEventListener('input', () => {
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
      sendBtn.disabled = !ta.value.trim() || Chat.getState().sending;
    });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (ta.value.trim()) {
          Chat.send(ta.value, { charId: char.id }).then(() => {
            ta.value = '';
            ta.style.height = 'auto';
            sendBtn.disabled = true;
          });
        }
      }
    });
    sendBtn.onclick = () => {
      if (!ta.value.trim() || Chat.getState().sending) return;
      Chat.send(ta.value, { charId: char.id }).then(() => {
        ta.value = '';
        ta.style.height = 'auto';
        sendBtn.disabled = true;
      });
    };

    renderMessages(messages, memoryBar);

    Chat.onChange(() => {
      if (current === 'chat') {
        const mBar = document.querySelector('.memory-bar');
        renderMessages(messages, mBar);
      }
    });
  }

  function renderMessages(container, memoryBar) {
    const st = Chat.getState();
    container.innerHTML = '';
    const conv = st.conversations.find((c) => c.id === st.currentConvId);
    const char = conv ? Chat.findChar(conv.charId) : SEED.characters[0];

    if (!st.messages.length) {
      container.append(UI.el('div', { class: 'empty-state' }, `
        <div class="empty-icon">${UI.icon('chat')}</div>
        <div style="font-size:16px;font-weight:600;color:var(--text-2)">开始和 ${char.name} 聊天</div>
        <div style="font-size:13px;max-width:320px">她已经准备好了，把你的第一句话发给她吧。</div>
      `));
    }

    st.messages.forEach((m, idx) => {
      const isUser = m.role === 'user';
      const msg = UI.el('div', { class: `msg msg-${isUser ? 'user' : 'ai'} fade-in` });
      const av = UI.el('div', { class: 'msg-avatar', style: isUser ? '' : `background:${char.gradient}` });
      av.textContent = isUser ? '鸥' : (char.emoji || 'AI');
      msg.append(av);

      const body = UI.el('div', { style: 'min-width:0;max-width:100%' });
      const bubble = UI.el('div', { class: `msg-bubble${m.typing ? ' typing' : ''}` });
      if (m.typing) {
        bubble.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
      } else {
        bubble.textContent = m.content;
      }
      body.append(bubble);

      if (!m.typing) {
        const meta = UI.el('div', { class: 'msg-meta' });
        meta.append(UI.el('span', {}, UI.fmtTime(m.ts)));
        const actions = UI.el('div', { class: 'msg-actions' });
        if (!isUser) {
          const copyBtn = UI.el('button', { class: 'msg-action', title: '复制' });
          copyBtn.innerHTML = UI.icon('copy');
          copyBtn.onclick = async () => {
            await navigator.clipboard.writeText(m.content);
            UI.toast('已复制', 'success');
          };
          const regenBtn = UI.el('button', { class: 'msg-action', title: '重新生成' });
          regenBtn.innerHTML = UI.icon('refresh');
          regenBtn.onclick = () => Chat.regenerate(char.id);
          const ttsBtn = UI.el('button', { class: 'msg-action', title: '朗读' });
          ttsBtn.innerHTML = UI.icon('volume');
          ttsBtn.onclick = () => {
            if (TTS.isSpeaking()) TTS.stop();
            else TTS.speak(m.content);
          };
          actions.append(copyBtn, regenBtn, ttsBtn);
        } else {
          const editBtn = UI.el('button', { class: 'msg-action', title: '编辑' });
          editBtn.innerHTML = UI.icon('edit');
          editBtn.onclick = () => {
            const ta = document.querySelector('.composer-textarea');
            if (ta) { ta.value = m.content; ta.focus(); }
          };
          actions.append(editBtn);
        }
        meta.append(actions);
        body.append(meta);
      }

      msg.append(body);
      container.append(msg);
    });

    // memory bar
    if (memoryBar) {
      memoryBar.innerHTML = '';
      Store.all('memory').then((memories) => {
        memories.slice(0, 4).forEach((m) => {
          const chip = UI.el('div', { class: 'memory-chip' });
          chip.innerHTML = `${UI.icon('brain')} ${UI.esc(m.text.slice(0, 14))}${m.text.length > 14 ? '…' : ''}`;
          chip.title = m.text;
          chip.onclick = () => {
            const ta = document.querySelector('.composer-textarea');
            if (ta) ta.value = `你还记得吗：${m.text}`;
          };
          memoryBar.append(chip);
        });
        if (!memories.length) {
          memoryBar.append(UI.el('div', { class: 'memory-chip', style: 'color:var(--text-3)' }, '还没有记忆，去「记忆」页添加'));
        }
      });
    }

    Chat.scrollToBottom(false);
  }

  function showChatMenu(e, conv) {
    const rect = e.currentTarget.getBoundingClientRect();
    const pop = UI.el('div', { class: 'popover' });
    pop.style.top = (rect.bottom + 8) + 'px';
    pop.style.right = '16px';
    const items = [
      ['voice', '语音通话', () => VoiceCall.start(Chat.findChar(conv.charId), () => {})],
      ['image', '生成图片', () => UI.toast('图片生成（Pro 已解锁）', 'success')],
      ['trash', '删除对话', async () => { await Chat.deleteConversation(conv.id); onNav('explore'); }],
    ];
    items.forEach(([icon, label, fn]) => {
      const item = UI.el('div', { class: 'popover-item' });
      item.innerHTML = `${UI.icon(icon)} ${label}`;
      item.onclick = () => { pop.remove(); fn(); };
      pop.append(item);
    });
    document.body.append(pop);
    setTimeout(() => {
      document.addEventListener('click', function h(e) {
        if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('click', h); }
      });
    }, 0);
  }

  /* ---------- Membership ---------- */
  function renderMembership() {
    const u = (window.APP_USER || SEED.user);
    const m = u.membership;

    root.append(pageHead('Saylo+ 会员', '高级版已解锁 · 全部权益无限使用'));

    const hero = UI.el('div', { class: 'member-hero' });
    hero.innerHTML = `
      <h1>${UI.icon('crown')} ${m.label} <span style="font-size:16px;vertical-align:middle">· 已解锁</span></h1>
      <p>你正在使用高级版。所有付费墙已移除：高级模型、高级语音、无限创作、无广告。</p>
      <div class="member-status">${UI.icon('check')} 有效期至 ${m.expiry} · 自动续费已关闭</div>
    `;
    root.append(hero);

    root.append(UI.el('div', { class: 'section-head' }, UI.el('div', { class: 'section-title' }, 'Pro 权益（全部已解锁）')));
    const benefits = [
      { icon: 'bolt', title: '高级模型无限制', desc: '解锁 Saylo+ 专属高级 AI 模型，对话更懂你。' },
      { icon: 'volume', title: '高级语音', desc: '使用会员专属 AI 声音，语音通话体验拉满。' },
      { icon: 'brain', title: '记忆书 10 槽', desc: '每个角色 10 个增强记忆槽，无限编辑。' },
      { icon: 'refresh', title: '灵感无限', desc: '不满意 AI 的回复？无限次重新生成。' },
      { icon: 'image', title: '图片生成 800/天', desc: 'Pro 每日图片生成上限提升至 800 张。' },
      { icon: 'film', title: '剧情视频无限', desc: '5s / 15s 剧情视频生成不限次。' },
      { icon: 'users', title: '月群聊 400 条', desc: 'Pro 每月 Party Chat 400 条消息。' },
      { icon: 'eye', title: '窥探 8 次/月', desc: '查看对方隐藏想法的次数大幅提升。' },
      { icon: 'diamond', title: '钻石 80/天', desc: '每日领取 80 钻石，充值再 +10%。' },
      { icon: 'sparkle', title: '抢先体验', desc: '高峰期优先访问，抢先体验新功能。' },
    ];
    const grid = UI.el('div', { class: 'benefit-grid' });
    benefits.forEach((b) => {
      const card = UI.el('div', { class: 'card benefit-card' });
      const ic = UI.el('div', { class: 'benefit-icon' });
      ic.innerHTML = UI.icon(b.icon);
      card.append(ic, UI.el('div', { class: 'benefit-title' }, b.title), UI.el('div', { class: 'benefit-desc' }, b.desc));
      grid.append(card);
    });
    root.append(grid);

    root.append(UI.el('div', { style: 'height:20px' }));
    root.append(UI.el('div', { class: 'premium-strip' }, `
      <span class="crown" style="font-size:22px">${UI.icon('crown')}</span>
      <div style="flex:1">
        <div class="premium-strip-title">已破解高级版 · 无需购买</div>
        <div class="premium-strip-sub">这是 Web 封装演示环境，会员状态默认解锁</div>
      </div>
      <button class="btn btn-sm" id="btn-refresh-vip">刷新状态</button>
    `));
    root.querySelector('#btn-refresh-vip').onclick = () => UI.toast('会员状态已刷新 · Saylo+ Pro 有效', 'success');
  }

  /* ---------- Memory ---------- */
  async function renderMemory() {
    root.append(pageHead('记忆书', '她记得关于你的一切 · 高级版记忆槽 10/10'));
    const memories = await Store.all('memory');

    const addBtn = UI.el('button', { class: 'btn btn-primary' });
    addBtn.innerHTML = `${UI.icon('plus')} 添加记忆`;
    addBtn.onclick = () => openMemoryModal();
    root.querySelector('.page-head')?.append(addBtn);

    const list = UI.el('div', { class: 'memory-list' });
    if (!memories.length) {
      list.append(UI.el('div', { class: 'empty-state' }, `
        <div class="empty-icon">${UI.icon('brain')}</div>
        <div>记忆书还是空的</div>
        <div style="font-size:13px">添加记忆后，AI 女友会永远记住。</div>
      `));
    }
    memories.forEach((m) => {
      const card = UI.el('div', { class: 'card memory-card' });
      const ic = UI.el('div', { class: 'memory-type-icon' });
      ic.innerHTML = UI.icon('brain');
      const content = UI.el('div', { class: 'memory-content' });
      content.append(UI.el('div', { class: 'memory-label' }, `${m.type} · ${m.scene || '手动添加'}`));
      content.append(UI.el('p', {}, m.text));
      const delBtn = UI.el('button', { class: 'btn btn-ghost btn-icon btn-sm', title: '删除' });
      delBtn.innerHTML = UI.icon('trash');
      delBtn.onclick = async () => {
        await Store.del('memory', m.id);
        UI.toast('已删除记忆', 'info');
        Views.render('memory');
      };
      card.append(ic, content, delBtn);
      list.append(card);
    });
    root.append(list);
  }

  function openMemoryModal() {
    const body = UI.el('div');
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px">
        <div>
          <div style="font-size:13px;color:var(--text-3);margin-bottom:6px">记忆类型</div>
          <select class="select" id="mem-type" style="width:100%">
            <option>名字</option><option>喜好</option><option>日常</option><option>约定</option><option>事件</option>
          </select>
        </div>
        <div>
          <div style="font-size:13px;color:var(--text-3);margin-bottom:6px">记忆内容</div>
          <textarea class="composer-textarea" id="mem-text" placeholder="例如：她最喜欢栀子花，因为那是外婆家院子里的味道…" style="width:100%;border:1px solid var(--line-1);border-radius:10px;padding:10px;min-height:90px;background:var(--bg-3)"></textarea>
        </div>
        <button class="btn btn-primary" id="mem-save">保存记忆</button>
      </div>
    `;
    const modal = UI.modal({ title: '添加记忆', body });
    modal.el.querySelector('#mem-save').onclick = async () => {
      const type = modal.el.querySelector('#mem-type').value;
      const text = modal.el.querySelector('#mem-text').value.trim();
      if (!text) return UI.toast('写点内容吧', 'error');
      await Store.put('memory', {
        id: 'm-' + Date.now(),
        type, label: '关于你', text, scene: '手动添加', ts: Date.now(),
      });
      modal.close();
      UI.toast('记忆已保存 · 她会永远记得', 'success');
      Views.render('memory');
    };
  }

  /* ---------- Create ---------- */
  function renderCreate() {
    root.append(pageHead('创作中心', '创建你的专属角色 · 解锁 AI 图片 / 视频 / 剧情生成'));

    root.append(UI.el('div', { class: 'premium-strip' }, `
      <span class="crown" style="font-size:22px">${UI.icon('crown')}</span>
      <div style="flex:1">
        <div class="premium-strip-title">Pro 创作额度全部解锁</div>
        <div class="premium-strip-sub">每周创建 60 角色 · 每日图片 800 张 · 剧情视频无限</div>
      </div>
    `));

    const grid = UI.el('div', { class: 'create-grid' });
    const items = [
      { icon: 'users', g: 'var(--char-1)', title: '创建角色', desc: '从 0 打造你的专属 AI 女友，设定性格、声音、背景故事。', color: 'var(--char-1)' },
      { icon: 'image', g: 'var(--char-3)', title: 'AI 图片生成', desc: '生成角色立绘、回忆图、剧情插画，每日 800 张（Pro）。', color: 'var(--char-3)' },
      { icon: 'video', g: 'var(--char-2)', title: 'AI 视频生成', desc: '5s / 15s 剧情视频，把你们的互动做成小剧场。', color: 'var(--char-2)' },
      { icon: 'document', g: 'var(--char-4)', title: '剧情剧本', desc: '生成专属恋爱剧情线，走向由你决定。', color: 'var(--char-4)' },
      { icon: 'microphone', g: 'var(--char-5)', title: '声音定制', desc: '选择或定制她的声线：温柔、元气、御姐、烟嗓。', color: 'var(--char-5)' },
      { icon: 'sparkle', g: 'var(--char-6)', title: '灵感工坊', desc: '不满意回复随时换一句，无限次（Pro 权益）。', color: 'var(--char-6)' },
    ];
    items.forEach((it) => {
      const card = UI.el('div', { class: 'card card-hover create-card' });
      const ic = UI.el('div', { class: 'create-icon', style: `background:${it.color}22;color:${it.color}` });
      ic.innerHTML = UI.icon(it.icon);
      card.append(ic, UI.el('h3', {}, it.title), UI.el('p', {}, it.desc));
      card.onclick = () => UI.toast(`${it.title} · 演示环境已解锁（Pro）`, 'success');
      grid.append(card);
    });
    root.append(grid);
  }

  function openCreateModal() {
    const body = UI.el('div');
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px">
        <div>
          <div style="font-size:13px;color:var(--text-3);margin-bottom:6px">角色名</div>
          <input class="composer-textarea" id="cr-name" placeholder="给你的 AI 女友起个名字…" style="width:100%;border:1px solid var(--line-1);border-radius:10px;padding:10px;background:var(--bg-3)">
        </div>
        <div>
          <div style="font-size:13px;color:var(--text-3);margin-bottom:6px">一句话人设</div>
          <input class="composer-textarea" id="cr-tag" placeholder="例如：住在海边城市，喜欢收集日落…" style="width:100%;border:1px solid var(--line-1);border-radius:10px;padding:10px;background:var(--bg-3)">
        </div>
        <button class="btn btn-primary" id="cr-save">创建（每周额度 60/60）</button>
      </div>
    `;
    const modal = UI.modal({ title: '创建角色', body });
    modal.el.querySelector('#cr-save').onclick = () => {
      const name = modal.el.querySelector('#cr-name').value.trim() || '新角色';
      const tag = modal.el.querySelector('#cr-tag').value.trim() || '一个全新的 AI 女友';
      const id = 'c-' + Date.now();
      const char = {
        id, name, emoji: '💖', tagline: tag, tags: ['自定义', 'Pro'],
        messages: '新角色', likes: '—', voice: true,
        voiceText: '新角色的声音', gradient: UI.gradient(name), glow: UI.glow(name),
        greeting: `嗨，我是${name}。${tag}。很高兴认识你。`,
        persona: { tone: '温柔体贴，努力了解你', interests: ['聊天', '分享日常'], style: '自然温暖，像认识很久的朋友' },
      };
      SEED.characters.push(char);
      modal.close();
      UI.toast(`角色「${name}」创建成功`, 'success');
      startChat(id);
    };
  }

  /* ---------- Wallet ---------- */
  async function renderWallet() {
    root.append(pageHead('钱包', '钻石余额 · 高级版每日领取 80 钻石'));
    let wallet = await Store.get('wallet', 'main');
    if (!wallet) {
      wallet = { id: 'main', diamonds: 88880, history: [
        { id: 'h1', type: 'Pro 每日领取', delta: '+80', ts: Date.now() - 3600e3 },
        { id: 'h2', type: '高级版赠予', delta: '+88800', ts: Date.now() - 86400e3 },
      ] };
      await Store.put('wallet', wallet);
    }

    const hero = UI.el('div', { class: 'wallet-hero' });
    const bal = UI.el('div', { class: 'wallet-balance' });
    bal.append(UI.el('div', { class: 'wallet-label' }, '钻石余额'));
    const amount = UI.el('div', { class: 'wallet-amount' });
    amount.innerHTML = `<span class="diamond"></span> ${wallet.diamonds.toLocaleString()}`;
    bal.append(amount);
    bal.append(UI.el('div', { class: 'wallet-label', style: 'margin-top:8px' }, 'Pro 会员 · 每日可领 80 钻石 · 充值 +10%'));
    hero.append(bal);
    const claimBtn = UI.el('button', { class: 'btn btn-primary' });
    claimBtn.innerHTML = `${UI.icon('gift')} 领取今日钻石`;
    claimBtn.onclick = async () => {
      wallet.diamonds += 80;
      wallet.history.unshift({ id: 'h' + Date.now(), type: '今日领取（Pro）', delta: '+80', ts: Date.now() });
      await Store.put('wallet', wallet);
      UI.toast('领取成功 · +80 钻石', 'success');
      Views.render('wallet');
    };
    hero.append(claimBtn);
    root.append(hero);

    root.append(UI.el('div', { class: 'section-head' }, UI.el('div', { class: 'section-title' }, '充值礼包（演示环境免费）')));
    const grid = UI.el('div', { class: 'pack-grid' });
    SEED.packs.forEach((p) => {
      const card = UI.el('div', { class: 'card card-hover pack-card' });
      card.innerHTML = `
        <div class="pack-count"><span class="diamond"></span> ${p.count}</div>
        <div class="pack-price">${p.price}</div>
        <div class="pack-bonus">${p.bonus}</div>
      `;
      card.onclick = async () => {
        wallet.diamonds += p.count + parseInt(p.bonus);
        wallet.history.unshift({ id: 'h' + Date.now(), type: `礼包 ${p.count}`, delta: `+${p.count}`, ts: Date.now() });
        await Store.put('wallet', wallet);
        UI.toast(`已到账 ${p.count + parseInt(p.bonus)} 钻石（演示）`, 'success');
        Views.render('wallet');
      };
      grid.append(card);
    });
    root.append(grid);

    root.append(UI.el('div', { class: 'section-head', style: 'margin-top:24px' }, UI.el('div', { class: 'section-title' }, '交易记录')));
    const list = UI.el('div', { class: 'memory-list' });
    wallet.history.slice(0, 8).forEach((h) => {
      const card = UI.el('div', { class: 'card memory-card' });
      card.innerHTML = `
        <div class="memory-type-icon" style="background:var(--success-soft);color:var(--success)">${UI.icon('diamond')}</div>
        <div class="memory-content">
          <div class="memory-label">${UI.fmtTime(h.ts)}</div>
          <p>${h.type}</p>
        </div>
        <div style="font-weight:700;color:var(--success)">${h.delta}</div>
      `;
      list.append(card);
    });
    root.append(list);
  }

  /* ---------- Moments ---------- */
  async function renderMoments() {
    root.append(pageHead('动态', '看看她们今天分享了什么'));
    const list = UI.el('div', { class: 'moment-list' });
    const moments = await Store.all('moments');
    const data = moments.length ? moments : SEED.moments;

    data.forEach((mo) => {
      const card = UI.el('div', { class: 'card moment-card' });
      const head = UI.el('div', { class: 'moment-head' });
      const av = UI.el('div', { class: 'char-avatar', style: `width:40px;height:40px;font-size:18px;background:${mo.gradient}` });
      av.textContent = mo.avatar;
      const info = UI.el('div', { style: 'flex:1' });
      info.append(UI.el('div', { class: 'moment-author' }, mo.author));
      info.append(UI.el('div', { class: 'moment-time' }, mo.time));
      head.append(av, info);
      card.append(head);
      card.append(UI.el('div', { class: 'moment-body' }, mo.text));
      const actions = UI.el('div', { class: 'moment-actions' });
      const like = UI.el('div', { class: 'moment-action' });
      like.innerHTML = `${UI.icon('heart')} ${mo.likes.toLocaleString()}`;
      like.onclick = () => {
        const liked = like.classList.toggle('liked');
        const n = mo.likes + (liked ? 1 : -1);
        like.innerHTML = `${UI.icon('heart')} ${n.toLocaleString()}`;
      };
      const comment = UI.el('div', { class: 'moment-action' });
      comment.innerHTML = `${UI.icon('chat')} ${mo.comments}`;
      comment.onclick = () => UI.toast('评论功能演示', 'info');
      const share = UI.el('div', { class: 'moment-action' });
      share.innerHTML = `${UI.icon('copy')} 分享`;
      share.onclick = () => UI.toast('已复制分享链接', 'success');
      actions.append(like, comment, share);
      card.append(actions);
      list.append(card);
    });
    root.append(list);
  }

  /* ---------- Settings ---------- */
  async function renderSettings() {
    root.append(pageHead('设置', '账号 · 偏好 · 关于高级版'));
    const u = window.APP_USER || SEED.user;
    const s = u.settings;

    const section = (title, rows) => {
      const card = UI.el('div', { class: 'card settings-section' });
      card.append(UI.el('div', { class: 'section-title', style: 'margin-bottom:8px' }, title));
      rows(card);
      return card;
    };

    root.append(section('账号', (card) => {
      const row = UI.el('div', { class: 'settings-row' });
      row.innerHTML = `
        <div style="display:flex;gap:12px;align-items:center">
          <div class="user-avatar" style="width:44px;height:44px">${u.avatarText}</div>
          <div>
            <div class="user-name" style="font-size:15px">${u.name}</div>
            <div class="user-sub">${u.sub}</div>
          </div>
        </div>
        <button class="btn btn-sm" id="set-logout">退出</button>
      `;
      card.append(row);
      card.querySelector('#set-logout').onclick = () => UI.toast('演示环境：已登录高级版账号', 'info');
    }));

    root.append(section('语音', (card) => {
      const voices = [
        { id: 'xiaoxiao', name: '温柔女声' },
        { id: 'yuxi', name: '元气少女' },
        { id: 'yunjian', name: '沉稳男声' },
        { id: 'xiaoyi', name: '甜美女声' },
      ];
      const row = UI.el('div', { class: 'settings-row' });
      row.innerHTML = `<div><div class="settings-label">AI 回复朗读</div><div class="settings-desc">收到回复后自动语音朗读</div></div>`;
      const tog = UI.el('div', { class: `toggle ${s.tts ? 'on' : ''}` });
      tog.onclick = () => {
        s.tts = !s.tts;
        tog.classList.toggle('on', s.tts);
        TTS.setEnabled(s.tts);
        saveUser(u);
      };
      row.append(tog);
      card.append(row);

      const voiceRow = UI.el('div', { class: 'settings-row', style: 'flex-direction:column;align-items:flex-start;gap:10px' });
      voiceRow.innerHTML = `<div><div class="settings-label">声音</div><div class="settings-desc">选择她说话的声音（Web Speech 支持）</div></div>`;
      const pills = UI.el('div', { class: 'voice-row' });
      voices.forEach((v) => {
        const pill = UI.el('div', { class: `voice-pill ${s.ttsVoice === v.id ? 'active' : ''}` });
        pill.textContent = v.name;
        pill.onclick = () => {
          s.ttsVoice = v.id;
          pills.querySelectorAll('.voice-pill').forEach((p) => p.classList.remove('active'));
          pill.classList.add('active');
          TTS.setVoice(v.id);
          saveUser(u);
          UI.toast(`已切换：${v.name}`, 'success');
        };
        pills.append(pill);
      });
      voiceRow.append(pills);
      card.append(voiceRow);
    }));

    root.append(section('偏好', (card) => {
      const rows = [
        ['自动播放语音', 's.autoPlay', '开启后收到回复自动朗读'],
        ['消息通知', 's.notification', '新消息到达时提示'],
        ['内容安全模式', 's.safeMode', '过滤敏感内容（高级版默认关闭）'],
      ];
      rows.forEach(([label, key, desc]) => {
        const row = UI.el('div', { class: 'settings-row' });
        row.innerHTML = `<div><div class="settings-label">${label}</div><div class="settings-desc">${desc}</div></div>`;
        const tog = UI.el('div', { class: `toggle ${eval(key) ? 'on' : ''}` });
        tog.onclick = () => {
          eval(`${key} = !${key}`);
          tog.classList.toggle('on', eval(key));
          saveUser(u);
        };
        row.append(tog);
        card.append(row);
      });
    }));

    root.append(section('主题', (card) => {
      const row = UI.el('div', { class: 'settings-row' });
      row.innerHTML = `<div><div class="settings-label">界面主题</div><div class="settings-desc">深色 / 浅色</div></div>`;
      const sel = UI.el('select', { class: 'select' });
      sel.innerHTML = `<option value="dark">深色（推荐）</option><option value="light">浅色</option>`;
      sel.value = s.theme || 'dark';
      sel.onchange = () => {
        s.theme = sel.value;
        document.documentElement.dataset.theme = s.theme;
        saveUser(u);
      };
      row.append(sel);
      card.append(row);
    }));

    root.append(section('LLM API（可选接入真实大模型）', (card) => {
      LLM.loadConfig().then((cfg) => {
        const row = UI.el('div', { class: 'settings-row', style: 'flex-direction:column;align-items:stretch;gap:10px' });
        row.innerHTML = `
          <div>
            <div class="settings-label">OpenAI 兼容接口</div>
            <div class="settings-desc">填入后聊天走真实大模型；留空使用内置本地角色引擎</div>
          </div>
          <input class="composer-textarea" id="llm-base" placeholder="Base URL，如 https://api.openai.com/v1" style="border:1px solid var(--line-1);border-radius:10px;padding:10px;background:var(--bg-3)">
          <input class="composer-textarea" id="llm-key" type="password" placeholder="API Key" style="border:1px solid var(--line-1);border-radius:10px;padding:10px;background:var(--bg-3)">
          <input class="composer-textarea" id="llm-model" placeholder="模型名，如 gpt-4o-mini" style="border:1px solid var(--line-1);border-radius:10px;padding:10px;background:var(--bg-3)">
          <div style="display:flex;gap:10px;align-items:center">
            <button class="btn btn-primary btn-sm" id="llm-save">保存并启用</button>
            <button class="btn btn-sm" id="llm-clear">恢复本地引擎</button>
            <span id="llm-status" style="font-size:12px;color:var(--text-3)"></span>
          </div>
        `;
        row.querySelector('#llm-base').value = cfg.baseURL;
        row.querySelector('#llm-key').value = cfg.apiKey;
        row.querySelector('#llm-model').value = cfg.model;
        const status = row.querySelector('#llm-status');
        status.textContent = cfg.enabled ? '● 已连接真实 API' : '● 本地角色引擎';
        row.querySelector('#llm-save').onclick = async () => {
          const baseURL = row.querySelector('#llm-base').value.trim() || 'https://api.openai.com/v1';
          const apiKey = row.querySelector('#llm-key').value.trim();
          const model = row.querySelector('#llm-model').value.trim() || 'gpt-4o-mini';
          await LLM.saveConfig({ enabled: !!apiKey, baseURL, apiKey, model });
          status.textContent = apiKey ? '● 已连接真实 API' : '● 本地角色引擎';
          UI.toast(apiKey ? '已启用真实 LLM API' : '已使用本地引擎', 'success');
        };
        row.querySelector('#llm-clear').onclick = async () => {
          await LLM.saveConfig({ enabled: false, apiKey: '' });
          status.textContent = '● 本地角色引擎';
          UI.toast('已恢复本地角色引擎', 'success');
        };
        card.append(row);
      });
    }));

    root.append(section('关于', (card) => {
      card.innerHTML = `
        <div style="display:flex;gap:12px;align-items:center">
          <div class="brand-logo">S</div>
          <div style="flex:1">
            <div class="user-name" style="font-size:15px">Saylo Web Studio</div>
            <div class="user-sub">v2.5.8 · 逆向封装演示 · haizhucodexdesign</div>
          </div>
          <span class="badge badge-pro">高级版</span>
        </div>
        <div style="margin-top:12px;font-size:12px;color:var(--text-3);line-height:1.8">
          基于 Saylo（com.xverse.aistory v2.5.8）逆向情报构建的 Web 封装。
          本地引擎离线可用；接入真实 LLM API 后对话由大模型驱动。
        </div>
      `;
    }));
  }

  async function saveUser(u) {
    await Store.put('user', u);
    window.APP_USER = u;
  }

  function pageHead(title, sub) {
    const head = UI.el('div', { class: 'page-head' });
    const block = UI.el('div');
    block.append(UI.el('div', { class: 'page-title' }, title));
    if (sub) block.append(UI.el('div', { class: 'page-sub' }, sub));
    head.append(block);
    return head;
  }

  return { render, setNav, startChat };
})();

window.Views = Views;
