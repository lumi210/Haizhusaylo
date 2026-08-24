/* ============================================================
   Saylo Web Studio — 聊天引擎
   ============================================================ */

const Chat = (() => {
  let state = {
    currentConvId: null,
    conversations: [],
    messages: [],
    sending: false,
    proModel: true, // 高级模型开关（Pro 已解锁默认开）
    autoScroll: true,
  };

  let listeners = [];
  function onChange(fn) { listeners.push(fn); }
  function emit() { listeners.forEach((fn) => fn()); }

  function getState() { return state; }

  async function loadAll() {
    const convs = await Store.all('conversations');
    convs.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    state.conversations = convs;
    const saved = await Store.get('settings', 'chat');
    if (saved) {
      state.proModel = saved.proModel !== false;
    }
    emit();
  }

  async function saveChatSettings() {
    await Store.put('settings', { id: 'chat', proModel: state.proModel });
  }

  function findChar(charId) {
    return SEED.characters.find((c) => c.id === charId) || SEED.characters[0];
  }

  async function newConversation(charId) {
    const char = findChar(charId);
    const conv = {
      id: 'conv-' + Date.now(),
      charId: char.id,
      title: char.name,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await Store.put('conversations', conv);
    state.conversations.unshift(conv);
    state.currentConvId = conv.id;
    state.messages = [{
      id: 'msg-' + Date.now(),
      role: 'assistant',
      content: char.greeting,
      ts: Date.now(),
    }];
    emit();
    return conv;
  }

  async function openConversation(convId) {
    const conv = state.conversations.find((c) => c.id === convId);
    if (!conv) return;
    state.currentConvId = convId;
    const msgs = await Store.all('messages');
    state.messages = msgs.filter((m) => m.convId === convId).sort((a, b) => a.ts - b.ts);
    emit();
  }

  async function deleteConversation(convId) {
    const msgs = await Store.all('messages');
    for (const m of msgs) {
      if (m.convId === convId) await Store.del('messages', m.id);
    }
    await Store.del('conversations', convId);
    state.conversations = state.conversations.filter((c) => c.id !== convId);
    if (state.currentConvId === convId) {
      state.currentConvId = null;
      state.messages = [];
    }
    emit();
  }

  async function clearAllConversations() {
    await Store.clear('messages');
    await Store.clear('conversations');
    state.conversations = [];
    state.currentConvId = null;
    state.messages = [];
    emit();
  }

  function pushMessage(msg) {
    state.messages.push(msg);
    emit();
  }

  async function send(text, { charId, onDone } = {}) {
    if (state.sending || !text.trim()) return;

    let conv = state.conversations.find((c) => c.id === state.currentConvId);
    if (!conv) {
      conv = await newConversation(charId || (state.conversations[0]?.charId || SEED.characters[0].id));
    }
    const char = findChar(conv.charId);

    const userMsg = { id: 'msg-' + Date.now(), convId: conv.id, role: 'user', content: text.trim(), ts: Date.now() };
    pushMessage(userMsg);
    await Store.put('messages', userMsg);
    conv.updatedAt = Date.now();
    await Store.put('conversations', conv);

    state.sending = true;
    emit();

    // 插入 typing 占位
    const typingId = 'typing-' + Date.now();
    pushMessage({ id: typingId, role: 'assistant', typing: true, ts: Date.now() });

    const memories = (await Store.all('memory')).slice(0, 10);
    const history = state.messages.filter((m) => !m.typing).map((m) => ({ role: m.role, content: m.content }));
    const userName = '小海鸥';
    const charMsgs = document.querySelectorAll('.msg-ai .msg-bubble:not(.typing)');
    let replyEl = null;
    let replyText = '';

    const onChunk = (delta) => {
      replyText += delta;
      if (replyEl) {
        replyEl.textContent = replyText + '▍';
        scrollToBottom(true);
      }
    };

    const final = await LLM.streamReply(char, history, memories, userName, onChunk);
    replyText = final;

    // 移除 typing
    state.messages = state.messages.filter((m) => m.id !== typingId);
    const aiMsg = { id: 'msg-' + Date.now(), convId: conv.id, role: 'assistant', content: replyText, ts: Date.now() };
    pushMessage(aiMsg);
    await Store.put('messages', aiMsg);

    state.sending = false;
    emit();

    if (TTS.getEnabled()) TTS.speak(replyText);
    if (onDone) onDone(aiMsg);
  }

  async function regenerate(charId, onDone) {
    if (state.sending) return;
    const aiMsgs = state.messages.filter((m) => m.role === 'assistant' && !m.typing);
    if (!aiMsgs.length) return;
    const last = aiMsgs[aiMsgs.length - 1];
    await Store.del('messages', last.id);
    state.messages = state.messages.filter((m) => m.id !== last.id);
    emit();

    // 用用户上一条消息重新生成
    const userMsgs = state.messages.filter((m) => m.role === 'user');
    const lastUser = userMsgs[userMsgs.length - 1];
    if (lastUser) {
      await send(lastUser.content, { charId, onDone });
    }
  }

  function scrollToBottom(smooth = true) {
    const container = document.querySelector('.chat-messages');
    if (container) {
      container.scrollTo({ top: container.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    }
  }

  return {
    getState, loadAll, onChange, newConversation, openConversation, deleteConversation,
    clearAllConversations, send, regenerate, findChar, scrollToBottom, saveChatSettings,
    setProModel: (v) => { state.proModel = v; saveChatSettings(); emit(); },
  };
})();

window.Chat = Chat;
