import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Recipe, ShopItem } from './types';
import { isHttpUrl, validApi } from './lib/youtube';
import { Ing, itemsToText, parseLines } from './lib/ingredients';

const K_REC = 'foodcorner.recipes.v1';
const K_SHOP = 'foodcorner.shop.v1';
const K_API = 'foodcorner.api.v1';
const K_PROFILE = 'foodcorner.profile.v1';
export type Profile = { name: string; photo: string };
const okPhoto = (v: unknown) => typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 1_500_000;

const str = (v: unknown, max = 5000) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown, max = 100000) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(max, v)) : 0);
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 30).map((x) => x.slice(0, 60)) : []);

const cleanItems = (v: unknown): Ing[] =>
  (Array.isArray(v) ? v : []).slice(0, 120).filter((i) => i && typeof i === 'object').map((i: any) => {
    const o: Ing = { q: str(i.q, 20), u: str(i.u, 24), n: str(i.n, 200) };
    const mr = str(i.mr, 200), hi = str(i.hi, 200);
    if (mr) o.mr = mr;
    if (hi) o.hi = hi;
    return o;
  }).filter((i) => i.n || i.q);

/** Defensive parse: anything that comes from storage or a pasted backup is untrusted. */
export function sanitizeRecipe(x: any): Recipe | null {
  if (!x || typeof x !== 'object') return null;
  const link = str(x.link, 2000);
  const diff = x.difficulty === 'Easy' || x.difficulty === 'Medium' || x.difficulty === 'Hard' ? x.difficulty : '';
  let items = cleanItems(x.items);
  if (!items.length && typeof x.ingredients === 'string') items = parseLines(str(x.ingredients, 20000)); // older recipes / backups
  return {
    id: str(x.id, 40) || newId(),
    added: num(x.added, 8.64e15) || Date.now(),
    title: str(x.title, 200) || 'Untitled',
    link: link && isHttpUrl(link) ? link : '',
    category: str(x.category, 60), cuisine: str(x.cuisine, 60), style: str(x.style, 60), main: str(x.main, 60),
    diet: strs(x.diet), tags: strs(x.tags),
    time: num(x.time, 10000), servings: num(x.servings, 1000), difficulty: diff,
    items, ingredients: itemsToText(items), equipment: str(x.equipment, 5000), steps: str(x.steps, 50000),
    notes: str(x.notes, 10000), transcript: str(x.transcript, 200000), from: str(x.from, 100),
    fav: x.fav === true, rating: Math.min(5, Math.round(num(x.rating, 5))), cooked: num(x.cooked, 100000),
  };
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const blankRecipe = (): Recipe => ({ ...sanitizeRecipe({ id: newId() })!, title: '' });

type Store = {
  ready: boolean;
  recipes: Recipe[];
  shop: ShopItem[];
  api: string;
  profile: Profile;
  setProfile: (p: Partial<Profile>) => void;
  lastDeleted: Recipe | null;
  save: (r: Recipe) => void;
  patch: (id: string, p: Partial<Recipe>) => void;
  remove: (id: string) => void;
  undoDelete: () => void;
  dismissUndo: () => void;
  addShop: (items: string[], from?: string) => void;
  toggleShop: (i: number) => void;
  removeShop: (i: number) => void;
  clearAll: () => void;
  restoreShop: (items: ShopItem[]) => void;
  clearDone: () => void;
  setApi: (u: string) => boolean;
  exportJson: () => string;
  importJson: (text: string) => number;
};

const Ctx = createContext<Store>(null as unknown as Store);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [shop, setShop] = useState<ShopItem[]>([]);
  const [api, setApiState] = useState('');
  const [profile, setProfileState] = useState<Profile>({ name: '', photo: '' });
  const [lastDeleted, setLastDeleted] = useState<Recipe | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [r, s, a, pr] = await Promise.all([AsyncStorage.getItem(K_REC), AsyncStorage.getItem(K_SHOP), AsyncStorage.getItem(K_API), AsyncStorage.getItem(K_PROFILE)]);
        if (pr) { const p = JSON.parse(pr); setProfileState({ name: typeof p?.name === 'string' ? p.name.slice(0, 40) : '', photo: okPhoto(p?.photo) ? p.photo : '' }); }
        const rr = r ? JSON.parse(r) : [];
        setRecipes((Array.isArray(rr) ? rr : []).map(sanitizeRecipe).filter(Boolean) as Recipe[]);
        const ss = s ? JSON.parse(s) : [];
        setShop((Array.isArray(ss) ? ss : []).filter((x: any) => x && typeof x.t === 'string').slice(0, 500).map((x: any) => ({ t: x.t.slice(0, 200), d: x.d === true, from: typeof x.from === 'string' ? x.from.slice(0, 200) : undefined })));
        if (a && validApi(a)) setApiState(a);
      } catch {
        /* corrupted storage: start empty rather than crash */
      }
      setReady(true);
    })();
  }, []);

  const persistR = (v: Recipe[]) => { setRecipes(v); AsyncStorage.setItem(K_REC, JSON.stringify(v)).catch(() => {}); };
  const persistS = (v: ShopItem[]) => { setShop(v); AsyncStorage.setItem(K_SHOP, JSON.stringify(v)).catch(() => {}); };

  const save = useCallback((r: Recipe) => {
    setRecipes((cur) => {
      const clean = sanitizeRecipe(r)!;
      const next = cur.some((x) => x.id === clean.id) ? cur.map((x) => (x.id === clean.id ? clean : x)) : [clean, ...cur];
      AsyncStorage.setItem(K_REC, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);
  const patch = useCallback((id: string, p: Partial<Recipe>) => {
    setRecipes((cur) => {
      const next = cur.map((x) => (x.id === id ? { ...x, ...p } : x));
      AsyncStorage.setItem(K_REC, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const dismissUndo = useCallback(() => { if (undoTimer.current) clearTimeout(undoTimer.current); setLastDeleted(null); }, []);
  const remove = useCallback((id: string) => {
    setRecipes((cur) => {
      const gone = cur.find((x) => x.id === id) || null;
      const next = cur.filter((x) => x.id !== id);
      AsyncStorage.setItem(K_REC, JSON.stringify(next)).catch(() => {});
      if (gone) {
        setLastDeleted(gone);
        if (undoTimer.current) clearTimeout(undoTimer.current);
        undoTimer.current = setTimeout(() => setLastDeleted(null), 7000);
      }
      return next;
    });
  }, []);
  const undoDelete = useCallback(() => {
    if (!lastDeleted) return;
    persistR([lastDeleted, ...recipes]);
    dismissUndo();
  }, [lastDeleted, recipes, dismissUndo]);

  const addShop = useCallback((items: string[], from?: string) => {
    setShop((cur) => {
      const have = new Set(cur.map((s) => s.t.toLowerCase()));
      const add = items.map((t) => t.trim().slice(0, 200)).filter((t) => t && !have.has(t.toLowerCase())).map((t) => ({ t, d: false, from }));
      const next = [...cur, ...add].slice(0, 500);
      AsyncStorage.setItem(K_SHOP, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);
  const toggleShop = (i: number) => persistS(shop.map((s, k) => (k === i ? { ...s, d: !s.d } : s)));
  const removeShop = (i: number) => persistS(shop.filter((_, k) => k !== i));
  const clearAll = () => persistS([]);
  const restoreShop = (items: ShopItem[]) => persistS(items);
  const clearDone = () => persistS(shop.filter((s) => !s.d));

  const setApi = (u: string) => {
    const v = u.trim();
    if (v && !validApi(v)) return false;
    setApiState(v);
    if (v) AsyncStorage.setItem(K_API, v).catch(() => {}); else AsyncStorage.removeItem(K_API).catch(() => {});
    return true;
  };

  const setProfile = (p: Partial<Profile>) => {
    const next = { ...profile, ...p, name: (p.name ?? profile.name).slice(0, 40), photo: p.photo === undefined ? profile.photo : okPhoto(p.photo) || p.photo === '' ? p.photo : profile.photo };
    setProfileState(next);
    AsyncStorage.setItem(K_PROFILE, JSON.stringify(next)).catch(() => {});
  };

  const exportJson = () => JSON.stringify({ app: 'food-corner', v: 1, recipes, shop }, null, 1);
  const importJson = (text: string) => {
    const d = JSON.parse(text);
    const inc: any[] = Array.isArray(d) ? d : Array.isArray(d?.recipes) ? d.recipes : [];
    const ids = new Set(recipes.map((r) => r.id));
    const add = inc.slice(0, 5000).map(sanitizeRecipe).filter((r): r is Recipe => !!r && !ids.has(r.id));
    if (add.length) persistR([...add, ...recipes]);
    return add.length;
  };

  const value = useMemo(
    () => ({ ready, recipes, shop, api, profile, setProfile, lastDeleted, save, patch, remove, undoDelete, dismissUndo, addShop, toggleShop, removeShop, clearDone, clearAll, restoreShop, setApi, exportJson, importJson }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, recipes, shop, api, profile, lastDeleted],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
