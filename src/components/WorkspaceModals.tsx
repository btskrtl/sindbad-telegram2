import React, { useEffect, useState } from 'react';
import { FileText, Film, FolderOpen, Image as ImageIcon, Mail, Search, Send, X } from 'lucide-react';
import type { TranslationSet } from '../i18n/translations';
import {
  fetchGoogleDocPlainText,
  listDriveMediaFiles,
  listGoogleContacts,
  listGoogleDocsFiles,
  listRecentGmailOffers,
  openGoogleDrivePicker,
  sendGmailMessage,
} from '../lib/workspace';
import type { DriveFileItem, GmailMessageSummary, GoogleContactItem } from '../types';

interface DriveModalProps {
  open: boolean;
  accessToken: string | null;
  t: TranslationSet;
  onClose: () => void;
  onPickFile: (file: { id: string; name: string; mimeType: string }) => void;
  onRequireSignIn: () => void;
}

export const DriveMediaModal: React.FC<DriveModalProps> = ({
  open,
  accessToken,
  t,
  onClose,
  onPickFile,
  onRequireSignIn,
}) => {
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadFiles = async (q = '') => {
    if (!accessToken) return;
    setLoading(true);
    setError('');
    try {
      const items = await listDriveMediaFiles(accessToken, q);
      setFiles(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Drive files.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && accessToken) {
      void loadFiles('');
    }
  }, [open, accessToken]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">{t.driveModalTitle}</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {!accessToken ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600">{t.workspaceDisconnectedDesc}</p>
              <button
                type="button"
                onClick={onRequireSignIn}
                className="mt-4 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                {t.signInGoogle}
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void loadFiles(search);
                    }}
                    placeholder="Search Drive photos & videos..."
                    className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void loadFiles(search)}
                  className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void openGoogleDrivePicker(accessToken, (picked) => {
                      onPickFile(picked);
                      onClose();
                    }).catch((err) => setError(err instanceof Error ? err.message : 'Picker failed.'));
                  }}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  <FolderOpen className="h-4 w-4" />
                  <span>Google Picker</span>
                </button>
              </div>

              {error && (
                <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </p>
              )}

              {loading ? (
                <p className="py-10 text-center text-sm text-slate-500">{t.loadingText}</p>
              ) : files.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">{t.noItemsFound}</p>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {files.map((file) => {
                    const isVideo = file.mimeType.startsWith('video/');
                    return (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => {
                          onPickFile(file);
                          onClose();
                        }}
                        className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition-colors hover:border-blue-600"
                      >
                        <div className="flex h-28 w-full items-center justify-center bg-slate-100">
                          {file.thumbnailLink ? (
                            <img
                              src={file.thumbnailLink}
                              alt={file.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : isVideo ? (
                            <Film className="h-7 w-7 text-slate-400" />
                          ) : (
                            <ImageIcon className="h-7 w-7 text-slate-400" />
                          )}
                        </div>
                        <div className="p-2.5">
                          <p className="truncate text-xs font-medium text-slate-900">{file.name}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {isVideo ? 'Video' : 'Photo'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface DocsModalProps {
  open: boolean;
  accessToken: string | null;
  t: TranslationSet;
  onClose: () => void;
  onImportText: (title: string, text: string) => void;
  onRequireSignIn: () => void;
}

export const DocsImportModal: React.FC<DocsModalProps> = ({
  open,
  accessToken,
  t,
  onClose,
  onImportText,
  onRequireSignIn,
}) => {
  const [docs, setDocs] = useState<DriveFileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !accessToken) return;
    setLoading(true);
    setError('');
    listGoogleDocsFiles(accessToken)
      .then(setDocs)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load Docs.'))
      .finally(() => setLoading(false));
  }, [open, accessToken]);

  if (!open) return null;

  const handleSelectDoc = async (docItem: DriveFileItem) => {
    if (!accessToken) return;
    setImportingId(docItem.id);
    setError('');
    try {
      const result = await fetchGoogleDocPlainText(accessToken, docItem.id);
      onImportText(result.title, result.text);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read document.');
    } finally {
      setImportingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">{t.docsModalTitle}</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {!accessToken ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600">{t.workspaceDisconnectedDesc}</p>
              <button
                type="button"
                onClick={onRequireSignIn}
                className="mt-4 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                {t.signInGoogle}
              </button>
            </div>
          ) : (
            <>
              {error && (
                <p className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </p>
              )}
              {loading ? (
                <p className="py-8 text-center text-sm text-slate-500">{t.loadingText}</p>
              ) : docs.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">{t.noItemsFound}</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {docs.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={importingId === item.id}
                      onClick={() => void handleSelectDoc(item)}
                      className="flex w-full items-center gap-3 py-3 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors"
                    >
                      <FileText className="h-5 w-5 shrink-0 text-blue-700" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                        {item.modifiedTime && (
                          <p className="text-xs text-slate-500 tabular-nums">
                            {new Date(item.modifiedTime).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      {importingId === item.id && (
                        <span className="text-xs text-blue-700">{t.loadingText}</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface GmailModalProps {
  open: boolean;
  accessToken: string | null;
  t: TranslationSet;
  onClose: () => void;
  onImportEmail: (email: GmailMessageSummary) => void;
  onRequireSignIn: () => void;
}

export const GmailImportModal: React.FC<GmailModalProps> = ({
  open,
  accessToken,
  t,
  onClose,
  onImportEmail,
  onRequireSignIn,
}) => {
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !accessToken) return;
    setLoading(true);
    setError('');
    listRecentGmailOffers(accessToken)
      .then(setMessages)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load Gmail.'))
      .finally(() => setLoading(false));
  }, [open, accessToken]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[82vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">{t.gmailModalTitle}</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {!accessToken ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600">{t.workspaceDisconnectedDesc}</p>
              <button
                type="button"
                onClick={onRequireSignIn}
                className="mt-4 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                {t.signInGoogle}
              </button>
            </div>
          ) : (
            <>
              {error && (
                <p className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </p>
              )}
              {loading ? (
                <p className="py-8 text-center text-sm text-slate-500">{t.loadingText}</p>
              ) : messages.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">{t.noItemsFound}</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {messages.map((msg) => (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => {
                        onImportEmail(msg);
                        onClose();
                      }}
                      className="flex w-full items-start gap-3 rounded-lg px-2 py-3 text-left transition-colors hover:bg-slate-50"
                    >
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">{msg.subject}</p>
                        <p className="truncate text-xs text-slate-500">{msg.from}</p>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">{msg.snippet}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface SendEmailConfirmModalProps {
  open: boolean;
  accessToken: string | null;
  initialTo?: string;
  initialSubject: string;
  initialBody: string;
  t: TranslationSet;
  onClose: () => void;
  onSent: (recipient: string) => void;
  onRequireSignIn: () => void;
}

export const SendEmailConfirmModal: React.FC<SendEmailConfirmModalProps> = ({
  open,
  accessToken,
  initialTo = '',
  initialSubject,
  initialBody,
  t,
  onClose,
  onSent,
  onRequireSignIn,
}) => {
  const [to, setTo] = useState(initialTo);
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [contacts, setContacts] = useState<GoogleContactItem[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTo(initialTo);
      setSubject(initialSubject);
      setBody(initialBody);
      setError('');
    }
  }, [open, initialTo, initialSubject, initialBody]);

  useEffect(() => {
    if (open && accessToken && contacts.length === 0) {
      listGoogleContacts(accessToken)
        .then((items) => setContacts(items.filter((c) => Boolean(c.email))))
        .catch(() => {
          // Optional helper list; manual email remains available
        });
    }
  }, [open, accessToken, contacts.length]);

  if (!open) return null;

  const handleConfirmSend = async () => {
    if (!accessToken) return;
    if (!to.trim() || !to.includes('@')) {
      setError('Please enter a valid recipient email address.');
      return;
    }
    setSending(true);
    setError('');
    try {
      await sendGmailMessage(accessToken, { to, subject, body });
      onSent(to);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send email.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">{t.emailConfirmTitle}</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {!accessToken ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600">{t.workspaceDisconnectedDesc}</p>
              <button
                type="button"
                onClick={onRequireSignIn}
                className="mt-4 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                {t.signInGoogle}
              </button>
            </div>
          ) : (
            <>
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {t.emailConfirmWarning}
              </p>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  {t.emailRecipientLabel}
                </label>
                <input
                  type="email"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="partner@agency.com"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                {contacts.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {contacts.slice(0, 6).map((c) => (
                      <button
                        key={c.resourceName}
                        type="button"
                        onClick={() => setTo(c.email)}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 hover:border-blue-600 hover:text-blue-700"
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  {t.emailSubjectLabel}
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  {t.emailBodyLabel}
                </label>
                <textarea
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </p>
              )}
            </>
          )}
        </div>

        {accessToken && (
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.cancelBtn}
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={() => void handleConfirmSend()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{sending ? t.loadingText : t.confirmSendEmailBtn}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
