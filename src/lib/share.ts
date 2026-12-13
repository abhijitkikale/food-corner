import { Platform } from 'react-native';
import { Ing, Lang, ingText, scaled, nameIn } from './ingredients';
import { Recipe } from '../types';
import { SITE } from './site';
import { isHttpUrl } from './youtube';

export type ShareOpts = {
  servings: number;
  byName: boolean;      // show "<name>'s Food Corner" on the page
  link: boolean;        // include the YouTube / source link
  equipment: boolean;
  method: boolean;
  notes: boolean;
  languages: boolean;   // include Marathi / Hindi ingredient names
};

/** What a shared page contains. Kept small: it lives inside the link itself, nothing is uploaded anywhere. */
export type SharedRecipe = {
  v: 1; t: string; by?: string; s?: number; c?: string; cu?: string; st?: string; tm?: number; df?: string;
  d?: string[]; i: Ing[]; e?: string; m?: string; n?: string; l?: string;
};

export function buildShared(r: Recipe, o: ShareOpts, name: string): SharedRecipe {
  const f = r.servings && o.servings ? o.servings / r.servings : 1;
  const i: Ing[] = r.items.map((x) => {
    const s = scaled(x, f);
    const out: Ing = { q: s.q, u: s.u, n: nameIn({ ...x, mr: undefined, hi: undefined }, 'en', f) };
    if (o.languages) {
      if (x.mr) out.mr = nameIn({ ...x, hi: undefined, n: x.mr }, 'en', f);
      if (x.hi) out.hi = nameIn({ ...x, mr: undefined, n: x.hi }, 'en', f);
    }
    return out;
  });
  const p: SharedRecipe = { v: 1, t: r.title, i };
  if (o.byName && name) p.by = name;
  if (o.servings) p.s = o.servings;
  if (r.category) p.c = r.category;
  if (r.cuisine) p.cu = r.cuisine;
  if (r.style) p.st = r.style;
  if (r.time) p.tm = r.time;
  if (r.difficulty) p.df = r.difficulty;
  if (r.diet.length) p.d = r.diet;
  if (o.equipment && r.equipment) p.e = r.equipment;
  if (o.method && r.steps) p.m = r.steps;
  if (o.notes && r.notes) p.n = r.notes;
  if (o.link && r.link && isHttpUrl(r.link)) p.l = r.link;
  return p;
}

const b64 = (s: string) => {
  const bin = unescape(encodeURIComponent(s));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

export const encodeShared = (p: SharedRecipe) => b64(JSON.stringify(p));
export function decodeShared(s: string): unknown | null {
  try { return JSON.parse(unb64(s)); } catch { return null; }
}

/** The data is in the #fragment, which browsers never send to any server. */
export const shareUrl = (p: SharedRecipe) => `${SITE}/s#d=${encodeShared(p)}`;

export function shareText(r: Recipe, o: ShareOpts, name: string, lang: Lang = 'en'): string {
  const f = r.servings && o.servings ? o.servings / r.servings : 1;
  const parts = [`${r.title}${o.byName && name ? `  —  ${name}’s Food Corner` : ''}`];
  if (o.link && r.link && isHttpUrl(r.link)) parts.push(r.link);
  if (o.servings) parts.push(`Serves ${o.servings}`);
  if (r.items.length) parts.push('Ingredients:\n' + r.items.map((i) => '• ' + ingText(i, f, lang)).join('\n'));
  if (o.equipment && r.equipment) parts.push('Equipment:\n' + r.equipment);
  if (o.method && r.steps) parts.push('Method:\n' + r.steps);
  if (o.notes && r.notes) parts.push('Notes:\n' + r.notes);
  return parts.join('\n\n');
}

export const isWeb = Platform.OS === 'web';
