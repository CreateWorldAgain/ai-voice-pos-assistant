// TTS via server WAV endpoint → <audio> element playback.
// Mac: uses `say` command. Windows: PowerShell. Mobile: browser speechSynthesis.

let currentAudio = null;
let onDoneCallback = null;

function isMobile() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function browserSpeak(text, onDone) {
  if (!window.speechSynthesis) { onDone?.(); return; }
  window.speechSynthesis.resume();
  const u = new SpeechSynthesisUtterance(text);
  u.volume = 1; u.rate = 1;
  const voices = window.speechSynthesis.getVoices();
  const en = voices.find(v => v.lang.startsWith("en") && v.localService) || voices[0];
  if (en) u.voice = en;
  u.onend   = () => onDone?.();
  u.onerror = () => onDone?.();
  window.speechSynthesis.speak(u);
}

export function setVoice(voice) { }

export function speak(text, opts = {}) {
  if (!text?.trim()) { opts.onDone?.(); return; }

  if (currentAudio) {
    try { currentAudio.pause(); currentAudio.src = ""; } catch {}
    currentAudio = null;
  }

  onDoneCallback = opts.onDone || null;

  const done = () => {
    currentAudio = null;
    const cb = onDoneCallback;
    onDoneCallback = null;
    cb?.();
  };

  if (isMobile()) {
    browserSpeak(text, done);
    return;
  }

  const encoded = encodeURIComponent(text.trim().slice(0, 300));
  const audio   = new Audio(`/api/tts?text=${encoded}`);
  audio.volume  = 1;
  currentAudio  = audio;
  audio.onended = done;
  audio.onerror = () => { currentAudio = null; browserSpeak(text, done); };
  audio.play().catch(() => { currentAudio = null; browserSpeak(text, done); });
}

export function stop() {
  if (currentAudio) {
    try { currentAudio.pause(); currentAudio.src = ""; } catch {}
    currentAudio = null;
  }
  try { window.speechSynthesis?.cancel(); } catch {}
  onDoneCallback = null;
}

export function isSpeaking() {
  if (currentAudio && !currentAudio.paused && !currentAudio.ended) return true;
  try { return Boolean(window.speechSynthesis?.speaking); } catch { return false; }
}
