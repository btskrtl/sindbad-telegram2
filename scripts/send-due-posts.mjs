// Zamanı gelmiş (status == "scheduled") gönderileri Firestore'dan okuyup Telegram'a gönderir.
// GitHub Actions tarafından her 5 dakikada bir çalıştırılır (bkz. .github/workflows/scheduler.yml).
//
// Gerekli ortam değişkeni:
//   FIREBASE_SERVICE_ACCOUNT  -> Firebase servis hesabı JSON'unun tamamı (GitHub Secret)
// İsteğe bağlı:
//   FIRESTORE_DATABASE_ID     -> varsayılan: aşağıdaki AI Studio veritabanı
//   SCHEDULE_TZ_OFFSET        -> saat dilimi farkı, varsayılan "+03:00" (Türkiye)
//   DELAY_SECONDS             -> zamanı geçen gönderiyi göndermeden önce beklenecek süre (varsayılan 120)
//   MAX_OVERDUE_HOURS         -> bundan eski kaçırılmış gönderiler "failed" olur (varsayılan 72)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SHOWCASE_DIR = path.resolve(__dirname, '../src/assets/images');

const DATABASE_ID =
  process.env.FIRESTORE_DATABASE_ID || 'ai-studio-68e10d72-d973-4bbe-9c94-1aaaedeac989';
const TZ_OFFSET = process.env.SCHEDULE_TZ_OFFSET || '+03:00';
const DELAY_MS = Number(process.env.DELAY_SECONDS ?? 120) * 1000;
const MAX_OVERDUE_MS = Number(process.env.MAX_OVERDUE_HOURS ?? 72) * 3600 * 1000;

if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  console.error('FIREBASE_SERVICE_ACCOUNT gizli anahtarı tanımlı değil.');
  process.exit(1);
}

let serviceAccount;
try {
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
} catch {
  console.error('FIREBASE_SERVICE_ACCOUNT geçerli bir JSON değil.');
  process.exit(1);
}

const app = initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore(app, DATABASE_ID);

// "2026-12-10T15:30" gibi saat dilimsiz değerleri TZ_OFFSET ile yorumlar.
function parseScheduledFor(value) {
  const v = String(value || '').trim();
  if (!v) return NaN;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(v)) {
    return Date.parse(`${v.length === 16 ? `${v}:00` : v}${TZ_OFFSET}`);
  }
  return Date.parse(v);
}

async function telegramCall(token, method, body) {
  let res;
  try {
    res = await fetch(`https://api.telegram.org/bot${token.trim()}/${method}`, {
      method: 'POST',
      body,
    });
  } catch (err) {
    return { ok: false, description: `Telegram'a ulaşılamadı: ${err.message}` };
  }
  try {
    return await res.json();
  } catch {
    return { ok: false, description: `Telegram geçersiz yanıt verdi (HTTP ${res.status}).` };
  }
}

async function sendToTelegram({ botToken, channelId, caption, mediaType, fileBuffer, fileName }) {
  if (mediaType === 'none' || !fileBuffer) {
    const form = new URLSearchParams();
    form.set('chat_id', channelId.trim());
    form.set('text', caption.slice(0, 4096));
    const data = await telegramCall(botToken, 'sendMessage', form);
    return data.ok
      ? { ok: true, messageId: String(data.result?.message_id ?? '') }
      : { ok: false, error: data.description || 'Telegram sendMessage başarısız.' };
  }

  const isVideo = mediaType === 'video';
  const form = new FormData();
  form.append('chat_id', channelId.trim());
  if (caption.trim()) form.append('caption', caption.slice(0, 1024));
  form.append(
    isVideo ? 'video' : 'photo',
    new Blob([fileBuffer], { type: isVideo ? 'video/mp4' : 'image/jpeg' }),
    fileName || (isVideo ? 'video.mp4' : 'photo.jpg')
  );
  const data = await telegramCall(botToken, isVideo ? 'sendVideo' : 'sendPhoto', form);
  return data.ok
    ? { ok: true, messageId: String(data.result?.message_id ?? '') }
    : { ok: false, error: data.description || 'Telegram medya gönderimi başarısız.' };
}

async function markPost(ref, patch) {
  await ref.update({ ...patch, updatedAt: FieldValue.serverTimestamp() });
}

async function processPost(ref, post, settings) {
  // Güvenlik: göndermeden hemen önce durumu tekrar oku (başka bir süreç göndermiş olabilir).
  const fresh = await ref.get();
  if (!fresh.exists || fresh.data().status !== 'scheduled') {
    console.log(`  - ${ref.id}: durum değişmiş, atlandı.`);
    return;
  }

  const caption = String(post.caption || '');
  const mediaType = ['photo', 'video'].includes(post.mediaType) ? post.mediaType : 'none';
  const mediaSource = post.mediaSource || 'none';

  let fileBuffer;
  let fileName;

  if (mediaType !== 'none') {
    if (mediaSource === 'showcase' && post.mediaUrl) {
      const cleanName = path.basename(String(post.mediaUrl));
      const resolved = path.resolve(SHOWCASE_DIR, cleanName);
      if (resolved.startsWith(SHOWCASE_DIR + path.sep) && fs.existsSync(resolved)) {
        fileBuffer = fs.readFileSync(resolved);
        fileName = cleanName;
      } else {
        await markPost(ref, {
          status: 'failed',
          errorMessage: 'Örnek görsel bulunamadı.',
        });
        console.log(`  ✗ ${ref.id}: örnek görsel bulunamadı.`);
        return;
      }
    } else {
      // Yerel dosya (yalnızca tarayıcı belleğinde) ve Google Drive (kısa ömürlü erişim anahtarı)
      // arka planda gönderilemez.
      await markPost(ref, {
        status: 'failed',
        errorMessage:
          'Yerel/Drive medyası arka planda gönderilemez. Gönderiyi uygulamadan açıp tekrar gönderin.',
      });
      console.log(`  ✗ ${ref.id}: ${mediaSource} medyası arka planda gönderilemez.`);
      return;
    }
  } else if (!caption.trim()) {
    await markPost(ref, { status: 'failed', errorMessage: 'Gönderi metni boş.' });
    console.log(`  ✗ ${ref.id}: boş metin.`);
    return;
  }

  const result = await sendToTelegram({
    botToken: settings.botToken,
    channelId: settings.channelId,
    caption,
    mediaType: fileBuffer ? mediaType : 'none',
    fileBuffer,
    fileName,
  });

  if (result.ok) {
    await markPost(ref, {
      status: 'sent',
      sentAt: new Date().toISOString(),
      telegramMessageId: result.messageId || '',
      errorMessage: '',
    });
    console.log(`  ✓ ${ref.id}: gönderildi (mesaj #${result.messageId}).`);
  } else {
    await markPost(ref, {
      status: 'failed',
      errorMessage: String(result.error || 'Telegram gönderimi başarısız.').slice(0, 500),
    });
    console.log(`  ✗ ${ref.id}: ${result.error}`);
  }
}

async function main() {
  const now = Date.now();
  const userRefs = await db.collection('users').listDocuments();
  console.log(`${userRefs.length} kullanıcı kontrol ediliyor...`);
  let processed = 0;

  for (const userRef of userRefs) {
    const snap = await userRef.collection('posts').where('status', '==', 'scheduled').get();
    if (snap.empty) continue;

    const settingsSnap = await userRef.collection('settings').doc('telegram').get();
    const settings = settingsSnap.exists ? settingsSnap.data() : null;
    const hasSettings = settings && settings.botToken && settings.channelId;

    for (const doc of snap.docs) {
      const post = doc.data();
      const dueAt = parseScheduledFor(post.scheduledFor);
      if (Number.isNaN(dueAt)) continue;
      // Tarayıcı açıksa uygulama kendisi gönderir; çift gönderimi önlemek için kısa süre beklenir.
      if (dueAt + DELAY_MS > now) continue;

      processed++;
      if (!hasSettings) {
        await markPost(doc.ref, {
          status: 'failed',
          errorMessage: 'Telegram Bot Token / Kanal ID ayarlanmamış.',
        });
        console.log(`  ✗ ${doc.id}: Telegram ayarı yok.`);
        continue;
      }
      if (now - dueAt > MAX_OVERDUE_MS) {
        await markPost(doc.ref, {
          status: 'failed',
          errorMessage: 'Planlanan saat çok önce geçtiği için gönderilmedi.',
        });
        console.log(`  ✗ ${doc.id}: süresi çok geçmiş.`);
        continue;
      }
      try {
        await processPost(doc.ref, post, settings);
      } catch (err) {
        console.error(`  ✗ ${doc.id}: beklenmeyen hata:`, err);
      }
    }
  }

  console.log(`Bitti. İşlenen gönderi sayısı: ${processed}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
