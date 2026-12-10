import type { AgencyProfile, ChannelPost, PostLanguage, TelegramSettings } from '../types';

export const DEFAULT_CHANNEL_ID = '-1004405276200';

const KEY_TELEGRAM = 'sindbad_telegram_v1';
const KEY_AGENCY = 'sindbad_agency_v1';
const KEY_POSTS = 'sindbad_posts_v1';

export function createDefaultTelegramSettings(uid = ''): TelegramSettings {
  return {
    userId: uid,
    botToken: '',
    channelId: DEFAULT_CHANNEL_ID,
    botUsername: '',
    channelTitle: '',
    lastTestedAt: '',
  };
}

export function createDefaultAgencyProfile(uid = ''): AgencyProfile {
  return {
    userId: uid,
    agencyName: 'Sindbad Travel',
    description:
      'Туристическое агентство Sindbad: бронирование отелей, VIP-трансферы, морские круизы и индивидуальные экскурсии. Следите за нами в Instagram и TikTok.',
    services: [
      'Отели',
      'VIP-трансферы',
      'Морские круизы',
      'Экскурсии',
      'Сезонные туры',
    ],
    targetAudience: 'Русскоязычные туристы, семьи и путешественники из Yandex Direct',
    tone: 'Дружелюбный, надёжный тревел-консьерж',
    whatsapp: '+90 551 371 47 63',
    telegramHandle: '+90 551 371 47 63',
    instagramHandle: '@sindbad.travel',
    tiktokHandle: '@sindbad.travel',
    bookingUrl: '',
    appendFooter: true,
    defaultLanguage: 'ru',
  };
}

export function formatTelegramOrSocialHandle(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+') || trimmed.startsWith('@') || trimmed.startsWith('http')) {
    return trimmed;
  }
  return `@${trimmed}`;
}

export function formatContactFooter(profile: AgencyProfile, lang: PostLanguage = 'ru'): string {
  const lines: string[] = [];
  const headerByLang: Record<PostLanguage, string> = {
    ru: 'Бронирование и связь:',
    en: 'Book & Inquiries:',
    tr: 'Rezervasyon ve Bilgi:',
    ar: 'للحجز والاستفسار:',
  };
  if (profile.whatsapp.trim()) {
    lines.push(`WhatsApp: ${profile.whatsapp.trim()}`);
  }
  if (profile.telegramHandle.trim()) {
    lines.push(`Telegram: ${formatTelegramOrSocialHandle(profile.telegramHandle)}`);
  }
  if (profile.instagramHandle.trim()) {
    lines.push(`Instagram: ${formatTelegramOrSocialHandle(profile.instagramHandle)}`);
  }
  if (profile.tiktokHandle.trim()) {
    lines.push(`TikTok: ${formatTelegramOrSocialHandle(profile.tiktokHandle)}`);
  }
  if (profile.bookingUrl.trim()) {
    lines.push(profile.bookingUrl.trim());
  }
  if (lines.length === 0) return '';
  return `\n\n—\n${headerByLang[lang] || headerByLang.ru}\n${lines.join('\n')}`;
}

export function loadLocalTelegramSettings(): TelegramSettings {
  const defaults = createDefaultTelegramSettings();
  try {
    const raw = localStorage.getItem(KEY_TELEGRAM);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<TelegramSettings>;
    return {
      ...defaults,
      ...parsed,
      channelId: parsed.channelId?.trim() ? parsed.channelId : DEFAULT_CHANNEL_ID,
    };
  } catch {
    return defaults;
  }
}

export function saveLocalTelegramSettings(settings: TelegramSettings): void {
  try {
    localStorage.setItem(KEY_TELEGRAM, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalAgencyProfile(): AgencyProfile {
  const defaults = createDefaultAgencyProfile();
  try {
    const raw = localStorage.getItem(KEY_AGENCY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AgencyProfile>;
    return {
      ...defaults,
      ...parsed,
      services: Array.isArray(parsed.services) ? parsed.services : defaults.services,
    };
  } catch {
    return defaults;
  }
}

export function saveLocalAgencyProfile(profile: AgencyProfile): void {
  try {
    localStorage.setItem(KEY_AGENCY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalPosts(): ChannelPost[] {
  try {
    const raw = localStorage.getItem(KEY_POSTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChannelPost[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalPosts(posts: ChannelPost[]): void {
  try {
    const serializable = posts.map((p) => ({
      ...p,
      mediaUrl: p.mediaUrl.startsWith('blob:') ? '' : p.mediaUrl,
    }));
    localStorage.setItem(KEY_POSTS, JSON.stringify(serializable));
  } catch {
    // Ignore storage quota errors
  }
}
