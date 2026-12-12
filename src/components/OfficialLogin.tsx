import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, LogIn } from 'lucide-react';
import { SAMPLE_PANCHAYATS } from '../data/samplePanchayats';
import { TranslationStrings } from '../i18n/translations';
import {
  sendOwnerVerificationEmail,
  signInOfficialWithEmail,
  startLocalDemoOfficialSession,
} from '../services/dataService';
import { OfficialAccount, Panchayat } from '../types';

interface OfficialLoginProps {
  panchayats: Panchayat[];
  t: TranslationStrings;
  onLoginSuccess: (official: OfficialAccount) => void;
  onBackToCitizen: () => void;
}

export function OfficialLogin({
  panchayats,
  t,
  onLoginSuccess,
  onBackToCitizen,
}: OfficialLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [canVerifyEmail, setCanVerifyEmail] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const [showDemoFallback, setShowDemoFallback] = useState(false);
  const [demoSearch, setDemoSearch] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;

    setSubmitting(true);
    setErrorMsg(null);
    setCanVerifyEmail(false);
    setVerifyFeedback(null);
    try {
      const result = await signInOfficialWithEmail(email, password);
      if (result.status === 'ok') {
        onLoginSuccess(result.official);
      } else if (result.status === 'not_linked') {
        const isOwnerEmail = email.trim().toLowerCase() === 'sasivadan91@gmail.com';
        setCanVerifyEmail(isOwnerEmail);
        setErrorMsg(
          isOwnerEmail
            ? `Password accepted. Verify email below or add document "${result.uid}" in Firestore collection "officials" with role "admin".`
            : `Account not assigned to a panchayat. Contact administrator to link UID "${result.uid}".`
        );
      } else if (result.status === 'auth_disabled') {
        setErrorMsg(t.firebaseAuthDisabledHelp);
        setShowDemoFallback(true);
      } else if (
        result.message === 'auth/invalid-credential' ||
        result.message === 'auth/wrong-password' ||
        result.message === 'auth/user-not-found'
      ) {
        setErrorMsg(
          'Incorrect email or password. Clear autofill and re-enter credentials.'
        );
      } else if (result.message === 'auth/too-many-requests') {
        setErrorMsg('Too many failed sign-in attempts. Try again later.');
      } else {
        setErrorMsg(`${t.loginErrorGeneric} (${result.message})`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoOfficial = (panchayat: Panchayat) => {
    const demoOfficial = startLocalDemoOfficialSession(panchayat);
    onLoginSuccess(demoOfficial);
  };

  return (
    <div className="min-h-screen bg-white text-[#111827] flex flex-col">
      <header className="bg-[#1E3A5F] text-white">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToCitizen}
            className="min-h-[56px] inline-flex items-center gap-2 text-[18px] font-bold text-white"
          >
            <ArrowLeft className="w-6 h-6" aria-hidden="true" />
            <span>{t.backToCitizenLink}</span>
          </button>
          <h1 className="text-[24px] font-bold text-white truncate">
            {t.officialLoginTitle}
          </h1>
        </div>
      </header>

      <main className="flex-1 max-w-md w-full mx-auto px-4 py-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="official-email"
              className="block text-[18px] font-bold text-[#111827] mb-2"
            >
              {t.emailLabel}
            </label>
            <input
              id="official-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-4 py-3 text-[18px] font-normal bg-white text-[#111827]"
            />
          </div>

          <div>
            <label
              htmlFor="official-password"
              className="block text-[18px] font-bold text-[#111827] mb-2"
            >
              {t.passwordLabel}
            </label>
            <div className="flex gap-2">
              <input
                id="official-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="flex-1 min-w-0 min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-4 py-3 text-[18px] font-normal bg-white text-[#111827]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="min-h-[56px] px-4 border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] text-[18px] font-bold inline-flex items-center gap-2 shrink-0"
              >
                {showPassword ? (
                  <>
                    <EyeOff className="w-5 h-5" aria-hidden="true" />
                    <span>{t.hidePasswordBtn}</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-5 h-5" aria-hidden="true" />
                    <span>{t.showPasswordBtn}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-4 border border-[#B91C1C] rounded-[6px] bg-[#F3F4F6] text-[18px] text-[#B91C1C] font-bold space-y-3">
              <p>{errorMsg}</p>
              {canVerifyEmail && (
                <button
                  type="button"
                  disabled={sendingVerify}
                  onClick={async () => {
                    setSendingVerify(true);
                    const res = await sendOwnerVerificationEmail(email, password);
                    setVerifyFeedback(res.message);
                    setSendingVerify(false);
                  }}
                  className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-4 py-3 disabled:opacity-60"
                >
                  {sendingVerify ? 'Sending link' : 'Verify email'}
                </button>
              )}
              {verifyFeedback && (
                <p className="text-[18px] text-[#15803D] font-bold">{verifyFeedback}</p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-6 py-3 flex items-center justify-center gap-3 disabled:opacity-60"
          >
            <LogIn className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{submitting ? t.signingInBtn : t.signInBtn}</span>
          </button>
        </form>

        {!showDemoFallback && (
          <div className="mt-6 pt-5 border-t border-[#D1D5DB]">
            <button
              type="button"
              onClick={() => setShowDemoFallback(true)}
              className="w-full min-h-[56px] border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] text-[18px] font-bold px-4 py-3"
            >
              {t.enterDemoModeBtn}
            </button>
          </div>
        )}

        {showDemoFallback && (
          <div className="mt-6 border border-[#D1D5DB] rounded-[6px] p-4 bg-[#F3F4F6] space-y-3">
            <h2 className="text-[24px] font-bold text-[#111827]">
              {t.chooseDemoPanchayat}
            </h2>
            <div>
              <label
                htmlFor="demo-panchayat-search"
                className="block text-[18px] font-bold text-[#111827] mb-1"
              >
                {t.searchLabel}
              </label>
              <input
                id="demo-panchayat-search"
                type="search"
                value={demoSearch}
                onChange={(e) => setDemoSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
              />
            </div>
            {(demoSearch.trim()
              ? panchayats
                  .filter(
                    (p) =>
                      p.name.toLowerCase().includes(demoSearch.trim().toLowerCase()) ||
                      p.taluk.toLowerCase().includes(demoSearch.trim().toLowerCase()) ||
                      p.district.toLowerCase().includes(demoSearch.trim().toLowerCase())
                  )
                  .slice(0, 10)
              : SAMPLE_PANCHAYATS
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleDemoOfficial(p)}
                className="w-full min-h-[56px] border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] text-[18px] font-bold px-4 py-3 text-left"
              >
                {p.name} ({p.taluk})
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
