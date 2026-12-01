// Everything the interface says in each language lives here, so the whole
// screen can speak to the person in the language they picked.
export const LANGUAGES = [
  {
    code: "kn",
    name: "Kannada",
    native: "ಕನ್ನಡ",
    bcp47: "kn-IN",
    color: "#B3261E",
    greeting: "ನಮಸ್ಕಾರ",
    ui: {
      placeholder: "ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ…",
      micIdle: "ಮಾತನಾಡಲು ಮೈಕ್ ಒತ್ತಿ",
      listening: "ಆಲಿಸುತ್ತಿದ್ದೇನೆ… ಮುಗಿದಾಗ ಒತ್ತಿ",
      thinking: "ಉತ್ತರ ಹುಡುಕುತ್ತಿದ್ದೇನೆ…",
      listen: "ಕೇಳಿ",
      stop: "ನಿಲ್ಲಿಸಿ",
      send: "ಕಳುಹಿಸಿ",
      askPrompt: "ಈ ಪ್ರಶ್ನೆಗಳಲ್ಲಿ ಒಂದನ್ನು ಪ್ರಯತ್ನಿಸಿ",
    },
    examples: [
      "ಪ್ಯಾನ್ ಕಾರ್ಡ್‌ಗೆ ಅರ್ಜಿ ಹೇಗೆ ಸಲ್ಲಿಸುವುದು?",
      "ವಿದ್ಯಾರ್ಥಿವೇತನಕ್ಕೆ ಯಾವ ದಾಖಲೆಗಳು ಬೇಕು?",
      "ಬ್ಯಾಂಕ್ ಖಾತೆ ಹೇಗೆ ತೆರೆಯುವುದು?",
      "ಆಧಾರ್ ಸ್ಥಿತಿಯನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸುವುದು?",
    ],
  },
  {
    code: "hi",
    name: "Hindi",
    native: "हिन्दी",
    bcp47: "hi-IN",
    color: "#B45309",
    greeting: "नमस्ते",
    ui: {
      placeholder: "अपना सवाल यहाँ लिखें…",
      micIdle: "बोलने के लिए माइक दबाएँ",
      listening: "सुन रहा हूँ… पूरा होने पर दबाएँ",
      thinking: "जवाब ढूँढ रहा हूँ…",
      listen: "सुनें",
      stop: "रोकें",
      send: "भेजें",
      askPrompt: "इनमें से कोई सवाल आज़माएँ",
    },
    examples: [
      "पैन कार्ड के लिए आवेदन कैसे करें?",
      "छात्रवृत्ति के लिए कौन से दस्तावेज़ चाहिए?",
      "बैंक खाता कैसे खोलें?",
      "आधार का स्टेटस कैसे जाँचें?",
    ],
  },
  {
    code: "ta",
    name: "Tamil",
    native: "தமிழ்",
    bcp47: "ta-IN",
    color: "#0F766E",
    greeting: "வணக்கம்",
    ui: {
      placeholder: "உங்கள் கேள்வியை இங்கே தட்டச்சு செய்யுங்கள்…",
      micIdle: "பேச மைக்கை அழுத்தவும்",
      listening: "கேட்கிறேன்… முடிந்ததும் அழுத்தவும்",
      thinking: "பதிலைத் தேடுகிறேன்…",
      listen: "கேளுங்கள்",
      stop: "நிறுத்து",
      send: "அனுப்பு",
      askPrompt: "இந்தக் கேள்விகளில் ஒன்றை முயற்சிக்கவும்",
    },
    examples: [
      "பான் கார்டுக்கு எப்படி விண்ணப்பிப்பது?",
      "உதவித்தொகைக்கு என்ன ஆவணங்கள் தேவை?",
      "வங்கிக் கணக்கு எப்படி தொடங்குவது?",
      "ஆதார் நிலையை எப்படிச் சரிபார்ப்பது?",
    ],
  },
  {
    code: "te",
    name: "Telugu",
    native: "తెలుగు",
    bcp47: "te-IN",
    color: "#6D28D9",
    greeting: "నమస్కారం",
    ui: {
      placeholder: "మీ ప్రశ్నను ఇక్కడ టైప్ చేయండి…",
      micIdle: "మాట్లాడటానికి మైక్ నొక్కండి",
      listening: "వింటున్నాను… పూర్తయ్యాక నొక్కండి",
      thinking: "సమాధానం వెతుకుతున్నాను…",
      listen: "వినండి",
      stop: "ఆపండి",
      send: "పంపండి",
      askPrompt: "ఈ ప్రశ్నలలో ఒకదాన్ని ప్రయత్నించండి",
    },
    examples: [
      "పాన్ కార్డ్‌కు ఎలా దరఖాస్తు చేయాలి?",
      "స్కాలర్‌షిప్‌కు ఏ పత్రాలు కావాలి?",
      "బ్యాంక్ ఖాతా ఎలా తెరవాలి?",
      "ఆధార్ స్థితిని ఎలా చెక్ చేయాలి?",
    ],
  },
  {
    code: "en",
    name: "English",
    native: "English",
    bcp47: "en-IN",
    color: "#2446C9",
    greeting: "Hello",
    ui: {
      placeholder: "Type your question here…",
      micIdle: "Tap the mic to speak",
      listening: "Listening… tap when you are done",
      thinking: "Finding your answer…",
      listen: "Listen",
      stop: "Stop",
      send: "Send",
      askPrompt: "Try one of these questions",
    },
    examples: [
      "How can I apply for a PAN card?",
      "What documents are needed for a scholarship?",
      "How do I open a bank account?",
      "How can I check my Aadhaar status?",
    ],
  },
];

// Shown when the person chooses "detect automatically"
export const AUTO_LANGUAGE = {
  code: "auto",
  name: "Automatic",
  native: "Auto",
  bcp47: "en-IN",
  color: "#14213D",
  greeting: "Hello · नमस्ते · ನಮಸ್ಕಾರ",
  ui: LANGUAGES.find((l) => l.code === "en").ui,
  examples: LANGUAGES.find((l) => l.code === "en").examples,
};

export function getLanguage(code) {
  if (code === "auto") return AUTO_LANGUAGE;
  return LANGUAGES.find((l) => l.code === code) || null;
}

export const TOPICS = [
  "Aadhaar",
  "PAN card",
  "Scholarships",
  "DigiLocker",
  "Bank account & UPI safety",
  "Online applications",
];
