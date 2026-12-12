// Spam prevention and deadline constants.
// Adjust these values to change reporting limits or deadlines.

export const MAX_REPORTS_PER_DEVICE_PER_DAY = 3;
export const MIN_MINUTES_BETWEEN_REPORTS = 10;
export const MAX_OPEN_ISSUES_PER_DEVICE = 5;
export const DUPLICATE_RADIUS_METERS = 50;

export const ISSUE_DEADLINE_DAYS = 5;
export const DUE_SOON_THRESHOLD_DAYS = 1;
export const OVERDUE_CHECK_INTERVAL_MS = 60_000;

export const MIN_CLOSING_NOTE_LENGTH = 10;
