export type ZoneLike = {
  code: string;
  countries: string;
  feeCents: number;
  etaMin: number;
  etaMax: number;
};

export function findZoneForCountry<T extends ZoneLike>(zones: T[], countryCode: string): T {
  const direct = zones.find((zone) =>
    zone.countries
      .split(',')
      .map((c) => c.trim().toUpperCase())
      .includes(countryCode.toUpperCase())
  );
  return direct ?? zones.find((zone) => zone.code === 'WORLD') ?? zones[zones.length - 1];
}
