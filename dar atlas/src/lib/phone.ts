const dialCodes: Record<string, string> = {
  AE: '971',
  AT: '43',
  AU: '61',
  BE: '32',
  BH: '973',
  BR: '55',
  CA: '1',
  CH: '41',
  CI: '225',
  CN: '86',
  DE: '49',
  DK: '45',
  DZ: '213',
  EG: '20',
  ES: '34',
  FI: '358',
  FR: '33',
  GB: '44',
  GR: '30',
  IE: '353',
  IN: '91',
  IT: '39',
  JO: '962',
  JP: '81',
  KR: '82',
  KW: '965',
  LB: '961',
  LU: '352',
  MA: '212',
  MX: '52',
  NL: '31',
  NO: '47',
  NZ: '64',
  OM: '968',
  PL: '48',
  PT: '351',
  QA: '974',
  SA: '966',
  SE: '46',
  SG: '65',
  SN: '221',
  TN: '216',
  TR: '90',
  US: '1',
  ZA: '27'
};

export function toE164(phone: string, country: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.startsWith('00')) return `+${cleaned.slice(2)}`;

  const dial = dialCodes[country.toUpperCase()];
  if (!dial) return cleaned;

  if (cleaned.startsWith(dial) && cleaned.length >= dial.length + 8) {
    return `+${cleaned}`;
  }

  return `+${dial}${cleaned.replace(/^0+/, '')}`;
}
