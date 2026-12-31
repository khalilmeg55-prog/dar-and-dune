import { getDictionary } from '@/lib/i18n';
import { getCurrentUser } from '@/lib/auth';
import { demoPaymentsAllowed, selectedPaymentProvider } from '@/lib/payments';
import { CheckoutForm } from '@/components/checkout-form';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.checkout.title };
}

export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  const user = await getCurrentUser();
  const paymentProvider = selectedPaymentProvider();

  return (
    <div className="container-page py-10 sm:py-14">
      <header className="mb-8">
        <p className="eyebrow">Dar &amp; Dune</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">{dict.checkout.title}</h1>
        <p className="mt-2 text-sm text-ink-soft">{dict.checkout.subtitle}</p>
      </header>

      <CheckoutForm
        locale={locale}
        dict={dict}
        paymentProvider={paymentProvider}
        paymentsUnavailable={paymentProvider === 'DEMO' && !demoPaymentsAllowed()}
        defaults={{ email: user?.email ?? '', name: user?.name ?? '' }}
      />
    </div>
  );
}
