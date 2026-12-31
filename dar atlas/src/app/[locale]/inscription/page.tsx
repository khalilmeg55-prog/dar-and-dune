import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getDictionary } from '@/lib/i18n';
import { RegisterForm } from '@/components/register-form';
import { ProductGalleryLite } from '@/components/auth-aside';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.auth.registerTitle };
}

export default async function RegisterPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ role?: string }>;
}) {
  const { locale } = await params;
  const { role } = await searchParams;
  const dict = getDictionary(locale);

  return (
    <div className="container-page py-10 sm:py-16">
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-lift lg:grid-cols-[1fr_0.9fr]">
        <div className="p-7 sm:p-10">
          <Link
            href={`/${locale}`}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted hover:text-ink"
          >
            <ArrowLeft size={13} className="rtl:rotate-180" /> {dict.nav.home}
          </Link>
          <h1 className="mt-5 font-serif text-3xl text-ink">{dict.auth.registerTitle}</h1>
          <p className="mt-2 text-sm text-ink-soft">{dict.auth.registerSubtitle}</p>
          <div className="mt-7">
            <RegisterForm
              locale={locale}
              dict={dict}
              defaultRole={role === 'artisan' ? 'ARTISAN' : 'CUSTOMER'}
            />
          </div>
        </div>
        <ProductGalleryLite locale={locale} dict={dict} />
      </div>
    </div>
  );
}
