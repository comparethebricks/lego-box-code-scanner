import { useState } from "react";
import Scanner from "./Scanner.jsx";
import { figurePicture, lookUp, requestsUsed } from "./api.js";

export default function App() {
  const [boxes, setBoxes] = useState([]); // newest first: { id, text, code, hit, picture }
  const [error, setError] = useState(null);

  async function handleScan(box) {
    try {
      const hit = await lookUp(box.code);
      // The picture is a nice extra: a box is still listed if it can't be fetched.
      const picture = hit ? await figurePicture(hit.item.minifigureCode).catch(() => null) : null;
      setBoxes((list) => [{ ...box, hit, picture, id: list.length + 1 }, ...list]);
      setError(null);
    } catch (e) {
      setError(`The API said: ${e.message}`);
    }
  }

  // Each series: how many of its figures you have, any doubles, and who's still to find.
  const tally = new Map();
  for (const b of boxes) {
    if (!b.hit) continue;
    const t = tally.get(b.hit.series.id) ?? { series: b.hit.series, counts: new Map() };
    t.counts.set(b.hit.item.position, (t.counts.get(b.hit.item.position) ?? 0) + 1);
    tally.set(b.hit.series.id, t);
  }

  // The boxes as scanned, oldest first, for the boxes.txt script in the blog post.
  function saveList() {
    const file = new Blob([[...boxes].reverse().map((b) => b.text).join("\n") + "\n"], { type: "text/plain" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "boxes.txt";
    link.click();
  }

  return (
    <main>
      <h1>LEGO box code scanner</h1>
      <p className="hint">Hold the large square code on the bottom of a box up to the camera, one box at a time.</p>
      <Scanner
        onScan={handleScan}
        latest={
          boxes[0] && {
            text: boxes[0].hit ? `${boxes[0].hit.item.name} (${boxes[0].hit.series.name})` : `${boxes[0].code} not found yet`,
            picture: boxes[0].picture?.url,
          }
        }
      />
      {error && <p className="error">{error}</p>}

      {[...tally.values()].map(({ series, counts }) => {
        const have = series.items.filter((i) => counts.has(i.position));
        const doubles = series.items.filter((i) => counts.get(i.position) > 1);
        const missing = series.items.filter((i) => !counts.has(i.position));
        return (
          <section className="series" key={series.id}>
            <h2>
              <a href={series.url} target="_blank" rel="noreferrer">{series.name}</a>: {have.length} of {series.items.length}
            </h2>
            {doubles.length > 0 && (
              <p>Doubles: {doubles.map((i) => `${i.name} x${counts.get(i.position)}`).join(", ")}</p>
            )}
            <p>{missing.length ? `Still to find: ${missing.map((i) => i.name).join(", ")}` : "The full set!"}</p>
          </section>
        );
      })}

      {boxes.length > 0 && (
        <>
          <ol className="boxes" reversed>
            {boxes.map((b) => (
              <li key={b.id}>
                {b.picture ? <img className="thumb" src={b.picture.thumbnailUrl ?? b.picture.url} alt="" /> : <span className="thumb" />}
                <code>{b.code}</code>{" "}
                {b.hit ? (
                  <a href={b.hit.item.minifigureUrl} target="_blank" rel="noreferrer">
                    {b.hit.item.name}
                  </a>
                ) : (
                  "not found, maybe a newer production run"
                )}
                {b.hit && <span className="muted"> ({b.hit.series.name})</span>}
              </li>
            ))}
          </ol>
          <p className="footer">
            {boxes.length} {boxes.length === 1 ? "box" : "boxes"}, {requestsUsed()} API requests{" "}
            <button type="button" onClick={saveList}>Save boxes.txt</button>
          </p>
        </>
      )}
    </main>
  );
}
