import { useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, ExternalLink, MapPin, RefreshCw } from 'lucide-react';
import { TranslationStrings } from '../i18n/translations';
import {
  getCurrentLocation,
  PanchayatCandidate,
  resolvePanchayatFromLocation,
} from '../lib/geo';
import { LanguageCode, Panchayat } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface OnboardingScreenProps {
  language: LanguageCode | null;
  panchayats: Panchayat[];
  t: TranslationStrings;
  onSelectLanguage: (lang: LanguageCode) => void;
  onConfirmPanchayat: (panchayat: Panchayat) => void;
  onGoToOfficialLogin: () => void;
}

type OnboardingStep =
  | 'language'
  | 'location_prompt'
  | 'confirm_match'
  | 'ambiguous_match'
  | 'manual_district'
  | 'manual_taluk'
  | 'manual_panchayat';

export function OnboardingScreen({
  language,
  panchayats,
  t,
  onSelectLanguage,
  onConfirmPanchayat,
  onGoToOfficialLogin,
}: OnboardingScreenProps) {
  const [step, setStep] = useState<OnboardingStep>(language ? 'location_prompt' : 'language');
  const [isLocating, setIsLocating] = useState(false);
  const [matchedPanchayat, setMatchedPanchayat] = useState<Panchayat | null>(null);
  const [ambiguousCandidates, setAmbiguousCandidates] = useState<PanchayatCandidate[]>([]);
  const [detectedLocation, setDetectedLocation] = useState<{
    lat: number;
    lng: number;
    accuracy?: number;
    detectedArea?: string;
  } | null>(null);
  const [manualNotice, setManualNotice] = useState<string | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [selectedTaluk, setSelectedTaluk] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const districts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const all = Array.from(new Set(panchayats.map((p) => p.district))).sort();
    return q ? all.filter((d) => d.toLowerCase().includes(q)) : all;
  }, [panchayats, searchQuery]);

  const taluks = useMemo(() => {
    if (!selectedDistrict) return [];
    const q = searchQuery.trim().toLowerCase();
    const all = Array.from(
      new Set(
        panchayats
          .filter((p) => p.district === selectedDistrict)
          .map((p) => p.taluk)
      )
    ).sort();
    return q ? all.filter((tk) => tk.toLowerCase().includes(q)) : all;
  }, [panchayats, selectedDistrict, searchQuery]);

  const matchingPanchayats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = panchayats
      .filter((p) => p.district === selectedDistrict && p.taluk === selectedTaluk)
      .sort((a, b) => a.name.localeCompare(b.name));
    return q ? list.filter((p) => p.name.toLowerCase().includes(q)) : list;
  }, [panchayats, selectedDistrict, selectedTaluk, searchQuery]);

  const handleLanguagePick = (lang: LanguageCode) => {
    onSelectLanguage(lang);
    setManualNotice(null);
    setStep('location_prompt');
  };

  const openManualList = (notice: string | null) => {
    setManualNotice(notice);
    setSearchQuery('');
    setStep('manual_district');
  };

  const handleRequestLocation = async () => {
    setIsLocating(true);
    setManualNotice(null);
    const coords = await getCurrentLocation();

    if (!coords) {
      setIsLocating(false);
      openManualList(t.locationDeniedNotice);
      return;
    }

    const resolution = await resolvePanchayatFromLocation(
      coords.lat,
      coords.lng,
      panchayats,
      coords.accuracy
    );
    setIsLocating(false);
    setDetectedLocation({
      lat: resolution.lat,
      lng: resolution.lng,
      accuracy: resolution.accuracy,
      detectedArea: resolution.detectedArea,
    });

    if (resolution.status === 'clear') {
      setMatchedPanchayat(resolution.panchayat);
      setStep('confirm_match');
    } else if (resolution.status === 'ambiguous' && resolution.candidates.length > 0) {
      setAmbiguousCandidates(resolution.candidates);
      setStep('ambiguous_match');
    } else {
      openManualList(t.noMatchNotice);
    }
  };

  if (step === 'language') {
    return (
      <div className="min-h-screen bg-white text-[#111827] flex flex-col">
        <header className="bg-[#1E3A5F] text-white">
          <div className="max-w-xl mx-auto px-4 py-4">
            <h1 className="text-[24px] font-bold text-white leading-tight">
              {t.appTitle}
            </h1>
          </div>
        </header>

        <main className="flex-1 max-w-xl w-full mx-auto px-4 py-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[24px] font-bold text-[#111827]">
              {t.pickLanguageHeading}
            </h2>

            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => handleLanguagePick('en')}
                className="w-full min-h-[68px] bg-white text-[#111827] border border-[#D1D5DB] rounded-[6px] text-[22px] font-bold px-5 py-4 text-left flex items-center justify-between hover:bg-[#F3F4F6]"
              >
                <span>English</span>
                <ChevronRight className="w-6 h-6 shrink-0 text-[#1E3A5F]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => handleLanguagePick('kn')}
                className="w-full min-h-[68px] bg-white text-[#111827] border border-[#D1D5DB] rounded-[6px] text-[22px] font-bold px-5 py-4 text-left flex items-center justify-between hover:bg-[#F3F4F6]"
              >
                <span>ಕನ್ನಡ</span>
                <ChevronRight className="w-6 h-6 shrink-0 text-[#1E3A5F]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => handleLanguagePick('hi')}
                className="w-full min-h-[68px] bg-white text-[#111827] border border-[#D1D5DB] rounded-[6px] text-[22px] font-bold px-5 py-4 text-left flex items-center justify-between hover:bg-[#F3F4F6]"
              >
                <span>हिन्दी</span>
                <ChevronRight className="w-6 h-6 shrink-0 text-[#1E3A5F]" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5">
              <PWAInstallButton t={t} />
            </div>
          </div>

          <div className="pt-6 pb-2 text-center border-t border-[#D1D5DB] mt-8">
            <button
              type="button"
              onClick={onGoToOfficialLogin}
              className="min-h-[56px] px-4 py-2 text-[18px] text-[#1E3A5F] underline font-normal"
            >
              {t.officialLoginLink}
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (step === 'location_prompt') {
    return (
      <div className="min-h-screen bg-white text-[#111827] flex flex-col">
        <header className="bg-[#1E3A5F] text-white">
          <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep('language')}
              className="min-h-[56px] inline-flex items-center gap-2 text-[18px] font-bold text-white pr-2"
            >
              <ArrowLeft className="w-6 h-6" aria-hidden="true" />
              <span>{t.backBtn}</span>
            </button>
            <h1 className="text-[24px] font-bold text-white truncate">
              {t.appTitle}
            </h1>
          </div>
        </header>

        <main className="flex-1 max-w-xl w-full mx-auto px-4 py-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[24px] font-bold text-[#111827]">
              {t.locationHeading}
            </h2>

            <div className="mt-6 flex flex-col gap-4">
              <button
                type="button"
                disabled={isLocating}
                onClick={handleRequestLocation}
                className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-5 py-3 flex items-center justify-center gap-3 disabled:opacity-70"
              >
                <MapPin className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>{isLocating ? t.findingLocation : t.allowLocationBtn}</span>
              </button>

              <button
                type="button"
                disabled={isLocating}
                onClick={() => openManualList(null)}
                className="w-full min-h-[56px] bg-white text-[#1E3A5F] border border-[#1E3A5F] rounded-[6px] text-[18px] font-bold px-5 py-3"
              >
                {t.chooseManuallyBtn}
              </button>
            </div>
          </div>

          <div className="pt-6 pb-2 text-center border-t border-[#D1D5DB] mt-8">
            <button
              type="button"
              onClick={onGoToOfficialLogin}
              className="min-h-[56px] px-4 py-2 text-[18px] text-[#1E3A5F] underline font-normal"
            >
              {t.officialLoginLink}
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (step === 'confirm_match' && matchedPanchayat) {
    return (
      <div className="min-h-screen bg-white text-[#111827] flex flex-col">
        <header className="bg-[#1E3A5F] text-white">
          <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep('location_prompt')}
              className="min-h-[56px] inline-flex items-center gap-2 text-[18px] font-bold text-white pr-2"
            >
              <ArrowLeft className="w-6 h-6" aria-hidden="true" />
              <span>{t.backBtn}</span>
            </button>
            <h1 className="text-[24px] font-bold text-white truncate">
              {t.appTitle}
            </h1>
          </div>
        </header>

        <main className="max-w-xl w-full mx-auto px-4 py-6">
          <h2 className="text-[24px] font-bold text-[#111827]">
            {t.confirmPanchayatHeading}
          </h2>

          {detectedLocation && (
            <div className="mt-4 border border-[#D1D5DB] rounded-[6px] px-4 py-3 bg-[#F3F4F6] flex flex-wrap items-center justify-between gap-2 text-[18px]">
              <div>
                <p className="font-bold text-[#111827]">
                  {detectedLocation.detectedArea || t.detectedLocationLabel}
                </p>
                <p className="font-normal text-[#374151] tabular-nums">
                  {detectedLocation.lat.toFixed(5)}, {detectedLocation.lng.toFixed(5)}
                  {detectedLocation.accuracy != null
                    ? ` · ${t.gpsAccuracyLabel.replace(
                        '{meters}',
                        String(Math.round(detectedLocation.accuracy))
                      )}`
                    : ''}
                </p>
              </div>
              <a
                href={`https://www.google.com/maps?q=${detectedLocation.lat},${detectedLocation.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[56px] inline-flex items-center gap-1.5 text-[#1E3A5F] font-bold underline underline-offset-4"
              >
                <span>{t.openInMaps}</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          )}

          <div className="mt-5 border border-[#D1D5DB] rounded-[6px] p-5 bg-[#F3F4F6]">
            <p className="text-[24px] font-bold text-[#111827] leading-snug">
              {matchedPanchayat.name}
            </p>
            <p className="mt-2 text-[18px] font-normal text-[#374151]">
              {matchedPanchayat.taluk}, {matchedPanchayat.district}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => onConfirmPanchayat(matchedPanchayat)}
              className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-5 py-3 flex items-center justify-center gap-3"
            >
              <Check className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span>{t.yesMyPanchayat}</span>
            </button>

            <button
              type="button"
              onClick={() => openManualList(null)}
              className="w-full min-h-[56px] bg-white text-[#1E3A5F] border border-[#1E3A5F] rounded-[6px] text-[18px] font-bold px-5 py-3"
            >
              {t.noChooseAnother}
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (step === 'ambiguous_match') {
    return (
      <div className="min-h-screen bg-white text-[#111827] flex flex-col pb-10">
        <header className="bg-[#1E3A5F] text-white">
          <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep('location_prompt')}
              className="min-h-[56px] inline-flex items-center gap-2 text-[18px] font-bold text-white pr-2"
            >
              <ArrowLeft className="w-6 h-6" aria-hidden="true" />
              <span>{t.backBtn}</span>
            </button>
            <h1 className="text-[24px] font-bold text-white truncate">
              {t.appTitle}
            </h1>
          </div>
        </header>

        <main className="max-w-xl w-full mx-auto px-4 py-6">
          <h2 className="text-[24px] font-bold text-[#111827]">
            {t.ambiguousHeading}
          </h2>

          {detectedLocation && (
            <div className="mt-4 border border-[#D1D5DB] rounded-[6px] px-4 py-3 bg-[#F3F4F6] flex flex-wrap items-center justify-between gap-2 text-[18px]">
              <div>
                <p className="font-bold text-[#111827]">
                  {detectedLocation.detectedArea || t.detectedLocationLabel}
                </p>
                <p className="font-normal text-[#374151] tabular-nums">
                  {detectedLocation.lat.toFixed(5)}, {detectedLocation.lng.toFixed(5)}
                  {detectedLocation.accuracy != null
                    ? ` · ${t.gpsAccuracyLabel.replace(
                        '{meters}',
                        String(Math.round(detectedLocation.accuracy))
                      )}`
                    : ''}
                </p>
              </div>
              <a
                href={`https://www.google.com/maps?q=${detectedLocation.lat},${detectedLocation.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[56px] inline-flex items-center gap-1.5 text-[#1E3A5F] font-bold underline underline-offset-4"
              >
                <span>{t.openInMaps}</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3">
            {ambiguousCandidates.map(({ panchayat: p, distanceKm }) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onConfirmPanchayat(p)}
                className="w-full min-h-[64px] border border-[#D1D5DB] rounded-[6px] bg-white text-[#111827] px-5 py-4 text-left flex items-center justify-between gap-3 hover:bg-[#F3F4F6]"
              >
                <div>
                  <p className="text-[20px] font-bold text-[#111827] leading-snug">
                    {p.name}
                  </p>
                  <p className="text-[18px] font-normal text-[#374151] mt-1 tabular-nums">
                    {p.taluk}, {p.district} · {t.distanceAwayKm.replace('{km}', String(distanceKm))}
                  </p>
                </div>
                <ChevronRight className="w-6 h-6 shrink-0 text-[#1E3A5F]" aria-hidden="true" />
              </button>
            ))}
          </div>

          <div className="mt-5 flex flex-col gap-3">
            <button
              type="button"
              disabled={isLocating}
              onClick={handleRequestLocation}
              className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-5 py-3 inline-flex items-center justify-center gap-2 disabled:opacity-70"
            >
              <RefreshCw className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{isLocating ? t.findingLocation : t.refreshLocationBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => openManualList(null)}
              className="w-full min-h-[56px] border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] text-[18px] font-bold px-5 py-3"
            >
              {t.noneOfTheseBtn}
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#111827] flex flex-col pb-10">
      <header className="bg-[#1E3A5F] text-white">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              if (step === 'manual_panchayat') {
                setStep('manual_taluk');
              } else if (step === 'manual_taluk') {
                setStep('manual_district');
              } else {
                setStep('location_prompt');
              }
            }}
            className="min-h-[56px] inline-flex items-center gap-2 text-[18px] font-bold text-white pr-2"
          >
            <ArrowLeft className="w-6 h-6" aria-hidden="true" />
            <span>{t.backBtn}</span>
          </button>
          <h1 className="text-[24px] font-bold text-white truncate">
            {t.appTitle}
          </h1>
        </div>
      </header>

      <main className="max-w-xl w-full mx-auto px-4 py-6">
        {manualNotice && (
          <div className="mb-4 p-4 border border-[#D1D5DB] rounded-[6px] bg-[#F3F4F6] text-[18px] font-normal text-[#111827]">
            {manualNotice}
          </div>
        )}

        {step === 'manual_district' && (
          <div>
            <h2 className="text-[24px] font-bold text-[#111827]">{t.selectDistrict}</h2>
            <div className="mt-4">
              <label
                htmlFor="onboarding-search-district"
                className="block text-[18px] font-bold text-[#111827] mb-2"
              >
                {t.searchLabel}
              </label>
              <input
                id="onboarding-search-district"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-4 py-3 text-[18px] bg-white text-[#111827]"
              />
            </div>
            <div className="mt-4 flex flex-col gap-3">
              {districts.map((district) => (
                <button
                  key={district}
                  type="button"
                  onClick={() => {
                    setSelectedDistrict(district);
                    setSelectedTaluk(null);
                    setSearchQuery('');
                    setStep('manual_taluk');
                  }}
                  className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] bg-white text-[#111827] text-[18px] font-bold px-5 py-3 text-left flex items-center justify-between hover:bg-[#F3F4F6]"
                >
                  <span>{district}</span>
                  <ChevronRight className="w-6 h-6 shrink-0 text-[#1E3A5F]" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'manual_taluk' && (
          <div>
            <h2 className="text-[24px] font-bold text-[#111827]">
              {selectedDistrict} — {t.selectTaluk}
            </h2>
            <div className="mt-4">
              <label
                htmlFor="onboarding-search-taluk"
                className="block text-[18px] font-bold text-[#111827] mb-2"
              >
                {t.searchLabel}
              </label>
              <input
                id="onboarding-search-taluk"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-4 py-3 text-[18px] bg-white text-[#111827]"
              />
            </div>
            <div className="mt-4 flex flex-col gap-3">
              {taluks.map((taluk) => (
                <button
                  key={taluk}
                  type="button"
                  onClick={() => {
                    setSelectedTaluk(taluk);
                    setSearchQuery('');
                    setStep('manual_panchayat');
                  }}
                  className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] bg-white text-[#111827] text-[18px] font-bold px-5 py-3 text-left flex items-center justify-between hover:bg-[#F3F4F6]"
                >
                  <span>{taluk}</span>
                  <ChevronRight className="w-6 h-6 shrink-0 text-[#1E3A5F]" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'manual_panchayat' && (
          <div>
            <h2 className="text-[24px] font-bold text-[#111827]">
              {selectedTaluk} — {t.selectPanchayat}
            </h2>
            <div className="mt-4">
              <label
                htmlFor="onboarding-search-panchayat"
                className="block text-[18px] font-bold text-[#111827] mb-2"
              >
                {t.searchLabel}
              </label>
              <input
                id="onboarding-search-panchayat"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-4 py-3 text-[18px] bg-white text-[#111827]"
              />
            </div>
            <div className="mt-4 flex flex-col gap-3">
              {matchingPanchayats.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onConfirmPanchayat(p)}
                  className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] bg-white text-[#111827] text-[18px] font-bold px-5 py-3 text-left flex items-center justify-between hover:bg-[#F3F4F6]"
                >
                  <span>{p.name}</span>
                  <ChevronRight className="w-6 h-6 shrink-0 text-[#1E3A5F]" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
