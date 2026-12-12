import { Panchayat } from '../types';

type CompactPanchayatRow = [
  id: string,
  name: string,
  district: string,
  taluk: string,
  lat: number,
  lng: number,
  exact: number,
];

let cachedPromise: Promise<Panchayat[]> | null = null;
let cachedList: Panchayat[] | null = null;

export async function loadKarnatakaPanchayats(): Promise<Panchayat[]> {
  if (cachedList) return cachedList;
  if (!cachedPromise) {
    cachedPromise = fetch('/data/karnataka-panchayats.json')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load Karnataka panchayats');
        return res.json() as Promise<CompactPanchayatRow[]>;
      })
      .then((rows) => {
        const parsed: Panchayat[] = rows.map(
          ([id, name, district, taluk, lat, lng, exact]) => ({
            id,
            name,
            district,
            taluk,
            centerLat: lat,
            centerLng: lng,
            radiusMeters: 5000,
            isSample: false,
            isExactCoord: exact === 1,
          })
        );
        cachedList = parsed;
        return parsed;
      })
      .catch((err) => {
        cachedPromise = null;
        throw err;
      });
  }
  return cachedPromise;
}

export function getCachedKarnatakaPanchayats(): Panchayat[] {
  return cachedList || [];
}
