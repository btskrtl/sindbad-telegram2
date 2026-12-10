import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Languages,
  Link as LinkIcon,
  Loader2,
  Mail,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import type { TranslationSet } from '../i18n/translations';
import { formatContactFooter } from '../lib/storage';
import {
  fetchDriveMediaPreviewUrl,
  getDriveFileMetadata,
  parseDriveFileId,
} from '../lib/workspace';
import type {
  AgencyProfile,
  GmailMessageSummary,
  LocalMediaDraft,
  PostLanguage,
} from '../types';
import {
  DocsImportModal,
  DriveMediaModal,
  GmailImportModal,
  SendEmailConfirmModal,
} from './WorkspaceModals';

const SHOWCASE_SAMPLES = [
  {
    name: 'Bosphorus Sunset Yacht',
    path: '/src/assets/images/bosphorus_cruise_showcase_1796891031890.jpg',
  },
  {
    name: 'Cappadocia Sunrise Balloons',
    path: '/src/assets/images/cappadocia_dawn_showcase_1796891030050.jpg',
  },
];

interface CreateViewProps {
  t: TranslationSet;
  caption: string;
  setCaption: (val: string) => void;
  media: LocalMediaDraft;
  setMedia: (val: LocalMediaDraft) => void;
  scheduledFor: string;
  setScheduledFor: (val: string) => void;
  campaignTag: string;
  setCampaignTag: (val: string) => void;
  agencyProfile: AgencyProfile;
  accessToken: string | null;
  isBusy: boolean;
  publishFeedback: {
    state: 'loading' | 'success' | 'error';
    message: string;
    needsSettings?: boolean;
  } | null;
  onClearFeedback: () => void;
  onPublishNow: () => void;
  onSchedulePost: () => void;
  onSaveDraft: () => void;
  onRequireSignIn: () => void;
  onGoToSettings: () => void;
  onGoToQueue: () => void;
  onNotify: (msg: string, type?: 'info' | 'error') => void;
}

function toLocalDatetimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export const CreateView: React.FC<CreateViewProps> = ({
  t,
  caption,
  setCaption,
  media,
  setMedia,
  scheduledFor,
  setScheduledFor,
  campaignTag,
  setCampaignTag,
  agencyProfile,
  accessToken,
  isBusy,
  publishFeedback,
  onClearFeedback,
  onPublishNow,
  onSchedulePost,
  onSaveDraft,
  onRequireSignIn,
  onGoToSettings,
  onGoToQueue,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [driveLinkInput, setDriveLinkInput] = useState('');
  const [previewMode, setPreviewMode] = useState<'telegram' | 'feed'>('telegram');
  const [aiEditing, setAiEditing] = useState(false);
  const [translateLang, setTranslateLang] = useState<PostLanguage>('tr');

  const [showDriveModal, setShowDriveModal] = useState(false);
  const [showDocsModal, setShowDocsModal] = useState(false);
  const [showGmailModal, setShowGmailModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);

  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const previewUrl = URL.createObjectURL(file);
    setMedia({
      source: 'local',
      type: isVideo ? 'video' : 'photo',
      name: file.name,
      previewUrl,
      file,
    });
    e.target.value = '';
  };

  const handleDrivePicked = async (file: { id: string; name: string; mimeType: string }) => {
    const isVideo = file.mimeType.startsWith('video/');
    let previewUrl = '';
    if (accessToken && !isVideo) {
      try {
        previewUrl = await fetchDriveMediaPreviewUrl(accessToken, file.id);
      } catch {
        previewUrl = '';
      }
    }
    setMedia({
      source: 'drive',
      type: isVideo ? 'video' : 'photo',
      name: file.name,
      previewUrl,
      driveFileId: file.id,
    });
  };

  const handleLoadDriveLink = async () => {
    const fileId = parseDriveFileId(driveLinkInput);
    if (!fileId) {
      onNotify('Please paste a valid Google Drive file URL or ID.', 'error');
      return;
    }
    if (!accessToken) {
      onRequireSignIn();
      return;
    }
    try {
      const meta = await getDriveFileMetadata(accessToken, fileId);
      await handleDrivePicked(meta);
      setDriveLinkInput('');
      onNotify(`Loaded "${meta.name}" from Google Drive.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not load Drive file.', 'error');
    }
  };

  const handleAppendFooter = () => {
    const footerBlock = formatContactFooter(
      agencyProfile,
      agencyProfile.defaultLanguage || 'ru'
    );
    if (!footerBlock) {
      onNotify('Add WhatsApp, Telegram, Instagram, or TikTok details in Agency AI first.', 'error');
      return;
    }
    const marker = agencyProfile.whatsapp.trim() || agencyProfile.telegramHandle.trim();
    if (marker && caption.includes(marker)) {
      onNotify('Contact footer is already included in the caption.');
      return;
    }
    setCaption(`${caption.trim()}${footerBlock}`.trim());
  };

  const runQuickAiEdit = async (
    action: 'polish' | 'shorten' | 'translate' | 'from_email',
    customText?: string,
    langOverride?: PostLanguage
  ) => {
    const sourceText = customText ?? caption;
    if (!sourceText.trim()) return;
    setAiEditing(true);
    try {
      const res = await fetch('/api/ai/quick-edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          text: sourceText,
          targetLanguage: langOverride || translateLang,
          agencyProfile,
        }),
      });
      const data = (await res.json()) as { ok: boolean; text?: string; error?: string };
      if (!data.ok || !data.text) {
        throw new Error(data.error || 'AI edit failed.');
      }
      setCaption(data.text);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'AI quick edit failed.', 'error');
    } finally {
      setAiEditing(false);
    }
  };

  const handleImportGmail = (email: GmailMessageSummary) => {
    const raw = `Subject: ${email.subject}\nFrom: ${email.from}\n\n${email.bodyText}`;
    void runQuickAiEdit('from_email', raw, agencyProfile.defaultLanguage || 'en');
  };

  const setPreset = (daysOffset: number, hour: number, minute: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    d.setHours(hour, minute, 0, 0);
    setScheduledFor(toLocalDatetimeInputValue(d));
  };

  const maxCaptionChars = media.type === 'none' ? 4096 : 1024;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      {/* Left 7 columns: Composer */}
      <div className="space-y-6 lg:col-span-7">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">{t.createTitle}</h1>
              <p className="mt-1 text-sm text-slate-600">{t.createSubtitle}</p>
            </div>
          </div>

          {/* Media Picker */}
          <div className="mt-6">
            <label className="block text-xs font-medium text-slate-700">{t.mediaSectionTitle}</label>
            <div className="mt-2 flex flex-wrap gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleLocalFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap"
              >
                <Upload className="h-4 w-4 text-blue-700" />
                <span>{t.pickFromComputer}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowDriveModal(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap"
              >
                <FolderOpen className="h-4 w-4 text-blue-700" />
                <span>{t.pickFromDrive}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowDocsModal(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <FileText className="h-4 w-4 text-slate-600" />
                <span>{t.importFromDocs}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGmailModal(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <Mail className="h-4 w-4 text-slate-600" />
                <span>{t.importFromGmail}</span>
              </button>
            </div>

            {/* Direct Drive Link */}
            <div className="mt-3 flex items-center gap-2">
              <div className="relative flex-1">
                <LinkIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={driveLinkInput}
                  onChange={(e) => setDriveLinkInput(e.target.value)}
                  placeholder={t.pasteDriveLink}
                  className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => void handleLoadDriveLink()}
                className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                {t.applyDriveLink}
              </button>
            </div>

            {/* Built-in Ready Travel Samples */}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{t.showcaseSamples}:</span>
              {SHOWCASE_SAMPLES.map((sample) => (
                <button
                  key={sample.path}
                  type="button"
                  onClick={() =>
                    setMedia({
                      source: 'showcase',
                      type: 'photo',
                      name: sample.name,
                      previewUrl: sample.path,
                      showcasePath: sample.path,
                    })
                  }
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-600 hover:text-blue-700"
                >
                  {sample.name}
                </button>
              ))}
            </div>

            {media.type !== 'none' && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {media.type === 'video' ? (
                    <Video className="h-4 w-4 shrink-0 text-blue-700" />
                  ) : (
                    <ImageIcon className="h-4 w-4 shrink-0 text-blue-700" />
                  )}
                  <span className="truncate text-sm font-medium text-slate-800">{media.name}</span>
                  <span className="text-xs text-slate-500">· {media.source}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setMedia({ source: 'none', type: 'none', name: '', previewUrl: '' })
                  }
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.removeMedia}</span>
                </button>
              </div>
            )}
          </div>

          {/* Caption Editor */}
          <div className="mt-6">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="post-caption" className="text-xs font-medium text-slate-700">
                {t.captionLabel}
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  caption.length > maxCaptionChars ? 'text-rose-700 font-semibold' : 'text-slate-500'
                }`}
              >
                {caption.length} / {maxCaptionChars} {t.charsCount}
              </span>
            </div>
            <textarea
              id="post-caption"
              rows={7}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={t.captionPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none"
            />

            {/* Quick AI & Footer Toolbar */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAppendFooter}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <span>+ {t.appendContactFooterBtn}</span>
              </button>

              <button
                type="button"
                disabled={aiEditing || !caption.trim()}
                onClick={() => void runQuickAiEdit('polish')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-blue-700" />
                <span>{t.quickPolishBtn}</span>
              </button>

              <button
                type="button"
                disabled={aiEditing || !caption.trim()}
                onClick={() => void runQuickAiEdit('shorten')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <span>{t.quickShortenBtn}</span>
              </button>

              <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                <select
                  value={translateLang}
                  onChange={(e) => setTranslateLang(e.target.value as PostLanguage)}
                  className="min-h-[36px] bg-transparent px-2 text-xs font-medium text-slate-700 focus:outline-none"
                >
                  <option value="en">EN</option>
                  <option value="tr">TR</option>
                  <option value="ar">AR</option>
                  <option value="ru">RU</option>
                </select>
                <button
                  type="button"
                  disabled={aiEditing || !caption.trim()}
                  onClick={() => void runQuickAiEdit('translate')}
                  className="inline-flex min-h-[36px] items-center gap-1 border-l border-slate-200 px-2.5 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                >
                  <Languages className="h-3.5 w-3.5" />
                  <span>{t.quickTranslateLabel}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Scheduling & Actions */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="schedule-dt" className="block text-xs font-medium text-slate-700">
                  {t.scheduleDateTimeLabel}
                </label>
                <input
                  id="schedule-dt"
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="campaign-tag" className="block text-xs font-medium text-slate-700">
                  Campaign Label
                </label>
                <input
                  id="campaign-tag"
                  type="text"
                  value={campaignTag}
                  onChange={(e) => setCampaignTag(e.target.value)}
                  placeholder="Yandex Direct / Daily Cruise"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPreset(0, 19, 30)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                {t.presetTonight}
              </button>
              <button
                type="button"
                onClick={() => setPreset(1, 10, 0)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                {t.presetTomorrowMorning}
              </button>
              <button
                type="button"
                onClick={() => setPreset(1, 19, 0)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                {t.presetTomorrowEvening}
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              {t.schedulerCaveatNotice}
            </p>

            {publishFeedback && (
              <div
                role="status"
                className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
                  publishFeedback.state === 'loading'
                    ? 'border-blue-200 bg-blue-50 text-blue-900'
                    : publishFeedback.state === 'success'
                    ? 'border-teal-200 bg-teal-50 text-teal-900'
                    : 'border-rose-200 bg-rose-50 text-rose-900'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {publishFeedback.state === 'loading' ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  ) : publishFeedback.state === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{publishFeedback.message}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {publishFeedback.needsSettings && (
                    <button
                      type="button"
                      onClick={onGoToSettings}
                      className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                    >
                      {t.openSettingsBtn}
                    </button>
                  )}
                  {publishFeedback.state === 'success' && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearFeedback();
                        onGoToQueue();
                      }}
                      className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                    >
                      {t.viewQueueBtn}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isBusy}
                onClick={onPublishNow}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
              >
                {isBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{isBusy ? t.publishingNowNotice : t.publishNowBtn}</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={onSchedulePost}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
              >
                <Calendar className="h-4 w-4 text-blue-700" />
                <span>{t.schedulePostBtn}</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={onSaveDraft}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
              >
                {t.saveDraftBtn}
              </button>

              <button
                type="button"
                disabled={!caption.trim()}
                onClick={() => setShowEmailModal(true)}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
              >
                <Mail className="h-4 w-4 text-slate-600" />
                <span>{t.sendByEmailBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right 5 columns: Live Preview */}
      <div className="lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">{t.previewTitle}</h2>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setPreviewMode('telegram')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  previewMode === 'telegram'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.previewModeTelegram}
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('feed')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  previewMode === 'feed'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.previewModeFeed}
              </button>
            </div>
          </div>

          {previewMode === 'telegram' ? (
            <div className="mt-4 rounded-2xl bg-slate-100 p-4">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                {media.type !== 'none' && (
                  <div className="relative bg-slate-900">
                    {media.type === 'video' && media.previewUrl ? (
                      <video
                        src={media.previewUrl}
                        controls
                        className="max-h-72 w-full object-cover"
                      />
                    ) : media.previewUrl ? (
                      <img
                        src={media.previewUrl}
                        alt={media.name}
                        referrerPolicy="no-referrer"
                        className="max-h-72 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-48 flex-col items-center justify-center bg-slate-800 px-4 text-center text-slate-200">
                        {media.type === 'video' ? (
                          <Video className="h-8 w-8 text-blue-300" />
                        ) : (
                          <ImageIcon className="h-8 w-8 text-blue-300" />
                        )}
                        <p className="mt-2 truncate max-w-full text-xs font-medium">{media.name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">Google Drive media</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="p-4">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-blue-700">
                      {agencyProfile.agencyName || 'Sindbad Travel'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {scheduledFor ? scheduledFor.replace('T', ' ') : 'Now'}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                    {caption.trim() || t.captionPlaceholder}
                  </p>
                  {media.type === 'none' && (
                    <p className="mt-3 text-[11px] text-slate-400">{t.previewEmptyMedia}</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 mx-auto max-w-xs overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 text-white">
              <div className="relative aspect-[4/5] w-full bg-slate-900">
                {media.type === 'video' && media.previewUrl ? (
                  <video
                    src={media.previewUrl}
                    controls
                    className="h-full w-full object-cover"
                  />
                ) : media.previewUrl ? (
                  <img
                    src={media.previewUrl}
                    alt={media.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-blue-900 via-slate-900 to-slate-950 p-6 text-center">
                    <ImageIcon className="h-9 w-9 text-blue-300" />
                    <p className="mt-3 text-xs text-slate-300">
                      {media.name || t.previewEmptyMedia}
                    </p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4">
                  <p className="text-xs font-semibold text-blue-200">
                    @{agencyProfile.telegramHandle.replace(/^@/, '') || 'sindbad_travel'}
                  </p>
                  <p className="mt-1 line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-white/95">
                    {caption.trim() || t.captionPlaceholder}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <DriveMediaModal
        open={showDriveModal}
        accessToken={accessToken}
        t={t}
        onClose={() => setShowDriveModal(false)}
        onPickFile={(f) => void handleDrivePicked(f)}
        onRequireSignIn={onRequireSignIn}
      />

      <DocsImportModal
        open={showDocsModal}
        accessToken={accessToken}
        t={t}
        onClose={() => setShowDocsModal(false)}
        onImportText={(title, text) => {
          setCampaignTag(title.slice(0, 60));
          setCaption(text.slice(0, 4000));
          onNotify(`Imported "${title}" from Google Docs.`);
        }}
        onRequireSignIn={onRequireSignIn}
      />

      <GmailImportModal
        open={showGmailModal}
        accessToken={accessToken}
        t={t}
        onClose={() => setShowGmailModal(false)}
        onImportEmail={handleImportGmail}
        onRequireSignIn={onRequireSignIn}
      />

      <SendEmailConfirmModal
        open={showEmailModal}
        accessToken={accessToken}
        initialSubject={`${agencyProfile.agencyName || 'Sindbad'} — Telegram Post Preview`}
        initialBody={caption}
        t={t}
        onClose={() => setShowEmailModal(false)}
        onSent={(recipient) => onNotify(`Email sent to ${recipient} via Gmail.`)}
        onRequireSignIn={onRequireSignIn}
      />
    </div>
  );
};
