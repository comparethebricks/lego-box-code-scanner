// Names a box with the CompareTheBricks Developer API, through the dev server
// (/ctb), which adds your key. The first box of a series costs two requests:
// the box, then its series with every figure's codes. Every other box from that
// series is named from memory, with no request at all. Each figure's picture is
// one more request, the first time that figure turns up.
const CURRENCY = import.meta.env.VITE_CTB_CURRENCY || "GBP";

let requests = 0;
const known = new Map(); // every code of each series fetched: code -> { series, item }

async function get(path) {
  for (let attempt = 1; ; attempt++) {
    requests++;
    const res = await fetch(`/ctb${path}?currency=${CURRENCY}`);
    if (res.status === 429 && attempt < 5) {
      await new Promise((r) => setTimeout(r, 1000 * attempt)); // too many at once: wait, then try again
      continue;
    }
    if (res.status === 404) return null;
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${res.status} ${body.detail ?? res.statusText}`);
    return body.data;
  }
}

// { series, item } for a box code, or null when we don't know the code yet.
export async function lookUp(code) {
  if (!known.has(code)) {
    const box = await get(`/cmf/box-codes/${code}`);
    if (!box) return null;
    const series = await get(`/cmf/series/${box.series.id}`);
    for (const item of series.items) {
      for (const c of item.boxCodes) known.set(c, { series, item });
    }
  }
  return known.get(code) ?? null;
}

// A figure's picture, from its minifigure page: one request per figure, remembered.
const pictures = new Map(); // minifigure code -> { url, thumbnailUrl } (or null)
export async function figurePicture(code) {
  if (!pictures.has(code)) {
    const figure = await get(`/minifigures/${code}`);
    pictures.set(code, figure?.image ?? null);
  }
  return pictures.get(code);
}

export const requestsUsed = () => requests;
