export type TranslationLanguage = "id" | "en";

const INDONESIAN_WORDS = new Set([
  "yang", "dan", "tidak", "dengan", "untuk", "ini", "itu", "saya", "aku",
  "kamu", "anda", "adalah", "dalam", "pada", "karena", "dari", "ke", "akan",
  "dapat", "sebagai", "atau", "juga", "sudah", "belum", "bisa", "oleh",
  "mereka", "kami", "kita", "bagaimana", "mengapa", "apa", "siapa", "kapan",
  "dimana", "lebih", "sangat", "perlu", "harus", "telah", "sedang", "serta",
  "namun", "tetapi", "jadi", "bukan", "pasien", "dokter", "kesehatan",
]);

const ENGLISH_WORDS = new Set([
  "the", "and", "is", "are", "not", "with", "for", "this", "that", "you",
  "we", "they", "have", "has", "was", "were", "from", "to", "of", "in",
  "on", "at", "by", "because", "can", "will", "as", "or", "also", "been",
  "be", "being", "a", "an", "it", "he", "she", "them", "his", "her",
  "our", "your", "their", "how", "why", "what", "who", "when", "where",
  "which", "would", "could", "should", "do", "does", "did", "but", "if",
  "while", "although", "however", "therefore", "patient", "doctor", "health",
]);

/** Lightweight local heuristic; short or mixed-language text may need manual selection. */
export function detectLanguage(text: string): TranslationLanguage {
  const words = text.toLocaleLowerCase("id").match(/[a-z]+/g) ?? [];
  let idScore = 0;
  let enScore = 0;

  for (const word of words) {
    if (INDONESIAN_WORDS.has(word)) idScore += 1;
    if (ENGLISH_WORDS.has(word)) enScore += 1;
  }

  return enScore > idScore ? "en" : "id";
}

/** MyMemory accepts at most 500 UTF-8 bytes per query; keep a safety margin. */
function splitIntoChunks(text: string, maxBytes = 450): string[] {
  const encoder = new TextEncoder();
  const chunks: string[] = [];
  const tokens = text.match(/\S+\s*/gu) ?? [];
  let current = "";

  for (const token of tokens) {
    if (encoder.encode(token).length > maxBytes) {
      if (current) {
        chunks.push(current);
        current = "";
      }

      let fragment = "";
      for (const character of token) {
        if (encoder.encode(fragment + character).length > maxBytes && fragment) {
          chunks.push(fragment);
          fragment = character;
        } else {
          fragment += character;
        }
      }
      current = fragment;
      continue;
    }

    if (current && encoder.encode(current + token).length > maxBytes) {
      chunks.push(current);
      current = token;
    } else {
      current += token;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

type MyMemoryResponse = {
  responseStatus?: number;
  responseDetails?: string;
  quotaFinished?: boolean;
  responseData?: {
    translatedText?: string;
  };
};

export async function translateText(
  text: string,
  source: TranslationLanguage,
  target: TranslationLanguage,
  onProgress?: (completed: number, total: number) => void,
): Promise<string> {
  const chunks = splitIntoChunks(text.trim());
  if (!chunks.length) return "";

  const translatedChunks: string[] = [];

  for (let index = 0; index < chunks.length; index += 1) {
    const chunk = chunks[index];
    const trailingWhitespace = chunk.match(/\s+$/u)?.[0] ?? "";
    const segment = chunk.slice(0, chunk.length - trailingWhitespace.length);

    if (!segment) {
      translatedChunks.push(chunk);
      continue;
    }

    const params = new URLSearchParams({
      q: segment,
      langpair: source + "|" + target,
      mt: "1",
    });
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);

    let response: Response;
    try {
      response = await fetch("https://api.mymemory.translated.net/get?" + params.toString(), {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
    } finally {
      window.clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new Error("Layanan terjemahan sedang tidak tersedia. Coba lagi beberapa saat.");
    }

    const data = (await response.json()) as MyMemoryResponse;

    if (data.quotaFinished) {
      throw new Error("Kuota terjemahan gratis hari ini telah habis. Coba lagi besok.");
    }

    if (Number(data.responseStatus) !== 200) {
      throw new Error(data.responseDetails || "Teks gagal diterjemahkan. Periksa bahasa sumber dan coba lagi.");
    }

    const translated = data.responseData?.translatedText;
    if (typeof translated !== "string" || !translated.trim()) {
      throw new Error("Layanan tidak mengembalikan hasil terjemahan.");
    }

    translatedChunks.push(translated.trimEnd() + trailingWhitespace);
    onProgress?.(index + 1, chunks.length);

    if (index < chunks.length - 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 350));
    }
  }

  return translatedChunks.join("");
}
