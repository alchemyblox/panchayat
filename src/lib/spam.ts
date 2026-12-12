import {
  DUPLICATE_RADIUS_METERS,
  MAX_OPEN_ISSUES_PER_DEVICE,
  MAX_REPORTS_PER_DEVICE_PER_DAY,
  MIN_MINUTES_BETWEEN_REPORTS,
} from '../config/spamConfig';
import { Issue, SpamLimitStatus } from '../types';
import { haversineDistanceMeters } from './geo';

export function evaluateSpamLimits(
  myIssues: Issue[],
  isBlocked: boolean,
  nowMs: number = Date.now()
): SpamLimitStatus {
  if (isBlocked) {
    return { allowed: false, reason: 'blocked' };
  }

  const openCount = myIssues.filter((issue) => issue.status !== 'closed').length;
  if (openCount >= MAX_OPEN_ISSUES_PER_DEVICE) {
    return { allowed: false, reason: 'open_limit' };
  }

  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfTodayMs = startOfToday.getTime();

  const todayReports = myIssues.filter((issue) => issue.createdAt >= startOfTodayMs);
  if (todayReports.length >= MAX_REPORTS_PER_DEVICE_PER_DAY) {
    return {
      allowed: false,
      reason: 'daily_limit',
      nextAllowedTimeLabel: '12:00 AM',
    };
  }

  if (myIssues.length > 0) {
    const latestReportMs = Math.max(...myIssues.map((issue) => issue.createdAt));
    const elapsedMinutes = (nowMs - latestReportMs) / 60000;
    if (elapsedMinutes < MIN_MINUTES_BETWEEN_REPORTS) {
      const waitMinutes = Math.max(1, Math.ceil(MIN_MINUTES_BETWEEN_REPORTS - elapsedMinutes));
      return {
        allowed: false,
        reason: 'cooldown',
        waitMinutes,
      };
    }
  }

  return { allowed: true };
}

export function findDuplicateNearbyIssue(
  lat: number,
  lng: number,
  issues: Issue[]
): Issue | null {
  let closest: Issue | null = null;
  let closestDist = Infinity;

  for (const issue of issues) {
    if (issue.hidden || issue.status === 'closed') continue;
    const dist = haversineDistanceMeters(lat, lng, issue.lat, issue.lng);
    if (dist <= DUPLICATE_RADIUS_METERS && dist < closestDist) {
      closestDist = dist;
      closest = issue;
    }
  }

  return closest;
}

export function computeDaysLeft(dueAtMs: number, nowMs: number = Date.now()): number {
  const diff = dueAtMs - nowMs;
  if (diff <= 0) return 0;
  return Math.ceil(diff / (24 * 60 * 60 * 1000));
}
