/** Structured ingredients: quantity + unit + name (+ optional Marathi / Hindi names), with servings scaling. */
export type Ing = { q: string; u: string; n: string; mr?: string; hi?: string };
export type Lang = 'en' | 'mr' | 'hi';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'mr', label: 'मराठी' },
  { id: 'hi', label: 'हिन्दी' },
];

/** Flexible: these are suggestions, any text can be typed as a unit. */
export const UNIT_GROUPS: { title: string; units: string[] }[] = [
  { title: 'Weight', units: ['kg', 'g', 'mg', 'lb', 'oz'] },
  { title: 'Liquid', units: ['l', 'ml', 'glass', 'bowl', 'katori', 'cup'] },
  { title: 'Spoons', units: ['tbsp', 'tsp', 'spoon', 'ladle'] },
  { title: 'Count', units: ['pcs', 'clove', 'slice', 'bunch', 'sprig', 'stick', 'can', 'packet', 'leaf'] },
  { title: 'Small amounts', units: ['pinch', 'dash', 'drop', 'handful', 'to taste'] },
];

const UNIT_ALIASES: Record<string, string> = {
  kg: 'kg', kgs: 'kg', kilo: 'kg', kilos: 'kg', kilogram: 'kg', kilograms: 'kg',
  g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g', gr: 'g',
  mg: 'mg', milligram: 'mg', milligrams: 'mg',
  lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb', oz: 'oz', ounce: 'oz', ounces: 'oz',
  l: 'l', lt: 'l', ltr: 'l', litre: 'l', litres: 'l', liter: 'l', liters: 'l',
  ml: 'ml', millilitre: 'ml', millilitres: 'ml', milliliter: 'ml', milliliters: 'ml',
  cup: 'cup', cups: 'cup', glass: 'glass', glasses: 'glass', bowl: 'bowl', bowls: 'bowl', katori: 'katori', katoris: 'katori',
  tbsp: 'tbsp', tbs: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  spoon: 'spoon', spoons: 'spoon', ladle: 'ladle', ladles: 'ladle',
  pc: 'pcs', pcs: 'pcs', piece: 'pcs', pieces: 'pcs', clove: 'clove', cloves: 'clove', slice: 'slice', slices: 'slice',
  bunch: 'bunch', bunches: 'bunch', sprig: 'sprig', sprigs: 'sprig', stick: 'stick', sticks: 'stick',
  can: 'can', cans: 'can', packet: 'packet', packets: 'packet', leaf: 'leaf', leaves: 'leaf',
  pinch: 'pinch', pinches: 'pinch', dash: 'dash', dashes: 'dash', drop: 'drop', drops: 'drop', handful: 'handful', handfuls: 'handful',
};

const VULGAR: Record<string, number> = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };

/** "1 1/2", "1/2", "½", "1.5", "1,5" -> number. Returns null if not a plain number. */
export function parseNum(s: string): number | null {
  let t = s.trim().replace(',', '.');
  if (!t) return null;
  let total = 0;
  for (const [k, v] of Object.entries(VULGAR)) if (t.includes(k)) { total += v; t = t.replace(k, ' ').trim(); }
  if (!t) return total;
  const parts = t.split(/\s+/);
  for (const p of parts) {
    const f = p.match(/^(\d+)\/(\d+)$/);
    if (f) { if (+f[2] === 0) return null; total += +f[1] / +f[2]; }
    else if (/^\d+(\.\d+)?$/.test(p)) total += parseFloat(p);
    else return null;
  }
  return total;
}

export function fmtNum(n: number): string {
  if (!isFinite(n) || n <= 0) return '';
  if (n >= 100) return String(Math.round(n / 5) * 5);
  if (n >= 10) return String(Math.round(n));
  const whole = Math.floor(n + 1e-9);
  const frac = n - whole;
  const marks: [number, string][] = [[0, ''], [0.125, '⅛'], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [1, '']];
  let best = marks[0], d = 9;
  for (const m of marks) { const x = Math.abs(frac - m[0]); if (x < d) { d = x; best = m; } }
  if (d < 0.04) {
    const w = best[0] === 1 ? whole + 1 : whole;
    return `${w || ''}${best[1]}` || (w ? String(w) : '½');
  }
  return String(Math.round(n * 10) / 10);
}

/** Scale a quantity string (also "2-3" ranges). Non-numeric text is returned unchanged. */
export function scaleQty(q: string, f: number): string {
  if (!q.trim() || f === 1) return q;
  const range = q.split(/\s*[-–]\s*/);
  if (range.length === 2) {
    const a = parseNum(range[0]), b = parseNum(range[1]);
    if (a !== null && b !== null) return `${fmtNum(a * f)}–${fmtNum(b * f)}`;
  }
  const n = parseNum(q);
  return n === null ? q : fmtNum(n * f);
}

/** Scaled quantity + unit, switching g<->kg and ml<->l when it reads better. */
export function scaled(i: Ing, f: number): { q: string; u: string } {
  let n = parseNum(i.q);
  let u = i.u;
  if (n === null || f === 1) return { q: scaleQty(i.q, f), u };
  n *= f;
  if (u === 'g' && n >= 1000) { n /= 1000; u = 'kg'; }
  else if (u === 'kg' && n < 1) { n *= 1000; u = 'g'; }
  else if (u === 'ml' && n >= 1000) { n /= 1000; u = 'l'; }
  else if (u === 'l' && n < 1) { n *= 1000; u = 'ml'; }
  return { q: fmtNum(n), u };
}

/** Scales metric amounts written in brackets, e.g. "flour (240g)" -> "flour (480g)". */
export function scaleParen(name: string, f: number): string {
  if (f === 1) return name;
  return name.replace(/\((\d+(?:[.,]\d+)?)\s*(g|kg|mg|ml|l|oz|lb)\)/gi, (_m, n, u) => {
    const v = parseNum(n);
    if (v === null) return _m;
    const r = scaled({ q: String(v), u: String(u).toLowerCase() === 'l' ? 'l' : String(u).toLowerCase(), n: '' }, f);
    return `(${r.q}${r.u})`;
  });
}
export const nameIn = (i: Ing, lang: Lang, f = 1) => scaleParen((lang === 'mr' && i.mr) || (lang === 'hi' && i.hi) || i.n, f);

/** "2 cup flour", or "Salt, to taste" when there is no quantity. */
export const fmtLine = (q: string, u: string, n: string): string =>
  !q && u === 'to taste' ? `${n}, to taste` : [q, u, n].filter(Boolean).join(' ');
export function ingText(i: Ing, f = 1, lang: Lang = 'en'): string {
  const { q, u } = scaled(i, f);
  return fmtLine(q, u, nameIn(i, lang, f));
}
export const itemsToText = (items: Ing[]) => items.map((i) => ingText(i)).join('\n');

const NUM_RE = '(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:[.,]\\d+)?(?:\\s*[-–]\\s*\\d+(?:[.,]\\d+)?)?|[¼½¾⅓⅔⅛]|\\d+\\s*[¼½¾⅓⅔⅛])';
const LINE_RE = new RegExp('^\\s*(' + NUM_RE + ')\\s*([A-Za-z]+\\.?)?\\s*(.*)$');

const NO_QTY_RE = /^(?:as\s+(?:required|needed|per\s+taste)|to\s+taste|as\s+you\s+like|optional)\b\s*(.*)$/i;

/** Name-first lines, common in video descriptions: "Oil: 1 tbsp", "Prawns: 25 medium sized", "Salt: As required". */
function parseNameFirst(raw: string): Ing | null {
  const m = raw.match(/^(.+?)\s*(?::|\s[-–—]\s)\s*(.+)$/);
  if (!m) return null;
  const name = m[1].trim().replace(/[:\-–—]+$/, '').trim();
  const rest = m[2].trim();
  if (!name || name.length > 80) return null;
  const join = (extra: string) => {
    const e = extra.trim().replace(/^of\s+/i, '');
    return (e ? (e.startsWith('(') ? `${name} ${e}` : `${name} (${e})`) : name).slice(0, 200);
  };
  const free = rest.match(NO_QTY_RE);
  if (free) return { q: '', u: /^optional/i.test(rest) ? '' : 'to taste', n: join(/^optional/i.test(rest) ? 'optional' : free[1]) };
  const q = rest.match(LINE_RE);
  if (!q) return null;
  const word = (q[2] || '').replace(/\.$/, '').toLowerCase();
  const unit = UNIT_ALIASES[word];
  if (unit) return { q: q[1].trim(), u: unit, n: join(q[3]) };
  return { q: q[1].trim(), u: '', n: join(`${q[2] || ''} ${q[3]}`) };
}

/** "2 cups all-purpose flour (240g)" -> { q:'2', u:'cup', n:'all-purpose flour (240g)' } */
export function parseLine(line: string): Ing {
  const raw = line.trim().replace(/^[-•*]\s*/, '');
  const m = raw.match(LINE_RE);
  if (!m) return parseNameFirst(raw) ?? { q: '', u: '', n: raw.slice(0, 200) };
  const word = (m[2] || '').replace(/\.$/, '').toLowerCase();
  const unit = UNIT_ALIASES[word];
  if (unit) return { q: m[1].trim(), u: unit, n: m[3].replace(/^of\s+/i, '').trim().slice(0, 200) };
  return { q: m[1].trim(), u: '', n: `${m[2] || ''} ${m[3]}`.trim().slice(0, 200) };
}
export const parseLines = (text: string): Ing[] => text.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 80).map(parseLine);

/** Common ingredient names in Marathi and Hindi. Only suggestions: she can edit every one. */
const DICT: Record<string, [string, string]> = {
  'onion': ['कांदा', 'प्याज़'], 'tomato': ['टोमॅटो', 'टमाटर'], 'potato': ['बटाटा', 'आलू'], 'garlic': ['लसूण', 'लहसुन'], 'ginger': ['आले', 'अदरक'],
  'salt': ['मीठ', 'नमक'], 'sugar': ['साखर', 'चीनी'], 'powdered sugar': ['पिठीसाखर', 'पिसी चीनी'], 'jaggery': ['गूळ', 'गुड़'], 'honey': ['मध', 'शहद'],
  'wheat flour': ['गव्हाचे पीठ', 'गेहूं का आटा'], 'atta': ['गव्हाचे पीठ', 'गेहूं का आटा'], 'maida': ['मैदा', 'मैदा'], 'all-purpose flour': ['मैदा', 'मैदा'], 'flour': ['पीठ', 'आटा'],
  'besan': ['बेसन', 'बेसन'], 'gram flour': ['बेसन', 'बेसन'], 'semolina': ['रवा', 'सूजी'], 'rava': ['रवा', 'सूजी'], 'poha': ['पोहे', 'पोहा'], 'rice': ['तांदूळ', 'चावल'],
  'milk': ['दूध', 'दूध'], 'butter': ['लोणी', 'मक्खन'], 'ghee': ['तूप', 'घी'], 'oil': ['तेल', 'तेल'], 'water': ['पाणी', 'पानी'], 'curd': ['दही', 'दही'], 'yogurt': ['दही', 'दही'],
  'cream': ['क्रीम', 'क्रीम'], 'cheese': ['चीज', 'चीज़'], 'paneer': ['पनीर', 'पनीर'], 'egg': ['अंडे', 'अंडा'], 'chicken': ['चिकन', 'चिकन'], 'mutton': ['मटण', 'मटन'],
  'fish': ['मासे', 'मछली'], 'prawns': ['कोळंबी', 'झींगा'], 'turmeric': ['हळद', 'हल्दी'], 'cumin': ['जिरे', 'जीरा'], 'coriander': ['कोथिंबीर', 'धनिया'],
  'coriander powder': ['धने पूड', 'धनिया पाउडर'], 'red chilli powder': ['लाल तिखट', 'लाल मिर्च पाउडर'], 'chilli powder': ['तिखट', 'मिर्च पाउडर'], 'green chilli': ['हिरवी मिरची', 'हरी मिर्च'],
  'chilli': ['मिरची', 'मिर्च'], 'garam masala': ['गरम मसाला', 'गरम मसाला'], 'mustard seeds': ['मोहरी', 'सरसों'], 'curry leaves': ['कढीपत्ता', 'कड़ी पत्ता'], 'lemon': ['लिंबू', 'नींबू'],
  'lemon juice': ['लिंबाचा रस', 'नींबू का रस'], 'peas': ['वाटाणे', 'मटर'], 'carrot': ['गाजर', 'गाजर'], 'cauliflower': ['फुलकोबी', 'फूलगोभी'], 'cabbage': ['कोबी', 'पत्ता गोभी'],
  'spinach': ['पालक', 'पालक'], 'capsicum': ['ढोबळी मिरची', 'शिमला मिर्च'], 'brinjal': ['वांगे', 'बैंगन'], 'okra': ['भेंडी', 'भिंडी'], 'mushroom': ['मशरूम', 'मशरूम'],
  'dal': ['डाळ', 'दाल'], 'lentils': ['डाळ', 'दाल'], 'chickpeas': ['हरभरे', 'चना'], 'peanuts': ['शेंगदाणे', 'मूंगफली'], 'cashews': ['काजू', 'काजू'], 'almonds': ['बदाम', 'बादाम'],
  'raisins': ['बेदाणे', 'किशमिश'], 'sesame': ['तीळ', 'तिल'], 'fenugreek': ['मेथी', 'मेथी'], 'asafoetida': ['हिंग', 'हींग'], 'hing': ['हिंग', 'हींग'], 'saffron': ['केशर', 'केसर'],
  'mint': ['पुदिना', 'पुदीना'], 'tamarind': ['चिंच', 'इमली'], 'coconut': ['नारळ', 'नारियल'], 'cardamom': ['वेलची', 'इलायची'], 'cinnamon': ['दालचिनी', 'दालचीनी'],
  'cloves': ['लवंग', 'लौंग'], 'black pepper': ['काळी मिरी', 'काली मिर्च'], 'bay leaf': ['तमालपत्र', 'तेज पत्ता'], 'baking powder': ['बेकिंग पावडर', 'बेकिंग पाउडर'],
  'baking soda': ['बेकिंग सोडा', 'बेकिंग सोडा'], 'vanilla extract': ['व्हॅनिला इसेन्स', 'वनीला एसेंस'], 'vanilla essence': ['व्हॅनिला इसेन्स', 'वनीला एसेंस'], 'cocoa powder': ['कोको पावडर', 'कोको पाउडर'],
  'chocolate': ['चॉकलेट', 'चॉकलेट'], 'bread': ['ब्रेड', 'ब्रेड'], 'noodles': ['नूडल्स', 'नूडल्स'], 'pasta': ['पास्ता', 'पास्ता'], 'vinegar': ['व्हिनेगर', 'सिरका'], 'soy sauce': ['सोया सॉस', 'सोया सॉस'],
  'black salt': ['काळे मीठ', 'काला नमक'], 'cornflour': ['कॉर्नफ्लोअर', 'कॉर्नफ्लोर'], 'yeast': ['यीस्ट', 'यीस्ट'], 'oats': ['ओट्स', 'ओट्स'], 'sweet corn': ['स्वीट कॉर्न', 'स्वीट कॉर्न'],
};
const DICT_KEYS = Object.keys(DICT).sort((a, b) => b.length - a.length);

/** Marathi / Hindi suggestion for an English ingredient name (longest known word wins). */
export function suggestNames(name: string): { mr: string; hi: string } | null {
  const t = name.toLowerCase();
  for (const k of DICT_KEYS) {
    const re = new RegExp('(^|[^a-z])' + k.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&') + 's?($|[^a-z])');
    if (re.test(t)) return { mr: DICT[k][0], hi: DICT[k][1] };
  }
  return null;
}

/** Rescale every ingredient by factor f (quantities, and numbers like "(240g)" inside names, in all languages). */
export const scaleItems = (items: Ing[], f: number): Ing[] =>
  items.map((x) => {
    const s = scaled(x, f);
    const out: Ing = { q: s.q, u: s.u, n: nameIn({ ...x, mr: undefined, hi: undefined }, 'en', f) };
    if (x.mr) out.mr = scaleParen(x.mr, f);
    if (x.hi) out.hi = scaleParen(x.hi, f);
    return out;
  });
