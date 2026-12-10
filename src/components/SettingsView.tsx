import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { TranslationSet } from '../i18n/translations';
import { listGoogleContacts } from '../lib/workspace';
import type { GoogleContactItem, TelegramSettings } from '../types';
import { GoogleSignInButton } from './GoogleSignInButton';
import { SendEmailConfirmModal } from './WorkspaceModals';

interface SettingsViewProps {
  t: TranslationSet;
  telegram: TelegramSettings;
  onSaveTelegram: (next: TelegramSettings) => Promise<void>;
  userEmail: string | null;
  accessToken: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onNotify: (msg: string, type?: 'info' | 'error') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  t,
  telegram,
  onSaveTelegram,
  userEmail,
  accessToken,
  onSignIn,
  onSignOut,
  onNotify,
}) => {
  const [draft, setDraft] = useState<TelegramSettings>(telegram);
  const [showToken, setShowToken] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{
    state: 'loading' | 'success' | 'error';
    message: string;
  } | null>(null);
  const [contacts, setContacts] = useState<GoogleContactItem[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [emailModalTarget, setEmailModalTarget] = useState<string | null>(null);

  React.useEffect(() => {
    setDraft(telegram);
  }, [telegram]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveTelegram(draft);
      setTestFeedback({ state: 'success', message: `${t.savedNotice}: Channel ${draft.channelId}` });
      onNotify(t.savedNotice);
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (sendTestMessage: boolean) => {
    if (!draft.botToken.trim() || !draft.channelId.trim()) {
      const msg = 'Enter both your Bot Token and Channel ID first.';
      setTestFeedback({ state: 'error', message: msg });
      onNotify(msg, 'error');
      return;
    }
    setTesting(true);
    setTestFeedback({
      state: 'loading',
      message: sendTestMessage ? 'Sending test post to Telegram...' : 'Verifying bot & channel...',
    });
    try {
      const res = await fetch('/api/telegram/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          botToken: draft.botToken,
          channelId: draft.channelId,
          sendTestMessage,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        botUsername?: string;
        channelTitle?: string;
        testMessageId?: string;
        error?: string;
      };
      if (!data.ok) {
        throw new Error(data.error || 'Telegram test failed.');
      }
      const updated: TelegramSettings = {
        ...draft,
        botUsername: data.botUsername || '',
        channelTitle: data.channelTitle || '',
        lastTestedAt: new Date().toISOString(),
      };
      setDraft(updated);
      await onSaveTelegram(updated);
      const okMsg = sendTestMessage
        ? `Test post sent to ${updated.channelTitle} (Message #${data.testMessageId}).`
        : `Verified @${updated.botUsername} -> ${updated.channelTitle}.`;
      setTestFeedback({ state: 'success', message: okMsg });
      onNotify(okMsg);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Telegram test failed.';
      setTestFeedback({ state: 'error', message: errMsg });
      onNotify(errMsg, 'error');
    } finally {
      setTesting(false);
    }
  };

  const handleLoadContacts = async () => {
    if (!accessToken) {
      onSignIn();
      return;
    }
    setLoadingContacts(true);
    try {
      const list = await listGoogleContacts(accessToken);
      setContacts(list);
      if (list.length === 0) {
        onNotify(t.noItemsFound);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not load contacts.', 'error');
    } finally {
      setLoadingContacts(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      {/* Telegram Bot Configuration */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6"
      >
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{t.settingsTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.settingsSubtitle}</p>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-4">
          <div>
            <label htmlFor="bot-token" className="block text-xs font-medium text-slate-700">
              {t.botTokenLabel}
            </label>
            <div className="relative mt-1">
              <input
                id="bot-token"
                type={showToken ? 'text' : 'password'}
                value={draft.botToken}
                onChange={(e) => setDraft({ ...draft, botToken: e.target.value })}
                placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                className="min-h-[44px] w-full rounded-lg border border-slate-200 py-2 pr-11 pl-3 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                aria-label="Toggle token visibility"
                className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">{t.botTokenHint}</p>
          </div>

          <div>
            <label htmlFor="channel-id" className="block text-xs font-medium text-slate-700">
              {t.channelIdLabel}
            </label>
            <input
              id="channel-id"
              type="text"
              value={draft.channelId}
              onChange={(e) => setDraft({ ...draft, channelId: e.target.value })}
              placeholder="-1004405276200"
              className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-500">{t.channelIdHint}</p>
          </div>

          {draft.channelTitle && !testFeedback && (
            <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs text-teal-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                {t.connectionVerified}: @{draft.botUsername} → {draft.channelTitle}
              </span>
            </div>
          )}

          {testFeedback && (
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                testFeedback.state === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : testFeedback.state === 'loading'
                  ? 'border-blue-200 bg-blue-50 text-blue-800'
                  : 'border-teal-200 bg-teal-50 text-teal-800'
              }`}
            >
              {testFeedback.state === 'loading' && (
                <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
              )}
              {testFeedback.state === 'success' && (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              {testFeedback.state === 'error' && (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{testFeedback.message}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving ? t.loadingText : t.saveBotSettingsBtn}
            </button>

            <button
              type="button"
              disabled={testing}
              onClick={() => void handleTest(false)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4 text-blue-700" />
              <span>{t.testConnectionBtn}</span>
            </button>

            <button
              type="button"
              disabled={testing}
              onClick={() => void handleTest(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <Send className="h-4 w-4 text-slate-600" />
              <span>{t.sendTestPostBtn}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Google Workspace & Contacts */}
      <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{t.workspaceSectionTitle}</h2>
          <p className="mt-1 text-sm text-slate-600">
            {accessToken ? t.workspaceConnectedDesc : t.workspaceDisconnectedDesc}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          {userEmail ? (
            <>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{userEmail}</p>
                <p className="text-xs text-slate-500">
                  {accessToken ? 'Workspace APIs ready' : 'Reconnect Google to refresh Workspace access'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!accessToken && (
                  <GoogleSignInButton label={t.signInGoogle} onClick={onSignIn} compact />
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {t.signOut}
                </button>
              </div>
            </>
          ) : (
            <div className="flex w-full items-center justify-between gap-3">
              <span className="text-xs text-slate-600">Google Drive · Docs · Gmail · Contacts</span>
              <GoogleSignInButton label={t.signInGoogle} onClick={onSignIn} compact />
            </div>
          )}
        </div>

        {/* Google Contacts Directory */}
        <div className="border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-700" />
              <h3 className="text-sm font-semibold text-slate-900">{t.contactsHeading}</h3>
            </div>
            <button
              type="button"
              disabled={loadingContacts}
              onClick={() => void handleLoadContacts()}
              className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {loadingContacts ? t.loadingText : t.loadContactsBtn}
            </button>
          </div>

          {contacts.length > 0 && (
            <div className="mt-3 max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
              {contacts.map((c) => (
                <div
                  key={c.resourceName}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{c.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {[c.email, c.phone].filter(Boolean).join(' · ') || 'No email/phone'}
                    </p>
                  </div>
                  {c.email && (
                    <button
                      type="button"
                      onClick={() => setEmailModalTarget(c.email)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Mail className="h-3.5 w-3.5 text-blue-700" />
                      <span>Email</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <SendEmailConfirmModal
        open={emailModalTarget !== null}
        accessToken={accessToken}
        initialTo={emailModalTarget || ''}
        initialSubject="Sindbad Travel — Channel Update"
        initialBody=""
        t={t}
        onClose={() => setEmailModalTarget(null)}
        onSent={(recipient) => onNotify(`Email sent to ${recipient} via Gmail.`)}
        onRequireSignIn={onSignIn}
      />
    </div>
  );
};
