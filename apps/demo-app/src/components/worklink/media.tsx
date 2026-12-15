import { Mic, Pause, Play, Square, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { readDocFile } from "@/lib/worklink/docs";
import { t } from "@/lib/worklink/i18n";
import { stars } from "@/lib/worklink/local";
import { MAX_PHOTOS, useWorklink } from "@/lib/worklink/store";
import type { Photo, Review, TradeKind } from "@/lib/worklink/types";
import { fieldClass } from "./bits";

// Demo photos are drawn, not downloaded, so the list stays light on a weak signal.
const SAMPLE_ART: Record<TradeKind, string> = {
  plumber: "🚿",
  electrician: "💡",
  builder: "🧱",
  cleaner: "🧽",
  gardener: "🌿",
  childminder: "🧸",
  painter: "🎨",
  welder: "🔥",
  mechanic: "🔧",
  other: "🛠️",
};

export function PhotoTile({ photo, kind, onRemove }: { photo: Photo; kind: TradeKind; onRemove?: () => void }) {
  const lang = useWorklink((s) => s.prefs.lang);
  return (
    <figure className="relative m-0 grid overflow-hidden rounded-xl border border-line bg-bg">
      {photo.src ? (
        <img src={photo.src} alt={photo.caption || t(lang, "photosTitle")} loading="lazy" decoding="async" className="aspect-square w-full object-cover" />
      ) : (
        <div className="sample-photo grid aspect-square place-items-center" role="img" aria-label={`${t(lang, "samplePhoto")}: ${photo.caption}`}>
          <span className="text-4xl" aria-hidden="true">{SAMPLE_ART[kind]}</span>
          <span className="absolute top-1.5 left-1.5 rounded bg-black/40 px-1.5 text-[0.65rem] font-bold text-white">{t(lang, "samplePhoto")}</span>
        </div>
      )}
      {photo.caption ? <figcaption className="truncate px-2 py-1 text-xs text-muted">{photo.caption}</figcaption> : null}
      {onRemove ? (
        <Button variant="link" className="justify-start px-2 pb-1 text-xs" onClick={onRemove}>{t(lang, "remove")}</Button>
      ) : null}
    </figure>
  );
}

// Respects data saver: photos stay hidden until the person asks for them.
export function PhotoGrid({ photos, kind, max, onRemove }: { photos: Photo[]; kind: TradeKind; max?: number; onRemove?: (id: string) => void }) {
  const lang = useWorklink((s) => s.prefs.lang);
  const saver = useWorklink((s) => s.prefs.dataSaver);
  const [show, setShow] = useState(false);
  if (!photos.length) return null;
  const hasReal = photos.some((p) => p.src);
  if (saver && hasReal && !show && !onRemove) {
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
        {t(lang, "photosHidden")}
        <Button variant="link" onClick={() => setShow(true)}>{t(lang, "showPhotos")} ({photos.length})</Button>
      </p>
    );
  }
  const list = max ? photos.slice(0, max) : photos;
  return (
    <div className="grid grid-cols-3 gap-2">
      {list.map((photo) => (
        <PhotoTile key={photo.id} photo={photo} kind={kind} onRemove={onRemove ? () => onRemove(photo.id) : undefined} />
      ))}
    </div>
  );
}

export function StarRow({ reviews, className }: { reviews: Review[]; className?: string }) {
  const lang = useWorklink((s) => s.prefs.lang);
  const { avg, n } = stars(reviews);
  if (!n) return <span className={cn("text-sm text-muted", className)}>{t(lang, "noReviews")}</span>;
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", className)}>
      <Star className="size-4 fill-amber-hi text-amber-hi" aria-hidden="true" />
      <b className="tabular-nums">{avg.toFixed(1)}</b>
      <span className="text-muted">({t(lang, "rating", { avg: avg.toFixed(1), n })})</span>
    </span>
  );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n}`}
          className="grid size-11 place-items-center"
          onClick={() => onChange(n)}
        >
          <Star className={cn("size-7", n <= value ? "fill-amber-hi text-amber-hi" : "text-line")} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

function secs(n: number) {
  const s = Math.max(0, Math.round(n));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// Plays a real voice note, or for demo tradespeople reads their intro with the phone's own voice.
export function VoicePlayer({ src, text, length }: { src?: string; text: string; length?: number }) {
  const lang = useWorklink((s) => s.prefs.lang);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => () => {
    audio.current?.pause();
    if (!src && canSpeak) window.speechSynthesis.cancel();
  }, [src, canSpeak]);

  if (!src && (!text || !canSpeak)) return null;
  const guess = length ?? Math.round(text.split(/\s+/).length / 2.4);

  function toggle() {
    if (src) {
      if (!audio.current) {
        audio.current = new Audio(src);
        audio.current.onended = () => setPlaying(false);
      }
      if (playing) {
        audio.current.pause();
        setPlaying(false);
      } else {
        void audio.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
      }
      return;
    }
    const synth = window.speechSynthesis;
    if (playing) {
      synth.cancel();
      setPlaying(false);
      return;
    }
    synth.cancel();
    const say = new SpeechSynthesisUtterance(text);
    say.lang = "en-ZA";
    say.rate = 0.95;
    say.onend = () => setPlaying(false);
    say.onerror = () => setPlaying(false);
    synth.speak(say);
    setPlaying(true);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={playing}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-teal bg-teal-soft px-3 text-sm font-semibold text-teal"
      >
        {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
        {playing ? t(lang, "voiceStop") : t(lang, "voicePlay")}
        <span className="voice-wave" aria-hidden="true" data-on={playing ? "1" : undefined}><i /><i /><i /><i /><i /></span>
        <span className="tabular-nums text-muted">{secs(guess)}</span>
      </button>
      {!src ? <span className="text-xs text-muted">{t(lang, "voiceSample")}</span> : null}
    </div>
  );
}

const MAX_RECORD = 60;

export function VoiceRecorder() {
  const lang = useWorklink((s) => s.prefs.lang);
  const voice = useWorklink((s) => s.myTrade.voice);
  const voiceSecs = useWorklink((s) => s.myTrade.voiceSecs);
  const setVoice = useWorklink((s) => s.setVoice);
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const started = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearInterval(timer.current), []);

  function save(blob: Blob, length: number) {
    const reader = new FileReader();
    reader.onload = () => {
      const result = setVoice(String(reader.result), length);
      toast(t(lang, result === "ok" ? "listingSaved" : "mediaBig"));
    };
    reader.readAsDataURL(blob);
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast(t(lang, "micFail"));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((m) => MediaRecorder.isTypeSupported(m));
      // Low bit rate: a 30 second note is about 90 KB, fine on a prepaid data bundle.
      const recorder = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 24_000 });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        window.clearInterval(timer.current);
        const length = (Date.now() - started.current) / 1000;
        setRec(null);
        save(new Blob(chunks, { type: recorder.mimeType }), Math.round(length));
      };
      started.current = Date.now();
      setElapsed(0);
      timer.current = window.setInterval(() => {
        const s = (Date.now() - started.current) / 1000;
        setElapsed(s);
        if (s >= MAX_RECORD && recorder.state === "recording") recorder.stop();
      }, 250);
      recorder.start();
      setRec(recorder);
    } catch {
      toast(t(lang, "micFail"));
    }
  }

  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted">{t(lang, "voiceTips")}</p>
      {voice && !rec ? <VoicePlayer src={voice} text="" length={voiceSecs} /> : null}
      <div className="flex flex-wrap items-center gap-2">
        {rec ? (
          <Button variant="danger" onClick={() => rec.stop()}>
            <Square className="size-4" aria-hidden="true" /> {t(lang, "recording")} <span className="tabular-nums">{secs(elapsed)}</span>
          </Button>
        ) : (
          <Button variant={voice ? "plain" : "primary"} onClick={() => void start()}>
            <Mic className="size-4" aria-hidden="true" /> {voice ? t(lang, "recordAgain") : t(lang, "record")}
          </Button>
        )}
        {voice && !rec ? <Button variant="link" onClick={() => setVoice("", 0)}>{t(lang, "removeVoice")}</Button> : null}
      </div>
      <label className="text-sm text-muted">
        {t(lang, "uploadVoice")}{" "}
        <input
          type="file"
          accept="audio/*"
          className="mt-1 block text-sm"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            if (file.size > 700 * 1024) {
              toast(t(lang, "mediaBig"));
              return;
            }
            save(file, 0);
          }}
        />
      </label>
    </div>
  );
}

export function PhotoUploader() {
  const lang = useWorklink((s) => s.prefs.lang);
  const mine = useWorklink((s) => s.myTrade);
  const addPhoto = useWorklink((s) => s.addPhoto);
  const removePhoto = useWorklink((s) => s.removePhoto);
  const [caption, setCaption] = useState("");
  const full = mine.photos.length >= MAX_PHOTOS;

  async function add(files: FileList | null) {
    if (!files) return;
    for (const file of Array.from(files)) {
      // Same squeeze as CV documents, always at the smaller size: portfolio photos only need to fill a tile.
      const res = await readDocFile(file, "photo", true);
      if (!res.ok || res.doc.type !== "img") {
        toast(t(lang, res.ok ? "typeFail" : res.error === "pdfBig" ? "typeFail" : res.error));
        continue;
      }
      const result = addPhoto({ caption: caption.trim(), src: res.doc.data });
      if (result !== "ok") {
        toast(t(lang, result === "full" ? "photosFull" : "mediaBig", { n: MAX_PHOTOS }));
        break;
      }
    }
    setCaption("");
  }

  return (
    <div className="grid gap-3">
      <PhotoGrid photos={mine.photos} kind={mine.trade} onRemove={removePhoto} />
      {full ? <p className="text-sm text-muted">{t(lang, "photosFull", { n: MAX_PHOTOS })}</p> : (
        <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="grid gap-1 text-sm font-semibold">
            <span>{t(lang, "photoCaption")}</span>
            <input className={fieldClass} value={caption} maxLength={60} onChange={(e) => setCaption(e.target.value)} placeholder="e.g. New geyser, Meyerville" />
          </label>
          <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-teal px-4 font-semibold text-on-teal">
            {t(lang, "addPhotos")}
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
          </label>
        </div>
      )}
    </div>
  );
}
