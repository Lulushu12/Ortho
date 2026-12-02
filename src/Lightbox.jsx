import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useBackGuard } from "@shared/useHistoryNav.js";

const MAX_SCALE = 6;
const DOUBLE_TAP_MS = 300;
const TAP_SLOP = 8;

// An article image that opens full screen on tap, with pinch, drag,
// double-tap and mouse-wheel zoom. Back (Android or browser), Escape and the
// close button all close it.
// Raster images (Gray's plates and the like: black line work on white) sit on
// a light card instead of being inverted, which would ruin coloured vessels.
// A credit, when there is one, is drawn by the app over the corner; the image
// file itself is never edited.
export function ZoomImg({ url, alt, credit = null, raster = false }) {
  const [open, setOpen] = useState(false);
  return (
    <span className={"md-fig" + (raster ? " md-fig-light" : "")}>
      <img
        className="md-img md-zoomable"
        src={url}
        alt={alt}
        loading="lazy"
        role="button"
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      />
      {credit && <span className="md-credit">{credit}</span>}
      {open &&
        createPortal(
          <Lightbox src={url} alt={alt} credit={credit} raster={raster} onClose={() => setOpen(false)} />,
          document.body
        )}
    </span>
  );
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function Lightbox({ src, alt, credit, raster, onClose }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useBackGuard(true, () => closeRef.current());

  const stageRef = useRef(null);
  const imgRef = useRef(null);
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const lastTap = useRef({ t: 0, x: 0, y: 0 });

  // Point relative to the stage centre, which is the transform origin.
  const local = (clientX, clientY) => {
    const r = stageRef.current.getBoundingClientRect();
    return { x: clientX - r.left - r.width / 2, y: clientY - r.top - r.height / 2 };
  };

  // Keep the zoomed image covering the screen instead of drifting off it.
  const bounded = ({ s, x, y }) => {
    if (s <= 1) return { s: 1, x: 0, y: 0 };
    const img = imgRef.current;
    const stage = stageRef.current;
    // object-fit: contain, so the visible picture is smaller than the element.
    const fit = Math.min(img.offsetWidth / (img.naturalWidth || 1), img.offsetHeight / (img.naturalHeight || 1));
    const w = (img.naturalWidth || img.offsetWidth) * fit * s;
    const h = (img.naturalHeight || img.offsetHeight) * fit * s;
    const mx = Math.max(0, (w - stage.clientWidth) / 2);
    const my = Math.max(0, (h - stage.clientHeight) / 2);
    return { s, x: clamp(x, -mx, mx), y: clamp(y, -my, my) };
  };

  // Zoom to scale s2 keeping the point p (stage coords) fixed on screen.
  const zoomAt = (from, s2, p) => {
    s2 = clamp(s2, 1, MAX_SCALE);
    const k = s2 / from.s;
    return bounded({ s: s2, x: p.x - (p.x - from.x) * k, y: p.y - (p.y - from.y) * k });
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    const stage = stageRef.current;
    const onWheel = (e) => {
      e.preventDefault();
      const p = local(e.clientX, e.clientY);
      setView((v) => zoomAt(v, v.s * Math.exp(-e.deltaY * 0.0025), p));
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      stage.removeEventListener("wheel", onWheel);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const startGesture = () => {
    const pts = [...pointers.current.values()];
    const v = viewRef.current;
    if (pts.length >= 2) {
      const [a, b] = pts;
      gesture.current = {
        type: "pinch",
        d0: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        v0: v,
      };
    } else if (pts.length === 1) {
      gesture.current = { type: "pan", p0: pts[0], v0: v, moved: false };
    } else {
      gesture.current = null;
    }
  };

  const onPointerDown = (e) => {
    if (e.target.closest(".lightbox-close")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, local(e.clientX, e.clientY));
    startGesture();
  };

  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, local(e.clientX, e.clientY));
    const g = gesture.current;
    if (!g) return;
    const pts = [...pointers.current.values()];
    if (g.type === "pinch" && pts.length >= 2) {
      const [a, b] = pts;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const s2 = clamp(g.v0.s * (d / g.d0), 1, MAX_SCALE);
      const k = s2 / g.v0.s;
      // Scale about the starting midpoint, then follow the fingers' drift.
      setView(
        bounded({
          s: s2,
          x: g.m0.x - (g.m0.x - g.v0.x) * k + (m.x - g.m0.x),
          y: g.m0.y - (g.m0.y - g.v0.y) * k + (m.y - g.m0.y),
        })
      );
    } else if (g.type === "pan") {
      const p = pts[0];
      const dx = p.x - g.p0.x;
      const dy = p.y - g.p0.y;
      if (Math.hypot(dx, dy) > TAP_SLOP) g.moved = true;
      if (g.v0.s > 1) setView(bounded({ s: g.v0.s, x: g.v0.x + dx, y: g.v0.y + dy }));
    }
  };

  const onPointerUp = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = pointers.current.get(e.pointerId);
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    const wasTap = g && g.type === "pan" && !g.moved && pointers.current.size === 0;
    startGesture();
    if (!wasTap) {
      lastTap.current.t = 0;
      return;
    }
    const now = e.timeStamp;
    const prev = lastTap.current;
    if (now - prev.t < DOUBLE_TAP_MS && Math.hypot(p.x - prev.x, p.y - prev.y) < 40) {
      lastTap.current.t = 0;
      setView((v) => (v.s > 1 ? { s: 1, x: 0, y: 0 } : zoomAt(v, 2.5, p)));
    } else {
      lastTap.current = { t: now, x: p.x, y: p.y };
    }
  };

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={alt || "Image"}>
      <div
        className="lightbox-stage"
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          draggable={false}
          className={raster ? "lightbox-raster" : undefined}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }}
        />
      </div>
      <button className="lightbox-close" type="button" aria-label="Close" onClick={() => closeRef.current()}>
        ✕
      </button>
      <div className="lightbox-hint">
        {credit && <div>{credit}</div>}
        {view.s === 1 && <div>Pinch or double-tap to zoom</div>}
      </div>
    </div>
  );
}
