import Link from 'next/link';

function ArchMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 100" fill="none" aria-hidden="true" className={className}>
      <path
        d="M18 96V74c0-10-10-12-10-24 0-16 24-14 33-28C46 14 52 9 60 3c8 6 14 11 19 19 9 14 33 12 33 28 0 12-10 14-10 24v22"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ locale, inverted = false }: { locale: string; inverted?: boolean }) {
  const word = inverted ? 'text-sand-50' : 'text-espresso';
  const accent = inverted ? 'text-clay-300' : 'text-clay-500';
  const sub = inverted ? 'text-sand-200/85' : 'text-ink-muted';
  const rule = inverted ? 'bg-sand-200/40' : 'bg-ink/20';

  return (
    <Link
      href={`/${locale}`}
      aria-label="Dar & Dune — Morocco"
      className="group inline-flex flex-col items-center leading-none"
    >
      <ArchMark
        className={`h-[19px] w-auto transition-transform duration-300 group-hover:-translate-y-0.5 ${accent}`}
      />
      <span
        className={`mt-1.5 whitespace-nowrap font-serif text-[16px] font-semibold tracking-[0.16em] sm:text-[17px] sm:tracking-[0.2em] ${word}`}
      >
        DAR<span className={`mx-[0.24em] text-[1.18em] ${accent}`}>&amp;</span>DUNE
      </span>
      <span className="mt-1 flex w-full items-center gap-2.5">
        <span className={`h-px flex-1 ${rule}`} />
        <span
          className={`whitespace-nowrap text-[6.5px] font-medium uppercase tracking-[0.45em] ${sub}`}
        >
          Morocco
        </span>
        <span className={`h-px flex-1 ${rule}`} />
      </span>
    </Link>
  );
}
