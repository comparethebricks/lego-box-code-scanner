// Reads the large square code (a Data Matrix) on the bottom of a box from a
// camera frame. zxing-wasm is ZXing compiled to WebAssembly; its .wasm file is
// bundled with the app, so it works with no other downloads.
import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";

prepareZXingModule({
  overrides: {
    locateFile: (path, prefix) => (path.endsWith(".wasm") ? wasmUrl : prefix + path),
  },
});

// A box code reads like "6603326 146S3 13896418 011398": the first 7 digits say
// which figure is inside, the next part is the production code.
export function boxCode(text) {
  return text.match(/^\s*(\d{7})/)?.[1] ?? null;
}

// Every box code in the picture (usually one). Other codes, like the long
// barcode or a small square code, are left out.
export async function readBoxCodes(imageData) {
  const results = await readBarcodes(imageData, { formats: ["DataMatrix"], tryHarder: true, maxNumberOfSymbols: 4 });
  return results
    .filter((r) => r.isValid)
    .map((r) => ({ text: r.text.trim(), code: boxCode(r.text) }))
    .filter((r) => r.code);
}
