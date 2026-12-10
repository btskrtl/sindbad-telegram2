// Telegram Bot API'ye doğrudan tarayıcıdan istek atan yardımcılar.
// Vercel'de Express sunucusu (server.ts) çalışmadığı için /api/telegram/* rotalarına gerek kalmaz.
// Not: Basit istekler (FormData / urlencoded) kullanıldığı için CORS preflight oluşmaz.

const TELEGRAM_API = 'https://api.telegram.org';

export type TelegramMediaType = 'none' | 'photo' | 'video';
export type TelegramMediaSource = 'none' | 'local' | 'drive' | 'showcase';

export interface TelegramSendResult {
  ok: boolean;
  messageId?: string;
  sentAt?: string;
  error?: string;
}

export interface TelegramTestResult {
  ok: boolean;
  botUsername?: string;
  channelTitle?: string;
  testMessageId?: string;
  error?: string;
}

interface TelegramApiResponse<T = unknown> {
  ok: boolean;
  result?: T;
  description?: string;
}

export function isValidBotToken(token: string): boolean {
  return /^\d{5,15}:[A-Za-z0-9_-]{20,100}$/.test(token.trim());
}

export function isValidChannelId(channelId: string): boolean {
  const v = channelId.trim();
  return v.length >= 2 && v.length <= 120 && /^(-?\d+|@[a-zA-Z0-9_]{4,64})$/.test(v);
}

async function callTelegram<T>(
  botToken: string,
  method: string,
  body?: FormData | URLSearchParams
): Promise<TelegramApiResponse<T>> {
  let res: Response;
  try {
    res = await fetch(`${TELEGRAM_API}/bot${botToken.trim()}/${method}`, {
      method: body ? 'POST' : 'GET',
      body,
    });
  } catch {
    return {
      ok: false,
      description: 'Telegram sunucusuna ulaşılamadı. İnternet bağlantınızı kontrol edin.',
    };
  }
  try {
    return (await res.json()) as TelegramApiResponse<T>;
  } catch {
    return { ok: false, description: `Telegram geçersiz yanıt verdi (HTTP ${res.status}).` };
  }
}

export async function sendTelegramPost(params: {
  botToken: string;
  channelId: string;
  caption: string;
  mediaType: TelegramMediaType;
  file?: Blob;
  fileName?: string;
}): Promise<TelegramSendResult> {
  const { botToken, channelId, caption, mediaType, file, fileName } = params;

  if (!isValidBotToken(botToken)) {
    return { ok: false, error: 'Bot Token formatı geçersiz.' };
  }
  if (!isValidChannelId(channelId)) {
    return {
      ok: false,
      error: 'Kanal ID geçersiz. -1001234567890 gibi sayısal bir ID ya da @kanaladi kullanın.',
    };
  }

  if (mediaType === 'none' || !file) {
    if (!caption.trim()) {
      return { ok: false, error: 'Gönderi metni boş olamaz.' };
    }
    const form = new URLSearchParams();
    form.set('chat_id', channelId.trim());
    form.set('text', caption.slice(0, 4096));
    const data = await callTelegram<{ message_id?: number }>(botToken, 'sendMessage', form);
    if (!data.ok) {
      return { ok: false, error: data.description || 'Telegram sendMessage başarısız.' };
    }
    return {
      ok: true,
      messageId: String(data.result?.message_id ?? ''),
      sentAt: new Date().toISOString(),
    };
  }

  const isVideo = mediaType === 'video';
  const method = isVideo ? 'sendVideo' : 'sendPhoto';
  const form = new FormData();
  form.append('chat_id', channelId.trim());
  if (caption.trim()) form.append('caption', caption.slice(0, 1024));
  form.append(isVideo ? 'video' : 'photo', file, fileName || (isVideo ? 'video.mp4' : 'photo.jpg'));

  const data = await callTelegram<{ message_id?: number }>(botToken, method, form);
  if (!data.ok) {
    return { ok: false, error: data.description || `Telegram ${method} başarısız.` };
  }
  return {
    ok: true,
    messageId: String(data.result?.message_id ?? ''),
    sentAt: new Date().toISOString(),
  };
}

export async function testTelegram(
  botToken: string,
  channelId: string,
  sendTestMessage: boolean,
  testMessageText?: string
): Promise<TelegramTestResult> {
  if (!isValidBotToken(botToken)) {
    return { ok: false, error: 'Bot Token formatı geçersiz.' };
  }
  if (!isValidChannelId(channelId)) {
    return {
      ok: false,
      error: 'Kanal ID geçersiz. -1001234567890 gibi sayısal bir ID ya da @kanaladi kullanın.',
    };
  }

  const me = await callTelegram<{ username?: string; first_name?: string }>(botToken, 'getMe');
  if (!me.ok) {
    return { ok: false, error: me.description || 'Bot token Telegram tarafından reddedildi.' };
  }

  const chatQuery = new URLSearchParams({ chat_id: channelId.trim() });
  const chat = await callTelegram<{ title?: string; username?: string }>(botToken, `getChat?${chatQuery.toString()}`);
  if (!chat.ok) {
    return {
      ok: false,
      error:
        chat.description ||
        'Bot bu kanala erişemedi. Botun kanalda yönetici (admin) olduğundan emin olun.',
    };
  }

  let testMessageId = '';
  if (sendTestMessage) {
    const sent = await sendTelegramPost({
      botToken,
      channelId,
      caption:
        (testMessageText || '').trim() ||
        'Sindbad bağlantı testi başarılı. Kanal göndermek için hazır.',
      mediaType: 'none',
    });
    if (!sent.ok) return { ok: false, error: sent.error };
    testMessageId = sent.messageId || '';
  }

  return {
    ok: true,
    botUsername: me.result?.username || me.result?.first_name || 'Bot',
    channelTitle: chat.result?.title || chat.result?.username || channelId.trim(),
    testMessageId,
  };
}

// Vite, derleme sırasında görsellerin adreslerini hashler; bu harita dosya adından gerçek adrese ulaşmayı sağlar.
const showcaseUrls = import.meta.glob('../assets/images/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function resolveShowcaseUrl(showcasePath: string): string | null {
  const base = showcasePath.split('/').pop() || '';
  for (const [key, url] of Object.entries(showcaseUrls)) {
    if (key.split('/').pop() === base) return url;
  }
  return null;
}

// Tarayıcıdan tam yayın akışı: medya kaynağını yükler ve Telegram'a gönderir.
export async function publishToTelegram(params: {
  botToken: string;
  channelId: string;
  caption: string;
  mediaSource: TelegramMediaSource;
  mediaType: TelegramMediaType;
  mediaName: string;
  showcasePath?: string;
  driveFileId?: string;
  localFile?: File;
  googleAccessToken?: string | null;
}): Promise<TelegramSendResult> {
  const { botToken, channelId, caption, mediaSource, mediaType, mediaName } = params;

  let file: Blob | undefined;
  let fileName = mediaName || undefined;

  try {
    if (mediaType !== 'none') {
      if (mediaSource === 'local') {
        if (!params.localFile) {
          return {
            ok: false,
            error:
              'Yerel dosya artık bellekte yok (sayfa yenilenmiş olabilir). Gönderiyi düzenleyip dosyayı yeniden seçin.',
          };
        }
        file = params.localFile;
        fileName = params.localFile.name || fileName;
      } else if (mediaSource === 'drive') {
        if (!params.driveFileId || !params.googleAccessToken) {
          return { ok: false, error: 'Google Drive medyası için Google ile giriş yapmanız gerekir.' };
        }
        const driveRes = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(params.driveFileId)}?alt=media`,
          { headers: { Authorization: `Bearer ${params.googleAccessToken}` } }
        );
        if (!driveRes.ok) {
          return {
            ok: false,
            error: `Google Drive dosyası indirilemedi (${driveRes.status}). Oturumunuz dolmuş olabilir.`,
          };
        }
        file = await driveRes.blob();
      } else if (mediaSource === 'showcase') {
        const url = resolveShowcaseUrl(params.showcasePath || '');
        if (!url) return { ok: false, error: 'Örnek görsel bulunamadı.' };
        const imgRes = await fetch(url);
        if (!imgRes.ok) return { ok: false, error: 'Örnek görsel yüklenemedi.' };
        file = await imgRes.blob();
        fileName = (params.showcasePath || '').split('/').pop() || 'photo.jpg';
      }

      if (!file) {
        return { ok: false, error: 'Seçilen medya dosyası yüklenemedi.' };
      }
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Medya hazırlanamadı.' };
  }

  return sendTelegramPost({
    botToken,
    channelId,
    caption,
    mediaType: file ? mediaType : 'none',
    file,
    fileName,
  });
}
