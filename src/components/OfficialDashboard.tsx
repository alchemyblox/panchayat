import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  Bell,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ThumbsUp,
  Trash2,
  UserPlus,
  Volume2,
} from 'lucide-react';
import {
  MIN_CLOSING_NOTE_LENGTH,
  OVERDUE_CHECK_INTERVAL_MS,
} from '../config/spamConfig';
import { SAMPLE_PANCHAYATS } from '../data/samplePanchayats';
import { TranslationStrings } from '../i18n/translations';
import { getCurrentLocation } from '../lib/geo';
import { compressPhotoFile } from '../lib/media';
import { computeDaysLeft } from '../lib/spam';
import {
  clearAllIssues,
  closeIssueAsOfficial,
  createOfficialAccount,
  createPanchayat,
  getBackendMode,
  listAllDevicesForOfficial,
  listAllIssuesForOfficial,
  listAllOfficialNotifications,
  markNotificationsRead,
  reviewVolunteerSolution,
  runOverdueAndDeadlineCheck,
  setDeviceBlocked,
  setIssueHidden,
  signOutOfficial,
} from '../services/dataService';
import {
  DeviceRecord,
  Issue,
  OfficialAccount,
  OfficialNotification,
  Panchayat,
} from '../types';
import { SmallMap } from './SmallMap';

interface OfficialDashboardProps {
  official: OfficialAccount;
  panchayat: Panchayat | undefined;
  panchayats: Panchayat[];
  t: TranslationStrings;
  onPanchayatsUpdated: () => Promise<void> | void;
  onSignedOut: () => void;
}

export function OfficialDashboard({
  official,
  panchayat,
  panchayats,
  t,
  onPanchayatsUpdated,
  onSignedOut,
}: OfficialDashboardProps) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [notifications, setNotifications] = useState<OfficialNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [panchayatFilter, setPanchayatFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'under_review' | 'overdue' | 'closed'>('all');
  const [issueSearchQuery, setIssueSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showBlockedDevices, setShowBlockedDevices] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  // Add Panchayat form state
  const [newPanchayatName, setNewPanchayatName] = useState('');
  const [newDistrict, setNewDistrict] = useState('');
  const [newTaluk, setNewTaluk] = useState('');
  const [newLat, setNewLat] = useState('');
  const [newLng, setNewLng] = useState('');
  const [newRadius, setNewRadius] = useState('5000');
  const [locatingPanchayat, setLocatingPanchayat] = useState(false);
  const [savingPanchayat, setSavingPanchayat] = useState(false);
  const [panchayatMsg, setPanchayatMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Add Official form state
  const [newOfficialName, setNewOfficialName] = useState('');
  const [newOfficialEmail, setNewOfficialEmail] = useState('');
  const [newOfficialPassword, setNewOfficialPassword] = useState('');
  const [showNewOfficialPassword, setShowNewOfficialPassword] = useState(false);
  const [adminSelectedDistrict, setAdminSelectedDistrict] = useState(
    () => panchayat?.district || panchayats[0]?.district || ''
  );
  const [newOfficialPanchayatId, setNewOfficialPanchayatId] = useState(
    () => official.panchayatId || panchayats[0]?.id || ''
  );
  const [panchayatSearchQuery, setPanchayatSearchQuery] = useState('');
  const [savingOfficial, setSavingOfficial] = useState(false);
  const [officialMsg, setOfficialMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Close issue form state
  const [closingNote, setClosingNote] = useState('');
  const [closingPhotoBlob, setClosingPhotoBlob] = useState<Blob | null>(null);
  const [closingPhotoPreview, setClosingPhotoPreview] = useState<string | null>(null);
  const [closingError, setClosingError] = useState<string | null>(null);
  const [submittingClose, setSubmittingClose] = useState(false);
  const [updatingModeration, setUpdatingModeration] = useState(false);

  // Clear issues modal state
  const [showClearConfirmModal, setShowClearConfirmModal] = useState(false);
  const [clearingIssues, setClearingIssues] = useState(false);
  const [clearStatusMsg, setClearStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Volunteer rework feedback modal state
  const [reworkingIssue, setReworkingIssue] = useState<Issue | null>(null);
  const [reworkFeedback, setReworkFeedback] = useState('');
  const [submittingRework, setSubmittingRework] = useState(false);

  const closingPhotoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!adminSelectedDistrict && panchayats.length > 0) {
      setAdminSelectedDistrict(panchayat?.district || panchayats[0].district);
    }
    if (!newOfficialPanchayatId && panchayats.length > 0) {
      setNewOfficialPanchayatId(panchayats[0].id);
    }
  }, [adminSelectedDistrict, newOfficialPanchayatId, panchayat, panchayats]);

  const adminDistricts = useMemo(
    () => Array.from(new Set(panchayats.map((p) => p.district))).sort(),
    [panchayats]
  );

  const adminDistrictPanchayats = useMemo(
    () =>
      panchayats
        .filter((p) => !adminSelectedDistrict || p.district === adminSelectedDistrict)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [panchayats, adminSelectedDistrict]
  );

  const adminPreviewPanchayats = useMemo(() => {
    const q = panchayatSearchQuery.trim().toLowerCase();
    const list = q
      ? panchayats.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.taluk.toLowerCase().includes(q) ||
            p.district.toLowerCase().includes(q)
        )
      : adminDistrictPanchayats;
    return list.slice(0, 60);
  }, [panchayats, adminDistrictPanchayats, panchayatSearchQuery]);

  const canManageAll =
    official.role === 'admin' ||
    official.email.trim().toLowerCase() === 'sasivadan91@gmail.com';

  const canManagePanchayat = useCallback(
    (targetPanchayatId: string) =>
      canManageAll || targetPanchayatId === official.panchayatId,
    [canManageAll, official.panchayatId]
  );

  const panchayatById = useMemo(() => {
    const map = new Map<string, Panchayat>();
    for (const p of SAMPLE_PANCHAYATS) map.set(p.id, p);
    for (const p of panchayats) map.set(p.id, p);
    return map;
  }, [panchayats]);

  const getPanchayatDisplayName = useCallback(
    (panchayatId: string) => {
      const p = panchayatById.get(panchayatId);
      return p ? p.name : panchayatId;
    },
    [panchayatById]
  );

  const loadAll = useCallback(async () => {
    setError(false);
    try {
      const [issueList, deviceList] = await Promise.all([
        listAllIssuesForOfficial(),
        listAllDevicesForOfficial(),
      ]);

      const changed = await runOverdueAndDeadlineCheck(
        official.panchayatId,
        issueList,
        true,
        canManageAll
      );
      const finalIssues = changed ? await listAllIssuesForOfficial() : issueList;

      const notifList = await listAllOfficialNotifications();

      setIssues(finalIssues);
      setDevices(deviceList);
      setNotifications(notifList);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [official.panchayatId, canManageAll]);

  useEffect(() => {
    setLoading(true);
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const id = window.setInterval(() => {
      loadAll();
    }, OVERDUE_CHECK_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [loadAll]);

  useEffect(() => {
    return () => {
      if (closingPhotoPreview) URL.revokeObjectURL(closingPhotoPreview);
    };
  }, [closingPhotoPreview]);

  // Overdue first, then Open by earliest due date, then Closed
  const sortedIssues = useMemo(() => {
    const rank = (status: Issue['status']) =>
      status === 'overdue' ? 0 : status === 'open' ? 1 : 2;
    return [...issues].sort((a, b) => {
      const rDiff = rank(a.status) - rank(b.status);
      if (rDiff !== 0) return rDiff;
      if (a.status === 'open') return a.dueAt - b.dueAt;
      return b.createdAt - a.createdAt;
    });
  }, [issues]);

  const panchayatFilterOptions = useMemo(() => {
    const countsById = new Map<string, number>();
    countsById.set(official.panchayatId, 0);
    for (const issue of issues) {
      countsById.set(issue.panchayatId, (countsById.get(issue.panchayatId) || 0) + 1);
    }
    return Array.from(countsById.entries())
      .map(([id, count]) => ({
        id,
        name: getPanchayatDisplayName(id),
        count,
      }))
      .sort((a, b) => {
        if (a.id === official.panchayatId) return -1;
        if (b.id === official.panchayatId) return 1;
        return a.name.localeCompare(b.name);
      });
  }, [issues, official.panchayatId, getPanchayatDisplayName]);

  const panchayatScopedIssues = useMemo(
    () =>
      panchayatFilter === 'all'
        ? sortedIssues
        : sortedIssues.filter((i) => i.panchayatId === panchayatFilter),
    [sortedIssues, panchayatFilter]
  );

  const counts = useMemo(() => {
    let open = 0;
    let underReview = 0;
    let overdue = 0;
    let closed = 0;
    for (const i of panchayatScopedIssues) {
      if (i.status === 'open') open += 1;
      else if (i.status === 'under_review') underReview += 1;
      else if (i.status === 'overdue') overdue += 1;
      else closed += 1;
    }
    return { open, underReview, overdue, closed };
  }, [panchayatScopedIssues]);

  const filteredIssues = useMemo(() => {
    const q = issueSearchQuery.trim().toLowerCase();
    return panchayatScopedIssues.filter((issue) => {
      if (statusFilter !== 'all' && issue.status !== statusFilter) return false;
      if (!q) return true;
      const dateStr = new Date(issue.createdAt)
        .toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
        .toLowerCase();
      const coordsStr = `${issue.lat.toFixed(4)}, ${issue.lng.toFixed(4)}`;
      const pInfo = panchayatById.get(issue.panchayatId);
      const pText = pInfo
        ? `${pInfo.name} ${pInfo.taluk} ${pInfo.district}`.toLowerCase()
        : issue.panchayatId.toLowerCase();
      return (
        issue.description.toLowerCase().includes(q) ||
        issue.id.toLowerCase().includes(q) ||
        dateStr.includes(q) ||
        coordsStr.includes(q) ||
        pText.includes(q)
      );
    });
  }, [panchayatScopedIssues, statusFilter, issueSearchQuery, panchayatById]);

  const openIssueDetail = (issue: Issue) => {
    setSelectedIssue(issue);
    setClosingError(null);
    setClosingNote('');
    setClosingPhotoBlob(null);
    setClosingPhotoPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const manageableUnreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read && canManagePanchayat(n.panchayatId)),
    [notifications, canManagePanchayat]
  );

  const blockedDevices = useMemo(
    () => devices.filter((d) => d.blocked),
    [devices]
  );

  const isDeviceBlocked = (uid: string) =>
    devices.some((d) => d.uid === uid && d.blocked);

  const formatDate = (ms: number) =>
    new Date(ms).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const renderDaysLeft = (issue: Issue) => {
    if (issue.status === 'closed') return '—';
    if (issue.status === 'under_review') return t.daysLeftReview;
    if (issue.status === 'overdue') return t.statusOverdue;
    const days = computeDaysLeft(issue.dueAt);
    if (days <= 0) return t.dueToday;
    if (days === 1) return t.daysLeftSingular;
    return t.daysLeftPlural.replace('{count}', String(days));
  };

  const handleSignOut = async () => {
    await signOutOfficial();
    onSignedOut();
  };

  const handleClosingPhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressPhotoFile(file).catch(() => file);
    setClosingPhotoBlob(compressed);
    const url = URL.createObjectURL(compressed);
    setClosingPhotoPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
  };

  const handleCloseIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssue) return;
    if (closingNote.trim().length < MIN_CLOSING_NOTE_LENGTH) {
      setClosingError(t.closingNoteMinError);
      return;
    }

    setSubmittingClose(true);
    setClosingError(null);
    try {
      await closeIssueAsOfficial({
        issue: selectedIssue,
        closingNote,
        closingPhotoBlob,
        officialName: official.name,
      });
      setClosingNote('');
      setClosingPhotoBlob(null);
      if (closingPhotoPreview) {
        URL.revokeObjectURL(closingPhotoPreview);
        setClosingPhotoPreview(null);
      }
      setSelectedIssue(null);
      await loadAll();
    } catch {
      setClosingError(t.loadError);
    } finally {
      setSubmittingClose(false);
    }
  };

  const handleApproveVolunteerSolution = async () => {
    if (!selectedIssue) return;
    setSubmittingClose(true);
    setClosingError(null);
    try {
      await reviewVolunteerSolution({
        issue: selectedIssue,
        action: 'approve',
        officialName: official.name,
      });
      setSelectedIssue(null);
      await loadAll();
    } catch {
      setClosingError(t.loadError);
    } finally {
      setSubmittingClose(false);
    }
  };

  const handleStartRework = (issue: Issue) => {
    setReworkingIssue(issue);
    setReworkFeedback('');
  };

  const handleSubmitRework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reworkingIssue) return;
    setSubmittingRework(true);
    try {
      await reviewVolunteerSolution({
        issue: reworkingIssue,
        action: 'reject',
        feedback: reworkFeedback.trim() || undefined,
        officialName: official.name,
      });
      setReworkingIssue(null);
      setSelectedIssue(null);
      await loadAll();
    } catch {
      setClosingError(t.loadError);
    } finally {
      setSubmittingRework(false);
    }
  };

  const handleConfirmClearAll = async () => {
    setClearingIssues(true);
    setClearStatusMsg(null);
    try {
      const res = await clearAllIssues();
      setIssues([]);
      setSelectedIssue(null);
      await loadAll();
      setShowClearConfirmModal(false);
      setClearStatusMsg({
        ok: true,
        text: `${t.clearAllIssuesSuccess} (${res.deletedCount || 0})`,
      });
      window.setTimeout(() => setClearStatusMsg(null), 4000);
    } catch {
      setClearStatusMsg({ ok: false, text: t.loadError });
    } finally {
      setClearingIssues(false);
    }
  };

  const handleToggleHidden = async (issue: Issue) => {
    setUpdatingModeration(true);
    try {
      await setIssueHidden(issue, !issue.hidden);
      const updated = { ...issue, hidden: !issue.hidden };
      setSelectedIssue(updated);
      await loadAll();
    } finally {
      setUpdatingModeration(false);
    }
  };

  const handleToggleDeviceBlock = async (
    uid: string,
    targetPanchayatId: string,
    currentlyBlocked: boolean
  ) => {
    setUpdatingModeration(true);
    try {
      await setDeviceBlocked(
        uid,
        targetPanchayatId,
        !currentlyBlocked,
        official.name
      );
      await loadAll();
    } finally {
      setUpdatingModeration(false);
    }
  };

  const handleMarkAllRead = async () => {
    await markNotificationsRead(manageableUnreadNotifications);
    await loadAll();
  };

  const handleUseLocationForPanchayat = async () => {
    setLocatingPanchayat(true);
    setPanchayatMsg(null);
    const coords = await getCurrentLocation();
    if (coords) {
      setNewLat(coords.lat.toFixed(6));
      setNewLng(coords.lng.toFixed(6));
    } else {
      setPanchayatMsg({ ok: false, text: t.locationDeniedNotice });
    }
    setLocatingPanchayat(false);
  };

  const handleCreatePanchayat = async (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(newLat);
    const lng = Number(newLng);
    const radius = Number(newRadius);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      !Number.isFinite(radius) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180 ||
      radius <= 0 ||
      radius > 100000
    ) {
      setPanchayatMsg({ ok: false, text: t.invalidCoordsError });
      return;
    }

    setSavingPanchayat(true);
    setPanchayatMsg(null);
    try {
      const created = await createPanchayat({
        name: newPanchayatName,
        district: newDistrict,
        taluk: newTaluk,
        centerLat: lat,
        centerLng: lng,
        radiusMeters: radius,
      });
      await onPanchayatsUpdated();
      setNewOfficialPanchayatId(created.id);
      setNewPanchayatName('');
      setNewDistrict('');
      setNewTaluk('');
      setNewLat('');
      setNewLng('');
      setNewRadius('5000');
      setPanchayatMsg({ ok: true, text: `${t.panchayatAddedMsg} (${created.name})` });
    } catch (err) {
      setPanchayatMsg({
        ok: false,
        text: err instanceof Error ? err.message : t.loadError,
      });
    } finally {
      setSavingPanchayat(false);
    }
  };

  const handleCreateOfficial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newOfficialPassword.length < 6) {
      setOfficialMsg({ ok: false, text: t.weakPasswordError });
      return;
    }
    if (!newOfficialPanchayatId) return;

    setSavingOfficial(true);
    setOfficialMsg(null);
    try {
      const created = await createOfficialAccount({
        name: newOfficialName,
        email: newOfficialEmail,
        password: newOfficialPassword,
        panchayatId: newOfficialPanchayatId,
      });
      setNewOfficialName('');
      setNewOfficialEmail('');
      setNewOfficialPassword('');
      setOfficialMsg({
        ok: true,
        text: `${t.officialAddedMsg} (${created.email})`,
      });
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/email-already-in-use') {
        setOfficialMsg({ ok: false, text: t.emailInUseError });
      } else if (code === 'auth/weak-password') {
        setOfficialMsg({ ok: false, text: t.weakPasswordError });
      } else {
        setOfficialMsg({
          ok: false,
          text: err instanceof Error ? err.message : t.loadError,
        });
      }
    } finally {
      setSavingOfficial(false);
    }
  };

  // Issue detail view for Official
  if (selectedIssue) {
    const reporterBlocked = isDeviceBlocked(selectedIssue.reporterUid);
    const issuePanchayat = panchayatById.get(selectedIssue.panchayatId);
    const canManageSelectedIssue = canManagePanchayat(selectedIssue.panchayatId);
    const navIssues = filteredIssues.some((i) => i.id === selectedIssue.id)
      ? filteredIssues
      : sortedIssues;
    const currentIssueIndex = navIssues.findIndex((i) => i.id === selectedIssue.id);
    const prevIssue = currentIssueIndex > 0 ? navIssues[currentIssueIndex - 1] : null;
    const nextIssue =
      currentIssueIndex >= 0 && currentIssueIndex < navIssues.length - 1
        ? navIssues[currentIssueIndex + 1]
        : null;

    return (
      <div className="min-h-screen bg-white text-[#111827] pb-12">
        <header className="bg-[#1E3A5F] text-white">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedIssue(null);
                setClosingError(null);
              }}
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

        <main className="max-w-6xl mx-auto p-4 lg:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D1D5DB] pb-4">
            <div className="text-[18px] font-bold text-[#111827]">
              {issuePanchayat
                ? `${issuePanchayat.name} — ${issuePanchayat.taluk}, ${issuePanchayat.district}`
                : selectedIssue.panchayatId}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!prevIssue}
                onClick={() => prevIssue && openIssueDetail(prevIssue)}
                className="min-h-[56px] px-4 py-2 border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] text-[18px] font-bold inline-flex items-center gap-2 disabled:opacity-40"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                <span>{t.previousBtn}</span>
              </button>
              {currentIssueIndex >= 0 && (
                <span className="text-[18px] font-bold text-[#374151] tabular-nums">
                  {currentIssueIndex + 1} / {navIssues.length}
                </span>
              )}
              <button
                type="button"
                disabled={!nextIssue}
                onClick={() => nextIssue && openIssueDetail(nextIssue)}
                className="min-h-[56px] px-4 py-2 border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] text-[18px] font-bold inline-flex items-center gap-2 disabled:opacity-40"
              >
                <span>{t.nextBtn}</span>
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-5">
              <img
                src={selectedIssue.photoUrl}
                alt={selectedIssue.description || t.voiceNoteAttached}
                referrerPolicy="no-referrer"
                className="w-full max-h-[420px] object-cover border border-[#D1D5DB] rounded-[6px]"
              />

              <div className="border border-[#D1D5DB] rounded-[6px] bg-[#F3F4F6] p-5 space-y-4">
                <div className="flex flex-wrap items-center gap-3 text-[18px]">
                  {selectedIssue.status === 'overdue' ? (
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#B91C1C]">
                      <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.statusOverdue}</span>
                    </span>
                  ) : selectedIssue.status === 'under_review' ? (
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#1E3A5F]">
                      <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.statusUnderReview}</span>
                    </span>
                  ) : selectedIssue.status === 'closed' ? (
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#15803D]">
                      <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.statusClosed}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#1E3A5F]">
                      <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.statusOpen}</span>
                    </span>
                  )}
                  <span aria-hidden="true" className="text-[#374151]">·</span>
                  <span className="text-[#374151] font-normal tabular-nums">
                    {renderDaysLeft(selectedIssue)}
                  </span>
                  {selectedIssue.hidden && (
                    <>
                      <span aria-hidden="true" className="text-[#374151]">·</span>
                      <span className="text-[#B91C1C] font-bold">{t.hiddenLabel}</span>
                    </>
                  )}
                </div>

                <p className="text-[20px] font-bold text-[#111827] whitespace-pre-wrap break-words">
                  {selectedIssue.description || t.voiceNoteAttached}
                </p>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#D1D5DB] text-[18px]">
                  <div className="sm:col-span-2">
                    <dt className="font-bold text-[#111827]">{t.panchayatLabel}</dt>
                    <dd className="font-normal text-[#374151]">
                      {issuePanchayat
                        ? `${issuePanchayat.name} (${issuePanchayat.taluk}, ${issuePanchayat.district})`
                        : selectedIssue.panchayatId}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-[#111827]">{t.reportedOnLabel}</dt>
                    <dd className="font-normal text-[#374151] tabular-nums">
                      {formatDate(selectedIssue.createdAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-[#111827]">{t.supportCountLabel}</dt>
                    <dd className="font-normal text-[#374151] tabular-nums inline-flex items-center gap-1.5">
                      <ThumbsUp className="w-5 h-5 shrink-0 text-[#1E3A5F]" aria-hidden="true" />
                      <span>{selectedIssue.supportCount}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-[#111827]">{t.coordinatesLabel}</dt>
                    <dd className="font-normal text-[#374151] tabular-nums">
                      {selectedIssue.lat.toFixed(5)}, {selectedIssue.lng.toFixed(5)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-[#111827]">{t.deviceLabel}</dt>
                    <dd className="font-normal text-[#374151] tabular-nums">
                      {selectedIssue.reporterUid.slice(0, 12)}
                      {reporterBlocked ? ` — ${t.deviceBlockedBadge}` : ''}
                    </dd>
                  </div>
                </dl>
              </div>

              {selectedIssue.audioUrl && (
                <div className="border border-[#D1D5DB] rounded-[6px] p-5 bg-[#F3F4F6] space-y-3">
                  <div className="flex items-center gap-2 text-[#111827]">
                    <Volume2 className="w-6 h-6 text-[#1E3A5F] shrink-0" aria-hidden="true" />
                    <h2 className="text-[24px] font-bold text-[#111827]">
                      {t.voiceRecordingHeading}
                    </h2>
                  </div>
                  <audio controls src={selectedIssue.audioUrl} className="w-full" />
                </div>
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
            </div>

          <div className="space-y-6">
            {/* Volunteer Solution Review Dossier */}
            {(selectedIssue.solutionNote || selectedIssue.solutionPhotoUrl || selectedIssue.status === 'under_review') && (
              <div className="border-2 border-[#1E3A5F] rounded-[6px] p-5 bg-[#F3F4F6] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[24px] font-bold text-[#1E3A5F] flex items-center gap-2">
                    <FileCheck className="w-6 h-6 text-[#1E3A5F]" aria-hidden="true" />
                    <span>{t.volunteerResolutionDetails}</span>
                  </h2>
                  <span className="px-2.5 py-1 bg-[#1E3A5F] text-white text-[16px] font-bold rounded-[4px]">
                    {selectedIssue.status === 'under_review'
                      ? t.statusUnderReview
                      : (selectedIssue.solutionReviewStatus || selectedIssue.status)}
                  </span>
                </div>

                {selectedIssue.solutionPhotoUrl && (
                  <div>
                    <p className="text-[18px] font-bold text-[#111827] mb-2">{t.volunteerPhotoProofLabel}</p>
                    <img
                      src={selectedIssue.solutionPhotoUrl}
                      alt={t.volunteerResolutionDetails}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[300px] object-cover border border-[#D1D5DB] rounded-[6px]"
                    />
                  </div>
                )}

                {selectedIssue.solutionNote && (
                  <div>
                    <p className="text-[18px] font-bold text-[#111827] mb-1">{t.volunteerWorkDoneLabel}</p>
                    <p className="text-[18px] font-normal text-[#111827] bg-white p-3 border border-[#D1D5DB] rounded-[6px] whitespace-pre-wrap">
                      {selectedIssue.solutionNote}
                    </p>
                  </div>
                )}

                <div className="text-[18px] font-normal text-[#374151] pt-2 border-t border-[#D1D5DB] tabular-nums">
                  <p>{t.volunteerResolvedBy}: <span className="font-bold text-[#111827]">{selectedIssue.solutionVolunteerName || 'Citizen Volunteer'}</span></p>
                  {selectedIssue.solutionSubmittedAt && (
                    <p>{t.volunteerSubmittedOn}: {formatDate(selectedIssue.solutionSubmittedAt)}</p>
                  )}
                  {selectedIssue.solutionReviewFeedback && (
                    <p className="text-[#B91C1C] mt-1 font-bold">Feedback: {selectedIssue.solutionReviewFeedback}</p>
                  )}
                </div>

                {canManageSelectedIssue && selectedIssue.status === 'under_review' && (
                  <div className="space-y-3 pt-3 border-t border-[#D1D5DB]">
                    <button
                      type="button"
                      disabled={submittingClose}
                      onClick={handleApproveVolunteerSolution}
                      className="w-full min-h-[56px] bg-[#15803D] text-white rounded-[6px] text-[18px] font-bold px-6 py-3 flex items-center justify-center gap-3 disabled:opacity-60"
                    >
                      <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.officialApproveAndCloseBtn}</span>
                    </button>

                    <button
                      type="button"
                      disabled={submittingClose}
                      onClick={() => handleStartRework(selectedIssue)}
                      className="w-full min-h-[56px] border border-[#B91C1C] bg-white text-[#B91C1C] rounded-[6px] text-[18px] font-bold px-6 py-3 flex items-center justify-center gap-3 disabled:opacity-60"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.officialRejectSolutionBtn}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Close Issue or Show Closed Details */}
            {selectedIssue.status === 'closed' ? (
              <div className="border border-[#15803D] rounded-[6px] p-5 bg-[#F3F4F6] space-y-3">
                <h2 className="text-[24px] font-bold text-[#15803D]">
                  {t.officialResolutionHeading}
                </h2>
                <p className="text-[18px] font-normal text-[#111827]">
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
            ) : canManageSelectedIssue ? (
              <form
                onSubmit={handleCloseIssue}
                className="border border-[#D1D5DB] rounded-[6px] p-5 space-y-4 bg-[#F3F4F6]"
              >
                <h2 className="text-[24px] font-bold text-[#111827]">
                  {t.closeIssueHeading}
                </h2>

                <div>
                  <label
                    htmlFor="closing-note"
                    className="block text-[18px] font-bold text-[#111827] mb-2"
                  >
                    {t.closingNoteLabel}
                  </label>
                  <textarea
                    id="closing-note"
                    rows={4}
                    required
                    minLength={MIN_CLOSING_NOTE_LENGTH}
                    value={closingNote}
                    onChange={(e) => setClosingNote(e.target.value)}
                    placeholder={t.closingNotePlaceholder}
                    className="w-full border border-[#D1D5DB] rounded-[6px] p-3 text-[18px] font-normal bg-white text-[#111827]"
                  />
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => closingPhotoInputRef.current?.click()}
                    className="w-full min-h-[56px] border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] text-[18px] font-bold px-4 py-3 flex items-center justify-center gap-3"
                  >
                    <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t.closingPhotoLabel}</span>
                  </button>
                  <input
                    ref={closingPhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleClosingPhotoPick}
                    className="hidden"
                  />
                  {closingPhotoPreview && (
                    <img
                      src={closingPhotoPreview}
                      alt={t.closingPhotoLabel}
                      className="mt-3 w-full h-44 object-cover border border-[#D1D5DB] rounded-[6px]"
                    />
                  )}
                </div>

                {closingError && (
                  <p className="text-[18px] text-[#B91C1C] font-bold">{closingError}</p>
                )}

                <button
                  type="submit"
                  disabled={submittingClose}
                  className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-6 py-3 flex items-center justify-center gap-3 disabled:opacity-60"
                >
                  <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.markAsClosedBtn}</span>
                </button>
              </form>
            ) : (
              <div className="border border-[#D1D5DB] rounded-[6px] p-5 bg-[#F3F4F6]">
                <p className="text-[18px] font-bold text-[#111827]">
                  {t.viewOnlyPanchayatNotice}
                </p>
              </div>
            )}

            {/* Moderation controls: Hide issue & Block device */}
            {canManageSelectedIssue && (
              <div className="border border-[#D1D5DB] rounded-[6px] p-5 space-y-3 bg-[#F3F4F6]">
                <button
                  type="button"
                  disabled={updatingModeration}
                  onClick={() => handleToggleHidden(selectedIssue)}
                  className="w-full min-h-[56px] border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] text-[18px] font-bold px-4 py-3 flex items-center justify-center gap-3"
                >
                  {selectedIssue.hidden ? (
                    <>
                      <Eye className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.showIssueBtn}</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.hideIssueBtn}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={updatingModeration}
                  onClick={() =>
                    handleToggleDeviceBlock(
                      selectedIssue.reporterUid,
                      selectedIssue.panchayatId,
                      reporterBlocked
                    )
                  }
                  className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-4 py-3 flex items-center justify-center gap-3"
                >
                  <Ban className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    {reporterBlocked ? t.unblockDeviceBtn : t.blockDeviceBtn}
                  </span>
                </button>
              </div>
            )}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#111827] pb-12">
      {/* Header */}
      <header className="bg-[#1E3A5F] text-white">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-[24px] font-bold text-white">
            {panchayat ? panchayat.name : t.officialDashboardTitle}
          </h1>
          {panchayat && (
            <span className="text-[18px] font-normal text-white">
              {panchayat.taluk}, {panchayat.district}
            </span>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        {/* Grouped secondary actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {official.role === 'admin' && (
              <button
                type="button"
                onClick={() => {
                  setShowAdminPanel((v) => !v);
                  setShowNotifications(false);
                  setShowBlockedDevices(false);
                }}
                className="min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] px-4 py-2 text-[18px] font-bold inline-flex items-center gap-2"
              >
                <Building2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t.manageAdminBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setShowNotifications((v) => !v);
                setShowBlockedDevices(false);
                setShowAdminPanel(false);
              }}
              className="min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] px-4 py-2 text-[18px] font-bold inline-flex items-center gap-2"
            >
              <Bell className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.notificationsBtn}</span>
              <span className="tabular-nums font-bold">({unreadCount})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowBlockedDevices((v) => !v);
                setShowNotifications(false);
                setShowAdminPanel(false);
              }}
              className="min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] px-4 py-2 text-[18px] font-bold inline-flex items-center gap-2"
            >
              <Ban className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.viewBlockedDevicesBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] px-4 py-2 text-[18px] font-bold inline-flex items-center gap-2"
            >
              <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.signOutBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleClearAllIssues}
              className="min-h-[56px] border border-[#B91C1C] bg-white text-[#B91C1C] rounded-[6px] px-4 py-2 text-[18px] font-bold inline-flex items-center gap-2"
            >
              <Trash2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.clearAllIssuesBtn}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadAll();
            }}
            className="min-h-[56px] border border-[#1E3A5F] bg-white text-[#1E3A5F] rounded-[6px] px-4 py-2 text-[18px] font-bold inline-flex items-center gap-2"
          >
            <RefreshCw className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t.refreshBtn}</span>
          </button>
        </div>

        {/* Notifications panel */}
        {showNotifications && (
          <section className="border border-[#D1D5DB] rounded-[6px] p-4 bg-[#F3F4F6] space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-[24px] font-bold text-[#111827]">
                {t.notificationsBtn}
              </h2>
              {manageableUnreadNotifications.length > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] px-4 py-2 text-[18px] font-bold"
                >
                  {t.markAllRead}
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <p className="text-[18px] font-normal text-[#374151]">{t.noNotifications}</p>
            ) : (
              <ul className="divide-y divide-[#D1D5DB] bg-white border border-[#D1D5DB] rounded-[6px] px-4">
                {notifications.map((n) => {
                  const targetIssue = issues.find((i) => i.id === n.issueId);
                  return (
                    <li key={n.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p
                          className={`text-[18px] ${
                            n.read ? 'font-normal text-[#374151]' : 'font-bold text-[#111827]'
                          }`}
                        >
                          {n.message}
                        </p>
                        <p className="text-[18px] font-normal text-[#374151] tabular-nums">
                          {getPanchayatDisplayName(n.panchayatId)} · {formatDate(n.createdAt)}
                        </p>
                      </div>
                      {targetIssue && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowNotifications(false);
                            openIssueDetail(targetIssue);
                          }}
                          className="min-h-[56px] px-4 bg-[#1E3A5F] text-white rounded-[6px] font-bold text-[18px]"
                        >
                          {t.issueDetailsTitle}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {/* Blocked devices panel */}
        {showBlockedDevices && (
          <section className="border border-[#D1D5DB] rounded-[6px] p-4 bg-[#F3F4F6] space-y-3">
            <h2 className="text-[24px] font-bold text-[#111827]">
              {t.blockedDevicesTitle}
            </h2>
            {blockedDevices.length === 0 ? (
              <p className="text-[18px] font-normal text-[#374151]">{t.noBlockedDevices}</p>
            ) : (
              <ul className="divide-y divide-[#D1D5DB] bg-white border border-[#D1D5DB] rounded-[6px] px-4">
                {blockedDevices.map((d) => (
                  <li
                    key={d.uid}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="text-[18px] font-normal text-[#111827] tabular-nums">
                      <span className="font-bold">{getPanchayatDisplayName(d.panchayatId)}</span>
                      <span> · {t.deviceLabel}: {d.uid.slice(0, 14)}</span>
                    </div>
                    {canManagePanchayat(d.panchayatId) && (
                      <button
                        type="button"
                        disabled={updatingModeration}
                        onClick={() => handleToggleDeviceBlock(d.uid, d.panchayatId, true)}
                        className="min-h-[56px] px-4 bg-[#1E3A5F] text-white rounded-[6px] font-bold text-[18px]"
                      >
                        {t.unblockDeviceBtn}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Admin Panel: Add Panchayats & Officials */}
        {showAdminPanel && canManageAll && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add Panchayat */}
            <div className="border border-[#D1D5DB] rounded-[6px] p-5 bg-[#F3F4F6] space-y-4">
              <h2 className="text-[24px] font-bold text-[#111827]">
                {t.addPanchayatTitle}
              </h2>
              <form onSubmit={handleCreatePanchayat} className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-panchayat-name"
                    className="block text-[18px] font-bold text-[#111827] mb-1"
                  >
                    {t.panchayatNameLabel}
                  </label>
                  <input
                    id="admin-panchayat-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={newPanchayatName}
                    onChange={(e) => setNewPanchayatName(e.target.value)}
                    className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="admin-district"
                      className="block text-[18px] font-bold text-[#111827] mb-1"
                    >
                      {t.districtLabel}
                    </label>
                    <input
                      id="admin-district"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={newDistrict}
                      onChange={(e) => setNewDistrict(e.target.value)}
                      className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="admin-taluk"
                      className="block text-[18px] font-bold text-[#111827] mb-1"
                    >
                      {t.talukLabel}
                    </label>
                    <input
                      id="admin-taluk"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={newTaluk}
                      onChange={(e) => setNewTaluk(e.target.value)}
                      className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={locatingPanchayat}
                  onClick={handleUseLocationForPanchayat}
                  className="w-full min-h-[56px] border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] px-4 py-2 text-[18px] font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <MapPin className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.useCurrentLocationBtn}</span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="admin-lat"
                      className="block text-[18px] font-bold text-[#111827] mb-1"
                    >
                      {t.latitudeLabel}
                    </label>
                    <input
                      id="admin-lat"
                      type="number"
                      step="any"
                      required
                      value={newLat}
                      onChange={(e) => setNewLat(e.target.value)}
                      className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827] tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="admin-lng"
                      className="block text-[18px] font-bold text-[#111827] mb-1"
                    >
                      {t.longitudeLabel}
                    </label>
                    <input
                      id="admin-lng"
                      type="number"
                      step="any"
                      required
                      value={newLng}
                      onChange={(e) => setNewLng(e.target.value)}
                      className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827] tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="admin-radius"
                      className="block text-[18px] font-bold text-[#111827] mb-1"
                    >
                      {t.radiusMetersLabel}
                    </label>
                    <input
                      id="admin-radius"
                      type="number"
                      min={100}
                      max={100000}
                      required
                      value={newRadius}
                      onChange={(e) => setNewRadius(e.target.value)}
                      className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827] tabular-nums"
                    />
                  </div>
                </div>

                {panchayatMsg && (
                  <p
                    className={`text-[18px] font-bold ${
                      panchayatMsg.ok ? 'text-[#15803D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {panchayatMsg.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingPanchayat}
                  className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] px-4 py-3 text-[18px] font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{savingPanchayat ? t.addingBtn : t.addPanchayatBtn}</span>
                </button>
              </form>

              <div className="pt-4 border-t border-[#D1D5DB] space-y-3">
                <label
                  htmlFor="admin-search-panchayats"
                  className="block text-[18px] font-bold text-[#111827]"
                >
                  {t.managePanchayatsTitle} ({panchayats.length})
                </label>
                <input
                  id="admin-search-panchayats"
                  type="search"
                  value={panchayatSearchQuery}
                  onChange={(e) => setPanchayatSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                />
                <ul className="divide-y divide-[#D1D5DB] bg-white border border-[#D1D5DB] rounded-[6px] px-3 max-h-48 overflow-y-auto text-[18px]">
                  {adminPreviewPanchayats.map((p) => (
                    <li key={p.id} className="py-2 text-[#111827]">
                      <span className="font-bold">{p.name}</span>
                      <span className="font-normal text-[#374151]"> — {p.taluk}, {p.district}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Add Official */}
            <div className="border border-[#D1D5DB] rounded-[6px] p-5 bg-[#F3F4F6] space-y-4">
              <h2 className="text-[24px] font-bold text-[#111827]">
                {t.addOfficialTitle}
              </h2>

              {getBackendMode() === 'local' ? (
                <p className="text-[18px] text-[#B91C1C] font-bold">
                  {t.firebaseAuthDisabledHelp}
                </p>
              ) : (
                <form onSubmit={handleCreateOfficial} className="space-y-4">
                  <div>
                    <label
                      htmlFor="admin-official-name"
                      className="block text-[18px] font-bold text-[#111827] mb-1"
                    >
                      {t.officialNameLabel}
                    </label>
                    <input
                      id="admin-official-name"
                      type="text"
                      required
                      minLength={1}
                      maxLength={100}
                      value={newOfficialName}
                      onChange={(e) => setNewOfficialName(e.target.value)}
                      className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-official-district"
                      className="block text-[18px] font-bold text-[#111827] mb-1"
                    >
                      {t.districtLabel}
                    </label>
                    <select
                      id="admin-official-district"
                      value={adminSelectedDistrict}
                      onChange={(e) => {
                        const dist = e.target.value;
                        setAdminSelectedDistrict(dist);
                        const firstInDist = panchayats.find((p) => p.district === dist);
                        if (firstInDist) {
                          setNewOfficialPanchayatId(firstInDist.id);
                        }
                      }}
                      className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                    >
                      {adminDistricts.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-official-panchayat"
                      className="block text-[18px] font-bold text-[#111827] mb-1"
                    >
                      {t.selectPanchayatLabel}
                    </label>
                    <select
                      id="admin-official-panchayat"
                      required
                      value={newOfficialPanchayatId}
                      onChange={(e) => setNewOfficialPanchayatId(e.target.value)}
                      className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                    >
                      {adminDistrictPanchayats.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.taluk})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-official-email"
                      className="block text-[18px] font-bold text-[#111827] mb-1"
                    >
                      {t.emailLabel}
                    </label>
                    <input
                      id="admin-official-email"
                      type="email"
                      required
                      autoComplete="off"
                      value={newOfficialEmail}
                      onChange={(e) => setNewOfficialEmail(e.target.value)}
                      className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-official-password"
                      className="block text-[18px] font-bold text-[#111827] mb-1"
                    >
                      {t.officialPasswordHint}
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="admin-official-password"
                        type={showNewOfficialPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={newOfficialPassword}
                        onChange={(e) => setNewOfficialPassword(e.target.value)}
                        className="flex-1 min-w-0 min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewOfficialPassword((v) => !v)}
                        className="min-h-[56px] px-4 border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] text-[18px] font-bold inline-flex items-center gap-2 shrink-0"
                      >
                        {showNewOfficialPassword ? (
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

                  {officialMsg && (
                    <p
                      className={`text-[18px] font-bold ${
                        officialMsg.ok ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {officialMsg.text}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={savingOfficial}
                    className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] px-4 py-3 text-[18px] font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <UserPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{savingOfficial ? t.addingBtn : t.addOfficialBtn}</span>
                  </button>
                </form>
              )}
            </div>
          </section>
        )}

        {/* Summary counts */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => setStatusFilter((prev) => (prev === 'open' ? 'all' : 'open'))}
            className={`text-left rounded-[6px] p-4 min-h-[56px] ${
              statusFilter === 'open'
                ? 'border-2 border-[#1E3A5F] bg-[#F3F4F6]'
                : 'border border-[#D1D5DB] bg-white'
            }`}
          >
            <p className="text-[18px] font-bold text-[#1E3A5F]">
              {t.summaryOpen}
            </p>
            <p className="mt-1 text-[32px] font-bold text-[#111827] tabular-nums">
              {counts.open}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter((prev) => (prev === 'under_review' ? 'all' : 'under_review'))}
            className={`text-left rounded-[6px] p-4 min-h-[56px] ${
              statusFilter === 'under_review'
                ? 'border-2 border-[#1E3A5F] bg-[#F3F4F6]'
                : 'border border-[#D1D5DB] bg-white'
            }`}
          >
            <p className="text-[18px] font-bold text-[#1E3A5F]">
              {t.filterUnderReview}
            </p>
            <p className="mt-1 text-[32px] font-bold text-[#1E3A5F] tabular-nums">
              {counts.underReview}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter((prev) => (prev === 'overdue' ? 'all' : 'overdue'))}
            className={`text-left rounded-[6px] p-4 min-h-[56px] ${
              statusFilter === 'overdue'
                ? 'border-2 border-[#B91C1C] bg-[#F3F4F6]'
                : 'border border-[#D1D5DB] bg-white'
            }`}
          >
            <p className="text-[18px] font-bold text-[#B91C1C]">
              {t.summaryOverdue}
            </p>
            <p className="mt-1 text-[32px] font-bold text-[#B91C1C] tabular-nums">
              {counts.overdue}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter((prev) => (prev === 'closed' ? 'all' : 'closed'))}
            className={`text-left rounded-[6px] p-4 min-h-[56px] ${
              statusFilter === 'closed'
                ? 'border-2 border-[#15803D] bg-[#F3F4F6]'
                : 'border border-[#D1D5DB] bg-white'
            }`}
          >
            <p className="text-[18px] font-bold text-[#15803D]">
              {t.summaryClosed}
            </p>
            <p className="mt-1 text-[32px] font-bold text-[#15803D] tabular-nums">
              {counts.closed}
            </p>
          </button>
        </section>

        {/* Citizen Reports Organizer & Table */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-[24px] font-bold text-[#111827]">
              {t.citizenReportsHeading}
            </h2>

            <div className="w-full sm:w-auto flex flex-wrap items-end gap-4">
              <div className="w-full sm:w-72">
                <label
                  htmlFor="official-panchayat-filter"
                  className="block text-[18px] font-bold text-[#111827] mb-1"
                >
                  {t.panchayatLabel}
                </label>
                <select
                  id="official-panchayat-filter"
                  value={panchayatFilter}
                  onChange={(e) => setPanchayatFilter(e.target.value)}
                  className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] px-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                >
                  <option value="all">
                    {t.allPanchayatsOption} ({issues.length})
                  </option>
                  {panchayatFilterOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name} ({opt.count})
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-full sm:w-72">
                <label
                  htmlFor="official-issue-search"
                  className="block text-[18px] font-bold text-[#111827] mb-1"
                >
                  {t.searchLabel}
                </label>
                <div className="relative">
                  <Search
                    className="w-5 h-5 text-[#374151] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="official-issue-search"
                    type="search"
                    value={issueSearchQuery}
                    onChange={(e) => setIssueSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="w-full min-h-[56px] border border-[#D1D5DB] rounded-[6px] pl-10 pr-3 py-2 text-[18px] font-normal bg-white text-[#111827]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-b border-[#D1D5DB] flex flex-wrap gap-2">
            {(
              [
                { key: 'all', label: t.filterAll, count: panchayatScopedIssues.length },
                { key: 'open', label: t.filterOpen, count: counts.open },
                { key: 'under_review', label: t.filterUnderReview, count: counts.underReview },
                { key: 'overdue', label: t.filterOverdue, count: counts.overdue },
                { key: 'closed', label: t.filterClosed, count: counts.closed },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`min-h-[56px] px-4 py-2 text-[18px] font-bold border-b-4 tabular-nums ${
                    active
                      ? 'border-[#1E3A5F] text-[#1E3A5F]'
                      : 'border-transparent text-[#374151]'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="py-12 text-center text-[18px] font-normal text-[#374151]">
              {t.loadingIssues}
            </div>
          ) : error ? (
            <div className="py-10 text-center space-y-4">
              <p className="text-[18px] text-[#B91C1C] font-bold">{t.loadError}</p>
              <button
                type="button"
                onClick={loadAll}
                className="min-h-[56px] inline-flex items-center gap-2 bg-[#1E3A5F] text-white rounded-[6px] px-6 py-3 text-[18px] font-bold"
              >
                <RefreshCw className="w-5 h-5" aria-hidden="true" />
                <span>{t.tryAgain}</span>
              </button>
            </div>
          ) : filteredIssues.length === 0 ? (
            <div className="py-12 text-center border border-[#D1D5DB] rounded-[6px] bg-[#F3F4F6] text-[18px] font-normal text-[#374151]">
              {t.noIssuesYet}
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#D1D5DB] rounded-[6px] bg-white">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D1D5DB] bg-[#F3F4F6] text-[18px] font-bold text-[#111827]">
                    <th className="p-3">{t.colPhoto}</th>
                    <th className="p-3">{t.colPanchayat}</th>
                    <th className="p-3">{t.colDescription}</th>
                    <th className="p-3">{t.colLocation}</th>
                    <th className="p-3">{t.colDateReported}</th>
                    <th className="p-3">{t.colDaysLeft}</th>
                    <th className="p-3">{t.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D1D5DB] text-[18px] font-normal">
                  {filteredIssues.map((issue) => {
                    const issuePanchayat = panchayatById.get(issue.panchayatId);
                    return (
                      <tr
                        key={issue.id}
                        onClick={() => openIssueDetail(issue)}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openIssueDetail(issue);
                          }
                        }}
                        className={`cursor-pointer hover:bg-[#F3F4F6] ${
                          issue.status === 'overdue' ? 'border-l-4 border-l-[#B91C1C]' : ''
                        }`}
                      >
                        <td className="p-3 w-24 align-top">
                          <img
                            src={issue.photoUrl}
                            alt={issue.description || t.voiceNoteAttached}
                            referrerPolicy="no-referrer"
                            className="w-16 h-16 object-cover border border-[#D1D5DB] rounded-[6px]"
                          />
                        </td>
                        <td className="p-3 align-top min-w-[180px]">
                          <p className="font-bold text-[#111827]">
                            {issuePanchayat ? issuePanchayat.name : issue.panchayatId}
                          </p>
                          {issuePanchayat && (
                            <p className="text-[18px] font-normal text-[#374151]">
                              {issuePanchayat.taluk}, {issuePanchayat.district}
                            </p>
                          )}
                        </td>
                        <td className="p-3 max-w-sm align-top">
                          <p className="font-bold text-[#111827] truncate">
                            {issue.description || t.voiceNoteAttached}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-4 text-[18px] font-normal text-[#374151]">
                            {issue.audioUrl && (
                              <span className="inline-flex items-center gap-1.5 font-bold text-[#1E3A5F]">
                                <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                                <span>{t.audioAttachedLabel}</span>
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1.5 tabular-nums">
                              <ThumbsUp className="w-5 h-5 shrink-0" aria-hidden="true" />
                              <span>{issue.supportCount}</span>
                            </span>
                            {issue.hidden && (
                              <span className="font-bold text-[#B91C1C]">
                                {t.hiddenLabel}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 whitespace-nowrap align-top">
                          <div className="inline-flex items-center gap-1.5 text-[#374151] tabular-nums">
                            <MapPin className="w-5 h-5 shrink-0 text-[#1E3A5F]" aria-hidden="true" />
                            <span>
                              {issue.lat.toFixed(4)}, {issue.lng.toFixed(4)}
                            </span>
                          </div>
                          <div>
                            <a
                              href={`https://www.google.com/maps?q=${issue.lat},${issue.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="min-h-[56px] inline-flex items-center gap-1.5 text-[18px] font-bold text-[#1E3A5F] underline underline-offset-4"
                            >
                              <span>{t.openInMaps}</span>
                              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                            </a>
                          </div>
                        </td>
                        <td className="p-3 text-[#374151] whitespace-nowrap tabular-nums align-top">
                          {formatDate(issue.createdAt)}
                        </td>
                        <td className="p-3 text-[#374151] whitespace-nowrap tabular-nums align-top">
                          {renderDaysLeft(issue)}
                        </td>
                        <td className="p-3 whitespace-nowrap font-bold align-top">
                          {issue.status === 'overdue' ? (
                            <span className="inline-flex items-center gap-1.5 text-[#B91C1C]">
                              <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                              <span>{t.statusOverdue}</span>
                            </span>
                          ) : issue.status === 'under_review' ? (
                            <span className="inline-flex items-center gap-1.5 text-[#1E3A5F]">
                              <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
                              <span>{t.statusUnderReview}</span>
                            </span>
                          ) : issue.status === 'closed' ? (
                            <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                              <span>{t.statusClosed}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[#1E3A5F]">
                              <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
                              <span>{t.statusOpen}</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
