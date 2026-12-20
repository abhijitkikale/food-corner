// Food Corner – YouTube transcript helper (Cloudflare Worker, free tier).
// GET https://<your-worker>.workers.dev/?v=<videoId>
// -> { title, description, lang, transcript }   (transcript is plain text)
// Optional lock-down: set ALLOWED_ORIGIN (e.g. https://yourname.github.io) so only your app can call this worker.
//
// Facebook / Instagram / captionless YouTube (optional, needs a Supadata API key stored as a Worker SECRET, never in code):
//   GET /?u=<public video url>   -> { transcript, lang }  or  { jobId }  (AI transcription runs as a job)
//   GET /?job=<jobId>            -> { status: 'queued'|'active'|'completed'|'failed', transcript, lang }
// Set the key once with:  npx wrangler secret put SUPADATA_KEY
const headers = (env) => ({
  'access-control-allow-origin': (env && env.ALLOWED_ORIGIN) || '*',
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'public, max-age=3600',
  'x-content-type-options': 'nosniff',
});
const json = (o, env, s = 200) => new Response(JSON.stringify(o), { status: s, headers: headers(env) });

const decode = (s) =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export function xmlToText(xml) {
  const parts = [];
  const re = /<(?:p|text)\b[^>]*>([\s\S]*?)<\/(?:p|text)>/g;
  let m;
  while ((m = re.exec(xml))) {
    let t = decode(m[1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
    t = t.replace(/\[[^\]]*\]/g, '').replace(/[♪♫]/g, '').trim();
    if (t) parts.push(t);
  }
  return parts.join(' ');
}

export async function getTranscript(id) {
  const r = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'user-agent': 'com.google.android.youtube/20.10.38 (Linux; U; Android 14)',
    },
    body: JSON.stringify({
      context: { client: { clientName: 'ANDROID', clientVersion: '20.10.38', androidSdkVersion: 34, hl: 'en' } },
      videoId: id,
    }),
  });
  const j = await r.json();
  const out = {
    title: j.videoDetails?.title || '',
    description: j.videoDetails?.shortDescription || '',
    lang: '',
    transcript: '',
  };
  const tracks = j.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
  if (!tracks.length) return out;
  // prefer manual English, then auto English, then whatever exists
  const pick =
    tracks.find((t) => t.languageCode.startsWith('en') && t.kind !== 'asr') ||
    tracks.find((t) => t.languageCode.startsWith('en')) ||
    tracks[0];
  const xml = await (await fetch(pick.baseUrl)).text();
  out.lang = pick.languageCode;
  out.transcript = xmlToText(xml);
  return out;
}

// Only public video links from these sites are ever sent on, so the worker cannot be used as a general proxy.
const VIDEO_HOSTS = /^(?:[\w-]+\.)?(?:facebook\.com|fb\.watch|fb\.me|instagram\.com|youtube\.com|youtu\.be)$/i;
const SUPADATA = 'https://api.supadata.ai/v1/transcript';

export function cleanVideoUrl(raw) {
  raw = String(raw || '').trim();
  if (raw && !/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = 'https://' + raw.replace(/^\/+/, ''); // "facebook.com/reel/1" -> https
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:' || !VIDEO_HOSTS.test(u.hostname) || raw.length > 600) return null;
  u.hash = '';
  for (const k of [...u.searchParams.keys()]) if (/^(si|mibextid|igsh|igshid|utm_.*|fbclid|rdid|share_url|__tn__|fs|sns|feature)$/i.test(k)) u.searchParams.delete(k);
  return u.toString();
}

const supa = async (path, env) => {
  const r = await fetch(SUPADATA + path, { headers: { 'x-api-key': env.SUPADATA_KEY } });
  let j = {};
  try { j = await r.json(); } catch { /* empty body */ }
  return { status: r.status, j };
};
const textOf = (c) => (Array.isArray(c) ? c.map((x) => x.text).join(' ') : String(c || '')).replace(/\s+/g, ' ').trim().slice(0, 200000);

async function viaSupadata(url, job, env) {
  if (!env.SUPADATA_KEY) return json({ error: 'not configured' }, env, 501);
  if (job) {
    if (!/^[\w-]{6,80}$/.test(job)) return json({ error: 'bad job id' }, env, 400);
    const { status, j } = await supa('/' + job, env);
    if (status >= 400) return json({ error: 'could not fetch transcript' }, env, 502);
    return json({ status: j.status, lang: j.lang || '', transcript: j.status === 'completed' ? textOf(j.content) : '', error: j.status === 'failed' ? 'transcription failed' : undefined }, env);
  }
  const clean = cleanVideoUrl(url);
  if (!clean) return json({ error: 'unsupported link' }, env, 400);
  const { status, j } = await supa('?mode=auto&text=true&url=' + encodeURIComponent(clean), env);
  if (status === 202 && j.jobId) return json({ jobId: j.jobId }, env);
  if (status === 200) return json({ lang: j.lang || '', transcript: textOf(j.content) }, env);
  if (status === 429 || status === 402) return json({ error: 'monthly limit reached' }, env, 429);
  return json({ error: status === 206 || status === 404 ? 'no transcript available' : 'could not fetch transcript' }, env, 502);
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: headers(env) });
    if (req.method !== 'GET') return json({ error: 'method not allowed' }, env, 405);
    const q = new URL(req.url).searchParams;
    if (q.get('u') || q.get('job')) {
      // These calls use up transcription credits, so they fail closed: the worker must be locked to one site
      // (ALLOWED_ORIGIN) and the request must come from it. Never cached.
      const send = (o, st) => { const r = json(o, env, st); r.headers.set('cache-control', 'no-store'); return r; };
      if (!env.ALLOWED_ORIGIN || env.ALLOWED_ORIGIN === '*') return send({ error: 'not configured' }, 501);
      if (req.headers.get('origin') !== env.ALLOWED_ORIGIN) return send({ error: 'origin not allowed' }, 403);
      try {
        const res = await viaSupadata(q.get('u') || '', q.get('job') || '', env);
        res.headers.set('cache-control', 'no-store');
        return res;
      } catch {
        return send({ error: 'could not fetch transcript' }, 502);
      }
    }
    const id = q.get('v') || '';
    if (!/^[\w-]{11}$/.test(id)) return json({ error: 'bad video id' }, env, 400);
    try {
      return json(await getTranscript(id), env);
    } catch (e) {
      return json({ error: 'could not fetch transcript' }, env, 502);
    }
  },
};
