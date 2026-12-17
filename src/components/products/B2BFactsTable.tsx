import Link from 'next/link';
import { B2B_FACTS } from '@/data/b2b-facts';

// Trade-facts card shared by all catalog category pages (competitor action #4).
// Visible content only — no schema output here; Product/AggregateOffer authority
// stays on /products/screens (0.8 schema audit discipline).

// `showScreenGrades` — the grade row and grade-guide link are screen facts;
// battery / small-parts / tools pages must not repeat them (2026-09-10 audit).
export default function B2BFactsTable({ showScreenGrades = true }: { showScreenGrades?: boolean }) {
  const facts = showScreenGrades ? B2B_FACTS : B2B_FACTS.filter((f) => f.label !== 'Screen grades');
  return (
    <section className="border-t border-[#dbe1dd] bg-[#f4f6f4] py-14 md:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-sm font-bold text-[#116b44]">Wholesale buying facts</p>
        <h2 className="mt-3 text-3xl font-semibold text-[#101816] md:text-4xl">
          The answers a buyer checks before sending a list.
        </h2>
        <p className="mt-4 max-w-3xl text-base leading-7 text-[#54645b]">
          MOQ, pricing structure, QC, warranty, shipping and payment — stated up front so you can
          compare us against any other supplier without sending a single message.
        </p>
        <div className="mt-8 overflow-hidden rounded-lg border border-[#dbe1dd] bg-white">
          <dl className="divide-y divide-[#dbe1dd]">
            {facts.map((fact) => (
              <div key={fact.label} className="grid gap-1 px-5 py-4 sm:grid-cols-[200px_1fr] sm:gap-6">
                <dt className="text-sm font-semibold text-[#101816]">{fact.label}</dt>
                <dd className="text-sm leading-6 text-[#54645b]">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        {showScreenGrades && (
          <p className="mt-4 text-sm leading-6 text-[#54645b]">
            Full grade definitions with live wholesale prices:{' '}
            <Link href="/products/screens-grade-guide" className="font-bold text-[#116b44] hover:text-[#116b44]">
              iPhone Screen Grade Guide →
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
