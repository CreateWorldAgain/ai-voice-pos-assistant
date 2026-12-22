// Speech-to-text using the browser's built-in Web Speech API.

export function preloadSpeechModel() {}

export function isSupported() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

// Standard mode: tap to start, auto-stops after first pause
export function startLiveTranscription({ onFinal, onError }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { onError?.("Not supported — use Chrome or Safari."); return { stop: () => {} }; }

  const recognition = new SR();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = navigator.language || "en-US";
  recognition.maxAlternatives = 1;

  recognition.onresult = (e) => {
    // Only read the LAST result to avoid re-processing previous finals
    const last = e.results[e.results.length - 1];
    if (last?.isFinal) {
      const text = last[0].transcript.trim();
      if (text) onFinal?.(text);
    }
  };

  recognition.onerror = (e) => {
    if (e.error === "no-speech") return;
    onError?.(`Mic error: ${e.error}`);
  };

  recognition.start();
  return { stop: () => { try { recognition.stop(); } catch {} } };
}

// Conversation mode: continuous listening, pauses while AI speaks
export function startConversationMode({ onFinal, onInterim, onError, onListening }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { onError?.("Not supported — use Chrome or Safari."); return { stop: () => {} }; }

  let active = true;
  let paused = false;
  let lastResultIndex = 0; // track which results we've already processed

  const recognition = new SR();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = navigator.language || "en-US";
  recognition.maxAlternatives = 1;

  recognition.onstart = () => { if (active) onListening?.(true); };
  recognition.onend = () => {
    if (active && !paused) {
      lastResultIndex = 0; // reset on restart so we don't skip new results
      try { recognition.start(); } catch {}
    } else {
      onListening?.(false);
    }
  };

  recognition.onresult = (e) => {
    let interim = "";
    // Only process results we haven't seen yet
    for (let i = lastResultIndex; i < e.results.length; i++) {
      const result = e.results[i];
      if (result.isFinal) {
        const text = result[0].transcript.trim();
        if (text) onFinal?.(text);
        lastResultIndex = i + 1; // advance past this final result
      } else {
        interim += result[0].transcript;
      }
    }
    if (interim) onInterim?.(interim);
  };

  recognition.onerror = (e) => {
    if (e.error === "no-speech" || e.error === "aborted") return;
    onError?.(`Mic error: ${e.error}`);
  };

  recognition.start();

  return {
    stop: () => {
      active = false;
      try { recognition.stop(); } catch {}
      onListening?.(false);
    },
    pause: () => {
      paused = true;
      lastResultIndex = 0; // reset so resume starts fresh
      try { recognition.stop(); } catch {}
      onListening?.(false);
    },
    resume: () => {
      paused = false;
      lastResultIndex = 0;
      try { recognition.start(); } catch {}
      onListening?.(true);
    },
  };
}

export async function transcribeBlob() {
  throw new Error("Use startLiveTranscription instead");
}
