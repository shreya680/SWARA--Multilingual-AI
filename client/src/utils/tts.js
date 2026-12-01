import { speakAnswer, stopSpeaking } from "./speech.js";

let audioEl = null;
let currentUrl = null;
let currentAbort = null;
let settleCurrent = null;

function getAudioElement() {
  if (!audioEl) audioEl = new Audio();
  return audioEl;
}

// A half-second of silence as a WAV blob URL, built at runtime.
function silentWavUrl() {
  const sampleRate = 8000;
  const samples = 400;
  const buffer = new ArrayBuffer(44 + samples);
  const v = new DataView(buffer);
  const write = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  write(0, "RIFF");
  v.setUint32(4, 36 + samples, true);
  write(8, "WAVE");
  write(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  write(36, "data");
  v.setUint32(40, samples, true);
  new Uint8Array(buffer, 44).fill(128);
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}

/**
 * Call this inside a tap/click handler (mic or send). Mobile browsers only allow
 * audio that starts from a user gesture; this "unlocks" the player so the answer
 * can play automatically a few seconds later.
 */
export function unlockAudio() {
  try {
    const el = getAudioElement();
    const url = silentWavUrl();
    el.src = url;
    const p = el.play();
    if (p && p.catch) p.catch(() => {});
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch {
    // Not critical
  }
}

export function stopAllAudio() {
  if (currentAbort) {
    currentAbort.abort();
    currentAbort = null;
  }
  if (audioEl) {
    try {
      audioEl.pause();
    } catch {
      // ignore
    }
  }
  if (currentUrl) {
    URL.revokeObjectURL(currentUrl);
    currentUrl = null;
  }
  if (settleCurrent) {
    settleCurrent();
    settleCurrent = null;
  }
  stopSpeaking();
}

/**
 * Reads an answer aloud. Tries the server voice first (works for every language on
 * every device), then falls back to the browser's own voices.
 * Resolves with { spoken, reason?, message? }.
 */
export async function playAnswer(text, language, { onStart, onEnd } = {}) {
  stopAllAudio();
  const controller = new AbortController();
  currentAbort = controller;

  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language: language?.code || "en" }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`TTS ${res.status}`);

    const blob = await res.blob();
    if (controller.signal.aborted) return { spoken: false, reason: "STOPPED" };

    const url = URL.createObjectURL(blob);
    currentUrl = url;
    const el = getAudioElement();
    el.src = url;

    await new Promise((resolve, reject) => {
      settleCurrent = resolve;
      el.onplaying = () => onStart?.();
      el.onended = () => resolve();
      el.onerror = () => reject(new Error("Playback failed"));
      el.play().catch(reject);
    });

    onEnd?.();
    if (currentUrl === url) {
      URL.revokeObjectURL(url);
      currentUrl = null;
    }
    return { spoken: !controller.signal.aborted };
  } catch (err) {
    if (controller.signal.aborted || err?.name === "AbortError") {
      onEnd?.();
      return { spoken: false, reason: "STOPPED" };
    }
    // Server voice unavailable: use the browser's voices instead
    const result = await speakAnswer(
      text.replace(/[*_`#]+/g, ""),
      { code: language?.code || "en", language: language?.language || language?.name, bcp47: language?.bcp47 },
      { onStart, onEnd, onError: onEnd }
    );
    return result;
  } finally {
    if (currentAbort === controller) currentAbort = null;
  }
}
