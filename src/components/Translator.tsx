"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  Copy,
  Languages,
  LoaderCircle,
  Trash2,
} from "lucide-react";
import {
  detectLanguage,
  translateText,
  type TranslationLanguage,
} from "@/lib/translator";

type SourceChoice = "auto" | TranslationLanguage;

const LANGUAGE_LABEL: Record<TranslationLanguage, string> = {
  id: "Indonesia",
  en: "English",
};

export function Translator() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [sourceChoice, setSourceChoice] = useState<SourceChoice>("auto");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<{ completed: number; total: number } | null>(null);
  const [copied, setCopied] = useState(false);

  const detectedLanguage = useMemo(() => detectLanguage(input), [input]);
  const sourceLanguage = sourceChoice === "auto" ? detectedLanguage : sourceChoice;
  const targetLanguage: TranslationLanguage = sourceLanguage === "id" ? "en" : "id";
  const sourceLabel = LANGUAGE_LABEL[sourceLanguage];
  const targetLabel = LANGUAGE_LABEL[targetLanguage];

  function updateInput(value: string) {
    setInput(value);
    setOutput("");
    setError("");
    setCopied(false);
  }

  function swapLanguages() {
    setSourceChoice(targetLanguage);
    setOutput("");
    setError("");
    setCopied(false);
  }

  async function handleTranslate() {
    const text = input.trim();
    if (!text) {
      setError("Masukkan teks yang ingin diterjemahkan terlebih dahulu.");
      return;
    }

    setLoading(true);
    setError("");
    setOutput("");
    setCopied(false);
    setProgress(null);

    try {
      const result = await translateText(text, sourceLanguage, targetLanguage, (completed, total) => {
        setProgress({ completed, total });
      });
      setOutput(result);
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") {
        setError("Permintaan terlalu lama. Periksa koneksi internet dan coba lagi.");
      } else {
        setError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat menerjemahkan.");
      }
    } finally {
      setLoading(false);
      setProgress(null);
    }
  }

  async function copyOutput() {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard tidak tersedia. Silakan salin hasil secara manual.");
    }
  }

  function clearAll() {
    setInput("");
    setOutput("");
    setError("");
    setCopied(false);
    setProgress(null);
    setSourceChoice("auto");
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-medium text-[var(--accent-ink)]">
            <Languages size={14} aria-hidden />
            LANGUAGE TOOLS
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Penerjemah Indonesia ↔ English</h1>
          <p className="mt-2 max-w-2xl text-[13px] leading-5 text-muted">
            Terjemahkan teks dua arah untuk membantu membaca, menulis, dan memahami materi.
          </p>
        </div>
        <span className="rounded border border-line px-2 py-1 text-[10px] font-medium tracking-wide text-muted">
          BETA
        </span>
      </div>

      <section className="panel p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[180px] flex-1">
            <label htmlFor="translator-source" className="mb-1.5 block text-[11px] font-medium text-muted">
              Terjemahkan dari
            </label>
            <select
              id="translator-source"
              value={sourceChoice}
              onChange={(event) => {
                setSourceChoice(event.target.value as SourceChoice);
                setOutput("");
                setError("");
              }}
              className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px] text-ink"
            >
              <option value="auto">Deteksi otomatis</option>
              <option value="id">Indonesia</option>
              <option value="en">English</option>
            </select>
          </div>

          <button
            type="button"
            onClick={swapLanguages}
            title="Tukar bahasa"
            aria-label="Tukar bahasa sumber dan tujuan"
            className="mb-0.5 flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border-strong)] text-muted hover:bg-[var(--surface-2)] hover:text-ink"
          >
            <ArrowLeftRight size={16} />
          </button>

          <div className="min-w-[180px] flex-1">
            <span className="mb-1.5 block text-[11px] font-medium text-muted">Terjemahkan ke</span>
            <div className="flex h-9 items-center rounded-md border border-line bg-[var(--surface-2)] px-3 text-[13px] font-medium text-ink">
              {targetLabel}
            </div>
          </div>
        </div>

        {sourceChoice === "auto" && input.trim() ? (
          <p className="mb-3 text-[11px] text-muted">
            Bahasa sumber terdeteksi: <span className="font-medium text-ink">{sourceLabel}</span>
            <span className="text-faint"> · deteksi lokal, pilih manual jika hasilnya kurang tepat</span>
          </p>
        ) : null}

        <div className="grid gap-3 md:grid-cols-2">
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="translator-input" className="text-[12px] font-medium text-ink">
                Teks sumber
              </label>
              <span className="text-[11px] tabular-nums text-faint">{input.length.toLocaleString("id-ID")} / 5.000</span>
            </div>
            <textarea
              id="translator-input"
              value={input}
              onChange={(event) => updateInput(event.target.value)}
              maxLength={5000}
              rows={10}
              spellCheck
              placeholder="Ketik atau tempel teks di sini..."
              className="min-h-[230px] w-full resize-y rounded-md border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-[13px] leading-6 text-ink placeholder:text-faint"
            />
          </div>

          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-ink">Hasil terjemahan</span>
              <button
                type="button"
                onClick={copyOutput}
                disabled={!output || loading}
                className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11px] text-muted hover:bg-[var(--surface-2)] hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? "Tersalin" : "Salin"}
              </button>
            </div>
            <div
              aria-live="polite"
              className="min-h-[230px] whitespace-pre-wrap rounded-md border border-line bg-[var(--surface-2)] p-3 text-[13px] leading-6 text-ink"
            >
              {output || (
                <span className="text-faint">
                  Hasil terjemahan akan muncul di sini.
                </span>
              )}
            </div>
          </div>
        </div>

        {error ? (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-md border border-[var(--alert)]/30 bg-[var(--surface-2)] p-3 text-[12px] leading-5 text-[var(--alert)]">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {loading && progress ? (
          <p className="mt-3 text-[11px] text-muted" aria-live="polite">
            Menerjemahkan bagian {progress.completed} dari {progress.total}...
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={clearAll}
            disabled={loading || (!input && !output)}
            className="inline-flex h-9 items-center gap-2 rounded-md px-3 text-[12px] text-muted hover:bg-[var(--surface-2)] hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={14} />
            Hapus teks
          </button>

          <button
            type="button"
            onClick={handleTranslate}
            disabled={loading || !input.trim()}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-[var(--primary)] px-4 text-[12px] font-medium text-[var(--primary-ink)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {loading ? <LoaderCircle size={15} className="animate-spin" /> : <Languages size={15} />}
            {loading ? "Menerjemahkan..." : "Terjemahkan"}
          </button>
        </div>
      </section>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-md border border-line bg-[var(--surface)] p-3">
          <p className="text-[11px] font-medium text-ink">Privasi teks</p>
          <p className="mt-1 text-[11px] leading-5 text-muted">
            Teks dikirim ke layanan MyMemory untuk diterjemahkan. Jangan masukkan nama, nomor rekam medis,
            atau informasi kesehatan yang dapat mengidentifikasi pasien.
          </p>
        </div>
        <div className="rounded-md border border-line bg-[var(--surface)] p-3">
          <p className="text-[11px] font-medium text-ink">Catatan penggunaan</p>
          <p className="mt-1 text-[11px] leading-5 text-muted">
            Terjemahan mesin dapat keliru, terutama pada istilah medis. Periksa kembali hasil sebelum
            digunakan dalam dokumen akademik atau klinis. Kuota anonim MyMemory terbatas.
          </p>
        </div>
      </div>

      <p className="mt-4 text-center text-[10px] leading-5 text-faint">
        Translation powered by{" "}
        <a
          href="https://mymemory.translated.net/"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 hover:text-ink"
        >
          MyMemory
        </a>
        {" · "}
        <a
          href="https://mymemory.translated.net/doc/spec.php"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 hover:text-ink"
        >
          API documentation
        </a>
      </p>
    </div>
  );
}
