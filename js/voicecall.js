/* ============================================================
   Saylo Web Studio — 模拟语音通话（实时波形 + 计时 + 语音回复）
   ============================================================ */

const VoiceCall = (() => {
  let active = false;
  let timer = null;
  let seconds = 0;
  let muted = false;
  let onCloseCb = null;

  function start(char, onClose) {
    if (active) return;
    active = true;
    seconds = 0;
    muted = false;
    onCloseCb = onClose;

    const panel = UI.el('div', { class: 'call-panel' });
    const inner = UI.el('div', { class: 'call-inner' });

    const avatar = UI.el('div', { class: 'call-avatar', style: `background:${char.gradient}` });
    avatar.textContent = char.emoji;
    inner.append(avatar);

    inner.append(UI.el('div', { class: 'call-name' }, char.name));
    const status = UI.el('div', { class: 'call-status' }, '正在呼叫 AI 女友语音服务…');
    inner.append(status);

    const wave = UI.el('div', { class: 'call-wave' });
    for (let i = 0; i < 9; i++) wave.append(UI.el('i'));
    inner.append(wave);

    const timerEl = UI.el('div', { class: 'call-timer' }, '00:00');
    inner.append(timerEl);

    const actions = UI.el('div', { class: 'call-actions' });
    const muteBtn = UI.el('button', { class: 'call-btn mute', title: '静音' });
    muteBtn.innerHTML = UI.icon('mic');
    muteBtn.onclick = () => {
      muted = !muted;
      muteBtn.classList.toggle('active', muted);
      muteBtn.innerHTML = UI.icon(muted ? 'soundOff' : 'mic');
    };
    const endBtn = UI.el('button', { class: 'call-btn end', title: '挂断' });
    endBtn.innerHTML = UI.icon('phone');
    endBtn.onclick = () => { hangup(char); };
    actions.append(muteBtn, endBtn);
    inner.append(actions);

    panel.append(inner);
    document.body.append(panel);

    // 接通动画
    setTimeout(() => {
      if (!active) return;
      status.textContent = '已接通 · AI 女友在线';
      timer = setInterval(() => {
        seconds++;
        const m = String(Math.floor(seconds / 60)).padStart(2, '0');
        const s = String(seconds % 60).padStart(2, '0');
        timerEl.textContent = `${m}:${s}`;
      }, 1000);

      // 接通后 AI 说一句话
      const lines = [
        `喂？是你呀～听到你的声音，我就安心了。`,
        `嗨～这个时间找我，是不是想我了？`,
        `接通啦！今天的声音听起来不错嘛，想聊什么？`,
      ];
      const line = lines[Math.floor(Math.random() * lines.length)];
      if (TTS.getEnabled()) {
        setTimeout(() => TTS.speak(line), 600);
      }
      status.textContent = `已接通 · ${line}`;
    }, 1200);
  }

  function hangup(char) {
    if (!active) return;
    active = false;
    clearInterval(timer);
    TTS.stop();
    const panel = document.querySelector('.call-panel');
    if (panel) {
      panel.style.transition = 'opacity 0.25s';
      panel.style.opacity = '0';
      setTimeout(() => panel.remove(), 250);
    }
    if (onCloseCb) onCloseCb();
    if (char) UI.toast(`与 ${char.name} 的通话已结束 · ${formatDur(seconds)}`, 'info');
  }

  function formatDur(s) {
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function isActive() {
    return active;
  }

  return { start, hangup, isActive };
})();

window.VoiceCall = VoiceCall;
