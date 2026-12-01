import React, { useEffect, useRef, useState } from "react";
import Brand from "./Brand.jsx";
import RichText from "./RichText.jsx";
import { getLanguage, LANGUAGES } from "../utils/languages.js";
import {
  getPreferredAudioMimeType,
  getSpeechRecognitionConstructor,
  isMediaRecorderSupported,
} from "../utils/speech.js";
import { playAnswer, stopAllAudio, unlockAudio } from "../utils/tts.js";

function MicIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <line x1="12" y1="17" x2="12" y2="22" />
      <line x1="8" y1="22" x2="16" y2="22" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="3" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

function friendlyError(err, fallback) {
  if (err?.message === "Failed to fetch") {
    return "Cannot reach the SVARA server. Check that the server is running and your internet is connected.";
  }
  return err?.message || fallback;
}

export default function ChatScreen({ languageCode, onChangeLanguage }) {
  const lang = getLanguage(languageCode) || LANGUAGES[0];
  const ui = lang.ui;

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [playingId, setPlayingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Refs hold the latest values for callbacks that outlive a render (recorder events)
  const messagesRef = useRef([]);
  const langRef = useRef(languageCode);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    messagesRef.current = messages;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  useEffect(() => {
    langRef.current = languageCode;
  }, [languageCode]);

  useEffect(
    () => () => {
      stopAllAudio();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
    },
    []
  );

  function historyPayload(list) {
    return list.slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
      englishText: m.englishText || m.text,
    }));
  }

  async function listenTo(msg) {
    if (playingId === msg.id) {
      stopAllAudio();
      setPlayingId(null);
      return;
    }
    unlockAudio();
    setNotice("");
    setPlayingId(msg.id);
    const result = await playAnswer(msg.text, msg.responseLanguage, {
      onEnd: () => setPlayingId((cur) => (cur === msg.id ? null : cur)),
    });
    setPlayingId((cur) => (cur === msg.id ? null : cur));
    if (!result.spoken && result.message) setNotice(result.message);
  }

  async function handleResult(data, baseMessages, via) {
    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text: data.originalQuestion,
      englishText: data.englishTranslation,
      detectedLanguage: data.detectedLanguage,
      via,
    };
    const assistantMsg = {
      id: `a-${Date.now() + 1}`,
      role: "assistant",
      text: data.finalAnswer,
      englishText: data.englishAnswer,
      responseLanguage: data.responseLanguage,
      sources: data.sources || [],
      hasRelevantKnowledge: data.hasRelevantKnowledge,
      nlp: {
        intent: data.intent,
        entities: data.entities,
        englishTranslation: data.englishTranslation,
      },
    };
    setMessages([...baseMessages, userMsg, assistantMsg]);
    setBusy(false);

    // Voice question -> spoken answer. Typed question -> text answer (Listen button available).
    if (via === "voice") await listenTo(assistantMsg);
  }

  async function askText(raw, { via = "text", overrideLanguage = null, baseMessages = messagesRef.current } = {}) {
    const q = String(raw || "").trim();
    if (!q) {
      setError("Type or speak a question first.");
      return;
    }
    stopAllAudio();
    setPlayingId(null);
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const res = await fetch("/api/process-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: q,
          preferredLanguage: langRef.current,
          overrideLanguage,
          history: historyPayload(baseMessages),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not process your question right now.");
      setText("");
      await handleResult(data, baseMessages, via);
    } catch (err) {
      setBusy(false);
      setError(friendlyError(err, "Something went wrong. Please try again."));
    }
  }

  async function askVoice(blob, mimeType) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const form = new FormData();
      const ext = mimeType.includes("mp4") ? "m4a" : mimeType.includes("ogg") ? "ogg" : "webm";
      form.append("audio", blob, `recording.${ext}`);
      form.append("preferredLanguage", langRef.current);
      if (langRef.current !== "auto") form.append("languageHint", langRef.current);
      form.append("history", JSON.stringify(historyPayload(messagesRef.current)));

      const res = await fetch("/api/process-voice", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not process the recording.");
      await handleResult(data, messagesRef.current, "voice");
    } catch (err) {
      setBusy(false);
      setError(friendlyError(err, "Voice processing failed. You can also type your question."));
    }
  }

  function releaseStream() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  async function startRecording() {
    stopAllAudio();
    setPlayingId(null);
    setError("");
    setNotice("");
    unlockAudio(); // lets the spoken answer play automatically later

    if (isMediaRecorderSupported()) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const mimeType = getPreferredAudioMimeType();
        const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
        };
        recorder.onstop = () => {
          const finalMime = recorder.mimeType || mimeType || "audio/webm";
          const blob = new Blob(chunksRef.current, { type: finalMime });
          releaseStream();
          if (blob.size < 400) {
            setError("The recording was too short. Tap the mic, speak, then tap again.");
            return;
          }
          askVoice(blob, finalMime);
        };
        recorder.onerror = () => {
          releaseStream();
          setListening(false);
          setError("Recording failed. Try again or type your question.");
        };
        recorderRef.current = recorder;
        recorder.start();
        setListening(true);
        return;
      } catch (err) {
        releaseStream();
        if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
          setError("Microphone access is blocked. Allow the microphone in your browser settings, or type your question.");
        } else if (err?.name === "NotFoundError") {
          setError("No microphone was found on this device. You can type your question instead.");
        } else {
          setError("Could not start recording. You can type your question instead.");
        }
        return;
      }
    }

    // Fallback: browser speech recognition (only when MediaRecorder is missing)
    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) {
      setError("Voice input is not supported in this browser. Please type your question.");
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = lang.bcp47;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        setListening(false);
        if (transcript.trim()) {
          askText(transcript, {
            via: "voice",
            overrideLanguage: langRef.current !== "auto" ? langRef.current : null,
          });
        } else {
          setError("Could not hear you clearly. Please try again.");
        }
      };
      rec.onerror = (event) => {
        setListening(false);
        setError(
          event.error === "not-allowed"
            ? "Microphone access is blocked. Allow it in your browser settings, or type your question."
            : "Speech recognition could not finish. Please type your question."
        );
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setError("Voice input is unavailable here. Please type your question.");
    }
  }

  function stopRecording() {
    setListening(false);
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    } else if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
  }

  function onMicTap() {
    if (busy) return;
    if (listening) stopRecording();
    else startRecording();
  }

  function correctLanguage(index, code) {
    const target = messagesRef.current[index];
    if (!target || !code) return;
    askText(target.text, {
      overrideLanguage: code,
      baseMessages: messagesRef.current.slice(0, index),
    });
  }

  const micLabel = listening ? ui.listening : busy ? ui.thinking : ui.micIdle;

  return (
    <div className="chat" style={{ "--lang": lang.color }} lang={lang.code === "auto" ? undefined : lang.code}>
      <header className="chat-header">
        <Brand onClick={() => { stopAllAudio(); onChangeLanguage(); }} />
        <button type="button" className="lang-chip" onClick={() => { stopAllAudio(); onChangeLanguage(); }}>
          <span className="lang-chip-native">{lang.native}</span>
          <span className="lang-chip-action">Change language</span>
        </button>
      </header>

      <main className="thread" aria-label="Conversation" aria-live="polite">
        {messages.length === 0 && (
          <section className="welcome">
            <p className="welcome-hello">{lang.greeting}</p>
            <p className="welcome-ask">{ui.askPrompt}</p>
            <div className="example-list">
              {lang.examples.map((q) => (
                <button key={q} type="button" className="example" disabled={busy || listening} onClick={() => askText(q)}>
                  {q}
                </button>
              ))}
            </div>
          </section>
        )}

        {messages.map((m, idx) =>
          m.role === "user" ? (
            <article key={m.id} className="bubble bubble-user">
              <p>{m.text}</p>
              <div className="bubble-meta">
                <span>{m.via === "voice" ? "Spoken" : "Typed"}</span>
                {m.detectedLanguage?.language && (
                  <span>
                    {m.detectedLanguage.language}
                    {m.detectedLanguage.uncertain ? " (not sure)" : ""}
                  </span>
                )}
              </div>
              {m.detectedLanguage?.uncertain && (
                <label className="fix-lang">
                  Wrong language?
                  <select defaultValue="" disabled={busy} onChange={(e) => correctLanguage(idx, e.target.value)}>
                    <option value="" disabled>Choose…</option>
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>{l.name} ({l.native})</option>
                    ))}
                  </select>
                </label>
              )}
            </article>
          ) : (
            <article key={m.id} className="bubble bubble-bot">
              <RichText text={m.text} />

              {m.sources?.length > 0 && (
                <p className="sources">
                  Official sources:{" "}
                  {m.sources.map((s, i) => (
                    <React.Fragment key={s.url}>
                      {i > 0 && ", "}
                      <a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a>
                    </React.Fragment>
                  ))}
                </p>
              )}

              <div className="bot-actions">
                <button type="button" className={`listen-btn ${playingId === m.id ? "playing" : ""}`} onClick={() => listenTo(m)}>
                  {playingId === m.id ? <StopIcon /> : <SpeakerIcon />}
                  <span>{playingId === m.id ? ui.stop : ui.listen}</span>
                </button>
                <details className="nlp-details">
                  <summary>How SVARA understood this</summary>
                  <dl>
                    <dt>Your question in English</dt>
                    <dd>{m.nlp?.englishTranslation}</dd>
                    <dt>Intent</dt>
                    <dd>{String(m.nlp?.intent || "").replace(/_/g, " ")}</dd>
                    {m.nlp?.entities && Object.keys(m.nlp.entities).length > 0 && (
                      <>
                        <dt>Details found</dt>
                        <dd>{Object.entries(m.nlp.entities).map(([k, v]) => `${k}: ${v}`).join(" · ")}</dd>
                      </>
                    )}
                    <dt>Answered from the knowledge base</dt>
                    <dd>{m.hasRelevantKnowledge ? "Yes" : "No matching information"}</dd>
                  </dl>
                </details>
              </div>
            </article>
          )
        )}

        {busy && (
          <div className="thinking" role="status">
            <span className="dots" aria-hidden="true"><i /><i /><i /></span>
            {ui.thinking}
          </div>
        )}
        <div ref={endRef} />
      </main>

      {error && <div className="banner banner-error" role="alert">{error}</div>}
      {notice && <div className="banner banner-info" role="status">{notice}</div>}

      <footer className="composer">
        <p className="mic-label" aria-live="polite">{micLabel}</p>
        <form
          className="composer-row"
          onSubmit={(e) => {
            e.preventDefault();
            unlockAudio();
            askText(text);
          }}
        >
          <button
            type="button"
            className={`mic ${listening ? "is-listening" : ""}`}
            onClick={onMicTap}
            disabled={busy}
            aria-label={listening ? "Stop recording" : "Start speaking"}
          >
            {listening ? <StopIcon /> : <MicIcon />}
          </button>
          <input
            type="text"
            className="composer-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={ui.placeholder}
            disabled={busy || listening}
            aria-label={ui.placeholder}
          />
          <button type="submit" className="send" disabled={busy || listening || !text.trim()}>
            {ui.send}
          </button>
        </form>
      </footer>
    </div>
  );
}
