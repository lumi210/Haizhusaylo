/* ============================================================
   Saylo Web Studio — Web Speech TTS
   ============================================================ */

const TTS = (() => {
  let enabled = true;
  let voiceName = '';
  let current = null;

  function support() {
    return 'speechSynthesis' in window;
  }

  function loadVoices() {
    if (!support()) return [];
    return window.speechSynthesis.getVoices();
  }

  function pickVoice() {
    const voices = loadVoices();
    if (!voices.length) return null;
    const prefer = ['zh-CN-XiaoxiaoNeural', 'zh-CN-XiaoyiNeural', 'zh-CN-YunxiNeural', 'zh-CN', 'zh_CN', 'Chinese'];
    for (const p of prefer) {
      const v = voices.find((v) => v.name.includes(p) || v.lang.includes(p));
      if (v) return v;
    }
    return voices[0];
  }

  function speak(text, { onEnd } = {}) {
    if (!enabled || !support()) {
      if (onEnd) onEnd();
      return;
    }
    stop();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.rate = 1.0;
    u.pitch = 1.05;
    u.lang = v?.lang || 'zh-CN';
    u.onend = () => { current = null; if (onEnd) onEnd(); };
    u.onerror = () => { current = null; if (onEnd) onEnd(); };
    current = u;
    window.speechSynthesis.speak(u);
  }

  function stop() {
    if (support()) window.speechSynthesis.cancel();
    current = null;
  }

  function isSpeaking() {
    return !!(current && support() && window.speechSynthesis.speaking);
  }

  return { support, speak, stop, isSpeaking, setEnabled: (v) => { enabled = v; if (!v) stop(); }, getEnabled: () => enabled, setVoice: (v) => { voiceName = v; } };
})();

window.TTS = TTS;
