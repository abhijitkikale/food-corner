import { Ing, nameIn, scaled } from './ingredients';
import { isHttpUrl } from './youtube';
import { Recipe } from '../types';

export type PdfOpts = { servings: number; byName: boolean; photo: boolean; link: boolean; equipment: boolean; method: boolean; notes: boolean; languages: boolean };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);

/** Builds a printable one-page recipe card and opens the phone's print dialog ("Save as PDF" / Share). Runs only on this device. */
export function printRecipe(r: Recipe, o: PdfOpts, name: string, photo: string): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof window.print !== 'function') return false;
  const f = r.servings && o.servings ? o.servings / r.servings : 1;
  const showLang = o.languages && r.items.some((i) => i.mr || i.hi);
  const row = (i: Ing) => {
    const s = scaled(i, f);
    return `<tr><td class="q">${esc(s.q)}</td><td class="u">${esc(s.u)}</td><td>${esc(nameIn({ ...i, mr: undefined, hi: undefined }, 'en', f))}</td>${
      showLang ? `<td>${esc(i.mr ? nameIn({ ...i, n: i.mr, hi: undefined }, 'en', f) : '')}</td><td>${esc(i.hi ? nameIn({ ...i, n: i.hi, mr: undefined }, 'en', f) : '')}</td>` : ''}</tr>`;
  };
  const meta = [r.category, r.cuisine, r.style, r.time ? `${r.time} min` : '', r.difficulty, ...r.diet].filter(Boolean);
  const link = o.link && r.link && isHttpUrl(r.link) ? r.link : '';
  const photoOk = o.photo && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo);
  const by = o.byName && name ? `${esc(name)}’s Food Corner` : 'Food Corner';

  const html = `
  <div class="fc-head">
    ${photoOk ? `<img class="fc-photo" src="${photo}" alt="" />` : ''}
    <div><div class="fc-by">${by.toUpperCase()}</div><h1>${esc(r.title)}</h1>
    <div class="fc-meta">${meta.map((m) => `<span>${esc(m)}</span>`).join('')}</div></div>
  </div>
  ${r.items.length ? `<h2>Ingredients${o.servings ? ` <small>for ${o.servings} ${o.servings === 1 ? 'person' : 'people'}</small>` : ''}</h2>
  <table>${showLang ? '<tr><th>Qty</th><th>Unit</th><th>Ingredient</th><th>मराठी</th><th>हिन्दी</th></tr>' : ''}${r.items.map(row).join('')}</table>` : ''}
  ${o.equipment && r.equipment ? `<h2>Equipment</h2><ul>${lines(r.equipment).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  ${o.method && r.steps ? `<h2>Method</h2><div class="steps">${lines(r.steps).map((x) => `<p>${esc(x)}</p>`).join('')}</div>` : ''}
  ${o.notes && r.notes ? `<h2>Notes</h2><div class="steps">${lines(r.notes).map((x) => `<p>${esc(x)}</p>`).join('')}</div>` : ''}
  ${link ? `<p class="fc-link">Video: ${esc(link)}</p>` : ''}
  <p class="fc-foot">Made with Food Corner</p>`;

  document.getElementById('fc-print')?.remove();
  document.getElementById('fc-print-css')?.remove();
  const css = document.createElement('style');
  css.id = 'fc-print-css';
  css.textContent = `
  #fc-print { display: none; }
  @media print {
    @page { size: A4; margin: 14mm; }
    html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
    #root { display: none !important; }
    #fc-print { display: block; color: #2B2140; font: 14px/1.5 -apple-system, "Segoe UI", Roboto, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    #fc-print .fc-head { display: flex; gap: 14px; align-items: center; background: #FFD6E5; border-radius: 16px; padding: 18px; }
    #fc-print .fc-photo { width: 76px; height: 76px; border-radius: 50%; object-fit: cover; border: 3px solid #C2255C; }
    #fc-print .fc-by { font-size: 11px; font-weight: 700; letter-spacing: .08em; }
    #fc-print h1 { font: 700 28px/1.2 Georgia, serif; margin: 2px 0 6px; }
    #fc-print .fc-meta span { display: inline-block; background: #fff; border-radius: 99px; padding: 2px 10px; margin: 0 6px 4px 0; font-size: 12px; }
    #fc-print h2 { font: 700 17px Georgia, serif; margin: 20px 0 6px; border-left: 5px solid #C2255C; padding-left: 8px; }
    #fc-print h2 small { font: 400 13px sans-serif; color: #5E5578; }
    #fc-print table { width: 100%; border-collapse: collapse; background: #CDF3E1; border-radius: 12px; }
    #fc-print th { text-align: left; font-size: 12px; padding: 6px 10px; }
    #fc-print td { padding: 6px 10px; border-top: 1px solid rgba(43,33,64,.12); }
    #fc-print td.q { width: 12%; font-weight: 700; } #fc-print td.u { width: 14%; }
    #fc-print ul { background: #FFF1B8; border-radius: 12px; margin: 0; padding: 10px 10px 10px 30px; }
    #fc-print .steps { background: #E3D8FF; border-radius: 12px; padding: 4px 14px; } #fc-print .steps p { margin: 8px 0; }
    #fc-print .fc-link { word-break: break-all; font-size: 12px; margin-top: 16px; }
    #fc-print .fc-foot { text-align: center; color: #5E5578; font-size: 11px; margin-top: 24px; }
    #fc-print tr, #fc-print li { break-inside: avoid; }
  }`;
  const box = document.createElement('div');
  box.id = 'fc-print';
  box.innerHTML = html; // every dynamic value above is escaped; the photo is validated as a data: image
  document.head.appendChild(css);
  document.body.appendChild(box);

  const oldTitle = document.title;
  document.title = r.title; // becomes the PDF file name
  const done = () => { document.title = oldTitle; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => window.print(), 50);
  return true;
}
