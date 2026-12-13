import type { Ing } from './lib/ingredients';

export type Recipe = {
  id: string;
  added: number;
  title: string;
  link: string;
  category: string;
  cuisine: string;
  style: string;
  main: string;
  diet: string[];
  tags: string[];
  time: number;
  servings: number;
  difficulty: '' | 'Easy' | 'Medium' | 'Hard';
  /** Structured ingredients. `ingredients` is a plain-text copy kept for search and old backups. */
  items: Ing[];
  ingredients: string;
  equipment: string;
  steps: string;
  notes: string;
  transcript: string;
  from: string;
  fav: boolean;
  rating: number;
  cooked: number;
};
export type ShopItem = { t: string; d: boolean; from?: string };
