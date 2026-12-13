// Food Corner – YouTube transcript helper (Cloudflare Worker, free tier).
// GET https://<your-worker>.workers.dev/?v=<videoId>
// -> { title, description, lang, transcript }   (transcript is plain text)
// Optional lock-down: set ALLOWED_ORIGIN (e.g. https://yourname.github.io) so only your app can call this worker.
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

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: headers(env) });
    if (req.method !== 'GET') return json({ error: 'method not allowed' }, env, 405);
    const id = new URL(req.url).searchParams.get('v') || '';
    if (!/^[\w-]{11}$/.test(id)) return json({ error: 'bad video id' }, env, 400);
    try {
      return json(await getTranscript(id), env);
    } catch (e) {
      return json({ error: 'could not fetch transcript' }, env, 502);
    }
  },
};
