export function ytId(u: string): string | null {
  const m = String(u).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
  return m ? m[1] : null;
}

export function isHttpUrl(u: string): boolean {
  try {
    const p = new URL(u);
    return p.protocol === 'http:' || p.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sourceOf(u: string): string {
  if (!u) return '';
  if (/youtu\.?be/.test(u)) return 'YouTube';
  if (/facebook\.com|fb\.watch|fb\.me/.test(u)) return 'Facebook';
  if (/instagram\.com/.test(u)) return 'Instagram';
  if (/pinterest\./.test(u)) return 'Pinterest';
  if (/tiktok\.com/.test(u)) return 'TikTok';
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return 'Web';
  }
}

export const thumbOf = (link: string) => {
  const id = ytId(link);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : '';
};

/** The transcript service must be https (http only for local development). */
export function validApi(u: string): boolean {
  try {
    const p = new URL(u);
    return p.protocol === 'https:' || (p.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(p.hostname));
  } catch {
    return false;
  }
}

export type TranscriptResult = { title: string; description: string; transcript: string };

export async function fetchTranscript(api: string, id: string): Promise<TranscriptResult> {
  if (!validApi(api)) throw new Error('bad service address');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const url = api.replace(/\/?$/, '/') + '?v=' + encodeURIComponent(id); // only the public video id is sent
    const r = await fetch(url, { signal: ctl.signal });
    const j = await r.json();
    if (j.error) throw new Error(String(j.error));
    return {
      title: String(j.title || '').slice(0, 200),
      description: String(j.description || '').slice(0, 20000),
      transcript: String(j.transcript || '').slice(0, 200000),
    };
  } finally {
    clearTimeout(timer);
  }
}
