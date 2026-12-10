import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { CalendarClock, Compass, PenSquare, Settings, Sparkles } from 'lucide-react';
import { AgencyView } from './components/AgencyView';
import { CreateView } from './components/CreateView';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { QueueView } from './components/QueueView';
import { SettingsView } from './components/SettingsView';
import { TRANSLATIONS } from './i18n/translations';
import {
  createChannelPost,
  deleteChannelPost,
  googleSignIn,
  initAuth,
  listUserPosts,
  loadAgencyProfile,
  loadTelegramSettings,
  logoutGoogle,
  saveAgencyProfile,
  saveTelegramSettings,
  updateChannelPostDraftOrSchedule,
  updatePostDeliveryStatus,
} from './lib/firebase';
import {
  DEFAULT_CHANNEL_ID,
  createDefaultAgencyProfile,
  createDefaultTelegramSettings,
  loadLocalAgencyProfile,
  loadLocalPosts,
  loadLocalTelegramSettings,
  saveLocalAgencyProfile,
  saveLocalPosts,
  saveLocalTelegramSettings,
} from './lib/storage';
import type {
  AgencyProfile,
  AppLanguage,
  CampaignDayPlan,
  ChannelPost,
  LocalMediaDraft,
  NavTab,
  TelegramSettings,
} from './types';

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  }
  return `p_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

const OVERDUE_GRACE_MS = 5 * 60 * 1000;

export default function App() {
  const [appLang, setAppLang] = useState<AppLanguage>('en');
  const [activeTab, setActiveTab] = useState<NavTab>('create');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const [telegram, setTelegram] = useState<TelegramSettings>(() => loadLocalTelegramSettings());
  const [agencyProfile, setAgencyProfile] = useState<AgencyProfile>(() =>
    loadLocalAgencyProfile()
  );
  const [posts, setPosts] = useState<ChannelPost[]>(() => loadLocalPosts());

  // Composer state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [media, setMedia] = useState<LocalMediaDraft>({
    source: 'none',
    type: 'none',
    name: '',
    previewUrl: '',
  });
  const [scheduledFor, setScheduledFor] = useState('');
  const [campaignTag, setCampaignTag] = useState('');

  // Local File objects kept in memory for local uploads scheduled in current session
  const localFilesRef = useRef<Map<string, File>>(new Map());
  const dispatchingRef = useRef<Set<string>>(new Set());

  const [isBusy, setIsBusy] = useState(false);
  const [publishFeedback, setPublishFeedback] = useState<{
    state: 'loading' | 'success' | 'error';
    message: string;
    needsSettings?: boolean;
  } | null>(null);
  const [toast, setToast] = useState<{ text: string; type: 'info' | 'error' } | null>(null);

  const t = TRANSLATIONS[appLang];

  const notify = useCallback((text: string, type: 'info' | 'error' = 'info') => {
    setToast({ text, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    document.documentElement.lang = appLang;
    document.documentElement.dir = appLang === 'ar' ? 'rtl' : 'ltr';
  }, [appLang]);

  useEffect(() => {
    const unsubscribe = initAuth(({ authReady: ready, user: authUser, accessToken: token }) => {
      setAuthReady(ready);
      setUser(authUser);
      if (token) {
        setAccessToken(token);
      } else if (!authUser) {
        setAccessToken(null);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    saveLocalTelegramSettings(telegram);
  }, [telegram]);

  useEffect(() => {
    saveLocalAgencyProfile(agencyProfile);
  }, [agencyProfile]);

  useEffect(() => {
    saveLocalPosts(posts);
  }, [posts]);

  const refreshUserData = useCallback(async (uid: string) => {
    const [tg, ag, userPosts] = await Promise.all([
      loadTelegramSettings(uid),
      loadAgencyProfile(uid),
      listUserPosts(uid),
    ]);

    const localTg = loadLocalTelegramSettings();
    if (tg && (tg.botToken.trim() || tg.channelId.trim())) {
      const mergedTg: TelegramSettings = {
        ...localTg,
        ...tg,
        userId: uid,
        botToken: tg.botToken || localTg.botToken,
        channelId: tg.channelId || localTg.channelId || DEFAULT_CHANNEL_ID,
      };
      setTelegram(mergedTg);
    } else if (localTg.botToken.trim() || localTg.channelId !== DEFAULT_CHANNEL_ID) {
      const nextTg = { ...localTg, userId: uid };
      setTelegram(nextTg);
      await saveTelegramSettings(uid, nextTg);
    } else {
      setTelegram(createDefaultTelegramSettings(uid));
    }

    const localAg = loadLocalAgencyProfile();
    if (ag) {
      setAgencyProfile({ ...localAg, ...ag, userId: uid });
    } else {
      const nextAg = { ...localAg, userId: uid };
      setAgencyProfile(nextAg);
      await saveAgencyProfile(uid, nextAg);
    }

    const localOnlyPosts = loadLocalPosts().filter(
      (lp) => !userPosts.some((rp) => rp.id === lp.id)
    );
    if (localOnlyPosts.length > 0) {
      const syncedLocals = localOnlyPosts.map((lp) => ({ ...lp, userId: uid }));
      await Promise.all(
        syncedLocals.map((lp) => createChannelPost(uid, lp.id, lp).catch(() => {}))
      );
      setPosts([...syncedLocals, ...userPosts]);
    } else {
      setPosts(userPosts);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (user?.uid) {
      void refreshUserData(user.uid).catch((err) => {
        notify(err instanceof Error ? err.message : 'Failed to load saved data.', 'error');
      });
    }
  }, [authReady, user?.uid, refreshUserData, notify]);

  const handleSignIn = async () => {
    try {
      const res = await googleSignIn();
      setUser(res.user);
      setAccessToken(res.accessToken);
      notify('Signed in with Google Workspace.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Google sign-in cancelled.', 'error');
    }
  };

  const handleSignOut = async () => {
    await logoutGoogle();
    setUser(null);
    setAccessToken(null);
    notify('Signed out. Local settings and queue remain saved in this browser.');
  };

  const handleSaveTelegram = async (next: TelegramSettings) => {
    setTelegram(next);
    saveLocalTelegramSettings(next);
    if (user?.uid) {
      await saveTelegramSettings(user.uid, next);
    }
  };

  const handleSaveAgencyProfile = async (next: AgencyProfile) => {
    setAgencyProfile(next);
    saveLocalAgencyProfile(next);
    if (user?.uid) {
      await saveAgencyProfile(user.uid, next);
    }
    notify(t.savedNotice);
  };

  const dispatchPostToTelegram = useCallback(
    async (params: {
      postId: string;
      captionText: string;
      mediaSource: ChannelPost['mediaSource'];
      mediaType: ChannelPost['mediaType'];
      mediaName: string;
      showcasePath?: string;
      driveFileId?: string;
      localFile?: File;
    }): Promise<{ ok: boolean; messageId?: string; sentAt?: string; error?: string }> => {
      if (!telegram.botToken.trim() || !telegram.channelId.trim()) {
        return {
          ok: false,
          error: 'Configure your Telegram Bot Token and Channel ID in Settings first.',
        };
      }

      const headers: Record<string, string> = {};
      if (params.mediaSource === 'drive' && accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      let response: Response;
      if (params.mediaSource === 'local' && params.localFile) {
        const form = new FormData();
        form.append('botToken', telegram.botToken);
        form.append('channelId', telegram.channelId);
        form.append('caption', params.captionText);
        form.append('mediaType', params.mediaType);
        form.append('mediaSource', 'local');
        form.append('mediaName', params.mediaName);
        form.append('file', params.localFile);
        response = await fetch('/api/telegram/publish', {
          method: 'POST',
          headers,
          body: form,
        });
      } else {
        response = await fetch('/api/telegram/publish', {
          method: 'POST',
          headers: {
            ...headers,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            botToken: telegram.botToken,
            channelId: telegram.channelId,
            caption: params.captionText,
            mediaType: params.mediaType,
            mediaSource: params.mediaSource,
            mediaName: params.mediaName,
            driveFileId: params.driveFileId || '',
            showcasePath: params.showcasePath || '',
          }),
        });
      }

      return (await response.json()) as {
        ok: boolean;
        messageId?: string;
        sentAt?: string;
        error?: string;
      };
    },
    [telegram.botToken, telegram.channelId, accessToken]
  );

  const resetComposer = () => {
    setEditingPostId(null);
    setCaption('');
    setMedia({ source: 'none', type: 'none', name: '', previewUrl: '' });
    setScheduledFor('');
    setCampaignTag('');
  };

  const handlePublishNowFromComposer = async () => {
    if (!caption.trim() && media.type === 'none') {
      const msg = 'Add a caption or media before publishing.';
      setPublishFeedback({ state: 'error', message: msg });
      notify(msg, 'error');
      return;
    }
    if (!telegram.botToken.trim() || !telegram.channelId.trim()) {
      const msg =
        'Configure your Telegram Bot Token and Target Channel ID in Settings before publishing.';
      setPublishFeedback({ state: 'error', message: msg, needsSettings: true });
      notify(msg, 'error');
      return;
    }

    setIsBusy(true);
    setPublishFeedback({ state: 'loading', message: t.publishingNowNotice });
    const postId = editingPostId || makeId();
    const safeUrl = media.source === 'showcase' ? media.showcasePath || '' : '';

    try {
      const result = await dispatchPostToTelegram({
        postId,
        captionText: caption,
        mediaSource: media.source,
        mediaType: media.type,
        mediaName: media.name,
        showcasePath: media.showcasePath,
        driveFileId: media.driveFileId,
        localFile: media.file,
      });

      const finalStatus: ChannelPost['status'] = result.ok ? 'sent' : 'failed';
      const sentAt = result.ok ? result.sentAt || new Date().toISOString() : '';
      const errorMessage = result.ok ? '' : result.error || 'Telegram publish failed.';
      const telegramMessageId = result.ok ? result.messageId || '' : '';

      const newPost: ChannelPost = {
        id: postId,
        userId: user?.uid || 'local',
        caption,
        mediaSource: media.source,
        mediaType: media.type,
        mediaName: media.name,
        mediaUrl: safeUrl,
        driveFileId: media.driveFileId || '',
        status: finalStatus,
        scheduledFor: '',
        sentAt,
        telegramMessageId,
        errorMessage,
        campaignTag,
        createdAtIso: new Date().toISOString(),
      };

      if (user?.uid) {
        if (editingPostId) {
          await updatePostDeliveryStatus(user.uid, editingPostId, {
            status: finalStatus,
            sentAt,
            telegramMessageId,
            errorMessage,
          });
        } else {
          await createChannelPost(user.uid, postId, newPost);
        }
      }

      setPosts((prev) => [newPost, ...prev.filter((p) => p.id !== postId)]);

      if (result.ok) {
        const okMsg = `Published to Telegram channel ${telegram.channelTitle || telegram.channelId} (Message #${telegramMessageId}).`;
        setPublishFeedback({ state: 'success', message: okMsg });
        notify(okMsg);
        resetComposer();
      } else {
        setPublishFeedback({ state: 'error', message: errorMessage });
        notify(errorMessage, 'error');
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Telegram publish failed.';
      setPublishFeedback({ state: 'error', message: errMsg });
      notify(errMsg, 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleScheduleOrDraft = async (targetStatus: 'scheduled' | 'draft') => {
    if (!caption.trim() && media.type === 'none') {
      const msg = 'Add a caption or media first.';
      setPublishFeedback({ state: 'error', message: msg });
      notify(msg, 'error');
      return;
    }
    if (targetStatus === 'scheduled') {
      if (!scheduledFor) {
        const msg = 'Select a date and time to schedule this post.';
        setPublishFeedback({ state: 'error', message: msg });
        notify(msg, 'error');
        return;
      }
      const dueMs = Date.parse(scheduledFor);
      if (Number.isNaN(dueMs) || dueMs <= Date.now()) {
        const msg = 'Choose a future date and time to schedule this post.';
        setPublishFeedback({ state: 'error', message: msg });
        notify(msg, 'error');
        return;
      }
    }

    setIsBusy(true);
    setPublishFeedback({
      state: 'loading',
      message: targetStatus === 'scheduled' ? 'Scheduling post...' : 'Saving draft...',
    });
    const postId = editingPostId || makeId();
    if (media.file) {
      localFilesRef.current.set(postId, media.file);
    }

    const safeUrl =
      media.source === 'showcase'
        ? media.showcasePath || ''
        : media.previewUrl.startsWith('blob:')
        ? ''
        : media.previewUrl;

    const scheduledIso =
      targetStatus === 'scheduled' && scheduledFor
        ? new Date(scheduledFor).toISOString()
        : '';

    const postRecord: ChannelPost = {
      id: postId,
      userId: user?.uid || 'local',
      caption,
      mediaSource: media.source,
      mediaType: media.type,
      mediaName: media.name,
      mediaUrl: safeUrl,
      driveFileId: media.driveFileId || '',
      status: targetStatus,
      scheduledFor: scheduledFor || '',
      sentAt: '',
      telegramMessageId: '',
      errorMessage: '',
      campaignTag,
      createdAtIso: new Date().toISOString(),
    };

    try {
      if (user?.uid) {
        if (editingPostId) {
          await updateChannelPostDraftOrSchedule(user.uid, editingPostId, {
            caption: postRecord.caption,
            mediaSource: postRecord.mediaSource,
            mediaType: postRecord.mediaType,
            mediaName: postRecord.mediaName,
            mediaUrl: postRecord.mediaUrl,
            driveFileId: postRecord.driveFileId,
            scheduledFor: postRecord.scheduledFor,
            status: targetStatus,
            campaignTag: postRecord.campaignTag,
            errorMessage: '',
          });
        } else {
          await createChannelPost(user.uid, postId, postRecord);
        }
      }

      if (targetStatus === 'scheduled' && telegram.botToken && telegram.channelId) {
        void fetch('/api/scheduler/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({
            job: {
              postId,
              userId: user?.uid || 'local',
              botToken: telegram.botToken,
              channelId: telegram.channelId,
              caption: postRecord.caption,
              mediaSource: postRecord.mediaSource,
              mediaType: postRecord.mediaType,
              mediaName: postRecord.mediaName,
              mediaUrl: postRecord.mediaUrl,
              driveFileId: postRecord.driveFileId,
              scheduledFor: scheduledIso,
              status: 'scheduled',
            },
          }),
        }).catch(() => {});
      }

      setPosts((prev) => [postRecord, ...prev.filter((p) => p.id !== postId)]);
      const needsBotSetup =
        targetStatus === 'scheduled' && (!telegram.botToken.trim() || !telegram.channelId.trim());
      const doneMsg =
        targetStatus === 'draft'
          ? 'Draft saved to Queue.'
          : needsBotSetup
          ? `Scheduled for ${scheduledFor.replace('T', ' ')}. Add your Bot Token in Settings so it can send.`
          : `Scheduled for ${scheduledFor.replace('T', ' ')}. ${t.schedulerCaveatNotice}`;

      setPublishFeedback({
        state: 'success',
        message: doneMsg,
        needsSettings: needsBotSetup,
      });
      notify(
        targetStatus === 'scheduled'
          ? `Post scheduled for ${scheduledFor.replace('T', ' ')}.`
          : 'Draft saved.'
      );
      resetComposer();
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Could not save post.';
      setPublishFeedback({ state: 'error', message: errMsg });
      notify(errMsg, 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handlePublishExistingPost = useCallback(
    async (post: ChannelPost) => {
      if (dispatchingRef.current.has(post.id)) return;
      dispatchingRef.current.add(post.id);
      setIsBusy(true);
      try {
        const result = await dispatchPostToTelegram({
          postId: post.id,
          captionText: post.caption,
          mediaSource: post.mediaSource,
          mediaType: post.mediaType,
          mediaName: post.mediaName,
          showcasePath: post.mediaSource === 'showcase' ? post.mediaUrl : '',
          driveFileId: post.driveFileId,
          localFile: localFilesRef.current.get(post.id),
        });

        const nextStatus: ChannelPost['status'] = result.ok ? 'sent' : 'failed';
        const sentAt = result.ok ? result.sentAt || new Date().toISOString() : '';
        const telegramMessageId = result.ok ? result.messageId || '' : '';
        const errorMessage = result.ok ? '' : result.error || 'Telegram publish failed.';

        if (user?.uid) {
          await updatePostDeliveryStatus(user.uid, post.id, {
            status: nextStatus,
            sentAt,
            telegramMessageId,
            errorMessage,
          });
        }

        setPosts((prev) =>
          prev.map((item) =>
            item.id === post.id
              ? { ...item, status: nextStatus, sentAt, telegramMessageId, errorMessage }
              : item
          )
        );

        if (result.ok) {
          notify(`Published scheduled post (Message #${telegramMessageId}).`);
        } else {
          notify(errorMessage, 'error');
        }
      } finally {
        dispatchingRef.current.delete(post.id);
        setIsBusy(false);
      }
    },
    [dispatchPostToTelegram, user?.uid, notify]
  );

  // Active 15-second client scheduler for posts due within the 5-minute window
  useEffect(() => {
    if (!telegram.botToken.trim() || !telegram.channelId.trim()) return;
    const checkDue = () => {
      const now = Date.now();
      for (const p of posts) {
        if (p.status === 'scheduled' && p.scheduledFor) {
          const due = Date.parse(p.scheduledFor);
          if (
            !Number.isNaN(due) &&
            due <= now &&
            now - due <= OVERDUE_GRACE_MS &&
            !dispatchingRef.current.has(p.id)
          ) {
            void handlePublishExistingPost(p);
          }
        }
      }
    };
    const interval = setInterval(checkDue, 15_000);
    return () => clearInterval(interval);
  }, [posts, telegram.botToken, telegram.channelId, handlePublishExistingPost]);

  const handleEditPost = (post: ChannelPost) => {
    setEditingPostId(post.id);
    setCaption(post.caption);
    setScheduledFor(post.scheduledFor);
    setCampaignTag(post.campaignTag);
    setMedia({
      source: post.mediaSource,
      type: post.mediaType,
      name: post.mediaName,
      previewUrl: post.mediaUrl,
      driveFileId: post.driveFileId,
      showcasePath: post.mediaSource === 'showcase' ? post.mediaUrl : undefined,
      file: localFilesRef.current.get(post.id),
    });
    setActiveTab('create');
  };

  const handleDuplicatePost = async (post: ChannelPost) => {
    const newId = makeId();
    const copy: ChannelPost = {
      ...post,
      id: newId,
      status: 'draft',
      scheduledFor: '',
      sentAt: '',
      telegramMessageId: '',
      errorMessage: '',
      createdAtIso: new Date().toISOString(),
    };
    if (user?.uid) {
      await createChannelPost(user.uid, newId, copy);
    }
    setPosts((prev) => [copy, ...prev]);
    notify('Post duplicated as draft.');
  };

  const handleDeletePost = async (postId: string) => {
    if (user?.uid) {
      await deleteChannelPost(user.uid, postId);
    }
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    notify('Post removed.');
  };

  const handleScheduleCampaignPosts = async (plans: CampaignDayPlan[], tag: string) => {
    const baseDate = new Date();
    const created: ChannelPost[] = [];
    for (const plan of plans) {
      const target = new Date(baseDate);
      target.setDate(baseDate.getDate() + plan.dayNumber);
      const [hStr, mStr] = (plan.bestTime || '10:00').split(':');
      target.setHours(Number(hStr) || 10, Number(mStr) || 0, 0, 0);
      const pad = (n: number) => String(n).padStart(2, '0');
      const localDt = `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(
        target.getDate()
      )}T${pad(target.getHours())}:${pad(target.getMinutes())}`;

      const postId = makeId();
      const post: ChannelPost = {
        id: postId,
        userId: user?.uid || 'local',
        caption: plan.caption,
        mediaSource: 'none',
        mediaType: 'none',
        mediaName: '',
        mediaUrl: '',
        driveFileId: '',
        status: 'scheduled',
        scheduledFor: localDt,
        sentAt: '',
        telegramMessageId: '',
        errorMessage: '',
        campaignTag: `${tag} · ${plan.theme}`.slice(0, 80),
        createdAtIso: new Date().toISOString(),
      };
      if (user?.uid) {
        await createChannelPost(user.uid, postId, post);
      }
      created.push(post);
    }
    setPosts((prev) => [...created, ...prev]);
    notify(`Scheduled ${created.length} campaign posts.`);
    setActiveTab('queue');
  };

  const navItems: Array<{ id: NavTab; label: string; icon: typeof PenSquare }> = [
    { id: 'create', label: t.navCreate, icon: PenSquare },
    { id: 'queue', label: t.navQueue, icon: CalendarClock },
    { id: 'agency', label: t.navAgency, icon: Sparkles },
    { id: 'settings', label: t.navSettings, icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 md:pb-12">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line brand */}
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <Compass className="h-5 w-5 text-blue-700" />
            <span className="font-display">{t.brandName}</span>
          </button>

          {/* Zone 2: 4 clean single-line nav links */}
          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'text-blue-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {activeTab === item.id && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700" />
                )}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="min-h-[40px] max-w-[180px] truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap"
              >
                {user.displayName || user.email}
              </button>
            ) : (
              <GoogleSignInButton label={t.signInGoogle} onClick={() => void handleSignIn()} compact />
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-6">
        {/* Workspace Toolbar (language switcher + PWA install + channel status) */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            {telegram.channelTitle ? (
              <span>
                Telegram: <strong className="text-slate-900">{telegram.channelTitle}</strong> (@
                {telegram.botUsername})
              </span>
            ) : (
              <span>
                Channel: <strong className="font-mono text-slate-900">{telegram.channelId}</strong>{' '}
                {telegram.botToken.trim()
                  ? '· Bot token saved'
                  : '· Add Bot Token in Settings to send'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
              {(['en', 'tr', 'ar'] as AppLanguage[]).map((langCode) => (
                <button
                  key={langCode}
                  type="button"
                  onClick={() => setAppLang(langCode)}
                  className={`min-h-[32px] rounded-md px-2.5 text-xs font-medium uppercase transition-colors ${
                    appLang === langCode
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {langCode}
                </button>
              ))}
            </div>

            <PWAInstallButton t={t} />
          </div>
        </div>

        {/* Active View */}
        {activeTab === 'create' && (
          <CreateView
            t={t}
            caption={caption}
            setCaption={setCaption}
            media={media}
            setMedia={setMedia}
            scheduledFor={scheduledFor}
            setScheduledFor={setScheduledFor}
            campaignTag={campaignTag}
            setCampaignTag={setCampaignTag}
            agencyProfile={agencyProfile}
            accessToken={accessToken}
            isBusy={isBusy}
            publishFeedback={publishFeedback}
            onClearFeedback={() => setPublishFeedback(null)}
            onPublishNow={() => void handlePublishNowFromComposer()}
            onSchedulePost={() => void handleScheduleOrDraft('scheduled')}
            onSaveDraft={() => void handleScheduleOrDraft('draft')}
            onRequireSignIn={() => void handleSignIn()}
            onGoToSettings={() => setActiveTab('settings')}
            onGoToQueue={() => setActiveTab('queue')}
            onNotify={notify}
          />
        )}

        {activeTab === 'queue' && (
          <QueueView
            t={t}
            posts={posts}
            isBusy={isBusy}
            onPublishPostNow={(post) => void handlePublishExistingPost(post)}
            onEditPost={handleEditPost}
            onDuplicatePost={(post) => void handleDuplicatePost(post)}
            onDeletePost={(id) => void handleDeletePost(id)}
            onGoToCreate={() => setActiveTab('create')}
          />
        )}

        {activeTab === 'agency' && (
          <AgencyView
            t={t}
            profile={agencyProfile}
            onSaveProfile={handleSaveAgencyProfile}
            onOpenInComposer={(generatedCaption, tag) => {
              setEditingPostId(null);
              setCaption(generatedCaption);
              setCampaignTag(tag);
              setActiveTab('create');
            }}
            onScheduleCampaignPosts={handleScheduleCampaignPosts}
            onNotify={notify}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            t={t}
            telegram={telegram}
            onSaveTelegram={handleSaveTelegram}
            userEmail={user?.email || null}
            accessToken={accessToken}
            onSignIn={() => void handleSignIn()}
            onSignOut={() => void handleSignOut()}
            onNotify={notify}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (<= 15% combined sticky height) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-blue-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-[76px]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed right-4 bottom-20 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg md:bottom-5 ${
            toast.type === 'error' ? 'bg-rose-700' : 'bg-slate-900'
          }`}
        >
          {toast.text}
        </div>
      )}

      <OfflineIndicator t={t} />
    </div>
  );
}
