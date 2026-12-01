import type {
  Coordinates,
  ListenOptions,
  PickFileOptions,
  Platform,
  ShareContent,
  SpeakOptions,
} from "./types";

interface SpeechRecognizer {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognizerConstructor = new () => SpeechRecognizer;

const SPEECH_LOCALES: Record<string, string> = { ar: "ar-JO", en: "en-US" };
const memoryStorage = new Map<string, string>();

function speechRecognizer(): SpeechRecognizerConstructor | undefined {
  const speechWindow = window as unknown as Record<string, SpeechRecognizerConstructor | undefined>;
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}

function getPosition(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("geolocation is not supported"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      reject,
    );
  });
}

function pickFile({ accept, fromCamera }: PickFileOptions): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    if (fromCamera) input.capture = "environment";
    input.addEventListener("change", () => resolve(input.files?.[0] ?? null));
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
}

async function share(content: ShareContent) {
  if (!navigator.share) {
    await navigator.clipboard.writeText(content.url);
    return "copied";
  }
  try {
    await navigator.share(content);
    return "shared";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    throw error;
  }
}

function openDirections({ latitude, longitude }: Coordinates) {
  const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
  window.open(url, "_blank", "noopener");
}

function subscribeToNetwork(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function speak({ text, language, rate = 1, onEnd }: SpeakOptions) {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = SPEECH_LOCALES[language] ?? language;
  utterance.rate = rate;
  utterance.onend = () => onEnd?.();
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function listen({ language, onResult, onEnd, onError }: ListenOptions) {
  const Recognizer = speechRecognizer();
  if (!Recognizer) {
    onError();
    return () => undefined;
  }
  const recognizer = new Recognizer();
  recognizer.lang = SPEECH_LOCALES[language] ?? language;
  recognizer.onresult = ({ results }) => onResult(results[results.length - 1]?.[0]?.transcript ?? "");
  recognizer.onend = onEnd;
  recognizer.onerror = onError;
  recognizer.start();
  return () => recognizer.stop();
}

export const webPlatform: Platform = {
  isNative: false,
  geolocation: { getPosition },
  files: { pick: pickFile },
  share,
  openDirections,
  call: (phoneNumber) => window.location.assign(`tel:${phoneNumber}`),
  haptics: { tap: () => navigator.vibrate?.(10) },
  push: {
    isSupported: () => "Notification" in window && "PushManager" in window,
    requestPermission: async () => (await Notification.requestPermission()) === "granted",
  },
  secureStorage: {
    get: async (key) => memoryStorage.get(key) ?? null,
    set: async (key, value) => void memoryStorage.set(key, value),
    remove: async (key) => void memoryStorage.delete(key),
  },
  network: { isOnline: () => navigator.onLine, subscribe: subscribeToNetwork },
  speech: {
    canSpeak: () => "speechSynthesis" in window,
    speak,
    stopSpeaking: () => window.speechSynthesis.cancel(),
    canListen: () => speechRecognizer() !== undefined,
    listen,
  },
};
