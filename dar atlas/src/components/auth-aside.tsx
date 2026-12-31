import type { Dictionary } from '@/lib/i18n/dictionaries';

export function ProductGalleryLite({ locale, dict }: { locale: string; dict: Dictionary }) {
  const images = [
    '/images/products/tapis-berbere.svg',
    '/images/products/bijoux-amber.svg',
    '/images/products/lanterne-marrakech.svg'
  ];

  return (
    <div className="relative hidden overflow-hidden bg-ink p-8 lg:block">
      <div className="absolute inset-0 zellige-light" aria-hidden="true" />
      <div className="relative flex h-full flex-col justify-between">
        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-gold-400">{dict.home.eyebrow}</p>

        <div className="grid grid-cols-2 gap-3">
          <div className="overflow-hidden rounded-2xl border border-sand-50/10">
            <img src={images[0]} alt="" className="w-full" />
          </div>
          <div className="mt-8 overflow-hidden rounded-2xl border border-sand-50/10">
            <img src={images[1]} alt="" className="w-full" />
          </div>
          <div className="col-span-2 overflow-hidden rounded-2xl border border-sand-50/10 opacity-80">
            <img src={images[2]} alt="" className="w-full" />
          </div>
        </div>

        <p className="font-serif text-2xl leading-snug text-sand-100">
          {dict.footer.headline}
          <span className="mt-3 block text-sm not-italic text-sand-200/70">{dict.footer.about}</span>
        </p>
      </div>
    </div>
  );
}
