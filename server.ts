import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SHOWCASE_DIR = path.resolve(__dirname, 'src/assets/images');

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment variables.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isValidBotToken(token: unknown): token is string {
  return typeof token === 'string' && /^\d{5,15}:[A-Za-z0-9_-]{20,100}$/.test(token.trim());
}

function isValidChannelId(channelId: unknown): channelId is string {
  return (
    typeof channelId === 'string' &&
    channelId.trim().length >= 2 &&
    channelId.trim().length <= 120 &&
    /^(-?\d+|@[a-zA-Z0-9_]{4,64})$/.test(channelId.trim())
  );
}

function isValidDriveId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{8,128}$/.test(id.trim());
}

interface AgencyProfileInput {
  agencyName?: string;
  description?: string;
  services?: string[];
  targetAudience?: string;
  tone?: string;
  whatsapp?: string;
  telegramHandle?: string;
  instagramHandle?: string;
  tiktokHandle?: string;
  bookingUrl?: string;
  appendFooter?: boolean;
}

function formatSocialOrTelegram(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+') || trimmed.startsWith('@') || trimmed.startsWith('http')) {
    return trimmed;
  }
  return `@${trimmed}`;
}

function buildContactFooter(profile: AgencyProfileInput, lang: string): string {
  if (!profile.appendFooter) return '';
  const lines: string[] = [];
  const headerByLang: Record<string, string> = {
    en: 'Book & Inquiries:',
    tr: 'Rezervasyon ve Bilgi:',
    ar: 'للحجز والاستفسار:',
    ru: 'Бронирование и связь:',
  };
  const header = headerByLang[lang] || headerByLang.ru;
  if (profile.whatsapp?.trim()) {
    lines.push(`WhatsApp: ${profile.whatsapp.trim()}`);
  }
  if (profile.telegramHandle?.trim()) {
    lines.push(`Telegram: ${formatSocialOrTelegram(profile.telegramHandle)}`);
  }
  if (profile.instagramHandle?.trim()) {
    lines.push(`Instagram: ${formatSocialOrTelegram(profile.instagramHandle)}`);
  }
  if (profile.tiktokHandle?.trim()) {
    lines.push(`TikTok: ${formatSocialOrTelegram(profile.tiktokHandle)}`);
  }
  if (profile.bookingUrl?.trim()) {
    lines.push(profile.bookingUrl.trim());
  }
  if (lines.length === 0) return '';
  return `\n\n—\n${header}\n${lines.join('\n')}`;
}

async function sendTelegramPost(params: {
  botToken: string;
  channelId: string;
  caption: string;
  mediaType: 'none' | 'photo' | 'video';
  fileBuffer?: Buffer;
  fileName?: string;
  mimeType?: string;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const { botToken, channelId, caption, mediaType, fileBuffer, fileName, mimeType } = params;
  const baseUrl = `https://api.telegram.org/bot${botToken.trim()}`;

  if (mediaType === 'none' || !fileBuffer) {
    const res = await fetch(`${baseUrl}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: channelId.trim(),
        text: caption.slice(0, 4096),
        disable_web_page_preview: false,
      }),
    });
    const data = (await res.json()) as {
      ok: boolean;
      result?: { message_id?: number };
      description?: string;
    };
    if (!data.ok) {
      return { ok: false, error: data.description || 'Telegram sendMessage failed.' };
    }
    return { ok: true, messageId: String(data.result?.message_id ?? '') };
  }

  const endpoint = mediaType === 'video' ? 'sendVideo' : 'sendPhoto';
  const fieldName = mediaType === 'video' ? 'video' : 'photo';
  const form = new FormData();
  form.append('chat_id', channelId.trim());
  if (caption.trim()) {
    form.append('caption', caption.slice(0, 1024));
  }
  const blob = new Blob([new Uint8Array(fileBuffer)], {
    type: mimeType || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
  });
  form.append(fieldName, blob, fileName || (mediaType === 'video' ? 'video.mp4' : 'photo.jpg'));

  const res = await fetch(`${baseUrl}/${endpoint}`, {
    method: 'POST',
    body: form,
  });
  const data = (await res.json()) as {
    ok: boolean;
    result?: { message_id?: number };
    description?: string;
  };
  if (!data.ok) {
    return { ok: false, error: data.description || `Telegram ${endpoint} failed.` };
  }
  return { ok: true, messageId: String(data.result?.message_id ?? '') };
}

interface ScheduledJob {
  postId: string;
  userId: string;
  botToken: string;
  channelId: string;
  caption: string;
  mediaSource: 'none' | 'local' | 'drive' | 'showcase';
  mediaType: 'none' | 'photo' | 'video';
  mediaName: string;
  mediaUrl: string;
  driveFileId: string;
  googleAccessToken?: string;
  scheduledFor: string;
  status: 'scheduled' | 'sent' | 'failed';
  sentAt?: string;
  telegramMessageId?: string;
  errorMessage?: string;
}

const scheduledJobs = new Map<string, ScheduledJob>();

async function executeScheduledJob(job: ScheduledJob): Promise<void> {
  if (job.status !== 'scheduled') return;
  try {
    let fileBuffer: Buffer | undefined;
    let mimeType: string | undefined;

    if (job.mediaSource === 'drive' && isValidDriveId(job.driveFileId) && job.googleAccessToken) {
      const driveRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${job.driveFileId}?alt=media`,
        {
          headers: { Authorization: `Bearer ${job.googleAccessToken}` },
        }
      );
      if (!driveRes.ok) {
        throw new Error(`Google Drive download failed (${driveRes.status})`);
      }
      mimeType = driveRes.headers.get('content-type') || undefined;
      fileBuffer = Buffer.from(await driveRes.arrayBuffer());
    } else if (job.mediaSource === 'showcase' && job.mediaUrl) {
      const cleanName = path.basename(job.mediaUrl);
      const resolved = path.resolve(SHOWCASE_DIR, cleanName);
      if (resolved.startsWith(SHOWCASE_DIR + path.sep) && fs.existsSync(resolved)) {
        fileBuffer = fs.readFileSync(resolved);
        mimeType = 'image/jpeg';
      }
    }

    const result = await sendTelegramPost({
      botToken: job.botToken,
      channelId: job.channelId,
      caption: job.caption,
      mediaType: fileBuffer ? job.mediaType : 'none',
      fileBuffer,
      fileName: job.mediaName,
      mimeType,
    });

    if (result.ok) {
      job.status = 'sent';
      job.sentAt = new Date().toISOString();
      job.telegramMessageId = result.messageId || '';
      job.errorMessage = '';
    } else {
      job.status = 'failed';
      job.errorMessage = result.error || 'Telegram rejected scheduled post.';
    }
  } catch (err) {
    job.status = 'failed';
    job.errorMessage = err instanceof Error ? err.message : 'Scheduled dispatch failed.';
  }
}

setInterval(() => {
  const now = Date.now();
  for (const job of scheduledJobs.values()) {
    if (job.status === 'scheduled') {
      const dueAt = Date.parse(job.scheduledFor);
      if (!Number.isNaN(dueAt) && dueAt <= now) {
        void executeScheduledJob(job);
      }
    }
  }
}, 15_000);

async function handleTelegramTest(req: Request, res: Response): Promise<void> {
  try {
    const body = (req.body || {}) as {
      botToken?: string;
      channelId?: string;
      sendTestMessage?: boolean;
      testMessageText?: string;
    };
    const botToken = body.botToken || (req.query.botToken as string | undefined);
    const channelId = body.channelId || (req.query.channelId as string | undefined);
    const sendTestMessage = body.sendTestMessage ?? true;
    const testMessageText = body.testMessageText;

    if (!isValidBotToken(botToken)) {
      res.status(400).json({ ok: false, error: 'Invalid Telegram Bot Token format.' });
      return;
    }
    if (!isValidChannelId(channelId)) {
      res.status(400).json({
        ok: false,
        error: 'Invalid Channel / Chat ID. Use a numeric ID like -1001234567890 or @channelname.',
      });
      return;
    }

    const baseUrl = `https://api.telegram.org/bot${botToken.trim()}`;
    const meRes = await fetch(`${baseUrl}/getMe`);
    const meData = (await meRes.json()) as {
      ok: boolean;
      result?: { username?: string; first_name?: string };
      description?: string;
    };
    if (!meData.ok) {
      res.status(400).json({ ok: false, error: meData.description || 'Bot token rejected by Telegram.' });
      return;
    }

    const chatRes = await fetch(`${baseUrl}/getChat?chat_id=${encodeURIComponent(channelId.trim())}`);
    const chatData = (await chatRes.json()) as {
      ok: boolean;
      result?: { title?: string; username?: string; type?: string };
      description?: string;
    };
    if (!chatData.ok) {
      res.status(400).json({
        ok: false,
        error:
          chatData.description ||
          'Bot could not access this channel. Make sure the bot is added as an administrator.',
      });
      return;
    }

    let testMessageId = '';
    if (sendTestMessage) {
      const msgResult = await sendTelegramPost({
        botToken: botToken.trim(),
        channelId: channelId.trim(),
        caption:
          (testMessageText || '').trim() ||
          'Sindbad baglanti testi basarili. Kanal gondermek icin hazir.',
        mediaType: 'none',
      });
      if (!msgResult.ok) {
        res.status(400).json({ ok: false, error: msgResult.error });
        return;
      }
      testMessageId = msgResult.messageId || '';
    }

    res.json({
      ok: true,
      botUsername: meData.result?.username || meData.result?.first_name || 'Bot',
      channelTitle: chatData.result?.title || chatData.result?.username || channelId.trim(),
      testMessageId,
    });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Telegram connection test failed.',
    });
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 45 * 1024 * 1024 },
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'sindbad' });
  });

  app.all('/test', handleTelegramTest);
  app.all('/api/test', handleTelegramTest);
  app.post('/api/telegram/test', handleTelegramTest);

  app.post('/api/telegram/publish', upload.single('file'), async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        botToken?: string;
        channelId?: string;
        caption?: string;
        mediaType?: 'none' | 'photo' | 'video';
        mediaSource?: 'none' | 'local' | 'drive' | 'showcase';
        driveFileId?: string;
        mediaName?: string;
        showcasePath?: string;
      };

      const {
        botToken,
        channelId,
        caption = '',
        mediaType = 'none',
        mediaSource = 'none',
        driveFileId,
        mediaName,
        showcasePath,
      } = body;

      if (!isValidBotToken(botToken)) {
        res.status(400).json({ ok: false, error: 'Missing or invalid Telegram Bot Token.' });
        return;
      }
      if (!isValidChannelId(channelId)) {
        res.status(400).json({ ok: false, error: 'Missing or invalid Target Channel / Chat ID.' });
        return;
      }

      let fileBuffer: Buffer | undefined;
      let resolvedMimeType: string | undefined;
      let resolvedFileName = mediaName || 'media';

      if (req.file) {
        fileBuffer = req.file.buffer;
        resolvedMimeType = req.file.mimetype;
        resolvedFileName = req.file.originalname || resolvedFileName;
      } else if (mediaSource === 'drive' && driveFileId) {
        if (!isValidDriveId(driveFileId)) {
          res.status(400).json({ ok: false, error: 'Invalid Google Drive file ID.' });
          return;
        }
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
          res.status(401).json({
            ok: false,
            error: 'Google Workspace sign-in is required to fetch Google Drive media.',
          });
          return;
        }
        const driveRes = await fetch(
          `https://www.googleapis.com/drive/v3/files/${driveFileId.trim()}?alt=media`,
          {
            headers: { Authorization: authHeader },
          }
        );
        if (!driveRes.ok) {
          res.status(400).json({
            ok: false,
            error: `Could not download Google Drive file (${driveRes.status}). Check file permissions.`,
          });
          return;
        }
        resolvedMimeType = driveRes.headers.get('content-type') || undefined;
        fileBuffer = Buffer.from(await driveRes.arrayBuffer());
      } else if (mediaSource === 'showcase' && showcasePath) {
        const cleanName = path.basename(showcasePath);
        const resolved = path.resolve(SHOWCASE_DIR, cleanName);
        if (!resolved.startsWith(SHOWCASE_DIR + path.sep) || !fs.existsSync(resolved)) {
          res.status(400).json({ ok: false, error: 'Showcase image file not found.' });
          return;
        }
        fileBuffer = fs.readFileSync(resolved);
        resolvedMimeType = 'image/jpeg';
        resolvedFileName = cleanName;
      }

      if (mediaType !== 'none' && !fileBuffer) {
        res.status(400).json({ ok: false, error: 'Selected media file could not be loaded for upload.' });
        return;
      }
      if (mediaType === 'none' && !caption.trim()) {
        res.status(400).json({ ok: false, error: 'Post caption cannot be empty.' });
        return;
      }

      const result = await sendTelegramPost({
        botToken,
        channelId,
        caption,
        mediaType: fileBuffer ? mediaType : 'none',
        fileBuffer,
        fileName: resolvedFileName,
        mimeType: resolvedMimeType,
      });

      if (!result.ok) {
        res.status(400).json(result);
        return;
      }

      res.json({
        ok: true,
        messageId: result.messageId,
        sentAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to publish to Telegram.',
      });
    }
  });

  app.post('/api/scheduler/sync', (req: Request, res: Response) => {
    const { job } = req.body as { job?: ScheduledJob };
    if (!job || !job.postId || !job.userId) {
      res.status(400).json({ ok: false, error: 'Invalid scheduled job payload.' });
      return;
    }
    const authToken = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : undefined;

    if (job.mediaSource !== 'local') {
      scheduledJobs.set(`${job.userId}:${job.postId}`, {
        ...job,
        googleAccessToken: authToken || job.googleAccessToken,
      });
    }
    res.json({ ok: true });
  });

  app.get('/api/scheduler/status', (req: Request, res: Response) => {
    const userId = String(req.query.userId || '');
    if (!userId) {
      res.json({ ok: true, jobs: [] });
      return;
    }
    const results: Array<{
      postId: string;
      status: string;
      sentAt?: string;
      telegramMessageId?: string;
      errorMessage?: string;
    }> = [];
    for (const job of scheduledJobs.values()) {
      if (job.userId === userId && job.status !== 'scheduled') {
        results.push({
          postId: job.postId,
          status: job.status,
          sentAt: job.sentAt,
          telegramMessageId: job.telegramMessageId,
          errorMessage: job.errorMessage,
        });
      }
    }
    res.json({ ok: true, jobs: results });
  });

  app.post('/api/ai/generate-post', async (req: Request, res: Response) => {
    try {
      const { agencyProfile, goal, topic, language, sourceNotes } = req.body as {
        agencyProfile: AgencyProfileInput;
        goal: string;
        topic?: string;
        language?: string;
        sourceNotes?: string;
      };

      const lang = language || 'en';
      const ai = getAiClient();

      const prompt = `Create an engaging, high-converting Telegram channel post for a travel & tourism agency.

Agency Name: ${agencyProfile.agencyName || 'Sindbad Travel'}
Agency Description: ${agencyProfile.description || 'Tailored travel experiences, transfers, hotel bookings, and cruises.'}
Services: ${(agencyProfile.services || []).join(', ') || 'Airport Transfers, Hotel Bookings, Cruises & Tours'}
Target Audience: ${agencyProfile.targetAudience || 'International leisure & family travelers'}
Brand Tone: ${agencyProfile.tone || 'Warm, trustworthy concierge'}
Post Goal / Campaign Angle: ${goal}
Topic / Destination Focus: ${topic || 'Seasonal signature travel experience'}
Output Language: ${lang} (write the entire post naturally in this language: en=English, tr=Turkish, ar=Arabic, ru=Russian)
${sourceNotes ? `Reference Notes / Offer Details:\n${sourceNotes.slice(0, 2500)}` : ''}

Formatting rules:
- Write for Telegram readability: crisp opening hook, 2–4 scannable value bullets or short lines, clear call-to-action.
- Do NOT include contact handles or WhatsApp links in the body because the system appends the verified contact footer automatically.
- Keep caption under 900 characters so it fits Telegram photo/video captions cleanly.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a senior travel marketing copywriter specializing in Telegram channels and Yandex Direct traffic conversion.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING, description: 'Short punchy post title' },
              caption: { type: Type.STRING, description: 'Telegram-ready post copy without contact footer' },
              hashtags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 5 relevant travel hashtags',
              },
              yandexKeywordTip: {
                type: Type.STRING,
                description: 'Brief Yandex Direct ad keyword or landing angle tip',
              },
            },
            required: ['headline', 'caption', 'hashtags', 'yandexKeywordTip'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        headline?: string;
        caption?: string;
        hashtags?: string[];
        yandexKeywordTip?: string;
      };

      const hashtagLine =
        parsed.hashtags && parsed.hashtags.length > 0 ? `\n\n${parsed.hashtags.join(' ')}` : '';
      const footer = buildContactFooter(agencyProfile, lang);
      const fullCaption = `${parsed.caption || ''}${hashtagLine}${footer}`.trim();

      res.json({
        ok: true,
        headline: parsed.headline || '',
        caption: fullCaption,
        yandexKeywordTip: parsed.yandexKeywordTip || '',
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'AI post generation failed.',
      });
    }
  });

  app.post('/api/ai/plan-campaign', async (req: Request, res: Response) => {
    try {
      const { agencyProfile, campaignBrief, days = 5, language = 'en' } = req.body as {
        agencyProfile: AgencyProfileInput;
        campaignBrief: string;
        days?: number;
        language?: string;
      };

      const ai = getAiClient();
      const clampedDays = Math.min(Math.max(Number(days) || 5, 3), 7);

      const prompt = `Design a ${clampedDays}-day Telegram channel & Yandex Direct traffic engagement campaign for this travel agency.

Agency Name: ${agencyProfile.agencyName || 'Sindbad Travel'}
Description: ${agencyProfile.description || 'Full-service travel & tourism agency'}
Services: ${(agencyProfile.services || []).join(', ') || 'Transfers, Hotels, Cruises, Guided Tours'}
Target Audience: ${agencyProfile.targetAudience || 'Tourists & holidaymakers'}
Brand Tone: ${agencyProfile.tone || 'Warm expert concierge'}
Campaign Objective / Brief: ${campaignBrief || 'Build daily trust and convert Yandex Direct ad visitors into WhatsApp/Telegram bookings'}
Output Language: ${language}

For each day, provide:
- dayNumber (1 to ${clampedDays})
- bestTime (HH:MM in 24h format, e.g. "10:30" or "19:00")
- theme (short label like "Airport Transfer Trust" or "Bosphorus Sunset Offer")
- yandexAdAngle (how this post supports Yandex Direct ad traffic or retargeting)
- caption (ready-to-publish Telegram post under 850 chars, without contact footer since the app appends it)`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          systemInstruction:
            'You are a strategic travel growth planner. Think deeply about audience pacing, trust-building, seasonal urgency, and Yandex Direct -> Telegram conversion.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strategySummary: { type: Type.STRING },
              posts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayNumber: { type: Type.INTEGER },
                    bestTime: { type: Type.STRING },
                    theme: { type: Type.STRING },
                    yandexAdAngle: { type: Type.STRING },
                    caption: { type: Type.STRING },
                  },
                  required: ['dayNumber', 'bestTime', 'theme', 'yandexAdAngle', 'caption'],
                },
              },
            },
            required: ['strategySummary', 'posts'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        strategySummary?: string;
        posts?: Array<{
          dayNumber: number;
          bestTime: string;
          theme: string;
          yandexAdAngle: string;
          caption: string;
        }>;
      };

      const footer = buildContactFooter(agencyProfile, language);
      const postsWithFooter = (parsed.posts || []).map((p) => ({
        ...p,
        caption: `${p.caption}${footer}`.trim(),
      }));

      res.json({
        ok: true,
        strategySummary: parsed.strategySummary || '',
        posts: postsWithFooter,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Campaign planning failed.',
      });
    }
  });

  app.post('/api/ai/quick-edit', async (req: Request, res: Response) => {
    try {
      const { action, text, targetLanguage = 'en', agencyProfile } = req.body as {
        action: 'polish' | 'shorten' | 'translate' | 'from_email';
        text: string;
        targetLanguage?: string;
        agencyProfile?: AgencyProfileInput;
      };

      if (!text?.trim()) {
        res.status(400).json({ ok: false, error: 'Text is required.' });
        return;
      }

      const ai = getAiClient();
      let instruction = '';
      if (action === 'polish') {
        instruction =
          'Polish this Telegram travel post so it reads naturally, warmly, and persuasively while preserving any contact footer links.';
      } else if (action === 'shorten') {
        instruction =
          'Tighten this Telegram travel post to under 500 characters while keeping the key offer, hook, and contact details.';
      } else if (action === 'translate') {
        instruction = `Translate this Telegram travel post naturally into language code "${targetLanguage}" (en=English, tr=Turkish, ar=Arabic, ru=Russian) keeping formatting, emojis if appropriate, and contact details intact.`;
      } else {
        instruction = `Convert this travel supplier/hotel/tour email into an inviting Telegram channel post in language "${targetLanguage}" (no private email headers, clear travel offer highlights).`;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: `${instruction}\n\nInput:\n${text.slice(0, 4000)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });

      let resultText = (response.text ?? '').trim();
      if (action === 'from_email' && agencyProfile) {
        resultText = `${resultText}${buildContactFooter(agencyProfile, targetLanguage)}`.trim();
      }

      res.json({ ok: true, text: resultText });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Quick edit failed.',
      });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Sindbad server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
