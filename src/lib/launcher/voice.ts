import type { Lang } from "@/lib/launcher/types";

export type ListenFail = "none" | "miss" | "blocked";

type Rec = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

function ctor(): (new () => Rec) | null {
  if (typeof window === "undefined") return null;
  const host = window as Window & {
    SpeechRecognition?: new () => Rec;
    webkitSpeechRecognition?: new () => Rec;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

export function canListen(): boolean {
  return ctor() != null;
}

export function speechLocale(lang: Lang): string {
  if (lang === "uk") return "uk-UA";
  if (lang === "ru") return "ru-RU";
  return "en-US";
}

export function listenOnce(
  lang: Lang,
  onText: (text: string) => void,
  onFail: (reason: ListenFail) => void,
  onPartial?: (text: string) => void,
): () => void {
  const Recog = ctor();
  if (!Recog) {
    onFail("none");
    return () => undefined;
  }
  const rec = new Recog();
  let settled = false;
  rec.lang = speechLocale(lang);
  rec.interimResults = true;
  rec.maxAlternatives = 3;
  rec.onresult = (event) => {
    const row = event.results[event.results.length - 1] as { isFinal?: boolean } & ArrayLike<{ transcript: string }>;
    const text = row?.[0]?.transcript.trim() ?? "";
    if (!text) return;
    if (row.isFinal) {
      if (settled) return;
      settled = true;
      onText(text);
    } else {
      onPartial?.(text);
    }
  };
  rec.onerror = (event) => {
    if (settled) return;
    settled = true;
    const code = event.error;
    if (code === "not-allowed" || code === "service-not-allowed") onFail("blocked");
    else if (code === "audio-capture" || code === "language-not-supported") onFail("none");
    else onFail("miss");
  };
  rec.onend = () => {
    if (settled) return;
    settled = true;
    onFail("miss");
  };
  try {
    rec.start();
  } catch {
    if (!settled) {
      settled = true;
      onFail("none");
    }
    return () => undefined;
  }
  return () => {
    settled = true;
    rec.stop();
  };
}
