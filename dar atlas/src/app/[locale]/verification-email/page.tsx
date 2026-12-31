import Link from 'next/link';
import { MailCheck, MailWarning } from 'lucide-react';
import { getDictionary } from '@/lib/i18n';
import { VerifyEmailForm } from '@/components/verify-email-form';
import { ProductGalleryLite } from '@/components/auth-aside';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.auth.verifyTitle };
}

export default async function VerifyEmailPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string; email?: string }>;
}) {
  const { locale } = await params;
  const { status, email } = await searchParams;
  const dict = getDictionary(locale);
  const ok = status === 'ok';
  const invalid = status === 'invalid';

  return (
    <div className="container-page py-10 sm:py-16">
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-lift lg:grid-cols-[1fr_0.9fr]">
        <div className="p-7 sm:p-10">
          <span
            className={`flex h-11 w-11 items-center justify-center rounded-full ${
              invalid ? 'bg-red-50 text-red-600' : 'bg-olive-100 text-olive-600'
            }`}
          >
            {invalid ? <MailWarning size={21} /> : <MailCheck size={21} />}
          </span>
          <h1 className="mt-4 font-serif text-3xl text-ink">{dict.auth.verifyTitle}</h1>

          {ok ? (
            <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
              {dict.auth.verifyOk}
            </p>
          ) : null}
          {invalid ? (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {dict.auth.verifyInvalid}
            </p>
          ) : null}
          {!ok && !invalid ? (
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">{dict.auth.verifyNote}</p>
          ) : null}

          <div className="mt-6">
            <VerifyEmailForm locale={locale} dict={dict} defaultEmail={email ?? ''} />
          </div>

          <p className="mt-5 text-xs text-ink-soft">
            <Link href={`/${locale}/connexion`} className="font-semibold text-clay-600 hover:underline">
              {dict.auth.backToLogin}
            </Link>
          </p>
        </div>
        <ProductGalleryLite locale={locale} dict={dict} />
      </div>
    </div>
  );
}
