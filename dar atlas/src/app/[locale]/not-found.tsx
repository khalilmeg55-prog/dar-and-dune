import Link from 'next/link';
import { getDictionary } from '@/lib/i18n';
import { isLocale, defaultLocale } from '@/lib/i18n/config';

export default async function NotFound({ params }: { params?: Promise<{ locale: string }> }) {
  const resolved = params ? await params : { locale: defaultLocale };
  const locale = isLocale(resolved.locale) ? resolved.locale : defaultLocale;
  const dict = getDictionary(locale);

  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <p className="font-serif text-7xl text-clay-500">404</p>
      <h1 className="mt-4 font-serif text-3xl text-ink">{dict.notfound.title}</h1>
      <p className="mt-3 max-w-md text-sm text-ink-soft">{dict.notfound.text}</p>
      <Link href={`/${locale}`} className="btn-primary mt-8">
        {dict.notfound.home}
      </Link>
    </div>
  );
}
