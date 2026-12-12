import { LanguageCode } from '../types';

export interface TranslationStrings {
  appTitle: string;
  pickLanguageHeading: string;
  officialLoginLink: string;
  locationHeading: string;
  findingLocation: string;
  allowLocationBtn: string;
  chooseManuallyBtn: string;
  confirmPanchayatHeading: string;
  yesMyPanchayat: string;
  noChooseAnother: string;
  selectDistrict: string;
  selectTaluk: string;
  selectPanchayat: string;
  noMatchNotice: string;
  locationDeniedNotice: string;
  backBtn: string;
  changePanchayat: string;
  changeLanguage: string;
  ambiguousHeading: string;
  distanceAwayKm: string; // {km}
  noneOfTheseBtn: string;
  detectedLocationLabel: string;
  gpsAccuracyLabel: string; // {meters}
  refreshLocationBtn: string;
  searchLabel: string;
  searchPlaceholder: string;

  // Citizen navigation
  allIssuesTab: string;
  reportCameraLabel: string;
  myReportsTab: string;

  // Filters and statuses
  filterAll: string;
  filterOpen: string;
  filterClosed: string;
  statusOpen: string;
  statusOverdue: string;
  statusClosed: string;
  daysLeftPlural: string; // {count}
  daysLeftSingular: string;
  dueToday: string;
  hiddenLabel: string;

  // Lists & Empty/Loading/Error states
  loadingIssues: string;
  loadError: string;
  tryAgain: string;
  noIssuesYet: string;
  noMyReportsYet: string;
  voiceNoteAttached: string;
  peopleHaveProblem: string; // {count}
  personHasProblem: string;

  // Issue detail
  issueDetailsTitle: string;
  locationMapHeading: string;
  voiceRecordingHeading: string;
  officialResolutionHeading: string;
  closedByLabel: string;
  closedOnLabel: string;
  reportedOnLabel: string;
  iHaveThisProblemToo: string;
  alreadySupportedMsg: string;
  openInMaps: string;

  // Report flow
  reportStepTitle: string;
  reportGuidelinesHeading: string;
  reportGuidelineShort: string;
  reportGuidelineWhere: string;
  reportGuidelineAudio: string;
  retakePhoto: string;
  recordingState: string;
  micLabel: string;
  stopLabel: string;
  voiceSavedNote: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  addPhotoOrTextHint: string;
  sendReportBtn: string;
  sendingReportBtn: string;
  reportSentTitle: string;
  backToHomeBtn: string;
  duplicateTitle: string;
  cancelBtn: string;

  // Spam messages
  limitBlockedMsg: string;
  limitDailyMsg: string; // {time}
  limitCooldownMsg: string; // {minutes}
  limitOpenMsg: string;

  // PWA & Offline
  installAppBtn: string;
  installIOSBtn: string;
  installIOSTitle: string;
  installIOSStep1: string;
  installIOSStep2: string;
  closeBtn: string;
  offlineBanner: string;

  // Admin / Official side
  officialLoginTitle: string;
  emailLabel: string;
  passwordLabel: string;
  signInBtn: string;
  signingInBtn: string;
  backToCitizenLink: string;
  loginErrorGeneric: string;
  firebaseAuthDisabledHelp: string;
  enterDemoModeBtn: string;
  chooseDemoPanchayat: string;
  officialDashboardTitle: string;
  signOutBtn: string;
  notificationsBtn: string;
  noNotifications: string;
  markAllRead: string;
  summaryOpen: string;
  summaryOverdue: string;
  summaryClosed: string;
  filterOverdue: string;
  citizenReportsHeading: string;
  refreshBtn: string;
  previousBtn: string;
  nextBtn: string;
  coordinatesLabel: string;
  audioAttachedLabel: string;
  colPhoto: string;
  colPanchayat: string;
  colDescription: string;
  colLocation: string;
  colDateReported: string;
  colDaysLeft: string;
  colStatus: string;
  allPanchayatsOption: string;
  panchayatLabel: string;
  viewOnlyPanchayatNotice: string;
  closeIssueHeading: string;
  closingNoteLabel: string;
  closingNotePlaceholder: string;
  closingNoteMinError: string;
  closingPhotoLabel: string;
  markAsClosedBtn: string;
  hideIssueBtn: string;
  showIssueBtn: string;
  blockDeviceBtn: string;
  unblockDeviceBtn: string;
  deviceBlockedBadge: string;
  deviceLabel: string;
  supportCountLabel: string;
  viewBlockedDevicesBtn: string;
  blockedDevicesTitle: string;
  noBlockedDevices: string;
  showPasswordBtn: string;
  hidePasswordBtn: string;
  manageAdminBtn: string;
  managePanchayatsTitle: string;
  addPanchayatTitle: string;
  panchayatNameLabel: string;
  districtLabel: string;
  talukLabel: string;
  latitudeLabel: string;
  longitudeLabel: string;
  radiusMetersLabel: string;
  useCurrentLocationBtn: string;
  addPanchayatBtn: string;
  addingBtn: string;
  panchayatAddedMsg: string;
  addOfficialTitle: string;
  officialNameLabel: string;
  selectPanchayatLabel: string;
  officialPasswordHint: string;
  addOfficialBtn: string;
  officialAddedMsg: string;
  invalidCoordsError: string;
  emailInUseError: string;
  weakPasswordError: string;

  // Volunteer & Community Action
  volunteerTab: string;
  volunteerHeading: string;
  volunteerSolveIssuesOption: string;
  volunteerGovtSchemesOption: string;
  volunteerSolveIssuesDesc: string;
  volunteerGovtSchemesDesc: string;
  volunteerToSolveBtn: string;
  submitResolutionTitle: string;
  volunteerWorkDoneLabel: string;
  volunteerWorkDonePlaceholder: string;
  volunteerPhotoProofLabel: string;
  submitForReviewBtn: string;
  submittingForReviewBtn: string;
  solutionSubmittedMsg: string;
  statusUnderReview: string;
  filterUnderReview: string;
  daysLeftReview: string;
  volunteerResolutionDetails: string;
  volunteerResolvedBy: string;
  volunteerSubmittedOn: string;
  officialApproveAndCloseBtn: string;
  officialRejectSolutionBtn: string;
  rejectReasonPrompt: string;
  officialApprovedMsg: string;
  officialRejectedMsg: string;
  registerForSchemeBtn: string;
  registeredSuccessMsg: string;
  yourNameLabel: string;
  yourPhoneLabel: string;
  volunteerInterestLabel: string;
  confirmRegistrationBtn: string;
  clearAllIssuesBtn: string;
  clearAllIssuesConfirm: string;
  clearAllIssuesSuccess: string;
  schemesListHeading: string;
  schemeObjectivesHeading: string;
  schemeDepartmentLabel: string;
  noUnderReviewIssues: string;
  volunteerActiveIssuesCount: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en: {
    appTitle: 'Panchayat Issues',
    pickLanguageHeading: 'Select Language',
    officialLoginLink: 'Official login',
    locationHeading: 'Select Panchayat',
    findingLocation: 'Locating',
    allowLocationBtn: 'Use my location',
    chooseManuallyBtn: 'Choose from list',
    confirmPanchayatHeading: 'Confirm Panchayat',
    yesMyPanchayat: 'Confirm panchayat',
    noChooseAnother: 'Choose another',
    selectDistrict: 'District',
    selectTaluk: 'Taluk',
    selectPanchayat: 'Panchayat',
    noMatchNotice: 'No panchayat matched your location.',
    locationDeniedNotice: 'Location access unavailable.',
    backBtn: 'Back',
    changePanchayat: 'Change panchayat',
    changeLanguage: 'Language',
    ambiguousHeading: 'Select Panchayat',
    distanceAwayKm: '{km} km',
    noneOfTheseBtn: 'Choose from list',
    detectedLocationLabel: 'Detected location',
    gpsAccuracyLabel: '{meters} m accuracy',
    refreshLocationBtn: 'Refresh location',
    searchLabel: 'Search',
    searchPlaceholder: 'Search',

    allIssuesTab: 'All Issues',
    reportCameraLabel: 'Report',
    myReportsTab: 'My Reports',

    filterAll: 'All',
    filterOpen: 'Open',
    filterClosed: 'Closed',
    statusOpen: 'Open',
    statusOverdue: 'Overdue',
    statusClosed: 'Closed',
    daysLeftPlural: '{count} days left',
    daysLeftSingular: '1 day left',
    dueToday: 'Due today',
    hiddenLabel: 'Hidden',

    loadingIssues: 'Loading',
    loadError: 'Unable to load records.',
    tryAgain: 'Try again',
    noIssuesYet: 'No issues reported',
    noMyReportsYet: 'No issues reported',
    voiceNoteAttached: 'Voice recording',
    peopleHaveProblem: '{count} reports',
    personHasProblem: '1 report',

    issueDetailsTitle: 'Issue Details',
    locationMapHeading: 'Location',
    voiceRecordingHeading: 'Voice Recording',
    officialResolutionHeading: 'Action Taken',
    closedByLabel: 'Closed by',
    closedOnLabel: 'Closed on',
    reportedOnLabel: 'Reported',
    iHaveThisProblemToo: 'Support report',
    alreadySupportedMsg: 'Already supported.',
    openInMaps: 'Open map',

    reportStepTitle: 'New Report',
    reportGuidelinesHeading: 'Guidelines',
    reportGuidelineShort: '1. Explain the problem briefly and clearly.',
    reportGuidelineWhere: '2. Mention the exact location or landmark.',
    reportGuidelineAudio: '3. Speak clearly while recording audio.',
    retakePhoto: 'Retake photo',
    recordingState: 'Recording',
    micLabel: 'Speak',
    stopLabel: 'Stop',
    voiceSavedNote: 'Recording saved',
    descriptionLabel: 'Description',
    descriptionPlaceholder: 'Issue summary and location',
    addPhotoOrTextHint: 'Record voice or enter description.',
    sendReportBtn: 'Send',
    sendingReportBtn: 'Sending',
    reportSentTitle: 'Report Submitted',
    backToHomeBtn: 'All Issues',
    duplicateTitle: 'Already Reported',
    cancelBtn: 'Cancel',

    limitBlockedMsg: 'Reporting disabled for this device.',
    limitDailyMsg: 'Daily limit reached. Try again after {time}.',
    limitCooldownMsg: 'Wait {minutes} minutes before next report.',
    limitOpenMsg: 'Maximum open reports reached.',

    installAppBtn: 'Install app',
    installIOSBtn: 'Add to home',
    installIOSTitle: 'Add to Home Screen',
    installIOSStep1: '1. Select Share in Safari.',
    installIOSStep2: '2. Select Add to Home Screen.',
    closeBtn: 'Close',
    offlineBanner: 'Offline mode',

    officialLoginTitle: 'Official Login',
    emailLabel: 'Email',
    passwordLabel: 'Password',
    signInBtn: 'Sign in',
    signingInBtn: 'Signing in',
    backToCitizenLink: 'Citizen portal',
    loginErrorGeneric: 'Invalid credentials or unassigned account.',
    firebaseAuthDisabledHelp: 'Email sign-in is disabled in Firebase Console.',
    enterDemoModeBtn: 'Demo mode',
    chooseDemoPanchayat: 'Select Panchayat',
    officialDashboardTitle: 'Official Dashboard',
    signOutBtn: 'Sign out',
    notificationsBtn: 'Alerts',
    noNotifications: 'No alerts',
    markAllRead: 'Mark read',
    summaryOpen: 'Open',
    summaryOverdue: 'Overdue',
    summaryClosed: 'Closed',
    filterOverdue: 'Overdue',
    citizenReportsHeading: 'Citizen Reports',
    refreshBtn: 'Refresh',
    previousBtn: 'Previous',
    nextBtn: 'Next',
    coordinatesLabel: 'Coordinates',
    audioAttachedLabel: 'Audio',
    colPhoto: 'Photo',
    colPanchayat: 'Panchayat',
    colDescription: 'Description',
    colLocation: 'Location',
    colDateReported: 'Reported',
    colDaysLeft: 'Days left',
    colStatus: 'Status',
    allPanchayatsOption: 'All panchayats',
    panchayatLabel: 'Panchayat',
    viewOnlyPanchayatNotice: 'View only. Assigned to another panchayat.',
    closeIssueHeading: 'Close Issue',
    closingNoteLabel: 'Action Taken (minimum 10 characters)',
    closingNotePlaceholder: 'Enter work summary',
    closingNoteMinError: 'Minimum 10 characters required.',
    closingPhotoLabel: 'Work Photo',
    markAsClosedBtn: 'Close issue',
    hideIssueBtn: 'Hide issue',
    showIssueBtn: 'Show issue',
    blockDeviceBtn: 'Block device',
    unblockDeviceBtn: 'Unblock device',
    deviceBlockedBadge: 'Blocked',
    deviceLabel: 'Device ID',
    supportCountLabel: 'Supporters',
    viewBlockedDevicesBtn: 'Blocked devices',
    blockedDevicesTitle: 'Blocked Devices',
    noBlockedDevices: 'No blocked devices',
    showPasswordBtn: 'Show',
    hidePasswordBtn: 'Hide',
    manageAdminBtn: 'Panchayats & Officials',
    managePanchayatsTitle: 'Panchayats',
    addPanchayatTitle: 'Add Panchayat',
    panchayatNameLabel: 'Panchayat Name',
    districtLabel: 'District',
    talukLabel: 'Taluk',
    latitudeLabel: 'Latitude',
    longitudeLabel: 'Longitude',
    radiusMetersLabel: 'Radius (meters)',
    useCurrentLocationBtn: 'Use GPS',
    addPanchayatBtn: 'Add panchayat',
    addingBtn: 'Saving',
    panchayatAddedMsg: 'Panchayat added.',
    addOfficialTitle: 'Add Official',
    officialNameLabel: 'Name',
    selectPanchayatLabel: 'Panchayat',
    officialPasswordHint: 'Password (minimum 6 characters)',
    addOfficialBtn: 'Create official',
    officialAddedMsg: 'Official account created.',
    invalidCoordsError: 'Invalid coordinates or radius.',
    emailInUseError: 'Email already registered.',
    weakPasswordError: 'Minimum 6 characters required.',

    // Volunteer & Community Action
    volunteerTab: 'Volunteer',
    volunteerHeading: 'Citizen Volunteering',
    volunteerSolveIssuesOption: 'Solve Local Issues',
    volunteerGovtSchemesOption: 'Karnataka Government Schemes',
    volunteerSolveIssuesDesc: 'Choose an open issue in your panchayat, resolve it on the ground, upload photo proof, and submit for official review.',
    volunteerGovtSchemesDesc: 'Official Karnataka government volunteer drives and environmental, sanitation, and water preservation campaigns.',
    volunteerToSolveBtn: 'Volunteer to solve',
    submitResolutionTitle: 'Submit Solution for Review',
    volunteerWorkDoneLabel: 'Description of work completed',
    volunteerWorkDonePlaceholder: 'State what action you took and how the problem was resolved',
    volunteerPhotoProofLabel: 'Photo proof of completed work',
    submitForReviewBtn: 'Submit for review',
    submittingForReviewBtn: 'Submitting',
    solutionSubmittedMsg: 'Solution submitted. The issue is now under official review.',
    statusUnderReview: 'In Review',
    filterUnderReview: 'In Review',
    daysLeftReview: 'Under Review',
    volunteerResolutionDetails: 'Volunteer Solution',
    volunteerResolvedBy: 'Resolved by volunteer',
    volunteerSubmittedOn: 'Submitted on',
    officialApproveAndCloseBtn: 'Approve & close issue',
    officialRejectSolutionBtn: 'Request rework / reject',
    rejectReasonPrompt: 'Reason for requesting rework',
    officialApprovedMsg: 'Volunteer solution verified and issue closed.',
    officialRejectedMsg: 'Solution rejected. Issue returned to open status.',
    registerForSchemeBtn: 'Register as volunteer',
    registeredSuccessMsg: 'Registration recorded for this panchayat.',
    yourNameLabel: 'Your name',
    yourPhoneLabel: 'Contact phone number',
    volunteerInterestLabel: 'Availability or relevant skills',
    confirmRegistrationBtn: 'Confirm registration',
    clearAllIssuesBtn: 'Clear all issues',
    clearAllIssuesConfirm: 'Are you sure you want to delete all current issues from the system?',
    clearAllIssuesSuccess: 'All issues have been cleared.',
    schemesListHeading: 'Karnataka Government Volunteer Drives',
    schemeObjectivesHeading: 'Key Volunteer Tasks',
    schemeDepartmentLabel: 'Department',
    noUnderReviewIssues: 'No issues currently under review',
    volunteerActiveIssuesCount: '{count} community issues open for volunteer action',
  },
  kn: {
    appTitle: 'ಪಂಚಾಯತ್ ದೂರುಗಳು',
    pickLanguageHeading: 'ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ',
    officialLoginLink: 'ಅಧಿಕಾರಿ ಲಾಗಿನ್',
    locationHeading: 'ಪಂಚಾಯತ್ ಆಯ್ಕೆಮಾಡಿ',
    findingLocation: 'ಹುಡುಕಲಾಗುತ್ತಿದೆ',
    allowLocationBtn: 'ನನ್ನ ಸ್ಥಳ ಬಳಸಿ',
    chooseManuallyBtn: 'ಪಟ್ಟಿಯಿಂದ ಆಯ್ಕೆಮಾಡಿ',
    confirmPanchayatHeading: 'ಪಂಚಾಯತ್ ದೃಢೀಕರಿಸಿ',
    yesMyPanchayat: 'ದೃಢೀಕರಿಸಿ',
    noChooseAnother: 'ಬೇರೆ ಆಯ್ಕೆಮಾಡಿ',
    selectDistrict: 'ಜಿಲ್ಲೆ',
    selectTaluk: 'ತಾಲೂಕು',
    selectPanchayat: 'ಪಂಚಾಯತ್',
    noMatchNotice: 'ನಿಮ್ಮ ಸ್ಥಳಕ್ಕೆ ಪಂಚಾಯತ್ ಕಂಡುಬಂದಿಲ್ಲ.',
    locationDeniedNotice: 'ಸ್ಥಳ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ.',
    backBtn: 'ಹಿಂದೆ',
    changePanchayat: 'ಪಂಚಾಯತ್ ಬದಲಿಸಿ',
    changeLanguage: 'ಭಾಷೆ',
    ambiguousHeading: 'ಪಂಚಾಯತ್ ಆಯ್ಕೆಮಾಡಿ',
    distanceAwayKm: '{km} ಕಿ.ಮೀ',
    noneOfTheseBtn: 'ಪಟ್ಟಿಯಿಂದ ಆಯ್ಕೆಮಾಡಿ',
    detectedLocationLabel: 'ಪತ್ತೆಯಾದ ಸ್ಥಳ',
    gpsAccuracyLabel: '{meters} ಮೀ ನಿಖರತೆ',
    refreshLocationBtn: 'ಸ್ಥಳ ನವೀಕರಿಸಿ',
    searchLabel: 'ಹುಡುಕಿ',
    searchPlaceholder: 'ಹುಡುಕಿ',

    allIssuesTab: 'ಎಲ್ಲಾ ದೂರುಗಳು',
    reportCameraLabel: 'ದೂರು',
    myReportsTab: 'ನನ್ನ ದೂರುಗಳು',

    filterAll: 'ಎಲ್ಲಾ',
    filterOpen: 'ತೆರೆದಿದೆ',
    filterClosed: 'ಮುಚ್ಚಲಾಗಿದೆ',
    statusOpen: 'ತೆರೆದಿದೆ',
    statusOverdue: 'ಗಡುವು ಮೀರಿದೆ',
    statusClosed: 'ಮುಚ್ಚಲಾಗಿದೆ',
    daysLeftPlural: '{count} ದಿನಗಳು ಬಾಕಿ',
    daysLeftSingular: '1 ದಿನ ಬಾಕಿ',
    dueToday: 'ಇಂದು ಕೊನೆಯ ದಿನ',
    hiddenLabel: 'ಮರೆಮಾಡಲಾಗಿದೆ',

    loadingIssues: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ',
    loadError: 'ಮಾಹಿತಿ ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    tryAgain: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    noIssuesYet: 'ಯಾವುದೇ ದೂರುಗಳು ದಾಖಲಾಗಿಲ್ಲ',
    noMyReportsYet: 'ಯಾವುದೇ ದೂರುಗಳು ದಾಖಲಾಗಿಲ್ಲ',
    voiceNoteAttached: 'ಧ್ವನಿ ಮುದ್ರಣ',
    peopleHaveProblem: '{count} ದೂರುಗಳು',
    personHasProblem: '1 ದೂರು',

    issueDetailsTitle: 'ದೂರಿನ ವಿವರಗಳು',
    locationMapHeading: 'ಸ್ಥಳ',
    voiceRecordingHeading: 'ಧ್ವನಿ ಮುದ್ರಣ',
    officialResolutionHeading: 'ಕೈಗೊಂಡ ಕ್ರಮ',
    closedByLabel: 'ಮುಚ್ಚಿದವರು',
    closedOnLabel: 'ಮುಚ್ಚಿದ ದಿನಾಂಕ',
    reportedOnLabel: 'ದಾಖಲಾದ ದಿನಾಂಕ',
    iHaveThisProblemToo: 'ಬೆಂಬಲ ನೀಡಿ',
    alreadySupportedMsg: 'ಈಗಾಗಲೇ ಬೆಂಬಲ ನೀಡಲಾಗಿದೆ.',
    openInMaps: 'ನಕ್ಷೆ ತೆರೆಯಿರಿ',

    reportStepTitle: 'ಹೊಸ ದೂರು',
    reportGuidelinesHeading: 'ದೂರು ಮಾರ್ಗಸೂಚಿ',
    reportGuidelineShort: '1. ಸಮಸ್ಯೆಯನ್ನು ಚಿಕ್ಕದಾಗಿ ಮತ್ತು ಸ್ಪಷ್ಟವಾಗಿ ವಿವರಿಸಿ.',
    reportGuidelineWhere: '2. ಸಮಸ್ಯೆ ಇರುವ ನಿಖರ ಸ್ಥಳ ಅಥವಾ ಗುರುತನ್ನು ತಿಳಿಸಿ.',
    reportGuidelineAudio: '3. ಧ್ವನಿ ಮುದ್ರಿಸುವಾಗ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.',
    retakePhoto: 'ಮತ್ತೆ ಫೋಟೋ',
    recordingState: 'ರೆಕಾರ್ಡಿಂಗ್',
    micLabel: 'ಮಾತನಾಡಿ',
    stopLabel: 'ನಿಲ್ಲಿಸಿ',
    voiceSavedNote: 'ಧ್ವನಿ ಉಳಿಸಲಾಗಿದೆ',
    descriptionLabel: 'ವಿವರಣೆ',
    descriptionPlaceholder: 'ಸಮಸ್ಯೆ ಮತ್ತು ಸ್ಥಳದ ವಿವರ',
    addPhotoOrTextHint: 'ಧ್ವನಿ ಅಥವಾ ವಿವರಣೆ ನಮೂದಿಸಿ.',
    sendReportBtn: 'ಕಳುಹಿಸಿ',
    sendingReportBtn: 'ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ',
    reportSentTitle: 'ದೂರು ಸಲ್ಲಿಸಲಾಗಿದೆ',
    backToHomeBtn: 'ಎಲ್ಲಾ ದೂರುಗಳು',
    duplicateTitle: 'ಈಗಾಗಲೇ ದಾಖಲಾಗಿದೆ',
    cancelBtn: 'ರದ್ದುಮಾಡಿ',

    limitBlockedMsg: 'ಈ ಸಾಧನಕ್ಕೆ ದೂರು ಸೇವೆ ನಿಲ್ಲಿಸಲಾಗಿದೆ.',
    limitDailyMsg: 'ದೈನಂದಿನ ಮಿತಿ ಪೂರ್ಣಗೊಂಡಿದೆ. {time} ನಂತರ ಪ್ರಯತ್ನಿಸಿ.',
    limitCooldownMsg: 'ಮುಂದಿನ ದೂರಿಗೆ {minutes} ನಿಮಿಷ ಕಾಯಿರಿ.',
    limitOpenMsg: 'ಗರಿಷ್ಠ ತೆರೆದ ದೂರುಗಳ ಮಿತಿ ತಲುಪಿದೆ.',

    installAppBtn: 'ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್',
    installIOSBtn: 'ಹೋಮ್‌ಗೆ ಸೇರಿಸಿ',
    installIOSTitle: 'ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ಗೆ ಸೇರಿಸಿ',
    installIOSStep1: '1. Safari ಯಲ್ಲಿ Share ಆಯ್ಕೆಮಾಡಿ.',
    installIOSStep2: '2. Add to Home Screen ಆಯ್ಕೆಮಾಡಿ.',
    closeBtn: 'ಮುಚ್ಚಿ',
    offlineBanner: 'ಆಫ್‌ಲೈನ್ ಮೋಡ್',

    officialLoginTitle: 'ಅಧಿಕಾರಿ ಲಾಗಿನ್',
    emailLabel: 'ಇಮೇಲ್',
    passwordLabel: 'ಪಾಸ್‌ವರ್ಡ್',
    signInBtn: 'ಲಾಗಿನ್ ಆಗಿ',
    signingInBtn: 'ಲಾಗಿನ್ ಆಗುತ್ತಿದೆ',
    backToCitizenLink: 'ನಾಗರಿಕ ಪೋರ್ಟಲ್',
    loginErrorGeneric: 'ತಪ್ಪು ವಿವರಗಳು ಅಥವಾ ನಿಗದಿಯಾಗದ ಖಾತೆ.',
    firebaseAuthDisabledHelp: 'Firebase Console ನಲ್ಲಿ ಇಮೇಲ್ ಲಾಗಿನ್ ಸಕ್ರಿಯಗೊಳಿಸಿಲ್ಲ.',
    enterDemoModeBtn: 'ಡೆಮೊ ಮೋಡ್',
    chooseDemoPanchayat: 'ಪಂಚಾಯತ್ ಆಯ್ಕೆಮಾಡಿ',
    officialDashboardTitle: 'ಅಧಿಕಾರಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    signOutBtn: 'ಲಾಗ್ ಔಟ್',
    notificationsBtn: 'ಸೂಚನೆಗಳು',
    noNotifications: 'ಯಾವುದೇ ಸೂಚನೆಗಳಿಲ್ಲ',
    markAllRead: 'ಓದಿದ್ದೇನೆ',
    summaryOpen: 'ತೆರೆದಿದೆ',
    summaryOverdue: 'ಗಡುವು ಮೀರಿದೆ',
    summaryClosed: 'ಮುಚ್ಚಲಾಗಿದೆ',
    filterOverdue: 'ಗಡುವು ಮೀರಿದೆ',
    citizenReportsHeading: 'ನಾಗರಿಕರ ದೂರುಗಳು',
    refreshBtn: 'ರಿಫ್ರೆಶ್',
    previousBtn: 'ಹಿಂದಿನದು',
    nextBtn: 'ಮುಂದಿನದು',
    coordinatesLabel: 'ಅಕ್ಷಾಂಶ ಮತ್ತು ರೇಖಾಂಶ',
    audioAttachedLabel: 'ಧ್ವನಿ',
    colPhoto: 'ಫೋಟೋ',
    colPanchayat: 'ಪಂಚಾಯತ್',
    colDescription: 'ವಿವರಣೆ',
    colLocation: 'ಸ್ಥಳ',
    colDateReported: 'ದಿನಾಂಕ',
    colDaysLeft: 'ಬಾಕಿ ದಿನಗಳು',
    colStatus: 'ಸ್ಥಿತಿ',
    allPanchayatsOption: 'ಎಲ್ಲಾ ಪಂಚಾಯತ್‌ಗಳು',
    panchayatLabel: 'ಪಂಚಾಯತ್',
    viewOnlyPanchayatNotice: 'ವೀಕ್ಷಣೆಗೆ ಮಾತ್ರ. ಬೇರೆ ಪಂಚಾಯತ್‌ಗೆ ಸಂಬಂಧಿಸಿದೆ.',
    closeIssueHeading: 'ದೂರು ಮುಚ್ಚಿ',
    closingNoteLabel: 'ಕೈಗೊಂಡ ಕ್ರಮ (ಕನಿಷ್ಠ 10 ಅಕ್ಷರಗಳು)',
    closingNotePlaceholder: 'ಕೆಲಸದ ವಿವರ ನಮೂದಿಸಿ',
    closingNoteMinError: 'ಕನಿಷ್ಠ 10 ಅಕ್ಷರಗಳು ಅಗತ್ಯವಿದೆ.',
    closingPhotoLabel: 'ಕೆಲಸದ ಫೋಟೋ',
    markAsClosedBtn: 'ದೂರು ಮುಚ್ಚಿ',
    hideIssueBtn: 'ದೂರು ಮರೆಮಾಡಿ',
    showIssueBtn: 'ದೂರು ತೋರಿಸಿ',
    blockDeviceBtn: 'ಸಾಧನ ಬ್ಲಾಕ್',
    unblockDeviceBtn: 'ಅನ್‌ಬ್ಲಾಕ್ ಮಾಡಿ',
    deviceBlockedBadge: 'ಬ್ಲಾಕ್ ಆಗಿದೆ',
    deviceLabel: 'ಸಾಧನ ID',
    supportCountLabel: 'ಬೆಂಬಲಿಗರು',
    viewBlockedDevicesBtn: 'ಬ್ಲಾಕ್ ಆದ ಸಾಧನಗಳು',
    blockedDevicesTitle: 'ಬ್ಲಾಕ್ ಆದ ಸಾಧನಗಳು',
    noBlockedDevices: 'ಯಾವುದೇ ಸಾಧನ ಬ್ಲಾಕ್ ಆಗಿಲ್ಲ',
    showPasswordBtn: 'ತೋರಿಸಿ',
    hidePasswordBtn: 'ಮರೆಮಾಡಿ',
    manageAdminBtn: 'ಪಂಚಾಯತ್ ಮತ್ತು ಅಧಿಕಾರಿಗಳು',
    managePanchayatsTitle: 'ಪಂಚಾಯತ್‌ಗಳು',
    addPanchayatTitle: 'ಪಂಚಾಯತ್ ಸೇರಿಸಿ',
    panchayatNameLabel: 'ಪಂಚಾಯತ್ ಹೆಸರು',
    districtLabel: 'ಜಿಲ್ಲೆ',
    talukLabel: 'ತಾಲೂಕು',
    latitudeLabel: 'ಅಕ್ಷಾಂಶ',
    longitudeLabel: 'ರೇಖಾಂಶ',
    radiusMetersLabel: 'ವ್ಯಾಪ್ತಿ (ಮೀಟರ್)',
    useCurrentLocationBtn: 'ಜಿಪಿಎಸ್ ಬಳಸಿ',
    addPanchayatBtn: 'ಪಂಚಾಯತ್ ಸೇರಿಸಿ',
    addingBtn: 'ಉಳಿಸಲಾಗುತ್ತಿದೆ',
    panchayatAddedMsg: 'ಪಂಚಾಯತ್ ಸೇರಿಸಲಾಗಿದೆ.',
    addOfficialTitle: 'ಅಧಿಕಾರಿ ಸೇರಿಸಿ',
    officialNameLabel: 'ಹೆಸರು',
    selectPanchayatLabel: 'ಪಂಚಾಯತ್',
    officialPasswordHint: 'ಪಾಸ್‌ವರ್ಡ್ (ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳು)',
    addOfficialBtn: 'ಅಧಿಕಾರಿ ರಚಿಸಿ',
    officialAddedMsg: 'ಅಧಿಕಾರಿ ಖಾತೆ ರಚಿಸಲಾಗಿದೆ.',
    invalidCoordsError: 'ಅಮಾನ್ಯ ಅಕ್ಷಾಂಶ, ರೇಖಾಂಶ ಅಥವಾ ವ್ಯಾಪ್ತಿ.',
    emailInUseError: 'ಇಮೇಲ್ ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲಾಗಿದೆ.',
    weakPasswordError: 'ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳು ಅಗತ್ಯವಿದೆ.',

    // Volunteer & Community Action
    volunteerTab: 'ಸ್ವಯಂಸೇವೆ',
    volunteerHeading: 'ನಾಗರಿಕ ಸ್ವಯಂಸೇವೆ',
    volunteerSolveIssuesOption: 'ಸ್ಥಳೀಯ ಸಮಸ್ಯೆ ಪರಿಹಾರ',
    volunteerGovtSchemesOption: 'ಕರ್ನಾಟಕ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
    volunteerSolveIssuesDesc: 'ನಿಮ್ಮ ಪಂಚಾಯಿತಿಯ ಮುಕ್ತ ಸಮಸ್ಯೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ, ಸ್ಥಳದಲ್ಲಿ ಪರಿಹರಿಸಿ, ಫೋಟೋ ಸಾಕ್ಷ್ಯ ನೀಡಿ ಮತ್ತು ಪರಿಶೀಲನೆಗೆ ಸಲ್ಲಿಸಿ.',
    volunteerGovtSchemesDesc: 'ಪರಿಸರ, ನೈರ್ಮಲ್ಯ ಮತ್ತು ಜಲಸಂರಕ್ಷಣೆಗಾಗಿ ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ಅಧಿಕೃತ ಸ್ವಯಂಸೇವಾ ಅಭಿಯಾನಗಳು.',
    volunteerToSolveBtn: 'ಪರಿಹರಿಸಲು ಸ್ವಯಂಸೇವೆ',
    submitResolutionTitle: 'ಪರಿಹಾರವನ್ನು ಪರಿಶೀಲನೆಗೆ ಸಲ್ಲಿಸಿ',
    volunteerWorkDoneLabel: 'ಪರಿಹರಿಸಿದ ಕೆಲಸದ ವಿವರ',
    volunteerWorkDonePlaceholder: 'ನೀವು ಕೈಗೊಂಡ ಕ್ರಮ ಮತ್ತು ಸಮಸ್ಯೆ ಹೇಗೆ ಪರಿಹಾರವಾಯಿತು ಎಂದು ತಿಳಿಸಿ',
    volunteerPhotoProofLabel: 'ಪೂರ್ಣಗೊಂಡ ಕೆಲಸದ ಫೋಟೋ ಸಾಕ್ಷ್ಯ',
    submitForReviewBtn: 'ಪರಿಶೀಲನೆಗೆ ಸಲ್ಲಿಸಿ',
    submittingForReviewBtn: 'ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ',
    solutionSubmittedMsg: 'ಪರಿಹಾರ ಸಲ್ಲಿಸಲಾಗಿದೆ. ಇದು ಈಗ ಅಧಿಕೃತ ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ.',
    statusUnderReview: 'ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ',
    filterUnderReview: 'ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ',
    daysLeftReview: 'ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ',
    volunteerResolutionDetails: 'ಸ್ವಯಂಸೇವಕರ ಪರಿಹಾರ ವಿವರ',
    volunteerResolvedBy: 'ಸ್ವಯಂಸೇವಕರು',
    volunteerSubmittedOn: 'ಸಲ್ಲಿಸಿದ ದಿನಾಂಕ',
    officialApproveAndCloseBtn: 'ಅನುಮೋದಿಸಿ & ಮುಕ್ತಾಯಗೊಳಿಸಿ',
    officialRejectSolutionBtn: 'ಮರುಪರಿಶೀಲನೆಗೆ ವಿನಂತಿಸಿ',
    rejectReasonPrompt: 'ಮರುಪರಿಶೀಲನೆಯ ಕಾರಣ',
    officialApprovedMsg: 'ಸ್ವಯಂಸೇವಕರ ಪರಿಹಾರ ಅನುಮೋದಿಸಿ ದೂರು ಮುಕ್ತಾಯಗೊಳಿಸಲಾಗಿದೆ.',
    officialRejectedMsg: 'ಪರಿಹಾರ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ. ದೂರು ಮತ್ತೆ ಮುಕ್ತ ಸ್ಥಿತಿಗೆ ಮರಳಿದೆ.',
    registerForSchemeBtn: 'ಸ್ವಯಂಸೇವಕರಾಗಿ ನೋಂದಾಯಿಸಿ',
    registeredSuccessMsg: 'ಈ ಪಂಚಾಯಿತಿಗೆ ನೋಂದಣಿ ದಾಖಲಾಗಿದೆ.',
    yourNameLabel: 'ನಿಮ್ಮ ಹೆಸರು',
    yourPhoneLabel: 'ಸಂಪರ್ಕ ದೂರವಾಣಿ ಸಂಖ್ಯೆ',
    volunteerInterestLabel: 'ಲಭ್ಯತೆ ಅಥವಾ ಸಂಬಂಧಿತ ಕೌಶಲ್ಯ',
    confirmRegistrationBtn: 'ನೋಂದಣಿ ದೃಢೀಕರಿಸಿ',
    clearAllIssuesBtn: 'ಎಲ್ಲಾ ದೂರುಗಳನ್ನು ಅಳಿಸಿ',
    clearAllIssuesConfirm: 'ವ್ಯವಸ್ಥೆಯಲ್ಲಿರುವ ಎಲ್ಲಾ ಪ್ರಸ್ತುತ ದೂರುಗಳನ್ನು ಅಳಿಸಲು ನೀವು ಖಚಿತವಾಗಿದ್ದೀರಾ?',
    clearAllIssuesSuccess: 'ಎಲ್ಲಾ ದೂರುಗಳನ್ನು ಅಳಿಸಲಾಗಿದೆ.',
    schemesListHeading: 'ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ಸ್ವಯಂಸೇವಾ ಅಭಿಯಾನಗಳು',
    schemeObjectivesHeading: 'ಪ್ರಮುಖ ಸ್ವಯಂಸೇವಾ ಕಾರ್ಯಗಳು',
    schemeDepartmentLabel: 'ಇಲಾಖೆ',
    noUnderReviewIssues: 'ಯಾವುದೇ ದೂರುಗಳು ಪರಿಶೀಲನೆಯಲ್ಲಿಲ್ಲ',
    volunteerActiveIssuesCount: 'ಸ್ವಯಂಸೇವೆಗೆ ಮುಕ್ತವಾಗಿರುವ {count} ಸಮುದಾಯ ಸಮಸ್ಯೆಗಳು',
  },
  hi: {
    appTitle: 'पंचायत शिकायतें',
    pickLanguageHeading: 'भाषा चुनें',
    officialLoginLink: 'अधिकारी लॉगिन',
    locationHeading: 'पंचायत चुनें',
    findingLocation: 'खोजा जा रहा है',
    allowLocationBtn: 'मेरी लोकेशन इस्तेमाल करें',
    chooseManuallyBtn: 'सूची से चुनें',
    confirmPanchayatHeading: 'पंचायत की पुष्टि करें',
    yesMyPanchayat: 'पुष्टि करें',
    noChooseAnother: 'दूसरी चुनें',
    selectDistrict: 'ज़िला',
    selectTaluk: 'तालुका',
    selectPanchayat: 'पंचायत',
    noMatchNotice: 'लोकेशन से कोई पंचायत नहीं मिली।',
    locationDeniedNotice: 'लोकेशन उपलब्ध नहीं है।',
    backBtn: 'पीछे',
    changePanchayat: 'पंचायत बदलें',
    changeLanguage: 'भाषा',
    ambiguousHeading: 'पंचायत चुनें',
    distanceAwayKm: '{km} किमी',
    noneOfTheseBtn: 'सूची से चुनें',
    detectedLocationLabel: 'पता किया गया स्थान',
    gpsAccuracyLabel: '{meters} मी सटीकता',
    refreshLocationBtn: 'लोकेशन रीफ्रेश करें',
    searchLabel: 'खोजें',
    searchPlaceholder: 'खोजें',

    allIssuesTab: 'सभी शिकायतें',
    reportCameraLabel: 'शिकायत',
    myReportsTab: 'मेरी शिकायतें',

    filterAll: 'सभी',
    filterOpen: 'खुली',
    filterClosed: 'बंद',
    statusOpen: 'खुली',
    statusOverdue: 'समय बीत गया',
    statusClosed: 'बंद',
    daysLeftPlural: '{count} दिन बाकी',
    daysLeftSingular: '1 दिन बाकी',
    dueToday: 'आज अंतिम दिन',
    hiddenLabel: 'छिपाया गया',

    loadingIssues: 'लोड हो रहा है',
    loadError: 'डेटा लोड नहीं हो सका।',
    tryAgain: 'फिर कोशिश करें',
    noIssuesYet: 'कोई शिकायत दर्ज नहीं है',
    noMyReportsYet: 'कोई शिकायत दर्ज नहीं है',
    voiceNoteAttached: 'आवाज़ रिकॉर्डिंग',
    peopleHaveProblem: '{count} शिकायतें',
    personHasProblem: '1 शिकायत',

    issueDetailsTitle: 'शिकायत विवरण',
    locationMapHeading: 'स्थान',
    voiceRecordingHeading: 'आवाज़ रिकॉर्डिंग',
    officialResolutionHeading: 'की गई कार्रवाई',
    closedByLabel: 'बंद करने वाले',
    closedOnLabel: 'बंद दिनांक',
    reportedOnLabel: 'दर्ज दिनांक',
    iHaveThisProblemToo: 'समर्थन करें',
    alreadySupportedMsg: 'पहले ही समर्थित है।',
    openInMaps: 'नक्शा खोलें',

    reportStepTitle: 'नई शिकायत',
    reportGuidelinesHeading: 'शिकायत दिशानिर्देश',
    reportGuidelineShort: '1. समस्या को संक्षिप्त और स्पष्ट रूप से बताएं।',
    reportGuidelineWhere: '2. समस्या का सटीक स्थान या पास की पहचान बताएं।',
    reportGuidelineAudio: '3. आवाज़ रिकॉर्ड करते समय स्पष्ट बोलें।',
    retakePhoto: 'दोबारा फोटो',
    recordingState: 'रिकॉर्डिंग',
    micLabel: 'बोलें',
    stopLabel: 'रोकें',
    voiceSavedNote: 'रिकॉर्डिंग सेव हुई',
    descriptionLabel: 'विवरण',
    descriptionPlaceholder: 'समस्या और स्थान लिखें',
    addPhotoOrTextHint: 'आवाज़ रिकॉर्ड करें या विवरण लिखें।',
    sendReportBtn: 'भेजें',
    sendingReportBtn: 'भेजा जा रहा है',
    reportSentTitle: 'शिकायत दर्ज हुई',
    backToHomeBtn: 'सभी शिकायतें',
    duplicateTitle: 'पहले से दर्ज',
    cancelBtn: 'रद्द करें',

    limitBlockedMsg: 'इस डिवाइस से शिकायत बंद है।',
    limitDailyMsg: 'दैनिक सीमा पूरी हुई। {time} के बाद प्रयास करें।',
    limitCooldownMsg: 'अगली शिकायत के लिए {minutes} मिनट प्रतीक्षा करें।',
    limitOpenMsg: 'खुली शिकायतों की अधिकतम सीमा पूरी हुई।',

    installAppBtn: 'ऐप इंस्टॉल',
    installIOSBtn: 'होम पर जोड़ें',
    installIOSTitle: 'होम स्क्रीन पर जोड़ें',
    installIOSStep1: '1. Safari में Share चुनें।',
    installIOSStep2: '2. Add to Home Screen चुनें।',
    closeBtn: 'बंद करें',
    offlineBanner: 'ऑफलाइन मोड',

    officialLoginTitle: 'अधिकारी लॉगिन',
    emailLabel: 'ईमेल',
    passwordLabel: 'पासवर्ड',
    signInBtn: 'लॉगिन करें',
    signingInBtn: 'लॉगिन हो रहा है',
    backToCitizenLink: 'नागरिक पोर्टल',
    loginErrorGeneric: 'गलत विवरण या अनियुक्त खाता।',
    firebaseAuthDisabledHelp: 'Firebase Console में ईमेल लॉगिन बंद है।',
    enterDemoModeBtn: 'डेमो मोड',
    chooseDemoPanchayat: 'पंचायत चुनें',
    officialDashboardTitle: 'अधिकारी डैशबोर्ड',
    signOutBtn: 'लॉग आउट',
    notificationsBtn: 'सूचनाएं',
    noNotifications: 'कोई सूचना नहीं है',
    markAllRead: 'पढ़ा मानें',
    summaryOpen: 'खुली',
    summaryOverdue: 'समय बीता',
    summaryClosed: 'बंद',
    filterOverdue: 'समय बीता',
    citizenReportsHeading: 'नागरिक शिकायतें',
    refreshBtn: 'रीफ्रेश',
    previousBtn: 'पिछला',
    nextBtn: 'अगला',
    coordinatesLabel: 'निर्देशांक',
    audioAttachedLabel: 'ऑडियो',
    colPhoto: 'फोटो',
    colPanchayat: 'पंचायत',
    colDescription: 'विवरण',
    colLocation: 'स्थान',
    colDateReported: 'दिनांक',
    colDaysLeft: 'बाकी दिन',
    colStatus: 'स्थिति',
    allPanchayatsOption: 'सभी पंचायतें',
    panchayatLabel: 'पंचायत',
    viewOnlyPanchayatNotice: 'केवल देखने के लिए। दूसरी पंचायत से संबंधित।',
    closeIssueHeading: 'शिकायत बंद करें',
    closingNoteLabel: 'की गई कार्रवाई (न्यूनतम 10 अक्षर)',
    closingNotePlaceholder: 'कार्य का विवरण लिखें',
    closingNoteMinError: 'न्यूनतम 10 अक्षर आवश्यक हैं।',
    closingPhotoLabel: 'कार्य की फोटो',
    markAsClosedBtn: 'शिकायत बंद करें',
    hideIssueBtn: 'शिकायत छिपाएं',
    showIssueBtn: 'शिकायत दिखाएं',
    blockDeviceBtn: 'फोन ब्लॉक करें',
    unblockDeviceBtn: 'अनब्लॉक करें',
    deviceBlockedBadge: 'ब्लॉक',
    deviceLabel: 'डिवाइस ID',
    supportCountLabel: 'समर्थन',
    viewBlockedDevicesBtn: 'ब्लॉक फोन',
    blockedDevicesTitle: 'ब्लॉक किए गए फोन',
    noBlockedDevices: 'कोई फोन ब्लॉक नहीं है',
    showPasswordBtn: 'दिखाएं',
    hidePasswordBtn: 'छिपाएं',
    manageAdminBtn: 'पंचायत और अधिकारी',
    managePanchayatsTitle: 'पंचायतें',
    addPanchayatTitle: 'पंचायत जोड़ें',
    panchayatNameLabel: 'पंचायत नाम',
    districtLabel: 'ज़िला',
    talukLabel: 'तालुका',
    latitudeLabel: 'अक्षांश',
    longitudeLabel: 'देशांतर',
    radiusMetersLabel: 'दायरा (मीटर)',
    useCurrentLocationBtn: 'जीपीएस लें',
    addPanchayatBtn: 'पंचायत जोड़ें',
    addingBtn: 'सेव हो रहा है',
    panchayatAddedMsg: 'पंचायत जोड़ी गई।',
    addOfficialTitle: 'अधिकारी जोड़ें',
    officialNameLabel: 'नाम',
    selectPanchayatLabel: 'पंचायत',
    officialPasswordHint: 'पासवर्ड (न्यूनतम 6 अक्षर)',
    addOfficialBtn: 'अधिकारी बनाएं',
    officialAddedMsg: 'अधिकारी खाता बनाया गया।',
    invalidCoordsError: 'अमान्य अक्षांश, देशांतर या दायरा।',
    emailInUseError: 'ईमेल पहले से पंजीकृत है।',
    weakPasswordError: 'न्यूनतम 6 अक्षर आवश्यक हैं।',

    // Volunteer & Community Action
    volunteerTab: 'स्वयंसेवा',
    volunteerHeading: 'नागरिक स्वयंसेवा',
    volunteerSolveIssuesOption: 'स्थानीय समस्या समाधान',
    volunteerGovtSchemesOption: 'कर्नाटक सरकारी योजनाएं',
    volunteerSolveIssuesDesc: 'अपनी पंचायत की खुली समस्या चुनें, मौके पर हल करें, फोटो प्रमाण अपलोड करें और समीक्षा हेतु भेजें।',
    volunteerGovtSchemesDesc: 'पर्यावरण, स्वच्छता एवं जल संरक्षण हेतु कर्नाटक सरकार के आधिकारिक स्वयंसेवा अभियान।',
    volunteerToSolveBtn: 'हल करने की स्वयंसेवा',
    submitResolutionTitle: 'समाधान समीक्षा हेतु भेजें',
    volunteerWorkDoneLabel: 'किए गए कार्य का विवरण',
    volunteerWorkDonePlaceholder: 'आपने क्या कदम उठाया और समस्या कैसे हल हुई लिखें',
    volunteerPhotoProofLabel: 'किए गए कार्य का फोटो प्रमाण',
    submitForReviewBtn: 'समीक्षा हेतु भेजें',
    submittingForReviewBtn: 'भेजा जा रहा है',
    solutionSubmittedMsg: 'समाधान भेजा गया। अब यह आधिकारिक समीक्षा में है।',
    statusUnderReview: 'समीक्षाधीन',
    filterUnderReview: 'समीक्षाधीन',
    daysLeftReview: 'समीक्षाधीन',
    volunteerResolutionDetails: 'स्वयंसेवक समाधान विवरण',
    volunteerResolvedBy: 'स्वयंसेवक',
    volunteerSubmittedOn: 'भेजने की तिथि',
    officialApproveAndCloseBtn: 'स्वीकृत करें और बंद करें',
    officialRejectSolutionBtn: 'पुनः कार्य हेतु लौटाएं',
    rejectReasonPrompt: 'पुनः कार्य का कारण',
    officialApprovedMsg: 'स्वयंसेवक समाधान सत्यापित कर शिकायत बंद कर दी गई।',
    officialRejectedMsg: 'समाधान अस्वीकृत। शिकायत पुनः खुली स्थिति में लौटाई गई।',
    registerForSchemeBtn: 'स्वयंसेवक पंजीकरण करें',
    registeredSuccessMsg: 'इस पंचायत हेतु पंजीकरण दर्ज किया गया।',
    yourNameLabel: 'आपका नाम',
    yourPhoneLabel: 'संपर्क फोन नंबर',
    volunteerInterestLabel: 'उपलब्धता अथवा संबंधित कौशल',
    confirmRegistrationBtn: 'पंजीकरण पुष्टि करें',
    clearAllIssuesBtn: 'सभी शिकायतें हटाएं',
    clearAllIssuesConfirm: 'क्या आप सिस्टम की सभी मौजूदा शिकायतें हटाना चाहते हैं?',
    clearAllIssuesSuccess: 'सभी शिकायतें हटा दी गई हैं।',
    schemesListHeading: 'कर्नाटक सरकार के स्वयंसेवा अभियान',
    schemeObjectivesHeading: 'प्रमुख स्वयंसेवा कार्य',
    schemeDepartmentLabel: 'विभाग',
    noUnderReviewIssues: 'कोई शिकायत समीक्षाधीन नहीं है',
    volunteerActiveIssuesCount: 'स्वयंसेवा हेतु {count} स्थानीय समस्याएं खुली हैं',
  },
};

export const SPEECH_LANG_MAP: Record<LanguageCode, string> = {
  en: 'en-IN',
  kn: 'kn-IN',
  hi: 'hi-IN',
};
