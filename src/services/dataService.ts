import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  DUE_SOON_THRESHOLD_DAYS,
  ISSUE_DEADLINE_DAYS,
} from '../config/spamConfig';
import {
  getCachedKarnatakaPanchayats,
  loadKarnatakaPanchayats,
} from '../data/karnatakaPanchayats';
import { SAMPLE_PANCHAYATS } from '../data/samplePanchayats';
import {
  auth,
  db,
  getSecondaryAuth,
  handleFirestoreError,
  OperationType,
  storage,
  testFirestoreConnection,
} from '../lib/firebase';
import { blobToDataUrl } from '../lib/media';
import {
  DeviceRecord,
  Issue,
  LanguageCode,
  OfficialAccount,
  OfficialNotification,
  Panchayat,
  VolunteerRegistration,
} from '../types';

export type BackendMode = 'firebase' | 'local';

const LOCAL_KEYS = {
  DEVICE_ID: 'pi_local_device_id',
  PANCHAYATS: 'pi_local_panchayats',
  ISSUES: 'pi_local_issues',
  SUPPORTERS: 'pi_local_supporters', // Record<issueId, string[]>
  DEVICES: 'pi_local_devices', // Record<uid, DeviceRecord>
  NOTIFICATIONS: 'pi_local_notifications',
  DEMO_OFFICIAL: 'pi_local_demo_official',
  VOLUNTEER_REGISTRATIONS: 'pi_local_volunteer_registrations',
};

let currentMode: BackendMode = 'firebase';

export function getBackendMode(): BackendMode {
  return currentMode;
}

function getOrCreateLocalDeviceId(): string {
  let id = localStorage.getItem(LOCAL_KEYS.DEVICE_ID);
  if (!id) {
    id = `dev_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    localStorage.setItem(LOCAL_KEYS.DEVICE_ID, id);
  }
  return id;
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function toMillis(val: unknown): number {
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function mapIssueDoc(id: string, data: Record<string, unknown>): Issue {
  return {
    id,
    panchayatId: String(data.panchayatId || ''),
    reporterUid: String(data.reporterUid || ''),
    photoUrl: String(data.photoUrl || ''),
    audioUrl: data.audioUrl ? String(data.audioUrl) : null,
    description: String(data.description || ''),
    language: (data.language as LanguageCode) || 'en',
    lat: Number(data.lat || 0),
    lng: Number(data.lng || 0),
    createdAt: toMillis(data.createdAt),
    dueAt: toMillis(data.dueAt),
    updatedAt: toMillis(data.updatedAt),
    status: (data.status as Issue['status']) || 'open',
    supportCount: Number(data.supportCount || 1),
    hidden: Boolean(data.hidden),
    closingNote: data.closingNote ? String(data.closingNote) : null,
    closingPhotoUrl: data.closingPhotoUrl ? String(data.closingPhotoUrl) : null,
    closedBy: data.closedBy ? String(data.closedBy) : null,
    closedAt: data.closedAt ? toMillis(data.closedAt) : null,
    solutionNote: data.solutionNote ? String(data.solutionNote) : null,
    solutionPhotoUrl: data.solutionPhotoUrl ? String(data.solutionPhotoUrl) : null,
    solutionVolunteerUid: data.solutionVolunteerUid ? String(data.solutionVolunteerUid) : null,
    solutionVolunteerName: data.solutionVolunteerName ? String(data.solutionVolunteerName) : null,
    solutionSubmittedAt: data.solutionSubmittedAt ? toMillis(data.solutionSubmittedAt) : null,
    solutionReviewStatus: (data.solutionReviewStatus as Issue['solutionReviewStatus']) || null,
    solutionReviewFeedback: data.solutionReviewFeedback ? String(data.solutionReviewFeedback) : null,
  };
}

function mapDeviceDoc(id: string, data: Record<string, unknown>): DeviceRecord {
  return {
    uid: id,
    panchayatId: String(data.panchayatId || ''),
    blocked: Boolean(data.blocked),
    blockedAt: data.blockedAt ? toMillis(data.blockedAt) : null,
    blockedBy: data.blockedBy ? String(data.blockedBy) : null,
    lastReportAt: data.lastReportAt ? toMillis(data.lastReportAt) : null,
  };
}

function mapNotificationDoc(id: string, data: Record<string, unknown>): OfficialNotification {
  return {
    id,
    panchayatId: String(data.panchayatId || ''),
    issueId: String(data.issueId || ''),
    type: data.type === 'overdue' ? 'overdue' : 'due_soon',
    message: String(data.message || ''),
    read: Boolean(data.read),
    createdAt: toMillis(data.createdAt),
  };
}

export async function initializeCitizenSession(): Promise<{ uid: string; mode: BackendMode }> {
  const connected = await testFirestoreConnection();
  if (!connected) {
    currentMode = 'local';
    return { uid: getOrCreateLocalDeviceId(), mode: 'local' };
  }

  try {
    const existingUser = await new Promise<User | null>((resolve) => {
      const unsub = onAuthStateChanged(auth, (u) => {
        unsub();
        resolve(u);
      });
    });

    if (existingUser) {
      currentMode = 'firebase';
      return { uid: existingUser.uid, mode: 'firebase' };
    }

    const cred = await signInAnonymously(auth);
    currentMode = 'firebase';
    return { uid: cred.user.uid, mode: 'firebase' };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/operation-not-allowed' ||
      code === 'auth/admin-restricted-operation' ||
      code === 'auth/configuration-not-found' ||
      code === 'auth/network-request-failed'
    ) {
      console.warn('Firebase Anonymous Auth unavailable, using clean local fallback:', code);
      currentMode = 'local';
      return { uid: getOrCreateLocalDeviceId(), mode: 'local' };
    }
    console.warn('Falling back to local device mode:', err);
    currentMode = 'local';
    return { uid: getOrCreateLocalDeviceId(), mode: 'local' };
  }
}

async function ensureSamplePanchayatsSeeded(): Promise<void> {
  for (const p of SAMPLE_PANCHAYATS) {
    const refDoc = doc(db, 'panchayats', p.id);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        name: p.name,
        district: p.district,
        taluk: p.taluk,
        centerLat: p.centerLat,
        centerLng: p.centerLng,
        radiusMeters: p.radiusMeters,
        isSample: p.isSample,
      });
    }
  }
}

function mergePanchayatLists(base: Panchayat[], extras: Panchayat[]): Panchayat[] {
  const byId = new Map<string, Panchayat>();
  for (const p of base) {
    byId.set(p.id, p);
  }
  for (const p of extras) {
    // Skip legacy sample placeholders once real Karnataka dataset is loaded
    if (base.length > 10 && p.isSample) continue;
    byId.set(p.id, p);
  }
  return Array.from(byId.values());
}

export async function getPanchayats(): Promise<Panchayat[]> {
  const karnatakaList = await loadKarnatakaPanchayats().catch(() => []);

  if (currentMode === 'local') {
    const existing = readLocalJson<Panchayat[]>(LOCAL_KEYS.PANCHAYATS, []);
    if (karnatakaList.length > 0) {
      return mergePanchayatLists(karnatakaList, existing);
    }
    if (existing.length === 0) {
      writeLocalJson(LOCAL_KEYS.PANCHAYATS, SAMPLE_PANCHAYATS);
      return SAMPLE_PANCHAYATS;
    }
    return existing;
  }

  try {
    const q = query(
      collection(db, 'panchayats'),
      where('radiusMeters', '>', 0),
      limit(200)
    );
    const snap = await getDocs(q);
    const firestoreList: Panchayat[] = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Panchayat, 'id'>),
    }));

    if (karnatakaList.length > 0) {
      return mergePanchayatLists(karnatakaList, firestoreList);
    }
    if (firestoreList.length === 0) {
      await ensureSamplePanchayatsSeeded();
      return SAMPLE_PANCHAYATS;
    }
    return firestoreList;
  } catch (err) {
    console.warn('Could not read panchayats from Firestore:', err);
    return karnatakaList.length > 0 ? karnatakaList : SAMPLE_PANCHAYATS;
  }
}

async function ensurePanchayatInFirestore(panchayatId: string): Promise<void> {
  const pRef = doc(db, 'panchayats', panchayatId);
  try {
    const pSnap = await getDoc(pRef);
    if (pSnap.exists()) return;

    let cached = getCachedKarnatakaPanchayats();
    if (cached.length === 0) {
      cached = await loadKarnatakaPanchayats().catch(() => []);
    }

    const match =
      cached.find((p) => p.id === panchayatId) ||
      SAMPLE_PANCHAYATS.find((p) => p.id === panchayatId);
    if (!match) return;

    await setDoc(pRef, {
      name: match.name.slice(0, 120),
      district: match.district.slice(0, 80),
      taluk: match.taluk.slice(0, 80),
      centerLat: match.centerLat,
      centerLng: match.centerLng,
      radiusMeters: match.radiusMeters,
      isSample: Boolean(match.isSample),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `panchayats/${panchayatId}`);
  }
}

export async function registerDeviceForPanchayat(uid: string, panchayatId: string): Promise<void> {
  if (currentMode === 'local') {
    const devices = readLocalJson<Record<string, DeviceRecord>>(LOCAL_KEYS.DEVICES, {});
    if (!devices[uid]) {
      devices[uid] = {
        uid,
        panchayatId,
        blocked: false,
        blockedAt: null,
        blockedBy: null,
        lastReportAt: null,
      };
    } else {
      devices[uid].panchayatId = panchayatId;
    }
    writeLocalJson(LOCAL_KEYS.DEVICES, devices);
    return;
  }

  await ensurePanchayatInFirestore(panchayatId);

  const deviceRef = doc(db, 'devices', uid);
  try {
    const existing = await getDoc(deviceRef);
    if (!existing.exists()) {
      await setDoc(deviceRef, {
        uid,
        panchayatId,
        blocked: false,
        blockedAt: null,
        blockedBy: null,
        lastReportAt: null,
      });
    } else {
      const data = existing.data();
      if (data.panchayatId !== panchayatId) {
        await updateDoc(deviceRef, { panchayatId });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `devices/${uid}`);
  }
}

export async function getDeviceRecord(uid: string): Promise<DeviceRecord | null> {
  if (currentMode === 'local') {
    const devices = readLocalJson<Record<string, DeviceRecord>>(LOCAL_KEYS.DEVICES, {});
    return devices[uid] || null;
  }

  try {
    const snap = await getDoc(doc(db, 'devices', uid));
    if (!snap.exists()) return null;
    return mapDeviceDoc(snap.id, snap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `devices/${uid}`);
  }
}

export async function listIssuesForPanchayat(
  panchayatId: string,
  includeHidden: boolean = false
): Promise<Issue[]> {
  if (currentMode === 'local') {
    const all = readLocalJson<Issue[]>(LOCAL_KEYS.ISSUES, []);
    return all
      .filter((i) => i.panchayatId === panchayatId && (includeHidden || !i.hidden))
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  const path = 'issues';
  try {
    const q = includeHidden
      ? query(collection(db, path), where('panchayatId', '==', panchayatId), limit(200))
      : query(
          collection(db, path),
          where('panchayatId', '==', panchayatId),
          where('hidden', '==', false),
          limit(200)
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapIssueDoc(d.id, d.data()))
      .filter((i) => i.panchayatId === panchayatId)
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listAllIssuesForOfficial(): Promise<Issue[]> {
  if (currentMode === 'local') {
    const all = readLocalJson<Issue[]>(LOCAL_KEYS.ISSUES, []);
    return [...all].sort((a, b) => b.createdAt - a.createdAt);
  }

  const path = 'issues';
  try {
    const q = query(collection(db, path), limit(500));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapIssueDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listMyIssues(panchayatId: string, uid: string): Promise<Issue[]> {
  if (currentMode === 'local') {
    const all = readLocalJson<Issue[]>(LOCAL_KEYS.ISSUES, []);
    return all
      .filter((i) => i.panchayatId === panchayatId && i.reporterUid === uid)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  const path = 'issues';
  try {
    const q = query(
      collection(db, path),
      where('panchayatId', '==', panchayatId),
      where('reporterUid', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapIssueDoc(d.id, d.data()))
      .filter((i) => i.panchayatId === panchayatId)
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

async function uploadMediaBlob(
  blob: Blob,
  storagePath: string
): Promise<string> {
  if (currentMode === 'local') {
    return blobToDataUrl(blob);
  }

  try {
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, blob, { contentType: blob.type || 'application/octet-stream' });
    return await getDownloadURL(storageRef);
  } catch (err) {
    console.warn('Firebase Storage upload unavailable, falling back to inline compressed media:', err);
    return blobToDataUrl(blob);
  }
}

export async function createIssue(params: {
  panchayatId: string;
  reporterUid: string;
  photoBlob: Blob;
  audioBlob: Blob | null;
  description: string;
  language: LanguageCode;
  lat: number;
  lng: number;
}): Promise<Issue> {
  const issueId = `iss_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();
  const dueMs = now + ISSUE_DEADLINE_DAYS * 24 * 60 * 60 * 1000;

  const photoUrl = await uploadMediaBlob(
    params.photoBlob,
    `panchayats/${params.panchayatId}/issues/${issueId}/photo.jpg`
  );

  let audioUrl: string | null = null;
  if (params.audioBlob) {
    audioUrl = await uploadMediaBlob(
      params.audioBlob,
      `panchayats/${params.panchayatId}/issues/${issueId}/voice.webm`
    );
  }

  if (currentMode === 'local') {
    const newIssue: Issue = {
      id: issueId,
      panchayatId: params.panchayatId,
      reporterUid: params.reporterUid,
      photoUrl,
      audioUrl,
      description: params.description.trim(),
      language: params.language,
      lat: params.lat,
      lng: params.lng,
      createdAt: now,
      dueAt: dueMs,
      updatedAt: now,
      status: 'open',
      supportCount: 1,
      hidden: false,
      closingNote: null,
      closingPhotoUrl: null,
      closedBy: null,
      closedAt: null,
    };
    const all = readLocalJson<Issue[]>(LOCAL_KEYS.ISSUES, []);
    all.unshift(newIssue);
    writeLocalJson(LOCAL_KEYS.ISSUES, all);

    const devices = readLocalJson<Record<string, DeviceRecord>>(LOCAL_KEYS.DEVICES, {});
    devices[params.reporterUid] = {
      uid: params.reporterUid,
      panchayatId: params.panchayatId,
      blocked: devices[params.reporterUid]?.blocked ?? false,
      blockedAt: devices[params.reporterUid]?.blockedAt ?? null,
      blockedBy: devices[params.reporterUid]?.blockedBy ?? null,
      lastReportAt: now,
    };
    writeLocalJson(LOCAL_KEYS.DEVICES, devices);
    return newIssue;
  }

  const issueRef = doc(db, 'issues', issueId);
  try {
    await setDoc(issueRef, {
      panchayatId: params.panchayatId,
      reporterUid: params.reporterUid,
      photoUrl,
      audioUrl,
      description: params.description.trim().slice(0, 1000),
      language: params.language,
      lat: params.lat,
      lng: params.lng,
      createdAt: serverTimestamp(),
      dueAt: Timestamp.fromMillis(dueMs),
      updatedAt: serverTimestamp(),
      status: 'open',
      supportCount: 1,
      hidden: false,
      closingNote: null,
      closingPhotoUrl: null,
      closedBy: null,
      closedAt: null,
    });

    const deviceRef = doc(db, 'devices', params.reporterUid);
    await updateDoc(deviceRef, {
      lastReportAt: serverTimestamp(),
    }).catch(() => undefined);

    return {
      id: issueId,
      panchayatId: params.panchayatId,
      reporterUid: params.reporterUid,
      photoUrl,
      audioUrl,
      description: params.description.trim(),
      language: params.language,
      lat: params.lat,
      lng: params.lng,
      createdAt: now,
      dueAt: dueMs,
      updatedAt: now,
      status: 'open',
      supportCount: 1,
      hidden: false,
      closingNote: null,
      closingPhotoUrl: null,
      closedBy: null,
      closedAt: null,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `issues/${issueId}`);
  }
}

export async function hasDeviceSupportedIssue(issueId: string, uid: string): Promise<boolean> {
  if (currentMode === 'local') {
    const map = readLocalJson<Record<string, string[]>>(LOCAL_KEYS.SUPPORTERS, {});
    return (map[issueId] || []).includes(uid);
  }

  const path = `issues/${issueId}/supporters/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'issues', issueId, 'supporters', uid));
    return snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function supportExistingIssue(
  issue: Issue,
  uid: string
): Promise<{ alreadySupported: boolean; newCount: number }> {
  if (issue.reporterUid === uid) {
    return { alreadySupported: true, newCount: issue.supportCount };
  }

  const already = await hasDeviceSupportedIssue(issue.id, uid);
  if (already) {
    return { alreadySupported: true, newCount: issue.supportCount };
  }

  if (currentMode === 'local') {
    const map = readLocalJson<Record<string, string[]>>(LOCAL_KEYS.SUPPORTERS, {});
    const list = map[issue.id] || [];
    if (list.includes(uid)) {
      return { alreadySupported: true, newCount: issue.supportCount };
    }
    list.push(uid);
    map[issue.id] = list;
    writeLocalJson(LOCAL_KEYS.SUPPORTERS, map);

    const issues = readLocalJson<Issue[]>(LOCAL_KEYS.ISSUES, []);
    const idx = issues.findIndex((i) => i.id === issue.id);
    if (idx !== -1) {
      issues[idx].supportCount += 1;
      issues[idx].updatedAt = Date.now();
      writeLocalJson(LOCAL_KEYS.ISSUES, issues);
      return { alreadySupported: false, newCount: issues[idx].supportCount };
    }
    return { alreadySupported: false, newCount: issue.supportCount + 1 };
  }

  const batch = writeBatch(db);
  const supporterRef = doc(db, 'issues', issue.id, 'supporters', uid);
  const issueRef = doc(db, 'issues', issue.id);

  batch.set(supporterRef, {
    uid,
    issueId: issue.id,
    panchayatId: issue.panchayatId,
    createdAt: serverTimestamp(),
  });
  batch.update(issueRef, {
    supportCount: issue.supportCount + 1,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { alreadySupported: false, newCount: issue.supportCount + 1 };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `issues/${issue.id}`);
  }
}

export async function runOverdueAndDeadlineCheck(
  panchayatId: string,
  issues: Issue[],
  isOfficial: boolean,
  canManageAll: boolean = false
): Promise<boolean> {
  const now = Date.now();
  let changed = false;

  for (const issue of issues) {
    if (isOfficial && !canManageAll && issue.panchayatId !== panchayatId) {
      continue;
    }

    if (issue.status === 'open' && now > issue.dueAt) {
      changed = true;
      if (currentMode === 'local') {
        const all = readLocalJson<Issue[]>(LOCAL_KEYS.ISSUES, []);
        const target = all.find((i) => i.id === issue.id);
        if (target && target.status === 'open') {
          target.status = 'overdue';
          target.updatedAt = now;
          writeLocalJson(LOCAL_KEYS.ISSUES, all);
        }
      } else {
        try {
          await updateDoc(doc(db, 'issues', issue.id), {
            status: 'overdue',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Overdue status update skipped:', err);
        }
      }
    }

    if (isOfficial && issue.status !== 'closed') {
      const timeRemaining = issue.dueAt - now;
      const isOverdue = now > issue.dueAt || issue.status === 'overdue';
      const isDueSoon = !isOverdue && timeRemaining <= DUE_SOON_THRESHOLD_DAYS * 24 * 60 * 60 * 1000;

      if (isOverdue || isDueSoon) {
        const notifType = isOverdue ? 'overdue' : 'due_soon';
        const notifId = `${issue.id}_${notifType}`;
        const shortDesc = issue.description ? issue.description.slice(0, 80) : 'Voice report';
        const message = isOverdue
          ? `Overdue: ${shortDesc}`
          : `Due within 1 day: ${shortDesc}`;

        if (currentMode === 'local') {
          const notifs = readLocalJson<OfficialNotification[]>(LOCAL_KEYS.NOTIFICATIONS, []);
          if (!notifs.some((n) => n.id === notifId)) {
            notifs.unshift({
              id: notifId,
              panchayatId: issue.panchayatId,
              issueId: issue.id,
              type: notifType,
              message,
              read: false,
              createdAt: now,
            });
            writeLocalJson(LOCAL_KEYS.NOTIFICATIONS, notifs);
          }
        } else {
          try {
            const notifRef = doc(db, 'notifications', notifId);
            const snap = await getDoc(notifRef);
            if (!snap.exists()) {
              await setDoc(notifRef, {
                panchayatId: issue.panchayatId,
                issueId: issue.id,
                type: notifType,
                message: message.slice(0, 300),
                read: false,
                createdAt: serverTimestamp(),
              });
            }
          } catch (err) {
            console.warn('Could not create official alert:', err);
          }
        }
      }
    }
  }

  return changed;
}

export async function getExistingOfficialSession(): Promise<OfficialAccount | null> {
  const savedDemo = getSavedDemoOfficial();
  if (savedDemo) {
    currentMode = 'local';
    return savedDemo;
  }

  try {
    const existingUser = await new Promise<User | null>((resolve) => {
      const unsub = onAuthStateChanged(auth, (u) => {
        unsub();
        resolve(u);
      });
    });
    if (!existingUser || existingUser.isAnonymous) return null;

    const officialSnap = await getDoc(doc(db, 'officials', existingUser.uid));
    if (!officialSnap.exists()) return null;
    const d = officialSnap.data();
    currentMode = 'firebase';
    return {
      uid: existingUser.uid,
      email: String(d.email || existingUser.email || ''),
      name: String(d.name || 'Panchayat Official'),
      panchayatId: String(d.panchayatId),
      role: d.role === 'admin' ? 'admin' : 'official',
    };
  } catch {
    return null;
  }
}

// Official / Admin authentication & operations
export async function signInOfficialWithEmail(
  email: string,
  password: string
): Promise<
  | { status: 'ok'; official: OfficialAccount }
  | { status: 'not_linked'; uid: string }
  | { status: 'auth_disabled'; message: string }
  | { status: 'error'; message: string }
> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const uid = cred.user.uid;
    const officialSnap = await getDoc(doc(db, 'officials', uid));
    if (officialSnap.exists()) {
      currentMode = 'firebase';
      const d = officialSnap.data();
      return {
        status: 'ok',
        official: {
          uid,
          email: String(d.email || email),
          name: String(d.name || 'Panchayat Official'),
          panchayatId: String(d.panchayatId),
          role: d.role === 'admin' ? 'admin' : 'official',
        },
      };
    }

    // If project owner logs in with verified email without an officials doc yet, assign first sample panchayat
    if (cred.user.email === 'sasivadan91@gmail.com' && cred.user.emailVerified) {
      currentMode = 'firebase';
      const defaultOfficial: OfficialAccount = {
        uid,
        email: cred.user.email,
        name: 'Panchayat Official',
        panchayatId: SAMPLE_PANCHAYATS[0].id,
        role: 'admin',
      };
      await setDoc(doc(db, 'officials', uid), defaultOfficial);
      return { status: 'ok', official: defaultOfficial };
    }

    await signOut(auth);
    await signInAnonymously(auth).catch(() => undefined);
    return { status: 'not_linked', uid };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/operation-not-allowed' ||
      code === 'auth/admin-restricted-operation' ||
      code === 'auth/configuration-not-found'
    ) {
      return { status: 'auth_disabled', message: code };
    }
    return { status: 'error', message: code || 'login_failed' };
  }
}

export function startLocalDemoOfficialSession(panchayat: Panchayat): OfficialAccount {
  currentMode = 'local';
  const demoOfficial: OfficialAccount = {
    uid: `demo_official_${panchayat.id}`,
    email: `official@${panchayat.id}.demo`,
    name: `${panchayat.name} Official`,
    panchayatId: panchayat.id,
    role: 'official',
  };
  writeLocalJson(LOCAL_KEYS.DEMO_OFFICIAL, demoOfficial);
  return demoOfficial;
}

export function getSavedDemoOfficial(): OfficialAccount | null {
  return readLocalJson<OfficialAccount | null>(LOCAL_KEYS.DEMO_OFFICIAL, null);
}

export async function signOutOfficial(): Promise<string | null> {
  localStorage.removeItem(LOCAL_KEYS.DEMO_OFFICIAL);
  try {
    if (auth.currentUser && !auth.currentUser.isAnonymous) {
      await signOut(auth);
      const anon = await signInAnonymously(auth);
      return anon.user.uid;
    }
  } catch {
    // Ignore signout errors
  }
  return null;
}

export async function closeIssueAsOfficial(params: {
  issue: Issue;
  closingNote: string;
  closingPhotoBlob: Blob | null;
  officialName: string;
}): Promise<void> {
  let closingPhotoUrl: string | null = null;
  if (params.closingPhotoBlob) {
    closingPhotoUrl = await uploadMediaBlob(
      params.closingPhotoBlob,
      `panchayats/${params.issue.panchayatId}/issues/${params.issue.id}/closed.jpg`
    );
  }

  const now = Date.now();
  if (currentMode === 'local') {
    const issues = readLocalJson<Issue[]>(LOCAL_KEYS.ISSUES, []);
    const target = issues.find((i) => i.id === params.issue.id);
    if (target) {
      target.status = 'closed';
      target.closingNote = params.closingNote.trim();
      target.closingPhotoUrl = closingPhotoUrl;
      target.closedBy = params.officialName;
      target.closedAt = now;
      target.updatedAt = now;
      writeLocalJson(LOCAL_KEYS.ISSUES, issues);
    }
    return;
  }

  try {
    await updateDoc(doc(db, 'issues', params.issue.id), {
      status: 'closed',
      closingNote: params.closingNote.trim().slice(0, 1000),
      closingPhotoUrl,
      closedBy: params.officialName.slice(0, 120),
      closedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `issues/${params.issue.id}`);
  }
}

export async function setIssueHidden(issue: Issue, hidden: boolean): Promise<void> {
  if (currentMode === 'local') {
    const issues = readLocalJson<Issue[]>(LOCAL_KEYS.ISSUES, []);
    const target = issues.find((i) => i.id === issue.id);
    if (target) {
      target.hidden = hidden;
      target.updatedAt = Date.now();
      writeLocalJson(LOCAL_KEYS.ISSUES, issues);
    }
    return;
  }

  try {
    await updateDoc(doc(db, 'issues', issue.id), {
      hidden,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `issues/${issue.id}`);
  }
}

export async function listDevicesForPanchayat(panchayatId: string): Promise<DeviceRecord[]> {
  if (currentMode === 'local') {
    const map = readLocalJson<Record<string, DeviceRecord>>(LOCAL_KEYS.DEVICES, {});
    return Object.values(map).filter((d) => d.panchayatId === panchayatId);
  }

  try {
    const q = query(
      collection(db, 'devices'),
      where('panchayatId', '==', panchayatId),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDeviceDoc(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'devices');
  }
}

export async function listAllDevicesForOfficial(): Promise<DeviceRecord[]> {
  if (currentMode === 'local') {
    const map = readLocalJson<Record<string, DeviceRecord>>(LOCAL_KEYS.DEVICES, {});
    return Object.values(map);
  }

  try {
    const q = query(collection(db, 'devices'), limit(500));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDeviceDoc(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'devices');
  }
}

export async function setDeviceBlocked(
  uid: string,
  panchayatId: string,
  blocked: boolean,
  officialName: string
): Promise<void> {
  const now = Date.now();
  if (currentMode === 'local') {
    const map = readLocalJson<Record<string, DeviceRecord>>(LOCAL_KEYS.DEVICES, {});
    map[uid] = {
      uid,
      panchayatId,
      blocked,
      blockedAt: blocked ? now : null,
      blockedBy: blocked ? officialName : null,
      lastReportAt: map[uid]?.lastReportAt ?? null,
    };
    writeLocalJson(LOCAL_KEYS.DEVICES, map);
    return;
  }

  try {
    await updateDoc(doc(db, 'devices', uid), {
      blocked,
      blockedAt: blocked ? serverTimestamp() : null,
      blockedBy: blocked ? officialName.slice(0, 120) : null,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `devices/${uid}`);
  }
}

export async function listOfficialNotifications(
  panchayatId: string
): Promise<OfficialNotification[]> {
  if (currentMode === 'local') {
    const all = readLocalJson<OfficialNotification[]>(LOCAL_KEYS.NOTIFICATIONS, []);
    return all
      .filter((n) => n.panchayatId === panchayatId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  try {
    const q = query(
      collection(db, 'notifications'),
      where('panchayatId', '==', panchayatId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapNotificationDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'notifications');
  }
}

export async function listAllOfficialNotifications(): Promise<OfficialNotification[]> {
  if (currentMode === 'local') {
    const all = readLocalJson<OfficialNotification[]>(LOCAL_KEYS.NOTIFICATIONS, []);
    return [...all].sort((a, b) => b.createdAt - a.createdAt);
  }

  try {
    const q = query(collection(db, 'notifications'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapNotificationDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationsRead(notifications: OfficialNotification[]): Promise<void> {
  const unread = notifications.filter((n) => !n.read);
  if (unread.length === 0) return;

  if (currentMode === 'local') {
    const all = readLocalJson<OfficialNotification[]>(LOCAL_KEYS.NOTIFICATIONS, []);
    for (const item of all) {
      if (unread.some((u) => u.id === item.id)) {
        item.read = true;
      }
    }
    writeLocalJson(LOCAL_KEYS.NOTIFICATIONS, all);
    return;
  }

  try {
    const batch = writeBatch(db);
    for (const n of unread) {
      batch.update(doc(db, 'notifications', n.id), { read: true });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'notifications');
  }
}

export async function sendOwnerVerificationEmail(
  email: string,
  password: string
): Promise<{ sent: boolean; message: string }> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (cred.user.emailVerified) {
      await signOut(auth);
      await signInAnonymously(auth).catch(() => undefined);
      return { sent: true, message: 'Email is already verified. Click Sign in again.' };
    }
    await sendEmailVerification(cred.user);
    await signOut(auth);
    await signInAnonymously(auth).catch(() => undefined);
    return {
      sent: true,
      message: 'Verification link sent to your email. Click the link in your inbox, then click Sign in.',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Could not send verification email.';
    return { sent: false, message: msg };
  }
}

function slugifyId(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'panchayat'}-${suffix}`;
}

export async function createPanchayat(input: {
  name: string;
  district: string;
  taluk: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
}): Promise<Panchayat> {
  const id = slugifyId(input.name);
  const newPanchayat: Panchayat = {
    id,
    name: input.name.trim().slice(0, 120),
    district: input.district.trim().slice(0, 80),
    taluk: input.taluk.trim().slice(0, 80),
    centerLat: input.centerLat,
    centerLng: input.centerLng,
    radiusMeters: input.radiusMeters,
    isSample: false,
  };

  if (currentMode === 'local') {
    const list = readLocalJson<Panchayat[]>(LOCAL_KEYS.PANCHAYATS, SAMPLE_PANCHAYATS);
    list.push(newPanchayat);
    writeLocalJson(LOCAL_KEYS.PANCHAYATS, list);
    return newPanchayat;
  }

  try {
    await setDoc(doc(db, 'panchayats', id), {
      name: newPanchayat.name,
      district: newPanchayat.district,
      taluk: newPanchayat.taluk,
      centerLat: newPanchayat.centerLat,
      centerLng: newPanchayat.centerLng,
      radiusMeters: newPanchayat.radiusMeters,
      isSample: false,
    });
    return newPanchayat;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `panchayats/${id}`);
  }
}

export async function createOfficialAccount(input: {
  name: string;
  email: string;
  password: string;
  panchayatId: string;
}): Promise<OfficialAccount> {
  if (currentMode === 'local') {
    throw new Error('Official accounts require Firebase mode.');
  }

  const secondaryAuth = getSecondaryAuth();
  try {
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      input.email.trim(),
      input.password
    );
    const newUid = cred.user.uid;
    await signOut(secondaryAuth);

    await ensurePanchayatInFirestore(input.panchayatId);

    const officialData: OfficialAccount = {
      uid: newUid,
      email: input.email.trim().slice(0, 160),
      name: input.name.trim().slice(0, 100),
      panchayatId: input.panchayatId,
      role: 'official',
    };

    await setDoc(doc(db, 'officials', newUid), officialData);
    return officialData;
  } catch (err) {
    await signOut(secondaryAuth).catch(() => undefined);
    if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.CREATE, 'officials');
    }
    throw err;
  }
}

export async function submitVolunteerSolution(params: {
  issueId: string;
  panchayatId: string;
  volunteerUid: string;
  volunteerName: string;
  solutionNote: string;
  solutionPhotoBlob: Blob;
}): Promise<void> {
  const photoUrl = await uploadMediaBlob(
    params.solutionPhotoBlob,
    `panchayats/${params.panchayatId}/issues/${params.issueId}/solution.jpg`
  );
  const now = Date.now();

  if (currentMode === 'local') {
    const issues = readLocalJson<Issue[]>(LOCAL_KEYS.ISSUES, []);
    const target = issues.find((i) => i.id === params.issueId);
    if (target) {
      target.status = 'under_review';
      target.solutionNote = params.solutionNote.trim();
      target.solutionPhotoUrl = photoUrl;
      target.solutionVolunteerUid = params.volunteerUid;
      target.solutionVolunteerName = params.volunteerName.trim();
      target.solutionSubmittedAt = now;
      target.solutionReviewStatus = 'pending';
      target.updatedAt = now;
      writeLocalJson(LOCAL_KEYS.ISSUES, issues);
    }
    return;
  }

  try {
    await updateDoc(doc(db, 'issues', params.issueId), {
      status: 'under_review',
      solutionNote: params.solutionNote.trim().slice(0, 1000),
      solutionPhotoUrl: photoUrl,
      solutionVolunteerUid: params.volunteerUid,
      solutionVolunteerName: params.volunteerName.trim().slice(0, 100),
      solutionSubmittedAt: serverTimestamp(),
      solutionReviewStatus: 'pending',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `issues/${params.issueId}`);
  }
}

export async function reviewVolunteerSolution(params: {
  issue: Issue;
  action: 'approve' | 'reject';
  feedback?: string;
  officialName: string;
}): Promise<void> {
  const now = Date.now();
  if (currentMode === 'local') {
    const issues = readLocalJson<Issue[]>(LOCAL_KEYS.ISSUES, []);
    const target = issues.find((i) => i.id === params.issue.id);
    if (target) {
      if (params.action === 'approve') {
        target.status = 'closed';
        target.closingNote = `Verified volunteer solution by ${target.solutionVolunteerName || 'citizen'}: ${target.solutionNote || ''}`.trim();
        target.closingPhotoUrl = target.solutionPhotoUrl || null;
        target.closedBy = params.officialName;
        target.closedAt = now;
        target.solutionReviewStatus = 'approved';
        target.solutionReviewFeedback = params.feedback?.trim() || null;
      } else {
        target.status = now > target.dueAt ? 'overdue' : 'open';
        target.solutionReviewStatus = 'rejected';
        target.solutionReviewFeedback = params.feedback?.trim() || 'Rework requested by official';
      }
      target.updatedAt = now;
      writeLocalJson(LOCAL_KEYS.ISSUES, issues);
    }
    return;
  }

  try {
    if (params.action === 'approve') {
      await updateDoc(doc(db, 'issues', params.issue.id), {
        status: 'closed',
        closingNote: `Verified volunteer solution by ${params.issue.solutionVolunteerName || 'citizen'}: ${params.issue.solutionNote || ''}`.slice(0, 1000),
        closingPhotoUrl: params.issue.solutionPhotoUrl || null,
        closedBy: params.officialName.slice(0, 120),
        closedAt: serverTimestamp(),
        solutionReviewStatus: 'approved',
        solutionReviewFeedback: params.feedback ? params.feedback.trim().slice(0, 500) : null,
        updatedAt: serverTimestamp(),
      });
    } else {
      const isPastDue = now > params.issue.dueAt;
      await updateDoc(doc(db, 'issues', params.issue.id), {
        status: isPastDue ? 'overdue' : 'open',
        solutionReviewStatus: 'rejected',
        solutionReviewFeedback: params.feedback ? params.feedback.trim().slice(0, 500) : 'Rework requested by official',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `issues/${params.issue.id}`);
  }
}

export async function registerForVolunteerScheme(params: {
  schemeId: string;
  schemeTitle: string;
  panchayatId: string;
  volunteerUid: string;
  volunteerName: string;
  contactNumber: string;
  notes?: string;
}): Promise<VolunteerRegistration> {
  const regId = `vreg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = Date.now();
  const registration: VolunteerRegistration = {
    id: regId,
    schemeId: params.schemeId,
    schemeTitle: params.schemeTitle.slice(0, 200),
    panchayatId: params.panchayatId,
    volunteerUid: params.volunteerUid,
    volunteerName: params.volunteerName.trim().slice(0, 100),
    contactNumber: params.contactNumber.trim().slice(0, 20),
    notes: params.notes ? params.notes.trim().slice(0, 500) : undefined,
    registeredAt: now,
    status: 'registered',
  };

  if (currentMode === 'local') {
    const list = readLocalJson<VolunteerRegistration[]>(LOCAL_KEYS.VOLUNTEER_REGISTRATIONS, []);
    list.unshift(registration);
    writeLocalJson(LOCAL_KEYS.VOLUNTEER_REGISTRATIONS, list);
    return registration;
  }

  try {
    await setDoc(doc(db, 'volunteer_registrations', regId), {
      schemeId: registration.schemeId,
      schemeTitle: registration.schemeTitle,
      panchayatId: registration.panchayatId,
      volunteerUid: registration.volunteerUid,
      volunteerName: registration.volunteerName,
      contactNumber: registration.contactNumber,
      notes: registration.notes || null,
      registeredAt: serverTimestamp(),
      status: 'registered',
    });
    return registration;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `volunteer_registrations/${regId}`);
  }
}

export async function listVolunteerRegistrations(
  panchayatId?: string
): Promise<VolunteerRegistration[]> {
  if (currentMode === 'local') {
    const list = readLocalJson<VolunteerRegistration[]>(LOCAL_KEYS.VOLUNTEER_REGISTRATIONS, []);
    if (!panchayatId) return list;
    return list.filter((r) => r.panchayatId === panchayatId);
  }

  try {
    let q = query(collection(db, 'volunteer_registrations'), limit(200));
    if (panchayatId) {
      q = query(
        collection(db, 'volunteer_registrations'),
        where('panchayatId', '==', panchayatId),
        limit(200)
      );
    }
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        schemeId: String(data.schemeId || ''),
        schemeTitle: String(data.schemeTitle || ''),
        panchayatId: String(data.panchayatId || ''),
        volunteerUid: String(data.volunteerUid || ''),
        volunteerName: String(data.volunteerName || ''),
        contactNumber: String(data.contactNumber || ''),
        notes: data.notes ? String(data.notes) : undefined,
        registeredAt: toMillis(data.registeredAt),
        status: (data.status as VolunteerRegistration['status']) || 'registered',
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'volunteer_registrations');
  }
}

export async function clearAllIssues(): Promise<{ deletedCount: number }> {
  localStorage.removeItem(LOCAL_KEYS.ISSUES);
  localStorage.removeItem(LOCAL_KEYS.SUPPORTERS);
  localStorage.removeItem(LOCAL_KEYS.NOTIFICATIONS);
  localStorage.removeItem('pi_local_issues');
  localStorage.removeItem('pi_local_supporters');
  localStorage.removeItem('pi_local_notifications');

  let deletedCount = 0;
  try {
    const snap = await getDocs(query(collection(db, 'issues'), limit(500)));
    for (const d of snap.docs) {
      try {
        const supportersSnap = await getDocs(collection(db, 'issues', d.id, 'supporters'));
        for (const s of supportersSnap.docs) {
          await deleteDoc(s.ref).catch(() => undefined);
        }
      } catch {
        // Skip supporters if not accessible
      }
      await deleteDoc(d.ref).catch(() => undefined);
      deletedCount++;
    }

    const notifSnap = await getDocs(query(collection(db, 'notifications'), limit(200)));
    for (const n of notifSnap.docs) {
      await deleteDoc(n.ref).catch(() => undefined);
    }
  } catch (err) {
    console.warn('Firestore clear issues encountered error or was skipped:', err);
  }

  return { deletedCount };
}


