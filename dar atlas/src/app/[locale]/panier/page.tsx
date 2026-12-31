import { getDictionary } from '@/lib/i18n';
import { CartView } from '@/components/cart-view';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.cart.title };
}

export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);

  return (
    <div className="container-page py-10 sm:py-14">
      <header className="mb-8">
        <p className="eyebrow">Dar &amp; Dune</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">{dict.cart.title}</h1>
      </header>
      <CartView locale={locale} dict={dict} />
    </div>
  );
}
