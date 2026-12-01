import React, { useState } from "react";
import LanguageDashboard from "./components/LanguageDashboard.jsx";
import ChatScreen from "./components/ChatScreen.jsx";

const STORAGE_KEY = "svara_language";

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export default function App() {
  const [language, setLanguage] = useState(null); // null = dashboard
  const [lastUsed, setLastUsed] = useState(readStored);

  function choose(code) {
    setLanguage(code);
    setLastUsed(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // storage can be blocked in private mode
    }
  }

  return language ? (
    <ChatScreen key={language} languageCode={language} onChangeLanguage={() => setLanguage(null)} />
  ) : (
    <LanguageDashboard onSelect={choose} lastUsed={lastUsed} />
  );
}
