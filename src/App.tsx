import { useEffect, useState } from 'react';
import { CitizenHome } from './components/CitizenHome';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineBanner } from './components/OfflineBanner';
import { OfficialDashboard } from './components/OfficialDashboard';
import { OfficialLogin } from './components/OfficialLogin';
import { OnboardingScreen } from './components/OnboardingScreen';
import { SAMPLE_PANCHAYATS } from './data/samplePanchayats';
import { TRANSLATIONS } from './i18n/translations';
import {
  getExistingOfficialSession,
  getPanchayats,
  getSavedDemoOfficial,
  initializeCitizenSession,
} from './services/dataService';
import { LanguageCode, OfficialAccount, Panchayat } from './types';

const STORAGE_LANG_KEY = 'pi_selected_language';
const STORAGE_PANCHAYAT_KEY = 'pi_selected_panchayat_id';

export default function App() {
  const [language, setLanguage] = useState<LanguageCode | null>(() => {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    return saved === 'en' || saved === 'kn' || saved === 'hi' ? saved : null;
  });

  const [panchayats, setPanchayats] = useState<Panchayat[]>(SAMPLE_PANCHAYATS);
  const [selectedPanchayatId, setSelectedPanchayatId] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_PANCHAYAT_KEY)
  );
  const [uid, setUid] = useState<string | null>(null);
  const [official, setOfficial] = useState<OfficialAccount | null>(() =>
    getSavedDemoOfficial()
  );
  const [viewMode, setViewMode] = useState<'citizen' | 'official_login' | 'official_dashboard'>(
    () => (getSavedDemoOfficial() ? 'official_dashboard' : 'citizen')
  );
  const [initializing, setInitializing] = useState(true);

  const activeLang: LanguageCode = language || 'en';
  const t = TRANSLATIONS[activeLang];

  useEffect(() => {
    let active = true;
    async function boot() {
      try {
        if (!localStorage.getItem('pi_v2_issues_cleared')) {
          localStorage.removeItem('pi_local_issues');
          localStorage.removeItem('pi_local_supporters');
          localStorage.removeItem('pi_local_notifications');
          localStorage.setItem('pi_v2_issues_cleared', 'true');
        }

        const existingOfficial = await getExistingOfficialSession();
        if (!active) return;

        if (existingOfficial) {
          setOfficial(existingOfficial);
          setViewMode('official_dashboard');
          setUid(existingOfficial.uid);
        } else {
          const session = await initializeCitizenSession();
          if (!active) return;
          setUid(session.uid);
        }

        const list = await getPanchayats();
        if (!active) return;
        if (list.length > 0) {
          setPanchayats(list);
        }
      } finally {
        if (active) setInitializing(false);
      }
    }
    boot();
    return () => {
      active = false;
    };
  }, []);

  const selectedPanchayat =
    panchayats.find((p) => p.id === selectedPanchayatId) || null;

  const handleSelectLanguage = (lang: LanguageCode) => {
    setLanguage(lang);
    localStorage.setItem(STORAGE_LANG_KEY, lang);
  };

  const handleConfirmPanchayat = (p: Panchayat) => {
    setSelectedPanchayatId(p.id);
    localStorage.setItem(STORAGE_PANCHAYAT_KEY, p.id);
  };

  const handleChangePanchayat = () => {
    setSelectedPanchayatId(null);
    localStorage.removeItem(STORAGE_PANCHAYAT_KEY);
  };

  const handleChangeLanguage = () => {
    setLanguage(null);
    setSelectedPanchayatId(null);
    localStorage.removeItem(STORAGE_LANG_KEY);
    localStorage.removeItem(STORAGE_PANCHAYAT_KEY);
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-white text-[#111827] flex items-center justify-center p-6">
        <p className="text-[24px] font-bold text-[#111827]">
          {t.appTitle}
        </p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <OfflineBanner t={t} />

      {viewMode === 'official_login' && (
        <OfficialLogin
          panchayats={panchayats}
          t={t}
          onLoginSuccess={(acc) => {
            setOfficial(acc);
            setViewMode('official_dashboard');
          }}
          onBackToCitizen={() => setViewMode('citizen')}
        />
      )}

      {viewMode === 'official_dashboard' && official && (
        <OfficialDashboard
          official={official}
          panchayat={
            panchayats.find((p) => p.id === official.panchayatId) ||
            SAMPLE_PANCHAYATS.find((p) => p.id === official.panchayatId)
          }
          panchayats={panchayats}
          t={t}
          onPanchayatsUpdated={async () => {
            const list = await getPanchayats();
            if (list.length > 0) {
              setPanchayats(list);
            }
          }}
          onSignedOut={() => {
            setOfficial(null);
            setUid(null);
            setViewMode('citizen');
            initializeCitizenSession()
              .then((s) => setUid(s.uid))
              .catch(() => undefined);
          }}
        />
      )}

      {viewMode === 'citizen' && (!language || !selectedPanchayat) && (
        <OnboardingScreen
          language={language}
          panchayats={panchayats}
          t={t}
          onSelectLanguage={handleSelectLanguage}
          onConfirmPanchayat={handleConfirmPanchayat}
          onGoToOfficialLogin={() => setViewMode('official_login')}
        />
      )}

      {viewMode === 'citizen' && language && selectedPanchayat && uid && (
        <CitizenHome
          key={selectedPanchayat.id}
          panchayat={selectedPanchayat}
          language={language}
          uid={uid}
          t={t}
          onChangePanchayat={handleChangePanchayat}
          onChangeLanguage={handleChangeLanguage}
        />
      )}
    </ErrorBoundary>
  );
}
