import { getDictionary } from '@/lib/i18n';
import { TrackOrderForm } from '@/components/track-order-form';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.tracking.title };
}

export default async function TrackingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);

  return (
    <div className="container-page py-10 sm:py-14">
      <header className="mb-8 max-w-2xl">
        <p className="eyebrow">Dar &amp; Dune</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">{dict.tracking.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">{dict.tracking.subtitle}</p>
      </header>

      <div className="max-w-3xl">
        <TrackOrderForm locale={locale} dict={dict} />
      </div>
    </div>
  );
}
