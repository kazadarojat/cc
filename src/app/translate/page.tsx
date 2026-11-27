import Link from "next/link";
import type { Metadata } from "next";
import { Translator } from "@/components/Translator";

export const metadata: Metadata = {
  title: "Translator | CogniCare",
  description: "Indonesian to English and English to Indonesian text translator.",
};

export default function TranslatePage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-[var(--paper)]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5">
          <Link href="/login" className="flex items-center gap-2.5 text-ink">
            <span className="flex h-6 w-6 items-center justify-center rounded-[5px] border border-[var(--border-strong)]">
              <span className="text-[11px] font-semibold">C</span>
            </span>
            <span className="text-[15px] font-semibold tracking-tight">CogniCare</span>
          </Link>
          <Link
            href="/login"
            className="text-[12px] text-muted underline-offset-4 hover:text-ink hover:underline"
          >
            Kembali ke aplikasi
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-16 pt-8 sm:pt-10">
        <Translator />
      </main>
    </div>
  );
}
