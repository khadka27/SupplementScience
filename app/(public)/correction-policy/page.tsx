import { Metadata } from "next";
import { FileEdit } from "lucide-react";
import Link from "next/link";

const baseUrl =
  ((process.env.NEXT_PUBLIC_BASE_URL &&
    process.env.NEXT_PUBLIC_BASE_URL.replace(
      /^https?:\/\/supplementdecoded\.com/i,
      "https://www.supplementdecoded.com",
    )) ||
    "https://www.supplementdecoded.com") as string;

export const metadata: Metadata = {
  title: "Correction Policy",
  description:
    "How SupplementDecoded handles error reports, factual corrections, and transparent article updates.",
  alternates: {
    canonical: `${baseUrl}/correction-policy`,
  },
  openGraph: {
    title: "Correction Policy",
    description:
      "How SupplementDecoded handles error reports, factual corrections, and transparent article updates.",
    url: `${baseUrl}/correction-policy`,
    images: [{ url: `${baseUrl}/og-default.jpg`, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Correction Policy",
    description:
      "How SupplementDecoded handles error reports, factual corrections, and transparent article updates.",
    images: [`${baseUrl}/og-default.jpg`],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function CorrectionPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FAFAF8] dark:bg-[#070A0E] text-slate-900 dark:text-slate-100 transition-colors duration-300">
      <section className="relative bg-stone-100/70 dark:bg-[#0A0F14] pt-20 sm:pt-[84px] pb-16 px-4 overflow-hidden border-b border-stone-200/90 dark:border-stone-800">
        <div className="container mx-auto max-w-4xl text-center relative z-10">
          <div className="bg-white dark:bg-[#0D1217] shadow-sm w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-stone-200/90 dark:border-stone-800">
            <FileEdit className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold mb-4 tracking-tight text-slate-900 dark:text-white">
            Correction Policy
          </h1>
          <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 mb-6 max-w-2xl mx-auto leading-relaxed">
            Our standards for reporting errors, verifying facts, and issuing transparent corrections.
          </p>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#0D1217] border border-stone-200/90 dark:border-stone-800 text-xs font-medium text-slate-600 dark:text-slate-400 shadow-xs">
            <span>Last Updated: December 28, 2026</span>
          </div>
        </div>
      </section>

      <section className="py-16 px-4">
        <div className="container mx-auto max-w-4xl">
          <div className="bg-white dark:bg-[#0D1217] border border-stone-200/90 dark:border-stone-800 rounded-3xl p-6 sm:p-10 md:p-14 shadow-sm">
            <div className="prose prose-lg dark:prose-invert max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-a:text-emerald-600 dark:prose-a:text-emerald-400 hover:prose-a:underline prose-a:font-medium">
              <h2 className="text-3xl mt-0">Our Commitment to Accuracy</h2>
              <p>
                SupplementDecoded is committed to accurate, source-cited reporting on dietary supplements, FDA recalls, and clinical research. When an error is identified, we correct it promptly and transparently.
              </p>

              <h2>Visible Corrections vs. Minor Fixes</h2>
              <ul>
                <li>
                  <strong>Visible Correction Note:</strong> Any factual error that changes the meaning of a clinical finding, dosage range, safety warning, recall lot number, or regulatory status receives a visible correction note at the top or bottom of the article with the date of the update.
                </li>
                <li>
                  <strong>Silent Fix:</strong> Typographical errors, broken formatting, or minor grammatical edits that do not alter factual meaning or safety context may be corrected without a public correction note.
                </li>
              </ul>

              <h2>Review Timeframe</h2>
              <p>
                We review all submitted error reports as quickly as possible. Confirmed safety or recall inaccuracies are prioritized for immediate review and update.
              </p>

              <h2>How to Report an Error</h2>
              <p>
                If you spot a factual inaccuracy, outdated recall notice, or broken citation, please send the article URL, the specific statement in question, and a supporting primary source (such as an FDA notice, NIH fact sheet, or PubMed-indexed study) through our{" "}
                <Link href="/contact">Contact page</Link>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
