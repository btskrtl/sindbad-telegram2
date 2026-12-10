export type AppLanguage = 'en' | 'tr' | 'ar';
export type PostLanguage = 'en' | 'tr' | 'ar' | 'ru';
export type NavTab = 'create' | 'queue' | 'agency' | 'settings';

export type MediaSource = 'none' | 'local' | 'drive' | 'showcase';
export type MediaType = 'none' | 'photo' | 'video';
export type PostStatus = 'draft' | 'scheduled' | 'sent' | 'failed';

export interface TelegramSettings {
  userId: string;
  botToken: string;
  channelId: string;
  botUsername: string;
  channelTitle: string;
  lastTestedAt: string;
}

export interface AgencyProfile {
  userId: string;
  agencyName: string;
  description: string;
  services: string[];
  targetAudience: string;
  tone: string;
  whatsapp: string;
  telegramHandle: string;
  instagramHandle: string;
  tiktokHandle: string;
  bookingUrl: string;
  appendFooter: boolean;
  defaultLanguage: PostLanguage;
}

export interface ChannelPost {
  id: string;
  userId: string;
  caption: string;
  mediaSource: MediaSource;
  mediaType: MediaType;
  mediaName: string;
  mediaUrl: string;
  driveFileId: string;
  status: PostStatus;
  scheduledFor: string;
  sentAt: string;
  telegramMessageId: string;
  errorMessage: string;
  campaignTag: string;
  createdAtIso?: string;
}

export interface LocalMediaDraft {
  source: MediaSource;
  type: MediaType;
  name: string;
  previewUrl: string;
  file?: File;
  driveFileId?: string;
  showcasePath?: string;
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  modifiedTime?: string;
  size?: string;
}

export interface GmailMessageSummary {
  id: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
  bodyText: string;
}

export interface GoogleContactItem {
  resourceName: string;
  name: string;
  email: string;
  phone: string;
}

export interface CampaignDayPlan {
  dayNumber: number;
  bestTime: string;
  theme: string;
  yandexAdAngle: string;
  caption: string;
}
