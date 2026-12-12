import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, Check, Mic, Send, Square, ThumbsUp } from 'lucide-react';
import { SPEECH_LANG_MAP, TranslationStrings } from '../i18n/translations';
import { compressPhotoFile } from '../lib/media';
import { createIssue, hasDeviceSupportedIssue, supportExistingIssue } from '../services/dataService';
import { Issue, LanguageCode, Panchayat, SpamLimitStatus } from '../types';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface ReportFlowProps {
  panchayat: Panchayat;
  language: LanguageCode;
  uid: string;
  t: TranslationStrings;
  initialPhotoFile: File | null;
  capturedCoords: { lat: number; lng: number } | null;
  usedFallbackGps: boolean;
  duplicateIssue: Issue | null;
  spamLimit: SpamLimitStatus | null;
  onCancel: () => void;
  onSuccessDone: () => void;
}

export function ReportFlow({
  panchayat,
  language,
  uid,
  t,
  initialPhotoFile,
  capturedCoords,
  duplicateIssue,
  spamLimit,
  onCancel,
  onSuccessDone,
}: ReportFlowProps) {
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState(false);

  const [dupAlreadySupported, setDupAlreadySupported] = useState(false);
  const [dupSupporting, setDupSupporting] = useState(false);
  const [dupDone, setDupDone] = useState(false);

  const retakeInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const baseTextBeforeSpeechRef = useRef<string>('');
  const stopResolverRef = useRef<((blob: Blob | null) => void) | null>(null);

  const MAX_AUDIO_SECONDS = 45;

  useEffect(() => {
    if (!initialPhotoFile) return;
    let active = true;
    compressPhotoFile(initialPhotoFile)
      .then((blob) => {
        if (!active) return;
        setPhotoBlob(blob);
        const url = URL.createObjectURL(blob);
        setPhotoPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      })
      .catch(() => {
        if (!active) return;
        setPhotoBlob(initialPhotoFile);
        const url = URL.createObjectURL(initialPhotoFile);
        setPhotoPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      });

    return () => {
      active = false;
    };
  }, [initialPhotoFile]);

  useEffect(() => {
    if (!duplicateIssue) return;
    if (duplicateIssue.reporterUid === uid) {
      setDupAlreadySupported(true);
      return;
    }
    hasDeviceSupportedIssue(duplicateIssue.id, uid)
      .then(setDupAlreadySupported)
      .catch(() => undefined);
  }, [duplicateIssue, uid]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [photoPreviewUrl, audioPreviewUrl]);

  // 1. Spam limit reached screen
  if (spamLimit && !spamLimit.allowed) {
    let limitText = t.limitBlockedMsg;
    if (spamLimit.reason === 'daily_limit') {
      limitText = t.limitDailyMsg.replace('{time}', spamLimit.nextAllowedTimeLabel || '12:00 AM');
    } else if (spamLimit.reason === 'cooldown') {
      limitText = t.limitCooldownMsg.replace('{minutes}', String(spamLimit.waitMinutes || 10));
    } else if (spamLimit.reason === 'open_limit') {
      limitText = t.limitOpenMsg;
    }

    return (
      <div className="min-h-screen bg-white text-[#111827] flex flex-col">
        <header className="bg-[#1E3A5F] text-white">
          <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[56px] inline-flex items-center gap-2 text-[18px] font-bold text-white"
            >
              <ArrowLeft className="w-6 h-6" aria-hidden="true" />
              <span>{t.backBtn}</span>
            </button>
            <h1 className="text-[24px] font-bold text-white truncate">
              {t.reportStepTitle}
            </h1>
          </div>
        </header>

        <main className="flex-1 max-w-xl w-full mx-auto p-4 flex flex-col justify-between">
          <div className="mt-4 border border-[#B91C1C] rounded-[6px] p-5 bg-[#F3F4F6]">
            <p className="text-[18px] font-bold text-[#B91C1C] leading-relaxed">
              {limitText}
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-5 py-3"
          >
            {t.backToHomeBtn}
          </button>
        </main>
      </div>
    );
  }

  // 2. Sent confirmation screen
  if (sentSuccess || dupDone) {
    return (
      <div className="min-h-screen bg-white text-[#111827] flex flex-col">
        <header className="bg-[#1E3A5F] text-white">
          <div className="max-w-xl mx-auto px-4 py-4">
            <h1 className="text-[24px] font-bold text-white">
              {panchayat.name}
            </h1>
          </div>
        </header>

        <main className="flex-1 max-w-xl w-full mx-auto p-6 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-full bg-[#15803D] text-white flex items-center justify-center">
            <Check className="w-8 h-8" aria-hidden="true" />
          </div>
          <h2 className="mt-5 text-[24px] font-bold text-[#111827]">
            {dupDone ? t.iHaveThisProblemToo : t.reportSentTitle}
          </h2>
          <button
            type="button"
            onClick={onSuccessDone}
            className="mt-8 w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-5 py-3"
          >
            {t.backToHomeBtn}
          </button>
        </main>
      </div>
    );
  }

  // 3. Duplicate issue within 50m screen
  if (duplicateIssue) {
    const handleSupportDuplicate = async () => {
      setDupSupporting(true);
      setErrorMsg(null);
      try {
        await supportExistingIssue(duplicateIssue, uid);
        setDupDone(true);
      } catch {
        setErrorMsg(t.loadError);
      } finally {
        setDupSupporting(false);
      }
    };

    return (
      <div className="min-h-screen bg-white text-[#111827] flex flex-col">
        <header className="bg-[#1E3A5F] text-white">
          <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[56px] inline-flex items-center gap-2 text-[18px] font-bold text-white"
            >
              <ArrowLeft className="w-6 h-6" aria-hidden="true" />
              <span>{t.backBtn}</span>
            </button>
            <h1 className="text-[24px] font-bold text-white truncate">
              {t.duplicateTitle}
            </h1>
          </div>
        </header>

        <main className="flex-1 max-w-xl w-full mx-auto p-4 flex flex-col justify-between">
          <div>
            <div className="border border-[#D1D5DB] rounded-[6px] p-4 bg-[#F3F4F6]">
              <img
                src={duplicateIssue.photoUrl}
                alt={duplicateIssue.description || t.voiceNoteAttached}
                referrerPolicy="no-referrer"
                className="w-full h-52 object-cover border border-[#D1D5DB] rounded-[6px]"
              />
              <p className="mt-3 text-[20px] font-bold text-[#111827]">
                {duplicateIssue.description || t.voiceNoteAttached}
              </p>
              <p className="mt-1 text-[18px] font-normal text-[#374151] tabular-nums">
                {duplicateIssue.supportCount === 1
                  ? t.personHasProblem
                  : t.peopleHaveProblem.replace('{count}', String(duplicateIssue.supportCount))}
              </p>
            </div>

            {errorMsg && (
              <p className="mt-4 text-[18px] font-bold text-[#B91C1C]">{errorMsg}</p>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-3 pb-4">
            {dupAlreadySupported ? (
              <p className="p-4 border border-[#D1D5DB] rounded-[6px] bg-[#F3F4F6] text-[18px] font-normal text-[#111827] text-center">
                {t.alreadySupportedMsg}
              </p>
            ) : (
              <button
                type="button"
                disabled={dupSupporting}
                onClick={handleSupportDuplicate}
                className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-5 py-3 flex items-center justify-center gap-3 disabled:opacity-70"
              >
                <ThumbsUp className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t.iHaveThisProblemToo}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onCancel}
              className="w-full min-h-[56px] border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] text-[18px] font-bold px-5 py-3"
            >
              {t.cancelBtn}
            </button>
          </div>
        </main>
      </div>
    );
  }

  const handleRetakePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressPhotoFile(file);
      setPhotoBlob(compressed);
      const url = URL.createObjectURL(compressed);
      setPhotoPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch {
      setPhotoBlob(file);
      const url = URL.createObjectURL(file);
      setPhotoPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    }
  };

  const stopRecording = (): Promise<Blob | null> => {
    setIsRecording(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      return new Promise((resolve) => {
        stopResolverRef.current = resolve;
        try {
          recorder.stop();
        } catch {
          stopResolverRef.current = null;
          if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
            mediaStreamRef.current = null;
          }
          resolve(audioBlob);
        }
      });
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
      mediaStreamRef.current = null;
    }
    return Promise.resolve(audioBlob);
  };

  const startRecording = async () => {
    setErrorMsg(null);
    setRecordingSeconds(0);
    setAudioBlob(null);
    setAudioPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    baseTextBeforeSpeechRef.current = description.trim();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('Microphone permission required.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
      } catch {
        recorder = new MediaRecorder(stream);
      }
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        const validBlob = blob.size > 0 ? blob : null;
        if (validBlob) {
          setAudioBlob(validBlob);
          const url = URL.createObjectURL(validBlob);
          setAudioPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
        }
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
          mediaStreamRef.current = null;
        }
        if (stopResolverRef.current) {
          stopResolverRef.current(validBlob);
          stopResolverRef.current = null;
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
    } catch {
      setErrorMsg('Microphone permission required.');
      return;
    }

    const SpeechCtor =
      (window as unknown as { SpeechRecognition?: SpeechRecognitionCtor }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: SpeechRecognitionCtor }).webkitSpeechRecognition;

    if (SpeechCtor) {
      try {
        const recognition = new SpeechCtor();
        recognition.lang = SPEECH_LANG_MAP[language];
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onresult = (event) => {
          let transcript = '';
          for (let i = 0; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript + ' ';
          }
          const combined = baseTextBeforeSpeechRef.current
            ? `${baseTextBeforeSpeechRef.current} ${transcript.trim()}`
            : transcript.trim();
          setDescription(combined);
        };

        recognition.onerror = () => {
          // Audio clip continues
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        // Audio clip continues
      }
    }

    setIsRecording(true);
    timerRef.current = window.setInterval(() => {
      setRecordingSeconds((s) => {
        if (s + 1 >= MAX_AUDIO_SECONDS) {
          void stopRecording();
          return MAX_AUDIO_SECONDS;
        }
        return s + 1;
      });
    }, 1000);
  };

  const handleToggleMic = () => {
    if (isRecording) {
      void stopRecording();
    } else {
      void startRecording();
    }
  };

  const handleSend = async () => {
    if (!photoBlob) return;

    const finalAudioBlob = isRecording ? await stopRecording() : audioBlob;
    if (!finalAudioBlob && description.trim().length === 0) {
      setErrorMsg(t.addPhotoOrTextHint);
      return;
    }

    setIsSending(true);
    setErrorMsg(null);
    const lat = capturedCoords ? capturedCoords.lat : panchayat.centerLat;
    const lng = capturedCoords ? capturedCoords.lng : panchayat.centerLng;

    try {
      await createIssue({
        panchayatId: panchayat.id,
        reporterUid: uid,
        photoBlob,
        audioBlob: finalAudioBlob,
        description: description.trim(),
        language,
        lat,
        lng,
      });
      setSentSuccess(true);
    } catch {
      setErrorMsg(t.loadError);
    } finally {
      setIsSending(false);
    }
  };

  const formattedTime = `${Math.floor(recordingSeconds / 60)}:${String(
    recordingSeconds % 60
  ).padStart(2, '0')}`;

  return (
    <div className="min-h-screen bg-white text-[#111827] pb-36">
      <header className="bg-[#1E3A5F] text-white">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[56px] inline-flex items-center gap-2 text-[18px] font-bold text-white"
          >
            <ArrowLeft className="w-6 h-6" aria-hidden="true" />
            <span>{t.backBtn}</span>
          </button>
          <h1 className="text-[24px] font-bold text-white truncate">
            {t.reportStepTitle}
          </h1>
        </div>
      </header>

      <main className="max-w-xl mx-auto p-4 space-y-5">
        <div>
          {photoPreviewUrl && (
            <img
              src={photoPreviewUrl}
              alt={t.reportStepTitle}
              className="w-full h-56 object-cover border border-[#D1D5DB] rounded-[6px]"
            />
          )}
          <div className="mt-3">
            <button
              type="button"
              onClick={() => retakeInputRef.current?.click()}
              className="min-h-[56px] inline-flex items-center gap-2 border border-[#1E3A5F] rounded-[6px] bg-white text-[#1E3A5F] px-4 py-2 text-[18px] font-bold"
            >
              <Camera className="w-5 h-5" aria-hidden="true" />
              <span>{t.retakePhoto}</span>
            </button>
            <input
              ref={retakeInputRef}
              type="file"
              accept="image/*"
              onChange={handleRetakePhoto}
              className="hidden"
            />
          </div>
        </div>

        <div className="border border-[#D1D5DB] rounded-[6px] p-4 bg-[#F3F4F6] space-y-2">
          <h2 className="text-[20px] font-bold text-[#111827]">
            {t.reportGuidelinesHeading}
          </h2>
          <ul className="space-y-1 text-[18px] font-normal text-[#111827]">
            <li>{t.reportGuidelineShort}</li>
            <li>{t.reportGuidelineWhere}</li>
            <li>{t.reportGuidelineAudio}</li>
          </ul>
        </div>

        {(isRecording || audioPreviewUrl) && (
          <div className="border border-[#D1D5DB] rounded-[6px] p-4 bg-[#F3F4F6] space-y-2">
            {isRecording ? (
              <p className="text-[18px] font-bold text-[#B91C1C] tabular-nums">
                {t.recordingState} ({formattedTime})
              </p>
            ) : (
              <p className="text-[18px] font-bold text-[#15803D]">
                {t.voiceSavedNote}
              </p>
            )}
            {audioPreviewUrl && !isRecording && (
              <audio controls src={audioPreviewUrl} className="w-full" />
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="issue-description"
            className="block text-[18px] font-bold text-[#111827] mb-2"
          >
            {t.descriptionLabel}
          </label>
          <textarea
            id="issue-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.descriptionPlaceholder}
            maxLength={1000}
            className="w-full border border-[#D1D5DB] rounded-[6px] p-3 text-[18px] font-normal text-[#111827] bg-white"
          />
        </div>

        {errorMsg && (
          <p className="p-3 border border-[#B91C1C] rounded-[6px] text-[#B91C1C] text-[18px] font-bold bg-[#F3F4F6]">
            {errorMsg}
          </p>
        )}

        <button
          type="button"
          disabled={isSending || !photoBlob}
          onClick={handleSend}
          className="w-full min-h-[56px] bg-[#1E3A5F] text-white rounded-[6px] text-[18px] font-bold px-5 py-3 flex items-center justify-center gap-3 disabled:opacity-60"
        >
          <Send className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{isSending ? t.sendingReportBtn : t.sendReportBtn}</span>
        </button>
      </main>

      {/* Centre bottom raised saffron Mic button */}
      <nav
        aria-label={t.micLabel}
        className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#D1D5DB] h-[88px]"
      >
        <div className="max-w-xl mx-auto h-full grid grid-cols-3 items-center px-2">
          <div />
          <div className="flex flex-col items-center justify-end pb-1">
            <button
              type="button"
              onClick={handleToggleMic}
              className={`-mt-8 w-[84px] h-[84px] rounded-full flex items-center justify-center border-4 border-white shadow-[0_4px_10px_rgba(17,24,39,0.22)] ${
                isRecording ? 'bg-[#B91C1C] text-white' : 'bg-[#D97706] text-white'
              }`}
              aria-label={isRecording ? t.stopLabel : t.micLabel}
            >
              {isRecording ? (
                <Square className="w-8 h-8 fill-white" aria-hidden="true" />
              ) : (
                <Mic className="w-9 h-9" aria-hidden="true" />
              )}
            </button>
            <span className="mt-1 text-[18px] font-bold text-[#111827] leading-none">
              {isRecording ? t.stopLabel : t.micLabel}
            </span>
          </div>
          <div />
        </div>
      </nav>
    </div>
  );
}
