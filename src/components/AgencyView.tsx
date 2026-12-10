import React, { useState } from 'react';
import { CalendarPlus, Check, Compass, Plus, Sparkles, X } from 'lucide-react';
import type { TranslationSet } from '../i18n/translations';
import { formatContactFooter } from '../lib/storage';
import type { AgencyProfile, CampaignDayPlan, PostLanguage } from '../types';

interface AgencyViewProps {
  t: TranslationSet;
  profile: AgencyProfile;
  onSaveProfile: (next: AgencyProfile) => Promise<void>;
  onOpenInComposer: (caption: string, tag: string) => void;
  onScheduleCampaignPosts: (plans: CampaignDayPlan[], tag: string) => Promise<void>;
  onNotify: (msg: string, type?: 'info' | 'error') => void;
}

export const AgencyView: React.FC<AgencyViewProps> = ({
  t,
  profile,
  onSaveProfile,
  onOpenInComposer,
  onScheduleCampaignPosts,
  onNotify,
}) => {
  const [draft, setDraft] = useState<AgencyProfile>(profile);
  const [newService, setNewService] = useState('');
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const [postGoal, setPostGoal] = useState('daily_engagement');
  const [postTopic, setPostTopic] = useState('');
  const [postLang, setPostLang] = useState<PostLanguage>(profile.defaultLanguage || 'ru');
  const [generatingPost, setGeneratingPost] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<{
    headline: string;
    caption: string;
    yandexKeywordTip: string;
  } | null>(null);

  const [campaignBrief, setCampaignBrief] = useState('');
  const [campaignDays, setCampaignDays] = useState(5);
  const [planningCampaign, setPlanningCampaign] = useState(false);
  const [campaignPlan, setCampaignPlan] = useState<{
    strategySummary: string;
    posts: CampaignDayPlan[];
  } | null>(null);

  React.useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const handleAddService = () => {
    const trimmed = newService.trim();
    if (!trimmed) return;
    if (draft.services.length >= 15) {
      onNotify('Maximum 15 services allowed.', 'error');
      return;
    }
    if (!draft.services.includes(trimmed)) {
      setDraft({ ...draft, services: [...draft.services, trimmed] });
    }
    setNewService('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile(draft);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePost = async () => {
    setGeneratingPost(true);
    try {
      const res = await fetch('/api/ai/generate-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agencyProfile: draft,
          goal: postGoal,
          topic: postTopic,
          language: postLang,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        headline?: string;
        caption?: string;
        yandexKeywordTip?: string;
        error?: string;
      };
      if (!data.ok || !data.caption) {
        throw new Error(data.error || 'Failed to generate post.');
      }
      setGeneratedResult({
        headline: data.headline || '',
        caption: data.caption,
        yandexKeywordTip: data.yandexKeywordTip || '',
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Post generation failed.', 'error');
    } finally {
      setGeneratingPost(false);
    }
  };

  const handlePlanCampaign = async () => {
    setPlanningCampaign(true);
    try {
      const res = await fetch('/api/ai/plan-campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agencyProfile: draft,
          campaignBrief,
          days: campaignDays,
          language: postLang,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        strategySummary?: string;
        posts?: CampaignDayPlan[];
        error?: string;
      };
      if (!data.ok || !data.posts) {
        throw new Error(data.error || 'Failed to build campaign plan.');
      }
      setCampaignPlan({
        strategySummary: data.strategySummary || '',
        posts: data.posts,
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Campaign planning failed.', 'error');
    } finally {
      setPlanningCampaign(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      {/* Left 5 columns: Agency Identity & Contact Footer */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5"
      >
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{t.agencyTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.agencySubtitle}</p>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">{t.agencyProfileHeading}</h2>

          <div>
            <label className="block text-xs font-medium text-slate-700">{t.agencyNameLabel}</label>
            <input
              type="text"
              required
              value={draft.agencyName}
              onChange={(e) => setDraft({ ...draft, agencyName: e.target.value })}
              className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">{t.agencyDescLabel}</label>
            <textarea
              rows={3}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">{t.agencyServicesLabel}</label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                value={newService}
                onChange={(e) => setNewService(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddService();
                  }
                }}
                placeholder={t.addServicePlaceholder}
                className="min-h-[40px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddService}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.addServiceBtn}</span>
              </button>
            </div>
            {draft.services.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {draft.services.map((srv) => (
                  <button
                    key={srv}
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, services: draft.services.filter((s) => s !== srv) })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:border-rose-300 hover:text-rose-700"
                  >
                    <span>{srv}</span>
                    <X className="h-3 w-3" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                {t.targetAudienceLabel}
              </label>
              <input
                type="text"
                value={draft.targetAudience}
                onChange={(e) => setDraft({ ...draft, targetAudience: e.target.value })}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">{t.toneLabel}</label>
              <input
                type="text"
                value={draft.tone}
                onChange={(e) => setDraft({ ...draft, tone: e.target.value })}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">{t.whatsappLabel}</label>
              <input
                type="text"
                value={draft.whatsapp}
                onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })}
                placeholder="+90 551 371 47 63"
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {t.telegramHandleLabel}
              </label>
              <input
                type="text"
                value={draft.telegramHandle}
                onChange={(e) => setDraft({ ...draft, telegramHandle: e.target.value })}
                placeholder="+90 551 371 47 63"
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                {t.instagramHandleLabel}
              </label>
              <input
                type="text"
                value={draft.instagramHandle}
                onChange={(e) => setDraft({ ...draft, instagramHandle: e.target.value })}
                placeholder="@sindbad.travel"
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {t.tiktokHandleLabel}
              </label>
              <input
                type="text"
                value={draft.tiktokHandle}
                onChange={(e) => setDraft({ ...draft, tiktokHandle: e.target.value })}
                placeholder="@sindbad.travel"
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">{t.bookingUrlLabel}</label>
            <input
              type="text"
              value={draft.bookingUrl}
              onChange={(e) => setDraft({ ...draft, bookingUrl: e.target.value })}
              placeholder="https://sindbad.travel"
              className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={draft.appendFooter}
              onChange={(e) => setDraft({ ...draft, appendFooter: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <span>{t.autoAppendFooterLabel}</span>
          </label>

          {formatContactFooter(draft, postLang) && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">Contact Footer Preview</p>
              <pre className="mt-1 whitespace-pre-wrap font-sans leading-relaxed text-slate-700">
                {formatContactFooter(draft, postLang).trim()}
              </pre>
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {justSaved ? <Check className="h-4 w-4" /> : null}
              <span>{justSaved ? t.savedNotice : t.saveProfileBtn}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Right 7 columns: Single Post AI Generator + Deep-Thinking Campaign Planner */}
      <div className="space-y-6 lg:col-span-7">
        {/* Generate Agency Post */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-700" />
            <h2 className="text-base font-semibold text-slate-900">{t.aiGeneratorHeading}</h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">{t.postGoalLabel}</label>
              <select
                value={postGoal}
                onChange={(e) => setPostGoal(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="daily_engagement">{t.goalDaily}</option>
                <option value="yandex_ad_offer">{t.goalYandex}</option>
                <option value="flash_transfer_hotel_deal">{t.goalFlash}</option>
                <option value="local_travel_tip">{t.goalTip}</option>
                <option value="cruise_yacht_tour">{t.goalCruise}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">{t.postLangLabel}</label>
              <select
                value={postLang}
                onChange={(e) => setPostLang(e.target.value as PostLanguage)}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="en">English (EN)</option>
                <option value="tr">Türkçe (TR)</option>
                <option value="ar">العربية (AR)</option>
                <option value="ru">Русский (RU — Yandex)</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-xs font-medium text-slate-700">{t.postTopicLabel}</label>
            <input
              type="text"
              value={postTopic}
              onChange={(e) => setPostTopic(e.target.value)}
              placeholder={t.postTopicPlaceholder}
              className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="mt-4">
            <button
              type="button"
              disabled={generatingPost}
              onClick={() => void handleGeneratePost()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              <span>{generatingPost ? t.loadingText : t.generatePostBtn}</span>
            </button>
          </div>

          {generatedResult && (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              {generatedResult.headline && (
                <h3 className="text-sm font-semibold text-slate-900">{generatedResult.headline}</h3>
              )}
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                {generatedResult.caption}
              </p>
              {generatedResult.yandexKeywordTip && (
                <p className="mt-3 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">{t.yandexTipLabel}:</span>{' '}
                  {generatedResult.yandexKeywordTip}
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenInComposer(generatedResult.caption, generatedResult.headline || 'Agency AI')
                  }
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                >
                  <span>{t.useInComposerBtn}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Multi-Day Campaign Strategist (High Thinking Mode) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-blue-700" />
            <h2 className="text-base font-semibold text-slate-900">{t.campaignPlannerHeading}</h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">{t.campaignPlannerSubtitle}</p>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-700">
                {t.campaignBriefLabel}
              </label>
              <input
                type="text"
                value={campaignBrief}
                onChange={(e) => setCampaignBrief(e.target.value)}
                placeholder={t.campaignBriefPlaceholder}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {t.campaignDaysLabel}
              </label>
              <select
                value={campaignDays}
                onChange={(e) => setCampaignDays(Number(e.target.value))}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={7}>7</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <button
              type="button"
              disabled={planningCampaign}
              onClick={() => void handlePlanCampaign()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-50 disabled:opacity-60"
            >
              <Compass className="h-4 w-4 text-blue-700" />
              <span>{planningCampaign ? t.loadingText : t.planCampaignBtn}</span>
            </button>
          </div>

          {campaignPlan && (
            <div className="mt-5 space-y-4">
              {campaignPlan.strategySummary && (
                <p className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700">
                  {campaignPlan.strategySummary}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    void onScheduleCampaignPosts(campaignPlan.posts, 'Yandex Campaign')
                  }
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
                >
                  <CalendarPlus className="h-4 w-4" />
                  <span>{t.queueAllDaysBtn}</span>
                </button>
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {campaignPlan.posts.map((day) => (
                  <div key={day.dayNumber} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-900">
                        Day {day.dayNumber} · {day.theme}
                      </span>
                      <span className="font-mono tabular-nums">{day.bestTime}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-800">{day.caption}</p>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500">{day.yandexAdAngle}</span>
                      <button
                        type="button"
                        onClick={() => onOpenInComposer(day.caption, day.theme)}
                        className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
                      >
                        {t.useInComposerBtn}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
