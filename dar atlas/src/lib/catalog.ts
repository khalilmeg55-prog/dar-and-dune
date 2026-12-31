export const CITIES = [
  'Marrakech',
  'Fès',
  'Rabat',
  'Casablanca',
  'Tanger',
  'Essaouira',
  'Agadir',
  'Meknès',
  'Safi',
  'Ouarzazate',
  'Chefchaouen',
  'Salé'
];

type ProductText = {
  title: string;
  titleEn: string | null;
  titleAr: string | null;
  description: string;
  descriptionEn: string | null;
  descriptionAr: string | null;
};

export function localizedProduct(product: ProductText, locale: string) {
  if (locale === 'en') {
    return {
      title: product.titleEn?.trim() || product.title,
      description: product.descriptionEn?.trim() || product.description
    };
  }
  if (locale === 'ar') {
    return {
      title: product.titleAr?.trim() || product.title,
      description: product.descriptionAr?.trim() || product.description
    };
  }
  return { title: product.title, description: product.description };
}

type CategoryText = { nameFr: string; nameEn: string; nameAr: string };

export function localizedCategory(category: CategoryText, locale: string) {
  if (locale === 'en') return category.nameEn;
  if (locale === 'ar') return category.nameAr;
  return category.nameFr;
}

type ZoneText = { nameFr: string; nameEn: string; nameAr: string };

export function localizedZone(zone: ZoneText, locale: string) {
  if (locale === 'en') return zone.nameEn;
  if (locale === 'ar') return zone.nameAr;
  return zone.nameFr;
}
