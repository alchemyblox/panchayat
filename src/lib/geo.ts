import { Panchayat } from '../types';

export interface PanchayatCandidate {
  panchayat: Panchayat;
  distanceKm: number;
}

export interface DetectedCoordinates {
  lat: number;
  lng: number;
  accuracy?: number;
}

export type LocationResolution =
  | {
      status: 'clear';
      panchayat: Panchayat;
      distanceKm: number;
      detectedArea?: string;
      lat: number;
      lng: number;
      accuracy?: number;
    }
  | {
      status: 'ambiguous';
      candidates: PanchayatCandidate[];
      detectedArea?: string;
      lat: number;
      lng: number;
      accuracy?: number;
    }
  | {
      status: 'none';
      detectedArea?: string;
      lat: number;
      lng: number;
      accuracy?: number;
    };

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function findNearestPanchayatWithinRadius(
  lat: number,
  lng: number,
  panchayats: Panchayat[]
): Panchayat | null {
  let nearest: Panchayat | null = null;
  let minDistance = Infinity;

  for (const p of panchayats) {
    const dist = haversineDistanceMeters(lat, lng, p.centerLat, p.centerLng);
    if (dist <= p.radiusMeters && dist < minDistance) {
      minDistance = dist;
      nearest = p;
    }
  }

  return nearest;
}

const PLACE_ALIASES: Array<[RegExp, string]> = [
  [/\bbangalore\b/g, 'bengaluru'],
  [/\bmysore\b/g, 'mysuru'],
  [/\bmangalore\b/g, 'mangaluru'],
  [/\bbelgaum\b/g, 'belagavi'],
  [/\bbellary\b/g, 'ballari'],
  [/\bgulbarga\b/g, 'kalaburagi'],
  [/\bbijapur\b/g, 'vijayapura'],
  [/\bshimoga\b/g, 'shivamogga'],
  [/\btumkur\b/g, 'tumakuru'],
  [/\bchick?magalur\b/g, 'chikkamagaluru'],
  [/\bchikballapur\b/g, 'chikkaballapura'],
  [/\bchamarajanagar\b/g, 'chamarajanagara'],
  [/\bramanagar\b/g, 'ramanagara'],
];

function normalizePlaceName(value: string): string {
  let s = value
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/\b(gram|grama|panchayat|gp|taluk|taluka|hobli|district|subdistrict)\b/g, ' ');
  for (const [pattern, replacement] of PLACE_ALIASES) {
    s = s.replace(pattern, replacement);
  }
  return s.replace(/[^a-z0-9]/g, '');
}

interface ReverseGeoResult {
  placeNames: string[];
  talukHints: string[];
  districtHints: string[];
  detectedArea?: string;
}

async function reverseGeocodeArea(lat: number, lng: number): Promise<ReverseGeoResult | null> {
  if (typeof fetch === 'undefined') return null;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&format=jsonv2&addressdetails=1`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      address?: Record<string, string>;
    };
    const addr = data.address || {};
    const placeNames = [
      addr.village,
      addr.hamlet,
      addr.town,
      addr.suburb,
      addr.neighbourhood,
      addr.locality,
      addr.quarter,
    ].filter((v): v is string => Boolean(v && v.trim()));

    const talukHints = [addr.county, addr.subdistrict, addr.city_district].filter(
      (v): v is string => Boolean(v && v.trim())
    );

    const districtHints = [addr.state_district, addr.county, addr.city].filter(
      (v): v is string => Boolean(v && v.trim())
    );

    const areaParts = [
      placeNames[0],
      talukHints[0],
      districtHints.find((d) => d !== talukHints[0]),
    ].filter(Boolean);
    const detectedArea = areaParts.join(', ') || undefined;

    return { placeNames, talukHints, districtHints, detectedArea };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function roundKm(meters: number): number {
  return Math.max(0.1, Math.round((meters / 1000) * 10) / 10);
}

function computeTalukMedians(
  panchayats: Panchayat[]
): Map<string, { lat: number; lng: number }> {
  const byTaluk = new Map<string, { lats: number[]; lngs: number[] }>();
  for (const p of panchayats) {
    if (p.isExactCoord === false) continue;
    const key = `${p.district}|${p.taluk}`;
    let entry = byTaluk.get(key);
    if (!entry) {
      entry = { lats: [], lngs: [] };
      byTaluk.set(key, entry);
    }
    entry.lats.push(p.centerLat);
    entry.lngs.push(p.centerLng);
  }

  const medians = new Map<string, { lat: number; lng: number }>();
  for (const [key, { lats, lngs }] of byTaluk.entries()) {
    if (lats.length < 3) continue;
    lats.sort((a, b) => a - b);
    lngs.sort((a, b) => a - b);
    medians.set(key, {
      lat: lats[Math.floor(lats.length / 2)],
      lng: lngs[Math.floor(lngs.length / 2)],
    });
  }
  return medians;
}

export async function resolvePanchayatFromLocation(
  lat: number,
  lng: number,
  panchayats: Panchayat[],
  accuracyMeters?: number
): Promise<LocationResolution> {
  if (panchayats.length === 0) {
    return { status: 'none', lat, lng, accuracy: accuracyMeters };
  }

  const reversePromise = reverseGeocodeArea(lat, lng);
  const talukMedians = computeTalukMedians(panchayats);

  const scoredAll = panchayats
    .map((p) => {
      const distMeters = haversineDistanceMeters(lat, lng, p.centerLat, p.centerLng);
      const median = talukMedians.get(`${p.district}|${p.taluk}`);
      const distFromTalukMedianKm = median
        ? haversineDistanceMeters(p.centerLat, p.centerLng, median.lat, median.lng) / 1000
        : 0;
      const isReliableCoord =
        p.isExactCoord !== false && distFromTalukMedianKm <= 28;
      return {
        panchayat: p,
        distMeters,
        isReliableCoord,
      };
    })
    .sort((a, b) => a.distMeters - b.distMeters);

  const reliableList = scoredAll.filter((s) => s.isReliableCoord);
  const primaryList = reliableList.length > 0 ? reliableList : scoredAll;
  const best = primaryList[0];

  const reverse = await reversePromise;
  const detectedArea = reverse?.detectedArea;

  if (!best || best.distMeters > 120000) {
    return { status: 'none', detectedArea, lat, lng, accuracy: accuracyMeters };
  }

  const normalizedDistrictHints = (reverse?.districtHints || [])
    .map(normalizePlaceName)
    .filter((s) => s.length >= 3);
  const normalizedTalukHints = (reverse?.talukHints || [])
    .map(normalizePlaceName)
    .filter((s) => s.length >= 3);
  const normalizedPlaces = (reverse?.placeNames || [])
    .map(normalizePlaceName)
    .filter((s) => s.length >= 3);

  const matchesDistrict = (p: Panchayat) => {
    if (normalizedDistrictHints.length === 0) return false;
    const pDist = normalizePlaceName(p.district);
    return normalizedDistrictHints.some(
      (dh) => pDist === dh || (dh.length >= 5 && (pDist.includes(dh) || dh.includes(pDist)))
    );
  };

  const matchesTaluk = (p: Panchayat) => {
    if (normalizedTalukHints.length === 0) return false;
    const pTaluk = normalizePlaceName(p.taluk);
    return normalizedTalukHints.some(
      (th) => pTaluk === th || (th.length >= 5 && (pTaluk.includes(th) || th.includes(pTaluk)))
    );
  };

  const allowClearMatch = accuracyMeters == null || accuracyMeters <= 800;

  // 1. Check reverse-geocoded place name match within 15 km
  if (normalizedPlaces.length > 0) {
    const nameMatches = scoredAll.filter((s) => {
      if (s.distMeters > 15000) return false;
      if (!s.isReliableCoord && s.panchayat.isExactCoord !== false) return false;
      const gpNorm = normalizePlaceName(s.panchayat.name);
      return normalizedPlaces.some(
        (pn) => gpNorm === pn || (pn.length >= 5 && gpNorm.includes(pn))
      );
    });

    if (nameMatches.length === 1 && allowClearMatch) {
      return {
        status: 'clear',
        panchayat: nameMatches[0].panchayat,
        distanceKm: roundKm(nameMatches[0].distMeters),
        detectedArea,
        lat,
        lng,
        accuracy: accuracyMeters,
      };
    }

    if (nameMatches.length >= 1) {
      const seen = new Set(nameMatches.map((m) => m.panchayat.id));
      const candidates: PanchayatCandidate[] = nameMatches.slice(0, 4).map((m) => ({
        panchayat: m.panchayat,
        distanceKm: roundKm(m.distMeters),
      }));
      for (const s of primaryList) {
        if (candidates.length >= 8) break;
        if (!seen.has(s.panchayat.id) && s.distMeters <= 30000) {
          seen.add(s.panchayat.id);
          candidates.push({
            panchayat: s.panchayat,
            distanceKm: roundKm(s.distMeters),
          });
        }
      }
      return {
        status: 'ambiguous',
        candidates,
        detectedArea,
        lat,
        lng,
        accuracy: accuracyMeters,
      };
    }
  }

  // 2. Clear single match when GPS accuracy is high, very close to GP center, and well separated
  const d0 = primaryList[0].distMeters;
  const d1 = primaryList[1]?.distMeters ?? Infinity;
  const districtConflict =
    normalizedDistrictHints.length > 0 &&
    !matchesDistrict(primaryList[0].panchayat) &&
    primaryList.some((s) => s.distMeters <= 20000 && matchesDistrict(s.panchayat));

  if (allowClearMatch && !districtConflict && d0 <= 1500 && d1 - d0 >= 1200) {
    return {
      status: 'clear',
      panchayat: primaryList[0].panchayat,
      distanceKm: roundKm(d0),
      detectedArea,
      lat,
      lng,
      accuracy: accuracyMeters,
    };
  }

  // 3. Unclear: build accurate nearby candidates (area-aware + exact distances)
  const areaBoosted = [...primaryList].sort((a, b) => {
    const aArea = (matchesTaluk(a.panchayat) ? 2 : 0) + (matchesDistrict(a.panchayat) ? 1 : 0);
    const bArea = (matchesTaluk(b.panchayat) ? 2 : 0) + (matchesDistrict(b.panchayat) ? 1 : 0);
    // Keep true distance primary, but give same-taluk / same-district GPs priority over slightly closer out-of-district ones
    const effectiveA = a.distMeters - aArea * 2500;
    const effectiveB = b.distMeters - bArea * 2500;
    return effectiveA - effectiveB;
  });

  const withinRange = areaBoosted.filter((s) => s.distMeters <= 35000).slice(0, 6);
  const topReliable = withinRange.length >= 3 ? withinRange : areaBoosted.slice(0, 6);

  const seenIds = new Set(topReliable.map((c) => c.panchayat.id));
  const candidates: PanchayatCandidate[] = topReliable.map((c) => ({
    panchayat: c.panchayat,
    distanceKm: roundKm(c.distMeters),
  }));

  // Include closest taluk-matched or centroid GPs if space remains (up to 8 total)
  const targetTaluk = topReliable[0]?.panchayat.taluk;
  const targetDistrict = topReliable[0]?.panchayat.district;
  for (const s of scoredAll) {
    if (candidates.length >= 8) break;
    if (seenIds.has(s.panchayat.id)) continue;
    const inDetectedArea = matchesTaluk(s.panchayat);
    const inNearestTaluk =
      s.panchayat.taluk === targetTaluk && s.panchayat.district === targetDistrict;
    if ((inDetectedArea || inNearestTaluk) && s.distMeters <= 40000) {
      seenIds.add(s.panchayat.id);
      candidates.push({
        panchayat: s.panchayat,
        distanceKm: roundKm(s.distMeters),
      });
    }
  }

  // Sort final displayed list cleanly by actual distance ascending
  candidates.sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    status: 'ambiguous',
    candidates,
    detectedArea,
    lat,
    lng,
    accuracy: accuracyMeters,
  };
}

export function getCurrentLocation(): Promise<DetectedCoordinates | null> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(null);
      return;
    }

    let settled = false;
    let bestFix: DetectedCoordinates | null = null;
    let watchId: number | null = null;
    let settleTimer: number | null = null;
    let hardTimer: number | null = null;

    const cleanup = () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
      }
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }
      if (hardTimer !== null) {
        window.clearTimeout(hardTimer);
        hardTimer = null;
      }
    };

    const finish = (result: DetectedCoordinates | null) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const tryFallbackCoarse = () => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          finish({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          });
        },
        () => {
          finish(bestFix);
        },
        {
          enableHighAccuracy: false,
          timeout: 5000,
          maximumAge: 0,
        }
      );
    };

    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const current: DetectedCoordinates = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        if (
          !bestFix ||
          (current.accuracy ?? Infinity) < (bestFix.accuracy ?? Infinity)
        ) {
          bestFix = current;
        }

        // Sharp GPS fix (like Google Maps blue dot): resolve immediately
        if ((current.accuracy ?? Infinity) <= 80) {
          finish(bestFix);
          return;
        }

        // Otherwise wait briefly (up to 3.5s from first fix) for GPS hardware to tighten accuracy
        if (settleTimer === null) {
          settleTimer = window.setTimeout(() => {
            finish(bestFix);
          }, 3500);
        }
      },
      (err) => {
        if (bestFix) {
          finish(bestFix);
          return;
        }
        if (err.code === err.PERMISSION_DENIED) {
          finish(null);
          return;
        }
        cleanup();
        tryFallbackCoarse();
      },
      {
        enableHighAccuracy: true,
        timeout: 9000,
        maximumAge: 0,
      }
    );

    hardTimer = window.setTimeout(() => {
      if (bestFix) {
        finish(bestFix);
      } else {
        cleanup();
        tryFallbackCoarse();
      }
    }, 9500);
  });
}
