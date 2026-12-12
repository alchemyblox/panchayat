import { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { TranslationStrings } from '../i18n/translations';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function PWAInstallButton({ t }: { t: TranslationStrings }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="w-full min-h-[56px] flex items-center justify-center gap-3 border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] font-bold px-4 py-3 text-[18px]"
      >
        <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>{t.installAppBtn}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full min-h-[56px] flex items-center justify-center gap-3 border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] font-bold px-4 py-3 text-[18px]"
        >
          <Smartphone className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.installIOSBtn}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm bg-white border border-[#D1D5DB] rounded-[6px] p-6">
              <h2 className="text-[24px] font-bold text-[#111827]">{t.installIOSTitle}</h2>
              <p className="mt-4 text-[18px] font-normal text-[#111827]">{t.installIOSStep1}</p>
              <p className="mt-2 text-[18px] font-normal text-[#111827]">{t.installIOSStep2}</p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[56px] flex items-center justify-center gap-2 bg-[#1E3A5F] text-white rounded-[6px] font-bold px-4 py-3 text-[18px]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
                <span>{t.closeBtn}</span>
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
