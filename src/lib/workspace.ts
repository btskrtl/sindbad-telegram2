import type { DriveFileItem, GmailMessageSummary, GoogleContactItem } from '../types';

export function parseDriveFileId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{15,128}$/.test(trimmed)) {
    return trimmed;
  }
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /\/document\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

export async function listDriveMediaFiles(
  accessToken: string,
  search = ''
): Promise<DriveFileItem[]> {
  const safeSearch = search.replace(/'/g, "\\'").trim();
  const qParts = [
    'trashed = false',
    "(mimeType contains 'image/' or mimeType contains 'video/')",
  ];
  if (safeSearch) {
    qParts.push(`name contains '${safeSearch}'`);
  }
  const url = new URL('https://www.googleapis.com/drive/v3/files');
  url.searchParams.set('q', qParts.join(' and '));
  url.searchParams.set('pageSize', '24');
  url.searchParams.set('fields', 'files(id,name,mimeType,thumbnailLink,modifiedTime,size)');
  url.searchParams.set('orderBy', 'modifiedTime desc');

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Google Drive request failed (${res.status}).`);
  }
  const data = (await res.json()) as { files?: DriveFileItem[] };
  return data.files || [];
}

export async function getDriveFileMetadata(
  accessToken: string,
  fileId: string
): Promise<DriveFileItem> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,thumbnailLink,modifiedTime,size`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Could not load Google Drive file metadata (${res.status}).`);
  }
  return (await res.json()) as DriveFileItem;
}

export async function fetchDriveMediaPreviewUrl(
  accessToken: string,
  fileId: string
): Promise<string> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Could not download media preview (${res.status}).`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function listGoogleDocsFiles(
  accessToken: string,
  search = ''
): Promise<DriveFileItem[]> {
  const safeSearch = search.replace(/'/g, "\\'").trim();
  const qParts = ['trashed = false', "mimeType = 'application/vnd.google-apps.document'"];
  if (safeSearch) {
    qParts.push(`name contains '${safeSearch}'`);
  }
  const url = new URL('https://www.googleapis.com/drive/v3/files');
  url.searchParams.set('q', qParts.join(' and '));
  url.searchParams.set('pageSize', '20');
  url.searchParams.set('fields', 'files(id,name,mimeType,modifiedTime)');
  url.searchParams.set('orderBy', 'modifiedTime desc');

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Google Docs list failed (${res.status}).`);
  }
  const data = (await res.json()) as { files?: DriveFileItem[] };
  return data.files || [];
}

export async function fetchGoogleDocPlainText(
  accessToken: string,
  documentId: string
): Promise<{ title: string; text: string }> {
  const res = await fetch(
    `https://docs.googleapis.com/v1/documents/${encodeURIComponent(documentId)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Google Docs read failed (${res.status}).`);
  }
  const docData = (await res.json()) as {
    title?: string;
    body?: {
      content?: Array<{
        paragraph?: {
          elements?: Array<{ textRun?: { content?: string } }>;
        };
      }>;
    };
  };

  const parts: string[] = [];
  for (const block of docData.body?.content || []) {
    if (block.paragraph?.elements) {
      const line = block.paragraph.elements.map((el) => el.textRun?.content || '').join('');
      if (line.trim()) parts.push(line.trimEnd());
    }
  }
  return {
    title: docData.title || 'Untitled Document',
    text: parts.join('\n').trim(),
  };
}

function decodeBase64Url(str: string): string {
  try {
    const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(normalized);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

interface GmailPayloadPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPayloadPart[];
}

function extractPlainBody(payload?: GmailPayloadPart): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (payload.parts) {
    for (const part of payload.parts) {
      const found = extractPlainBody(part);
      if (found) return found;
    }
  }
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  return '';
}

export async function listRecentGmailOffers(
  accessToken: string,
  queryStr = ''
): Promise<GmailMessageSummary[]> {
  const url = new URL('https://gmail.googleapis.com/gmail/v1/users/me/messages');
  url.searchParams.set('maxResults', '10');
  if (queryStr.trim()) {
    url.searchParams.set('q', queryStr.trim());
  }

  const listRes = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!listRes.ok) {
    throw new Error(`Gmail list failed (${listRes.status}).`);
  }
  const listData = (await listRes.json()) as { messages?: Array<{ id: string }> };
  const ids = (listData.messages || []).slice(0, 8).map((m) => m.id);
  if (ids.length === 0) return [];

  const details = await Promise.all(
    ids.map(async (id) => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (!msgRes.ok) return null;
      const msg = (await msgRes.json()) as {
        id: string;
        snippet?: string;
        payload?: GmailPayloadPart & {
          headers?: Array<{ name: string; value: string }>;
        };
      };
      const headers = msg.payload?.headers || [];
      const getHeader = (name: string) =>
        headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

      return {
        id: msg.id,
        subject: getHeader('Subject') || '(No Subject)',
        from: getHeader('From') || 'Unknown Sender',
        date: getHeader('Date') || '',
        snippet: msg.snippet || '',
        bodyText: extractPlainBody(msg.payload).slice(0, 3000) || msg.snippet || '',
      } satisfies GmailMessageSummary;
    })
  );

  return details.filter((d): d is GmailMessageSummary => d !== null);
}

export async function sendGmailMessage(
  accessToken: string,
  params: { to: string; subject: string; body: string }
): Promise<{ id: string }> {
  const rawLines = [
    `To: ${params.to.trim()}`,
    `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(params.subject.trim())))}?=`,
    'Content-Type: text/plain; charset="UTF-8"',
    'MIME-Version: 1.0',
    '',
    params.body,
  ].join('\r\n');

  const bytes = new TextEncoder().encode(rawLines);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: encoded }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gmail send failed (${res.status}): ${errText}`);
  }
  return (await res.json()) as { id: string };
}

export async function listGoogleContacts(accessToken: string): Promise<GoogleContactItem[]> {
  const res = await fetch(
    'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers&pageSize=30',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Google Contacts failed (${res.status}).`);
  }
  const data = (await res.json()) as {
    connections?: Array<{
      resourceName: string;
      names?: Array<{ displayName?: string }>;
      emailAddresses?: Array<{ value?: string }>;
      phoneNumbers?: Array<{ value?: string }>;
    }>;
  };

  return (data.connections || []).map((c) => ({
    resourceName: c.resourceName,
    name: c.names?.[0]?.displayName || c.emailAddresses?.[0]?.value || 'Unnamed Contact',
    email: c.emailAddresses?.[0]?.value || '',
    phone: c.phoneNumbers?.[0]?.value || '',
  }));
}

declare global {
  interface Window {
    gapi?: {
      load: (api: string, callback: () => void) => void;
    };
    google?: {
      picker?: {
        PickerBuilder: new () => {
          addView: (view: unknown) => unknown;
          setOAuthToken: (token: string) => unknown;
          setCallback: (cb: (data: { action: string; docs?: Array<{ id: string; name: string; mimeType: string }> }) => void) => unknown;
          setOrigin: (origin: string) => unknown;
          build: () => { setVisible: (visible: boolean) => void };
        };
        ViewId: {
          DOCS_IMAGES_AND_VIDEOS: unknown;
          DOCS: unknown;
        };
        Action: {
          PICKED: string;
        };
      };
    };
  }
}

let pickerScriptPromise: Promise<void> | null = null;

function loadGooglePickerScript(): Promise<void> {
  if (window.google?.picker) return Promise.resolve();
  if (pickerScriptPromise) return pickerScriptPromise;

  pickerScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.onload = () => {
      if (!window.gapi) {
        reject(new Error('Google API loader failed.'));
        return;
      }
      window.gapi.load('picker', () => resolve());
    };
    script.onerror = () => reject(new Error('Failed to load Google Picker script.'));
    document.head.appendChild(script);
  });
  return pickerScriptPromise;
}

export async function openGoogleDrivePicker(
  accessToken: string,
  onSelect: (file: { id: string; name: string; mimeType: string }) => void
): Promise<void> {
  await loadGooglePickerScript();
  const pickerNs = window.google?.picker;
  if (!pickerNs) {
    throw new Error('Google Picker is unavailable.');
  }

  const pickerOrigin =
    window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0
      ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1]
      : window.location.origin;

  const builder = new pickerNs.PickerBuilder() as {
    addView: (v: unknown) => typeof builder;
    setOAuthToken: (t: string) => typeof builder;
    setCallback: (
      cb: (data: { action: string; docs?: Array<{ id: string; name: string; mimeType: string }> }) => void
    ) => typeof builder;
    setOrigin: (o: string) => typeof builder;
    build: () => { setVisible: (visible: boolean) => void };
  };

  const picker = builder
    .addView(pickerNs.ViewId.DOCS_IMAGES_AND_VIDEOS)
    .setOAuthToken(accessToken)
    .setOrigin(pickerOrigin)
    .setCallback((data) => {
      if (data.action === pickerNs.Action.PICKED && data.docs?.[0]) {
        onSelect(data.docs[0]);
      }
    })
    .build();

  picker.setVisible(true);
}
