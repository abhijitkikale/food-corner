import type { Recipe } from '../types';

/** Words people type for the same thing, so "aloo" finds potato recipes and the reverse. */
const SAME: string[][] = [
  ['potato', 'potatoes', 'aloo', 'batata'],
  ['tomato', 'tomatoes', 'tamatar'],
  ['onion', 'onions', 'pyaz', 'kanda'],
  ['chicken', 'murgh'],
  ['paneer', 'cottage cheese'],
  ['egg', 'eggs', 'anda'],
  ['rice', 'chawal', 'bhat'],
  ['cauliflower', 'gobi', 'phoolgobi'],
  ['spinach', 'palak'],
  ['mushroom', 'mushrooms'],
  ['cabbage', 'patta gobi'],
  ['okra', 'bhindi', 'ladyfinger'],
  ['brinjal', 'eggplant', 'baingan', 'vangi'],
  ['lentil', 'lentils', 'dal', 'daal'],
  ['chickpea', 'chickpeas', 'chana', 'chole'],
  ['peas', 'matar'],
  ['corn', 'sweetcorn', 'makka'],
  ['fish', 'machhi'],
  ['mutton', 'lamb', 'gosht'],
  ['prawn', 'prawns', 'shrimp'],
  ['curd', 'yogurt', 'yoghurt', 'dahi'],
  ['capsicum', 'bell pepper', 'shimla mirch'],
  ['coconut', 'nariyal'],
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clean = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 40);

/** The words that count as one ingredient (itself plus its other names). */
export function variants(term: string): string[] {
  const t = clean(term);
  if (!t) return [];
  const group = SAME.find((g) => g.includes(t));
  return group ? group : [t];
}

/** Text in a recipe that names what goes into it. Notes and the original email subject are left out on purpose. */
function haystack(r: Recipe): string {
  const names = r.items.map((i) => `${i.n} ${i.mr || ''} ${i.hi || ''}`).join(' ');
  return [r.title, r.main, r.tags.join(' '), names, r.ingredients].join(' ').toLowerCase();
}

/** How many of the chosen ingredients this recipe uses, and which ones. */
export function matchIngredients(r: Recipe, terms: string[]): { count: number; hits: string[] } {
  const hay = haystack(r);
  const hits = terms.filter((t) => variants(t).some((v) => new RegExp(`(^|[^a-z])${esc(v)}(s|es)?([^a-z]|$)`).test(hay)));
  return { count: hits.length, hits };
}

export const MAX_PANTRY = 3;
