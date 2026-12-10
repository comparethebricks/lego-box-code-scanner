# LEGO box code scanner

Scan the large square code on the bottom of LEGO Collectible Minifigures boxes
with your camera and see which figure is inside, with the CompareTheBricks
Developer API. It names every box as you scan it, with the figure's picture,
keeps a tally for each series (how many you have, any doubles, who's still to
find) and can save the list as `boxes.txt`.

From the CompareTheBricks blog post
[Which Minifigure Is in the Box? Sort a Case of LEGO Minifigures by Code](https://comparethebricks.com/blog/lego-minifigure-box-codes-api/),
which explains what's inside the square code and how the lookups work.

## Run it

You need Node.js 20.19 or newer and a free CompareTheBricks API key (your
CompareTheBricks account, under Developer API).

1. Copy `.env.example` to `.env.local` and put your key in it, in place of
   `ctb_live_your_key_here`. `.env.local` stays out of git, so your key is
   never committed.
2. `npm install`
3. `npm run dev`, then open http://localhost:5173 and allow the camera.

To use your phone's camera, run `npm run dev:phone` instead and open the
`https://` Network address it prints on your phone, on the same Wi-Fi. The
certificate is made on the spot, so the phone warns about it once. If the
page doesn't open on the phone at all, your computer's firewall is blocking
it: allow Node.js through the firewall, or mark your home Wi-Fi as a private
or trusted network.

## How it works

- `src/Scanner.jsx` reads the middle of each camera frame with zxing-wasm
  (ZXing compiled to WebAssembly) and passes on each new box code. A box counts
  once while it stays in view, so move it away before showing the next.
- `src/decoder.js` takes the first 7 digits of what the square code reads,
  like `6603326 146S3 13896418 011398`: those say which figure is inside.
- `src/api.js` asks the API about the first box of each series, then fetches
  that series once (every figure with all its codes) and names the rest of the
  pile from it, so a whole case costs two requests. Each figure's picture is
  one more, the first time that figure turns up.
- `vite.config.js` passes the app's lookups (`/ctb/...`) on to
  `https://api.comparethebricks.com/v1` with your key added, so the key never
  reaches the browser. That only works while the dev server runs: to put the
  app online, do the same from a small server or serverless function of your own.

## Gotchas

- **The key goes in `.env.local`, not `.env.example`.** `.env.example` is only
  the template, and Vite never reads it. If you typed your key into it, the dev
  server says so: rename or copy it to `.env.local`.
- **The phone can't open the page at all.** Your computer's firewall is
  blocking it. Windows treats a Wi-Fi marked as a public network as untrusted
  and turns away other devices, and security software with its own firewall
  does the same. Mark your home Wi-Fi as private or trusted, or allow Node.js
  (or port 5173) for your local network. A VPN on the computer can block the
  phone too.
- **The phone warns about the certificate.** That's expected: the dev server
  makes its own. On Android tap Advanced, then Proceed; on an iPhone tap Show
  details, then visit this website.
- **"The camera was blocked."** The browser refused the camera, often after an
  earlier Don't Allow. On an iPhone, tap the aA button, then Website Settings,
  and set Camera to Allow; also check Settings, Apps, Safari (or Chrome),
  Camera. Then tap Try again.
- **Nothing scans.** Fill the white square with the large square code on the
  bottom of the box, in good light, and hold it still for a moment. The long
  barcode and the small square code are ignored, as they're the same on every
  box. The very first Series 25 boxes and Marvel Studios Series 2 only have the
  small code, so they can't be read.
- **A double only counts once.** A box counts once while it stays in view, so
  move it away for a few seconds before showing the next, even if it's the
  same figure.
- **"Not found, maybe a newer production run."** LEGO prints new codes for each
  production run, and that one isn't in our data yet.
- **"The API said: 401".** The key is wrong or has been revoked: check
  `.env.local`, then restart `npm run dev`.
  A 429 means too many requests; the app waits and tries again, and a free key
  allows 250 a day.
- **Vite won't start.** It needs Node.js 20.19 or newer (`node --version`). If
  port 5173 is taken, Vite uses the next free one, so open the address it prints.

## Licence

MIT, see `LICENSE`. The data comes from the CompareTheBricks Developer API,
under its own terms.
