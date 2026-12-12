import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { TranslationStrings } from '../i18n/translations';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function OfflineBanner({ t }: { t: TranslationStrings }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="bg-[#F3F4F6] text-[#111827] px-4 py-2.5 text-[18px] font-bold flex items-center justify-center gap-2 border-b border-[#D1D5DB]">
      <WifiOff className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span>{t.offlineBanner}</span>
    </div>
  );
}
