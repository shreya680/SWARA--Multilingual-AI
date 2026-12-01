import React from "react";
import Brand from "./Brand.jsx";
import { LANGUAGES, TOPICS } from "../utils/languages.js";

export default function LanguageDashboard({ onSelect, lastUsed }) {
  return (
    <div className="dash">
      <header className="dash-header">
        <Brand />
      </header>

      <main className="dash-main">
        <section className="dash-intro">
          <h1>Ask in the language you think in.</h1>
          <p>
            Choose a language, then speak or type your question. SVARA answers in the same
            language: text for typed questions, voice for spoken ones.
          </p>
        </section>

        <section aria-label="Choose a language">
          <ul className="tiles">
            {LANGUAGES.map((lang) => (
              <li key={lang.code}>
                <button
                  type="button"
                  className="tile"
                  style={{ "--lang": lang.color }}
                  onClick={() => onSelect(lang.code)}
                  aria-label={`${lang.name} (${lang.native})`}
                  lang={lang.code}
                >
                  <span className="tile-greeting">{lang.greeting}</span>
                  <span className="tile-native">{lang.native}</span>
                  <span className="tile-foot">
                    <span className="tile-name">{lang.name}</span>
                    {lastUsed === lang.code && <span className="tile-badge">Last used</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="auto-link" onClick={() => onSelect("auto")}>
            Not sure? Let SVARA detect my language
          </button>
        </section>

        <section className="dash-topics" aria-label="What you can ask about">
          <h2>SVARA can help you with</h2>
          <ul className="topic-list">
            {TOPICS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
