import React, { useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Copy,
  Edit3,
  FileEdit,
  Film,
  Image as ImageIcon,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import type { TranslationSet } from '../i18n/translations';
import type { ChannelPost, PostStatus } from '../types';

interface QueueViewProps {
  t: TranslationSet;
  posts: ChannelPost[];
  isBusy: boolean;
  onPublishPostNow: (post: ChannelPost) => void;
  onEditPost: (post: ChannelPost) => void;
  onDuplicatePost: (post: ChannelPost) => void;
  onDeletePost: (postId: string) => void;
  onGoToCreate: () => void;
}

export const QueueView: React.FC<QueueViewProps> = ({
  t,
  posts,
  isBusy,
  onPublishPostNow,
  onEditPost,
  onDuplicatePost,
  onDeletePost,
  onGoToCreate,
}) => {
  const [filter, setFilter] = useState<'all' | PostStatus>('all');

  const counts = {
    all: posts.length,
    scheduled: posts.filter((p) => p.status === 'scheduled').length,
    sent: posts.filter((p) => p.status === 'sent').length,
    failed: posts.filter((p) => p.status === 'failed').length,
    draft: posts.filter((p) => p.status === 'draft').length,
  };

  const filtered = posts
    .filter((p) => (filter === 'all' ? true : p.status === filter))
    .sort((a, b) => {
      const timeA = a.scheduledFor || a.sentAt || a.createdAtIso || '';
      const timeB = b.scheduledFor || b.sentAt || b.createdAtIso || '';
      return timeB.localeCompare(timeA);
    });

  const renderStatusLabel = (status: PostStatus) => {
    if (status === 'sent') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>{t.statusSent}</span>
        </span>
      );
    }
    if (status === 'scheduled') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
          <CalendarClock className="h-3.5 w-3.5" />
          <span>{t.statusScheduled}</span>
        </span>
      );
    }
    if (status === 'failed') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
          <AlertCircle className="h-3.5 w-3.5" />
          <span>{t.statusFailed}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
        <FileEdit className="h-3.5 w-3.5" />
        <span>{t.statusDraft}</span>
      </span>
    );
  };

  const filterTabs: Array<{ id: 'all' | PostStatus; label: string; count: number }> = [
    { id: 'all', label: t.filterAll, count: counts.all },
    { id: 'scheduled', label: t.filterScheduled, count: counts.scheduled },
    { id: 'sent', label: t.filterSent, count: counts.sent },
    { id: 'failed', label: t.filterFailed, count: counts.failed },
    { id: 'draft', label: t.filterDraft, count: counts.draft },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{t.queueTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.queueSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      {counts.scheduled > 0 && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          {t.schedulerCaveatNotice}
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-200 py-14 px-6 text-center">
          <h3 className="text-base font-semibold text-slate-900">{t.emptyQueueTitle}</h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">{t.emptyQueueDesc}</p>
          <button
            type="button"
            onClick={onGoToCreate}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            {t.emptyQueueAction}
          </button>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-slate-100">
          {filtered.map((post) => (
            <div
              key={post.id}
              className="flex flex-col gap-4 py-5 first:pt-2 last:pb-2 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="flex items-start gap-4 min-w-0 flex-1">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  {post.mediaType === 'photo' && post.mediaUrl ? (
                    <img
                      src={post.mediaUrl}
                      alt={post.mediaName || 'Post media'}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : post.mediaType === 'video' ? (
                    <Film className="h-6 w-6 text-blue-700" />
                  ) : post.mediaType === 'photo' ? (
                    <ImageIcon className="h-6 w-6 text-blue-700" />
                  ) : (
                    <FileEdit className="h-5 w-5 text-slate-400" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    {renderStatusLabel(post.status)}
                    {post.scheduledFor && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {t.scheduledForLabel}: {post.scheduledFor.replace('T', ' ')}
                        </span>
                      </>
                    )}
                    {post.sentAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {t.sentAtLabel}: {new Date(post.sentAt).toLocaleString()}
                        </span>
                      </>
                    )}
                    {post.telegramMessageId && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {t.msgIdPrefix} #{post.telegramMessageId}
                        </span>
                      </>
                    )}
                    {post.campaignTag && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-700 font-medium">{post.campaignTag}</span>
                      </>
                    )}
                  </div>

                  <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                    {post.caption}
                  </p>

                  {post.status === 'scheduled' &&
                    post.scheduledFor &&
                    !Number.isNaN(Date.parse(post.scheduledFor)) &&
                    Date.parse(post.scheduledFor) < Date.now() - 5 * 60 * 1000 && (
                      <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
                        {t.missedScheduleNotice}
                      </p>
                    )}

                  {post.errorMessage && (
                    <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
                      {post.errorMessage}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {post.status !== 'sent' && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onPublishPostNow(post)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
                  >
                    {post.status === 'failed' ? (
                      <RefreshCw className="h-3.5 w-3.5" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>{post.status === 'failed' ? t.retryPost : t.publishPostNow}</span>
                  </button>
                )}

                {post.status !== 'sent' && (
                  <button
                    type="button"
                    onClick={() => onEditPost(post)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{t.editInComposer}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onDuplicatePost(post)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{t.duplicatePost}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onDeletePost(post.id)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.deletePost}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
