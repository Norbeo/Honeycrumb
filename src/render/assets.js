// Chargement des illustrations. Tout a un dessin de secours (emoji / formes) tant que l'image n'existe pas.
const images = {};
let urls = {};

export async function loadAssets(onProgress = () => {}) {
  try {
    const res = await fetch(new URL('assets/manifest.json', document.baseURI), { cache: 'no-cache' });
    const { images: map } = await res.json();
    urls = map || {};
  } catch { urls = {}; }
  const total = Object.keys(urls).length; let done = 0;
  await Promise.all(Object.entries(urls).map(([id, file]) => new Promise((resolve) => {
    const img = new Image(); img.decoding = 'async';
    const end = () => { onProgress(++done / total); resolve(); };
    img.onload = () => { images[id] = img; end(); }; img.onerror = end;
    img.src = new URL(`assets/${file}`, document.baseURI).href;
  })));
}
export const img = (id) => images[id] || null;
export const hasImg = (id) => !!images[id];

/** HTML d'une icône : image si disponible, sinon emoji de secours. */
export function iconHTML(id, fallback, cls = '') {
  if (images[id]) return `<img class="ico ${cls}" src="${images[id].src}" alt="" draggable="false">`;
  return `<span class="ico emo ${cls}" aria-hidden="true">${fallback}</span>`;
}
