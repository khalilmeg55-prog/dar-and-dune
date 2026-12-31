import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getDictionary } from '@/lib/i18n';
import { LoginForm } from '@/components/login-form';
import { ProductGalleryLite } from '@/components/auth-aside';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.auth.loginTitle };
}

export default async function LoginPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  const { next } = await searchParams;
  const dict = getDictionary(locale);
  const showDemo = process.env.NODE_ENV !== 'production';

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
          <h1 className="mt-5 font-serif text-3xl text-ink">{dict.auth.loginTitle}</h1>
          <p className="mt-2 text-sm text-ink-soft">{dict.auth.loginSubtitle}</p>
          <div className="mt-7">
            <LoginForm locale={locale} dict={dict} next={next ?? ''} showDemo={showDemo} />
          </div>
        </div>
        <ProductGalleryLite locale={locale} dict={dict} />
      </div>
    </div>
  );
}
