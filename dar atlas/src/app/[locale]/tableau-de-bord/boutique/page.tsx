import { requireUser } from '@/lib/auth';
import { getDictionary } from '@/lib/i18n';
import { StoreForm, PasswordForm } from '@/components/store-forms';

export const dynamic = 'force-dynamic';

export default async function DashboardStorePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  const user = await requireUser(locale, ['ARTISAN']);

  return (
    <div className="space-y-5">
      <StoreForm
        locale={locale}
        dict={dict}
        defaults={{
          storeName: user.storeName ?? '',
          storeDescription: user.storeDescription ?? '',
          city: user.city ?? '',
          phone: user.phone ?? ''
        }}
      />
      <PasswordForm locale={locale} dict={dict} />
    </div>
  );
}
