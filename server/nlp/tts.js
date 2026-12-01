import { createRawGeminiClient, mapGeminiError } from "./geminiClient.js";
import { getLanguageMeta } from "./languages.js";

export const DEFAULT_TTS_MODEL = "gemini-2.5-flash-preview-tts";
const MAX_TTS_CHARS = 2500;
const CACHE_LIMIT = 40;
const cache = new Map();

/** Removes markdown symbols so the voice does not read "asterisk asterisk". */
export function stripMarkdownForSpeech(text) {
  return String(text || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[*_`#>~]+/g, "")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "the official website")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/** Wraps raw 16-bit little-endian mono PCM in a WAV container. */
export function pcmToWav(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

function parseSampleRate(mimeType) {
  const match = /rate=(\d+)/i.exec(String(mimeType || ""));
  return match ? Number(match[1]) : 24000;
}

/**
 * Text-to-speech for any supported language.
 * Returns a WAV Buffer. Throws mapped errors (the client falls back to browser voices).
 */
export async function synthesizeSpeech(text, languageCode = "en") {
  const meta = getLanguageMeta(languageCode);
  if (!meta) {
    const err = new Error(`Unsupported language for audio: ${languageCode}`);
    err.code = "UNSUPPORTED_LANGUAGE";
    err.statusCode = 400;
    throw err;
  }

  const spoken = stripMarkdownForSpeech(text).slice(0, MAX_TTS_CHARS);
  if (!spoken) {
    const err = new Error("There is no text to read aloud.");
    err.code = "EMPTY_INPUT";
    err.statusCode = 400;
    throw err;
  }

  const cacheKey = `${languageCode}:${spoken}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  try {
    const { ai } = createRawGeminiClient();
    const model = (process.env.GEMINI_TTS_MODEL || DEFAULT_TTS_MODEL).trim();
    const voiceName = (process.env.GEMINI_TTS_VOICE || "Kore").trim();

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Read this aloud in ${meta.name}, in a calm, clear and friendly voice, at an easy pace:\n\n${spoken}`,
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName } },
        },
      },
    });

    const part = response?.candidates?.[0]?.content?.parts?.find((p) => p?.inlineData?.data);
    if (!part) {
      const err = new Error("The audio service returned no sound.");
      err.code = "TTS_EMPTY";
      err.statusCode = 502;
      throw err;
    }

    const pcm = Buffer.from(part.inlineData.data, "base64");
    const wav = pcmToWav(pcm, parseSampleRate(part.inlineData.mimeType));

    if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value);
    cache.set(cacheKey, wav);
    return wav;
  } catch (err) {
    if (err?.code === "TTS_EMPTY") throw err;
    throw mapGeminiError(err);
  }
}
