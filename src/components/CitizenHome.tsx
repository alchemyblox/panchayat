import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck,
  FileText,
  List,
  RefreshCw,
  ThumbsUp,
  Users,
} from 'lucide-react';
import { OVERDUE_CHECK_INTERVAL_MS } from '../config/spamConfig';
import { KARNATAKA_VOLUNTEER_SCHEMES } from '../data/karnatakaVolunteerSchemes';
import { TranslationStrings } from '../i18n/translations';
import { getCurrentLocation } from '../lib/geo';
import { compressPhotoFile } from '../lib/media';
import {
  computeDaysLeft,
  evaluateSpamLimits,
  findDuplicateNearbyIssue,
} from '../lib/spam';
import {
  getDeviceRecord,
  hasDeviceSupportedIssue,
  listIssuesForPanchayat,
  listMyIssues,
  registerDeviceForPanchayat,
  registerForVolunteerScheme,
  runOverdueAndDeadlineCheck,
  submitVolunteerSolution,
  supportExistingIssue,
} from '../services/dataService';
import {
  Issue,
  LanguageCode,
  Panchayat,
  SpamLimitStatus,
  VolunteerScheme,
} from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { ReportFlow } from './ReportFlow';
import { SmallMap } from './SmallMap';

interface CitizenHomeProps {
  panchayat: Panchayat;
  language: LanguageCode;
  uid: string;
  t: TranslationStrings;
  onChangePanchayat: () => void;
  onChangeLanguage: () => void;
}

type CitizenTab = 'all' | 'volunteer' | 'my';
type StatusFilter = 'all' | 'open' | 'under_review' | 'closed';
type VolunteerSubOption = 'solve_issues' | 'govt_schemes';

export function CitizenHome({
  panchayat,
  language,
  uid,
  t,
  onChangePanchayat,
  onChangeLanguage,
}: CitizenHomeProps) {
  const [activeTab, setActiveTab] = useState<CitizenTab>('all');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [volunteerSubTab, setVolunteerSubTab] = useState<VolunteerSubOption>('solve_issues');
  const [allIssues, setAllIssues] = useState<Issue[]>([]);
  const [myIssues, setMyIssues] = useState<Issue[]>([]);
  const [isBlocked, setIsBlocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [selectedSupported, setSelectedSupported] = useState(false);
  const [supportingInDetail, setSupportingInDetail] = useState(false);

  // Volunteer solution submission state
  const [solvingIssue, setSolvingIssue] = useState<Issue | null>(null);
  const [volunteerName, setVolunteerName] = useState('');
  const [solutionNote, setSolutionNote] = useState('');
  const [solutionPhotoBlob, setSolutionPhotoBlob] = useState<Blob | null>(null);
  const [solutionPhotoPreview, setSolutionPhotoPreview] = useState<string | null>(null);
  const [submittingSolution, setSubmittingSolution] = useState(false);
  const [solutionMsg, setSolutionMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const solutionPhotoInputRef = useRef<HTMLInputElement | null>(null);

  // Scheme registration state
  const [registeringScheme, setRegisteringScheme] = useState<VolunteerScheme | null>(null);
  const [regVolunteerName, setRegVolunteerName] = useState('');
  const [regContactNumber, setRegContactNumber] = useState('');
  const [regNotes, setRegNotes] = useState('');
  const [submittingReg, setSubmittingReg] = useState(false);
  const [regMsg, setRegMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Report flow state
  const [isReporting, setIsReporting] = useState(false);
  const [pickedPhoto, setPickedPhoto] = useState<File | null>(null);
  const [reportCoords, setReportCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [usedFallbackGps, setUsedFallbackGps] = useState(false);
  const [duplicateIssue, setDuplicateIssue] = useState<Issue | null>(null);
  const [spamLimit, setSpamLimit] = useState<SpamLimitStatus | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const pendingCoordsPromiseRef = useRef<Promise<{ lat: number; lng: number } | null> | null>(null);

  const loadData = useCallback(async () => {
    setError(false);
    try {
      await registerDeviceForPanchayat(uid, panchayat.id);

      const [pIssues, mine, deviceRec] = await Promise.all([
        listIssuesForPanchayat(panchayat.id, false),
        listMyIssues(panchayat.id, uid),
        getDeviceRecord(uid),
      ]);

      const updatedOverdue = await runOverdueAndDeadlineCheck(panchayat.id, pIssues, false);
      if (updatedOverdue) {
        const [refreshedAll, refreshedMine] = await Promise.all([
          listIssuesForPanchayat(panchayat.id, false),
          listMyIssues(panchayat.id, uid),
        ]);
        setAllIssues(refreshedAll);
        setMyIssues(refreshedMine);
      } else {
        setAllIssues(pIssues);
        setMyIssues(mine);
      }
      setIsBlocked(Boolean(deviceRec?.blocked));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [panchayat.id, uid]);

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      loadData();
    }, OVERDUE_CHECK_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [loadData]);

  useEffect(() => {
    if (!selectedIssue) return;
    if (selectedIssue.reporterUid === uid) {
      setSelectedSupported(true);
      return;
    }
    hasDeviceSupportedIssue(selectedIssue.id, uid)
      .then(setSelectedSupported)
      .catch(() => undefined);
  }, [selectedIssue, uid]);

  const displayedIssues = useMemo(() => {
    const base = (activeTab === 'all' ? allIssues : myIssues).filter(
      (i) => i.panchayatId === panchayat.id
    );
    if (filter === 'all') return base;
    if (filter === 'open') return base.filter((i) => i.status === 'open' || i.status === 'overdue');
    if (filter === 'under_review') return base.filter((i) => i.status === 'under_review');
    return base.filter((i) => i.status === 'closed');
  }, [activeTab, allIssues, myIssues, filter, panchayat.id]);

  // Open community issues eligible for volunteer solving
  const volunteerOpenIssues = useMemo(() => {
    return allIssues.filter(
      (i) => i.panchayatId === panchayat.id && (i.status === 'open' || i.status === 'overdue')
    );
  }, [allIssues, panchayat.id]);

  const formatDate = (ms: number) => {
    return new Date(ms).toLocaleDateString(
      language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN',
      { day: 'numeric', month: 'short', year: 'numeric' }
    );
  };

  const renderDaysLeft = (issue: Issue) => {
    if (issue.status === 'closed') return null;
    if (issue.status === 'under_review') return t.daysLeftReview;
    if (issue.status === 'overdue') return t.statusOverdue;
    const days = computeDaysLeft(issue.dueAt);
    if (days <= 0) return t.dueToday;
    if (days === 1) return t.daysLeftSingular;
    return t.daysLeftPlural.replace('{count}', String(days));
  };

  const renderStatusBadge = (issue: Issue) => {
    if (issue.status === 'overdue') {
      return (
        <span className="inline-flex items-center gap-1.5 font-bold text-[#B91C1C]">
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.statusOverdue}</span>
        </span>
      );
    }
    if (issue.status === 'under_review') {
      return (
        <span className="inline-flex items-center gap-1.5 font-bold text-[#1E3A5F]">
          <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.statusUnderReview}</span>
        </span>
      );
    }
    if (issue.status === 'closed') {
      return (
        <span className="inline-flex items-center gap-1.5 font-bold text-[#15803D]">
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.statusClosed}</span>
        </span>
      );
    }
    const daysText = renderDaysLeft(issue);
    return (
      <span className="inline-flex items-center gap-1.5 font-bold text-[#1E3A5F] tabular-nums">
        <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>{daysText || t.statusOpen}</span>
      </span>
    );
  };

  const handleCameraButtonTap = () => {
    const limitStatus = evaluateSpamLimits(myIssues, isBlocked);
    if (!limitStatus.allowed) {
      setSpamLimit(limitStatus);
      setPickedPhoto(null);
      setDuplicateIssue(null);
      setIsReporting(true);
      return;
    }

    pendingCoordsPromiseRef.current = getCurrentLocation();
    cameraInputRef.current?.click();
  };

  const handleCameraFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const coordsPromise = pendingCoordsPromiseRef.current || getCurrentLocation();
    const coords = await Promise.race([
      coordsPromise,
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 2500)),
    ]);

    const finalLat = coords ? coords.lat : panchayat.centerLat;
    const finalLng = coords ? coords.lng : panchayat.centerLng;
    setReportCoords({ lat: finalLat, lng: finalLng });
    setUsedFallbackGps(!coords);

    const nearbyDup = coords ? findDuplicateNearbyIssue(finalLat, finalLng, allIssues) : null;
    setDuplicateIssue(nearbyDup);
    setSpamLimit(null);
    setPickedPhoto(file);
    setIsReporting(true);
  };

  const handleSolutionPhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressPhotoFile(file).catch(() => file);
    setSolutionPhotoBlob(compressed);
    const preview = URL.createObjectURL(compressed);
    setSolutionPhotoPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return preview;
    });
  };

  const handleOpenVolunteerSolution = (issue: Issue) => {
    setSolvingIssue(issue);
    setSolutionNote('');
    setSolutionPhotoBlob(null);
    setSolutionPhotoPreview(null);
    setSolutionMsg(null);
  };

  const handleSubmitVolunteerSolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!solvingIssue || !solutionPhotoBlob || !solutionNote.trim()) return;

    setSubmittingSolution(true);
    setSolutionMsg(null);
    try {
      await submitVolunteerSolution({
        issueId: solvingIssue.id,
        panchayatId: solvingIssue.panchayatId,
        volunteerUid: uid,
        volunteerName: volunteerName.trim() || 'Citizen Volunteer',
        solutionNote: solutionNote.trim(),
        solutionPhotoBlob,
      });

      setSolutionMsg({
        ok: true,
        text: t.solutionSubmittedMsg,
      });

      // Reload issues and switch to In Review filter
      await loadData();
      window.setTimeout(() => {
        setSolvingIssue(null);
        setFilter('under_review');
        setActiveTab('all');
      }, 1200);
    } catch {
      setSolutionMsg({
        ok: false,
        text: t.loadError,
      });
    } finally {
      setSubmittingSolution(false);
    }
  };

  const handleRegisterScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registeringScheme || !regVolunteerName.trim() || !regContactNumber.trim()) return;

    setSubmittingReg(true);
    setRegMsg(null);
    try {
      const schemeTitle =
        registeringScheme.title[language] || registeringScheme.title.en;
      await registerForVolunteerScheme({
        schemeId: registeringScheme.id,
        schemeTitle,
        panchayatId: panchayat.id,
        volunteerUid: uid,
        volunteerName: regVolunteerName.trim(),
        contactNumber: regContactNumber.trim(),
        notes: regNotes.trim() || undefined,
      });
      setRegMsg({
        ok: true,
        text: t.registeredSuccessMsg,
      });
      window.setTimeout(() => {
        setRegisteringScheme(null);
      }, 1200);
    } catch {
      setRegMsg({
        ok: false,
        text: t.loadError,
      });
    } finally {
      setSubmittingReg(false);
    }
  };

  if (isReporting) {
    return (
      <ReportFlow
        panchayat={panchayat}
        language={language}
        uid={uid}
        t={t}
        initialPhotoFile={pickedPhoto}
        capturedCoords={reportCoords}
        usedFallbackGps={usedFallbackGps}
        duplicateIssue={duplicateIssue}
        spamLimit={spamLimit}
        onCancel={() => {
          setIsReporting(false);
          setPickedPhoto(null);
          setDuplicateIssue(null);
          setSpamLimit(null);
        }}
        onSuccessDone={() => {
          setIsReporting(false);
          setPickedPhoto(null);
          setDuplicateIssue(null);
          setSpamLimit(null);
          setActiveTab('all');
          loadData();
        }}
      />
    );
  }

  // Citizen Issue Detail View
  if (selectedIssue) {
    const canSupport =
      selectedIssue.status !== 'closed' &&
      selectedIssue.status !== 'under_review' &&
      selectedIssue.reporterUid !== uid &&
      !selectedSupported;

    const canVolunteerToSolve =
      selectedIssue.status === 'open' || selectedIssue.status === 'overdue';

    const handleSupportFromDetail = async () => {
      setSupportingInDetail(true);
      try {
        const res = await supportExistingIssue(selectedIssue, uid);
        setSelectedSupported(true);
        setSelectedIssue({ ...selectedIssue, supportCount: res.newCount });
        loadData();
      } finally {
        setSupportingInDetail(false);
      }
    };

    return (
      <div className="min-h-screen bg-white text-[#111827] pb-10">
        <header className="bg-[#1E3A5F] text-white">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedIssue(null)}
              className="min-h-[56px] inline-flex items-center gap-2 text-[18px] font-bold text-white"
            >
              <ArrowLeft className="w-6 h-6" aria-hidden="true" />
              <span>{t.backBtn}</span>
            </button>
            <h1 className="text-[24px] font-bold text-white truncate">
              {t.issueDetailsTitle}
            </h1>
          </div>
        </header>

        <main className="max-w-2xl mx-auto p-4 space-y-5">
          <img
            src={selectedIssue.photoUrl}
            alt={selectedIssue.description || t.voiceNoteAttached}
            referrerPolicy="no-referrer"
            className="w-full max-h-[360px] object-cover border border-[#D1D5DB] rounded-[6px]"
          />

          <div className="border border-[#D1D5DB] rounded-[6px] p-4 bg-[#F3F4F6] space-y-2">
            <div className="text-[18px]">{renderStatusBadge(selectedIssue)}</div>

            <p className="text-[20px] font-bold text-[#111827] leading-snug">
              {selectedIssue.description || t.voiceNoteAttached}
            </p>

            <p className="text-[18px] font-normal text-[#374151] tabular-nums">
              {t.reportedOnLabel}: {formatDate(selectedIssue.createdAt)} ·{' '}
              {selectedIssue.supportCount === 1
                ? t.personHasProblem
                : t.peopleHaveProblem.replace('{count}', String(selectedIssue.supportCount))}
            </p>
          </div>

          {/* Volunteer Solution Review Dossier */}
          {(selectedIssue.solutionNote || selectedIssue.solutionPhotoUrl || selectedIssue.status === 'under_review') && (
            <div className="border-2 border-[#1E3A5F] rounded-[6px] p-5 bg-[#F3F4F6] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[20px] font-bold text-[#1E3A5F] flex items-center gap-2">
                  <FileCheck className="w-6 h-6 text-[#1E3A5F]" aria-hidden="true" />
                  <span>{t.volunteerResolutionDetails}</span>
                </h2>
                <span className="px-2.5 py-1 bg-[#1E3A5F] text-white text-[16px] font-bold rounded-[4px]">
                  {selectedIssue.status === 'under_review' ? t.statusUnderReview : (selectedIssue.solutionReviewStatus || t.statusUnderReview)}
                </span>
              </div>

              {selectedIssue.solutionPhotoUrl && (
                <img
                  src={selectedIssue.solutionPhotoUrl}
                  alt={t.volunteerResolutionDetails}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[260px] object-cover border border-[#D1D5DB] rounded-[6px]"
                />
              )}

              {selectedIssue.solutionNote && (
                <p className="text-[18px] font-normal text-[#111827] leading-relaxed bg-white p-3 border border-[#D1D5DB] rounded-[6px]">
                  {selectedIssue.solutionNote}
                </p>
              )}

              <p className="text-[18px] font-normal text-[#374151] tabular-nums pt-2 border-t border-[#D1D5DB]">
                {t.volunteerResolvedBy}: <span className="font-bold text-[#111827]">{selectedIssue.solutionVolunteerName || 'Citizen Volunteer'}</span>
                {selectedIssue.solutionSubmittedAt && (
                  <span> · {t.volunteerSubmittedOn}: {formatDate(selectedIssue.solutionSubmittedAt)}</span>
                )}
              </p>
            </div>
          )}

          {selectedIssue.audioUrl && (
            <div className="border border-[#D1D5DB] rounded-[6px] p-4 bg-[#F3F4F6]">
              <h2 className="text-[20px] font-bold text-[#111827] mb-2">
                {t.voiceRecordingHeading}
              </h2>
              <audio controls src={selectedIssue.audioUrl} className="w-full" />
            </div>
          )}

          {canVolunteerToSolve && (
            <button
              type="button"
              onClick={() => {
                const issue = selectedIssue;
                setSelectedIssue(null);
                handleOpenVolunteerSolution(issue);
              }}
              className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-5 py-3 flex items-center justify-center gap-3"
            >
              <Users className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.volunteerToSolveBtn}</span>
            </button>
          )}

          {canSupport && (
            <button
              type="button"
              disabled={supportingInDetail}
              onClick={handleSupportFromDetail}
              className="w-full min-h-[56px] border border-[#1E3A5F] bg-white text-[#1E3A5F] rounded-[6px] text-[18px] font-bold px-5 py-3 flex items-center justify-center gap-3 disabled:opacity-60"
            >
              <ThumbsUp className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.iHaveThisProblemToo}</span>
            </button>
          )}

          <div>
            <h2 className="text-[24px] font-bold text-[#111827] mb-2">
              {t.locationMapHeading}
            </h2>
            <SmallMap
              lat={selectedIssue.lat}
              lng={selectedIssue.lng}
              label={t.locationMapHeading}
              openInMapsLabel={t.openInMaps}
            />
          </div>

          {selectedIssue.status === 'closed' && selectedIssue.closingNote && (
            <div className="border border-[#15803D] rounded-[6px] p-5 bg-[#F3F4F6] space-y-3">
              <h2 className="text-[24px] font-bold text-[#15803D]">
                {t.officialResolutionHeading}
              </h2>
              <p className="text-[18px] font-normal text-[#111827] leading-relaxed">
                {selectedIssue.closingNote}
              </p>
              {selectedIssue.closingPhotoUrl && (
                <img
                  src={selectedIssue.closingPhotoUrl}
                  alt={t.officialResolutionHeading}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[260px] object-cover border border-[#D1D5DB] rounded-[6px]"
                />
              )}
              <p className="text-[18px] font-normal text-[#374151] tabular-nums">
                {selectedIssue.closedBy ? `${t.closedByLabel}: ${selectedIssue.closedBy}` : ''}
                {selectedIssue.closedAt
                  ? ` · ${t.closedOnLabel}: ${formatDate(selectedIssue.closedAt)}`
                  : ''}
              </p>
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#111827] pb-28">
      {/* Solid navy header band */}
      <header className="bg-[#1E3A5F] text-white sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <h1 className="text-[24px] font-bold text-white leading-tight truncate">
            {panchayat.name}
          </h1>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onChangeLanguage}
              className="min-h-[56px] px-2 text-[18px] font-normal text-white underline"
            >
              {t.changeLanguage}
            </button>
            <button
              type="button"
              onClick={onChangePanchayat}
              className="min-h-[56px] px-2 text-[18px] font-normal text-white underline"
            >
              {t.changePanchayat}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-3">
        <div className="mb-3">
          <PWAInstallButton t={t} />
        </div>

        {/* Volunteer Tab Content */}
        {activeTab === 'volunteer' ? (
          <div className="space-y-4">
            <div className="border border-[#D1D5DB] rounded-[6px] p-4 bg-[#F3F4F6]">
              <h2 className="text-[24px] font-bold text-[#1E3A5F] mb-1">
                {t.volunteerHeading}
              </h2>
              <p className="text-[18px] font-normal text-[#374151]">
                {volunteerSubTab === 'solve_issues'
                  ? t.volunteerSolveIssuesDesc
                  : t.volunteerGovtSchemesDesc}
              </p>
            </div>

            {/* Sub-options Switcher */}
            <div className="grid grid-cols-2 gap-2 border-b border-[#D1D5DB] pb-3">
              <button
                type="button"
                onClick={() => setVolunteerSubTab('solve_issues')}
                className={`min-h-[56px] px-3 py-2 rounded-[6px] text-[18px] font-bold border transition-colors ${
                  volunteerSubTab === 'solve_issues'
                    ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                    : 'bg-white text-[#1E3A5F] border-[#D1D5DB]'
                }`}
              >
                {t.volunteerSolveIssuesOption}
              </button>
              <button
                type="button"
                onClick={() => setVolunteerSubTab('govt_schemes')}
                className={`min-h-[56px] px-3 py-2 rounded-[6px] text-[18px] font-bold border transition-colors ${
                  volunteerSubTab === 'govt_schemes'
                    ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                    : 'bg-white text-[#1E3A5F] border-[#D1D5DB]'
                }`}
              >
                {t.volunteerGovtSchemesOption}
              </button>
            </div>

            {/* Option 1: Solve Local Community Issues */}
            {volunteerSubTab === 'solve_issues' && (
              <div className="space-y-4">
                <div className="text-[18px] font-bold text-[#374151]">
                  {t.volunteerActiveIssuesCount.replace(
                    '{count}',
                    String(volunteerOpenIssues.length)
                  )}
                </div>

                {volunteerOpenIssues.length === 0 ? (
                  <div className="py-10 px-4 text-center border border-[#D1D5DB] rounded-[6px] bg-[#F3F4F6] text-[18px] font-normal text-[#374151]">
                    {t.noIssuesYet}
                  </div>
                ) : (
                  <ul className="space-y-4">
                    {volunteerOpenIssues.map((issue) => (
                      <li
                        key={issue.id}
                        className="border border-[#D1D5DB] rounded-[6px] p-4 bg-white space-y-3"
                      >
                        <div className="flex items-start gap-4">
                          <img
                            src={issue.photoUrl}
                            alt={issue.description || t.voiceNoteAttached}
                            referrerPolicy="no-referrer"
                            className="w-24 h-24 object-cover border border-[#D1D5DB] rounded-[6px] shrink-0 bg-[#F3F4F6]"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-[18px] font-bold text-[#111827]">
                              {issue.description || t.voiceNoteAttached}
                            </p>
                            <p className="text-[18px] font-normal text-[#374151] tabular-nums">
                              {formatDate(issue.createdAt)}
                            </p>
                            <div className="text-[18px]">{renderStatusBadge(issue)}</div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#D1D5DB]">
                          <button
                            type="button"
                            onClick={() => handleOpenVolunteerSolution(issue)}
                            className="flex-1 min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-4 py-3 flex items-center justify-center gap-2"
                          >
                            <Users className="w-5 h-5 shrink-0" aria-hidden="true" />
                            <span>{t.volunteerToSolveBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedIssue(issue)}
                            className="min-h-[56px] border border-[#D1D5DB] bg-white text-[#111827] rounded-[6px] text-[18px] font-bold px-4 py-3"
                          >
                            {t.issueDetailsTitle}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Option 2: Karnataka Government Volunteer Schemes */}
            {volunteerSubTab === 'govt_schemes' && (
              <div className="space-y-4">
                <h3 className="text-[20px] font-bold text-[#111827]">
                  {t.schemesListHeading}
                </h3>
                <ul className="space-y-4">
                  {KARNATAKA_VOLUNTEER_SCHEMES.map((scheme) => {
                    const titleText = scheme.title[language] || scheme.title.en;
                    const deptText = scheme.department[language] || scheme.department.en;
                    const descText = scheme.description[language] || scheme.description.en;
                    const objectives = scheme.objectives[language] || scheme.objectives.en;

                    return (
                      <li
                        key={scheme.id}
                        className="border border-[#D1D5DB] rounded-[6px] p-5 bg-white space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="px-2.5 py-1 bg-[#F3F4F6] border border-[#D1D5DB] rounded-[4px] text-[14px] font-bold text-[#1E3A5F]">
                            {scheme.badge}
                          </span>
                          {scheme.portalUrl && (
                            <a
                              href={scheme.portalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[16px] text-[#1E3A5F] underline inline-flex items-center gap-1 font-bold"
                            >
                              <span>Govt Portal</span>
                              <ExternalLink className="w-4 h-4" aria-hidden="true" />
                            </a>
                          )}
                        </div>

                        <div>
                          <h4 className="text-[20px] font-bold text-[#111827]">
                            {titleText}
                          </h4>
                          <p className="text-[16px] font-normal text-[#374151]">
                            {deptText}
                          </p>
                        </div>

                        <p className="text-[18px] font-normal text-[#111827] leading-relaxed">
                          {descText}
                        </p>

                        <div className="bg-[#F3F4F6] p-3 border border-[#D1D5DB] rounded-[6px] space-y-2">
                          <p className="text-[16px] font-bold text-[#1E3A5F]">
                            {t.schemeObjectivesHeading}
                          </p>
                          <ul className="list-disc pl-5 text-[16px] text-[#374151] space-y-1">
                            {objectives.map((obj, i) => (
                              <li key={i}>{obj}</li>
                            ))}
                          </ul>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setRegisteringScheme(scheme);
                            setRegMsg(null);
                          }}
                          className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-4 py-3 flex items-center justify-center gap-2"
                        >
                          <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                          <span>{t.registerForSchemeBtn}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        ) : (
          /* All Issues & My Reports Filter Tabs */
          <>
            <div
              role="tablist"
              aria-label={t.allIssuesTab}
              className="grid grid-cols-4 border-b border-[#D1D5DB] bg-white text-center"
            >
              {(['all', 'open', 'under_review', 'closed'] as StatusFilter[]).map((tabKey) => {
                const label =
                  tabKey === 'all'
                    ? t.filterAll
                    : tabKey === 'open'
                      ? t.filterOpen
                      : tabKey === 'under_review'
                        ? t.filterUnderReview
                        : t.filterClosed;
                const isActive = filter === tabKey;
                return (
                  <button
                    key={tabKey}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setFilter(tabKey)}
                    className={`min-h-[56px] text-[18px] border-b-4 -mb-px px-1 truncate ${
                      isActive
                        ? 'border-[#1E3A5F] text-[#1E3A5F] font-bold'
                        : 'border-transparent text-[#374151] font-normal'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Loading, Error, Empty, or Bordered Issue Rows */}
            {loading ? (
              <div className="py-12 text-center text-[18px] font-normal text-[#374151]">
                {t.loadingIssues}
              </div>
            ) : error ? (
              <div className="py-10 text-center space-y-4">
                <p className="text-[18px] text-[#B91C1C] font-bold">{t.loadError}</p>
                <button
                  type="button"
                  onClick={loadData}
                  className="min-h-[56px] inline-flex items-center gap-2 bg-[#1E3A5F] text-white rounded-[6px] px-6 py-3 text-[18px] font-bold"
                >
                  <RefreshCw className="w-5 h-5" aria-hidden="true" />
                  <span>{t.tryAgain}</span>
                </button>
              </div>
            ) : displayedIssues.length === 0 ? (
              <div className="mt-4 py-10 px-4 text-center border border-[#D1D5DB] rounded-[6px] bg-[#F3F4F6] text-[18px] font-normal text-[#374151]">
                {filter === 'under_review'
                  ? t.noUnderReviewIssues
                  : activeTab === 'my'
                    ? t.noMyReportsYet
                    : t.noIssuesYet}
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {displayedIssues.map((issue) => (
                  <li key={issue.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedIssue(issue)}
                      className="w-full min-h-[88px] p-3 border border-[#D1D5DB] rounded-[6px] flex items-center gap-4 text-left bg-white hover:bg-[#F3F4F6]"
                    >
                      <img
                        src={issue.photoUrl}
                        alt={issue.description || t.voiceNoteAttached}
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 object-cover border border-[#D1D5DB] rounded-[6px] shrink-0 bg-[#F3F4F6]"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[18px] font-bold text-[#111827] truncate">
                          {issue.description || t.voiceNoteAttached}
                        </p>
                        <p className="text-[18px] font-normal text-[#374151] tabular-nums">
                          {formatDate(issue.createdAt)}
                        </p>
                        <div className="text-[18px] flex flex-wrap items-center gap-3">
                          {renderStatusBadge(issue)}
                          {issue.hidden && activeTab === 'my' && (
                            <span className="text-[18px] font-normal text-[#374151]">
                              {t.hiddenLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>

      {/* Volunteer Solution Submission Dialog */}
      {solvingIssue && (
        <div className="fixed inset-0 z-50 bg-[#111827]/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#D1D5DB] rounded-[6px] w-full max-w-lg p-5 space-y-4">
            <h2 className="text-[24px] font-bold text-[#1E3A5F]">
              {t.submitResolutionTitle}
            </h2>

            <div className="border border-[#D1D5DB] rounded-[6px] p-3 bg-[#F3F4F6] text-[18px] text-[#111827]">
              <p className="font-bold">{solvingIssue.description || t.voiceNoteAttached}</p>
            </div>

            <form onSubmit={handleSubmitVolunteerSolution} className="space-y-4">
              <div>
                <label
                  htmlFor="volunteer-name"
                  className="block text-[18px] font-bold text-[#111827] mb-1"
                >
                  {t.yourNameLabel}
                </label>
                <input
                  id="volunteer-name"
                  type="text"
                  required
                  value={volunteerName}
                  onChange={(e) => setVolunteerName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                />
              </div>

              <div>
                <label className="block text-[18px] font-bold text-[#111827] mb-1">
                  {t.volunteerPhotoProofLabel}
                </label>
                <button
                  type="button"
                  onClick={() => solutionPhotoInputRef.current?.click()}
                  className="w-full min-h-[56px] border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] text-[18px] font-bold px-4 py-3 flex items-center justify-center gap-3"
                >
                  <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{solutionPhotoBlob ? 'Change photo' : t.volunteerPhotoProofLabel}</span>
                </button>
                <input
                  ref={solutionPhotoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSolutionPhotoPick}
                  className="hidden"
                />
                {solutionPhotoPreview && (
                  <img
                    src={solutionPhotoPreview}
                    alt={t.volunteerPhotoProofLabel}
                    className="mt-3 w-full h-44 object-cover border border-[#D1D5DB] rounded-[6px]"
                  />
                )}
              </div>

              <div>
                <label
                  htmlFor="volunteer-note"
                  className="block text-[18px] font-bold text-[#111827] mb-1"
                >
                  {t.volunteerWorkDoneLabel}
                </label>
                <textarea
                  id="volunteer-note"
                  rows={3}
                  required
                  value={solutionNote}
                  onChange={(e) => setSolutionNote(e.target.value)}
                  placeholder={t.volunteerWorkDonePlaceholder}
                  className="w-full border border-[#D1D5DB] rounded-[6px] p-3 text-[18px] font-normal bg-white text-[#111827]"
                />
              </div>

              {solutionMsg && (
                <p
                  className={`text-[18px] font-bold ${
                    solutionMsg.ok ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {solutionMsg.text}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submittingSolution || !solutionPhotoBlob || !solutionNote.trim()}
                  className="flex-1 min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-4 py-3 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    {submittingSolution ? t.submittingForReviewBtn : t.submitForReviewBtn}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSolvingIssue(null);
                    setSolutionPhotoBlob(null);
                    setSolutionPhotoPreview(null);
                  }}
                  className="min-h-[56px] border border-[#D1D5DB] bg-white text-[#111827] rounded-[6px] text-[18px] font-bold px-4 py-3"
                >
                  {t.cancelBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Scheme Registration Dialog */}
      {registeringScheme && (
        <div className="fixed inset-0 z-50 bg-[#111827]/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#D1D5DB] rounded-[6px] w-full max-w-lg p-5 space-y-4">
            <h2 className="text-[24px] font-bold text-[#1E3A5F]">
              {registeringScheme.title[language] || registeringScheme.title.en}
            </h2>

            <form onSubmit={handleRegisterScheme} className="space-y-4">
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-[18px] font-bold text-[#111827] mb-1"
                >
                  {t.yourNameLabel}
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={regVolunteerName}
                  onChange={(e) => setRegVolunteerName(e.target.value)}
                  className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-[18px] font-bold text-[#111827] mb-1"
                >
                  {t.yourPhoneLabel}
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={regContactNumber}
                  onChange={(e) => setRegContactNumber(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-interest"
                  className="block text-[18px] font-bold text-[#111827] mb-1"
                >
                  {t.volunteerInterestLabel}
                </label>
                <input
                  id="reg-interest"
                  type="text"
                  value={regNotes}
                  onChange={(e) => setRegNotes(e.target.value)}
                  placeholder="Weekend availability, plantation tools, etc."
                  className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                />
              </div>

              {regMsg && (
                <p
                  className={`text-[18px] font-bold ${
                    regMsg.ok ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {regMsg.text}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submittingReg || !regVolunteerName.trim() || !regContactNumber.trim()}
                  className="flex-1 min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-4 py-3 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.confirmRegistrationBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRegisteringScheme(null)}
                  className="min-h-[56px] border border-[#D1D5DB] bg-white text-[#111827] rounded-[6px] text-[18px] font-bold px-4 py-3"
                >
                  {t.cancelBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hidden image upload / camera input */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        onChange={handleCameraFileChange}
        className="hidden"
      />

      {/* Fixed bottom navigation bar */}
      <nav
        aria-label={t.appTitle}
        className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#D1D5DB] h-[88px]"
      >
        <div className="max-w-2xl mx-auto h-full flex items-center justify-between px-2">
          {/* All Issues */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('all');
            }}
            className={`flex-1 min-h-[56px] flex flex-col items-center justify-center gap-1 rounded-[6px] ${
              activeTab === 'all' ? 'text-[#1E3A5F] font-bold' : 'text-[#374151] font-normal'
            }`}
          >
            <List className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span className="text-[17px] leading-none truncate">{t.allIssuesTab}</span>
          </button>

          {/* Volunteer */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('volunteer');
            }}
            className={`flex-1 min-h-[56px] flex flex-col items-center justify-center gap-1 rounded-[6px] ${
              activeTab === 'volunteer' ? 'text-[#1E3A5F] font-bold' : 'text-[#374151] font-normal'
            }`}
          >
            <Users className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span className="text-[17px] leading-none truncate">{t.volunteerTab}</span>
          </button>

          {/* Raised Camera/Mic Report Button */}
          <div className="shrink-0 px-2 flex flex-col items-center justify-end pb-1 -mt-7">
            <button
              type="button"
              onClick={handleCameraButtonTap}
              className="w-[84px] h-[84px] rounded-full bg-[#D97706] text-white flex items-center justify-center border-4 border-white shadow-[0_4px_10px_rgba(17,24,39,0.22)]"
              aria-label={t.reportCameraLabel}
            >
              <Camera className="w-9 h-9" aria-hidden="true" />
            </button>
            <span className="mt-1 text-[17px] font-bold text-[#111827] leading-none">
              {t.reportCameraLabel}
            </span>
          </div>

          {/* My Reports */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('my');
            }}
            className={`flex-1 min-h-[56px] flex flex-col items-center justify-center gap-1 rounded-[6px] ${
              activeTab === 'my' ? 'text-[#1E3A5F] font-bold' : 'text-[#374151] font-normal'
            }`}
          >
            <FileText className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span className="text-[17px] leading-none truncate">{t.myReportsTab}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
