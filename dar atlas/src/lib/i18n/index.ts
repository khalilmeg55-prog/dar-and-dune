import { notFound } from 'next/navigation';
import { isLocale, type Locale } from './config';
import { dicts } from './dictionaries';

export function getDictionary(locale: string) {
  if (!isLocale(locale)) notFound();
  return dicts[locale as Locale];
}

export type Dictionary = ReturnType<typeof getDictionary>;
