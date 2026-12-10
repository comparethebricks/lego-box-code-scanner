import { useEffect, useRef, useState } from "react";
import { readBoxCodes } from "./decoder.js";

// How long a box code is ignored after it's read, so a box held in front of the
// camera counts once rather than on every frame. Move a box away before the next.
const SAME_BOX_MS = 3000;

// The camera, and a loop that reads the middle of each frame for a box code and
// hands each new box to onScan. The camera starts on a tap, as iPhones only
// reliably ask for it after one.
export default function Scanner({ onScan, latest }) {
  const videoRef = useRef(null);
  const boxRef = useRef(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;
  const [error, setError] = useState(null);
  const [on, setOn] = useState(false); // the camera's been asked for
  const [frame, setFrame] = useState(null); // the camera picture's size, for the target
  const [shown, setShown] = useState(null); // the camera box's size on screen

  // The camera box is at most half the screen tall (styles.css), so the picture is
  // cropped to fit; track its size to keep the target over what's read.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const watch = new ResizeObserver(() => setShown({ w: el.clientWidth, h: el.clientHeight }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!on) return undefined;
    let stopped = false;
    let timer = 0;
    let stream = null;
    let last = { code: "", at: 0 };
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    async function tick() {
      const video = videoRef.current;
      if (video && video.readyState >= 2 && video.videoWidth > 0) {
        // The middle of the picture at full size: the squares in a box code are small.
        const side = Math.round(Math.min(video.videoWidth, video.videoHeight) * 0.8);
        const size = Math.min(side, 1000);
        canvas.width = canvas.height = size;
        ctx.drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, size, size);
        let boxes = [];
        try {
          boxes = await readBoxCodes(ctx.getImageData(0, 0, size, size));
        } catch {
          // A frame that can't be read is just skipped.
        }
        for (const box of boxes) {
          const now = Date.now();
          const same = box.code === last.code && now - last.at < SAME_BOX_MS;
          last = { code: box.code, at: now };
          if (!same) await onScanRef.current(box);
        }
      }
      if (!stopped) timer = setTimeout(tick, 150);
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } } })
      .then(async (s) => {
        if (stopped) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        videoRef.current.srcObject = s;
        await videoRef.current.play();
        setFrame({ w: videoRef.current.videoWidth, h: videoRef.current.videoHeight });
        tick();
      })
      .catch((e) => {
        setOn(false);
        setError(
          e.name === "NotAllowedError"
            ? "The camera was blocked. Allow it for this page in your browser (on an iPhone, the aA button > Website Settings > Camera), then try again."
            : `No camera: ${e.message}`,
        );
      });

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [on]);

  return (
    <div className="camera" ref={boxRef}>
      <video ref={videoRef} playsInline muted />
      {on && frame && shown && (
        // The square the scanner reads: 80% of the picture's shorter side, in the middle,
        // scaled the way the cropped picture is.
        <div className="target" aria-hidden="true" style={targetStyle(frame, shown)} />
      )}
      {on && latest && (
        <div className="latest">
          {latest.picture && <img src={latest.picture} alt="" />}
          <span>{latest.text}</span>
        </div>
      )}
      {!on && (
        <div className="start">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setOn(true);
            }}
          >
            {error ? "Try again" : "Start camera"}
          </button>
          {error && <p className="error">{error}</p>}
        </div>
      )}
    </div>
  );
}

// The read square on screen. The picture fills the box and is cropped to fit, so it's
// scaled by the larger of the two ratios, and never drawn bigger than the box.
function targetStyle(frame, shown) {
  const scale = Math.max(shown.w / frame.w, shown.h / frame.h);
  const side = Math.min(0.8 * Math.min(frame.w, frame.h) * scale, 0.96 * Math.min(shown.w, shown.h));
  return { width: side, height: side };
}
