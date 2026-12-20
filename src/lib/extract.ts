/** Turn a transcript / video description into an ingredient list. Runs fully on the device. */
const UNITS = 'cups?|tbsp|tbs|tablespoons?|tsp|teaspoons?|grams?|gms?|g|kgs?|kilograms?|ml|millilit(?:er|re)s?|l|lit(?:er|re)s?|oz|ounces?|lbs?|pounds?|cloves?|pinch(?:es)?|handfuls?|sticks?|slices?|cans?|bunch(?:es)?|sprigs?|inch(?:es)?|pieces?|packets?|dashes|drops?';
const NUM = 'one and a half|\\d+ and a half|half a|a half|\\d+(?:[.,]\\d+)?(?:\\s?\\d?\\/\\d+)?|a|an|one|two|three|four|five|six|seven|eight|ten|half|quarter|couple of|few';
const STOP = /\b(and|then|to|in|into|with|or|for|until|that|which|the|we|you|you'll|it|so|now|just|once|when|while|but|as|on|at|over|from|if|i|is|are|will|can|about|more|each|of the|cut|chopped|sliced|diced|minced|grated|mix|stir|add|put|cook|heat|pour|bake|fry|boil|keep|let|take|make|knead|melted|softened|boiled|roasted|crushed|beaten|whisked|heated|warm)\b/i;
const FOODS = 'onions?|tomato(?:es)?|potato(?:es)?|eggs?|carrots?|capsicum|bell peppers?|chill(?:i|y|ies|is)|green chill(?:i|ies)|garlic|ginger|lemons?|limes?|bananas?|apples?|mangoes|mango|chicken|mutton|fish|prawns?|shrimp|paneer|tofu|cheese|butter|ghee|milk|cream|curd|yogh?urt|flour|maida|atta|sugar|jaggery|salt|pepper|turmeric|cumin|coriander|garam masala|chilli powder|red chilli powder|paprika|oregano|basil|parsley|cilantro|mint|curry leaves|bay leaves?|cinnamon|cardamom|cloves|mustard seeds?|oil|olive oil|vinegar|soy sauce|ketchup|mayonnaise|honey|vanilla|cocoa|chocolate|baking powder|baking soda|yeast|cornflour|cornstarch|rice|basmati rice|dal|lentils?|chickpeas|rajma|beans|peas|corn|spinach|cabbage|cauliflower|broccoli|mushrooms?|cucumber|beetroot|pumpkin|coconut|coconut milk|almonds?|cashews?|walnuts?|peanuts?|raisins|oats|bread|noodles|pasta|spaghetti|tortilla|water|stock|broth|tamarind|kasuri methi|fenugreek|asafoetida|hing|saffron|sesame|semolina|suji|rava|besan|gram flour|sprouts|pav|buns?|mozzarella|parmesan|tahini|lemon juice|coconut oil|vegetable oil|brown sugar|powdered sugar|icing sugar|condensed milk|whipping cream';

const COUNT_NOUN = new RegExp('\\b(\\d+|one|two|three|four|five|six|eight|ten|half|a)\\s+(?:(?:medium|large|small|big|ripe|raw|fresh|boiled|whole)\\s+)*(' + FOODS + ')\\b', 'gi');
const QTY = new RegExp("\\b(" + NUM + ")\\s*(" + UNITS + ")\\b\\.?\\s+(?:of\\s+)?([a-z][a-z'’ -]{1,40})", 'gi');
const FOOD_ANY = new RegExp('\\b(' + FOODS + ')\\b', 'i');
const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

function cleanName(n: string) {
  n = n.toLowerCase();
  const m = n.search(STOP);
  if (m > 0) n = n.slice(0, m);
  return n.replace(/[-\s]+$/, '').trim().split(' ').slice(0, 4).join(' ');
}

/** Ingredients listed in a video description (usually the most accurate source). */
export function fromDescription(desc: string): string[] {
  if (!desc) return [];
  const out: string[] = [];
  let on = false;
  let blanks = 0;
  for (const raw of desc.split(/\r?\n/)) {
    const l = raw.replace(/^[\s•\-–*▪●✔✅👉🔸🔹]+/u, '').trim();
    if (!on) {
      if (/^\W*(?:the\s+)?(?:you(?:'ll)? need|ingredients?)\b/i.test(l)) {
        on = true;
        const rest = l.replace(/^\W*(?:the\s+)?(?:you(?:'ll)? need|ingredients?)\W*/i, '').trim();
        if (rest.length > 2 && rest.length < 80) out.push(rest);
      }
      continue;
    }
    if (!l) {
      if (out.length && ++blanks > 1) break;
      continue;
    }
    blanks = 0;
    if (/^\W*(method|instructions?|directions?|steps?|preparation|procedure|how to|notes?|follow|subscribe|music|links?|recipe link|timestamps?|chapters?|tools?|equipment)\b/i.test(l)) break;
    if (/https?:\/\/|^\d{1,2}:\d{2}/.test(l) || l.length > 90) break;
    out.push(l);
  }
  return out.slice(0, 40);
}

export type Candidate = { text: string; qty: boolean };

/** Ingredients mentioned while speaking. */
export function fromTranscript(text: string): Candidate[] {
  if (!text) return [];
  const t = text.replace(/\s+/g, ' ');
  const seen = new Map<string, Candidate>();
  const add = (txt: string, qty: boolean) => {
    const name = txt.toLowerCase().replace(/^[\d./,\s]+|^(?:a|an|one|two|three|four|five|six|half|quarter)\s+/g, '');
    const prev = seen.get(name);
    if (!prev || (qty && !prev.qty)) seen.set(name, { text: txt, qty });
  };
  let m: RegExpExecArray | null;
  QTY.lastIndex = 0;
  while ((m = QTY.exec(t))) {
    const name = cleanName(m[3]);
    if (!name || name.length < 3) continue;
    if (!/\d/.test(m[1]) && !FOOD_ANY.test(name)) continue;
    add(clean(`${m[1]} ${m[2]} ${name}`), true);
  }
  COUNT_NOUN.lastIndex = 0;
  while ((m = COUNT_NOUN.exec(t))) add(clean(`${m[1]} ${m[2]}`.toLowerCase()), true);
  const mention = new RegExp('\\b(' + FOODS + ')\\b', 'gi');
  while ((m = mention.exec(t))) {
    const n = m[1].toLowerCase();
    if (![...seen.keys()].some((k) => k.includes(n) || n.includes(k))) add(n, false);
  }
  return [...seen.values()].sort((a, b) => Number(b.qty) - Number(a.qty));
}

/** Sentence-ish line breaks so a transcript reads like a method. */
export function toSteps(text: string): string {
  return (text || '')
    .replace(/\s+/g, ' ')
    .replace(/([.!?])\s+(?=[A-Z])/g, '$1\n')
    .split('\n').map((s) => s.trim()).filter((s) => s.length > 3).join('\n');
}

export const lines = (s: string) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);

/** The "Method / Instructions / Steps" section of a video description, if it has one. */
export function methodFromDescription(desc: string): string {
  if (!desc) return '';
  const out: string[] = [];
  let on = false;
  let blanks = 0;
  for (const raw of desc.split(/\r?\n/)) {
    const l = raw.replace(/^[\s•\-–*▪●✔✅👉🔸🔹]+/u, '').trim();
    if (!on) {
      if (/^\W*(method|instructions?|directions?|steps?|preparation|procedure)\b/i.test(l)) {
        on = true;
        const rest = l.replace(/^\W*(method|instructions?|directions?|steps?|preparation|procedure)\W*/i, '').trim();
        if (rest.length > 3) out.push(rest);
      }
      continue;
    }
    if (!l) { if (out.length && ++blanks > 1) break; continue; }
    blanks = 0;
    if (/^\W*(notes?|follow|subscribe|music|links?|timestamps?|chapters?|ingredients?|tools?|equipment|connect|social)\b/i.test(l)) break;
    if (/https?:\/\/|^\d{1,2}:\d{2}/.test(l)) break;
    out.push(l);
  }
  return out.slice(0, 60).join('\n');
}

const WORD_NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };
const NUM_RE = '(\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|twelve)';
/** "serves 4", "for 6 people", "enough for six" in a description or transcript. 0 when nothing is stated. */
export function servingsFrom(text: string): number {
  const t = text || '';
  const tests = [
    new RegExp('\\b(?:serves?|servings?|serving size|yields?)\\s*[:\\-–]?\\s*' + NUM_RE + '\\b', 'i'),
    new RegExp('\\bfor\\s+' + NUM_RE + '(?:\\s*(?:-|–|to)\\s*' + NUM_RE + ')?\\s+(?:people|persons|servings|pax|adults|members)\\b', 'i'),
    new RegExp('\\b(?:serves?|serving|feeds?|enough for|good for)\\s+(?:about\\s+|around\\s+|up to\\s+)?' + NUM_RE + '\\s*(?:people|persons|servings|pax)?\\b', 'i'),
    new RegExp('\\b' + NUM_RE + '\\s+(?:people|persons|servings|pax)\\b', 'i'),
  ];
  for (const re of tests) {
    const m = t.match(re);
    if (m) {
      const n = WORD_NUM[m[1].toLowerCase()] ?? parseInt(m[1], 10);
      if (n >= 1 && n <= 30) return n;
    }
  }
  return 0;
}
