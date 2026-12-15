"use client";

import Image, { type StaticImageData } from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent } from "react";

import "./gallery.css";

type Shot = {
  src: StaticImageData;
  alt: string;
  caption: string;
  narrow?: boolean;
};

type Labels = Record<
  "title" | "previous" | "next" | "open" | "close" | "original" | "fit",
  string
>;

type Props = { shots: Shot[]; labels: Labels };

// Adjacent slides are one image width plus the gap apart. In the desktop
// stack their left edges coincide.
function slideDistance(track: HTMLDivElement) {
  const [first, second] = track.children;
  return second.getBoundingClientRect().left - first.getBoundingClientRect().left;
}

export default function ScreenshotGallery({ shots, labels }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const stride = useRef<number | null>(null);
  const pending = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(0);
  const [opened, setOpened] = useState<number | null>(null);
  const [pointerReturn, setPointerReturn] = useState(false);

  function focusShot(index: number) {
    const button = track.current!.children[index].querySelector("button")!;
    button.focus({ preventScroll: true });
  }

  function sync() {
    const el = track.current!;
    const step = slideDistance(el);
    // Rotation can deliver a scroll event before the resize notification.
    if (!step || !stride.current || Math.abs(step - stride.current) >= 1) return;
    // A second tap should start at the requested slide, even mid-animation.
    if (pending.current !== null && Math.abs(el.scrollLeft - pending.current * step) > 1) return;
    pending.current = null;
    const nearest = Math.round(el.scrollLeft / step);
    const index = Math.max(0, Math.min(nearest, shots.length - 1));
    setActive(index);
    // A swipe can leave keyboard focus on an out-of-view screenshot.
    if (Math.abs(el.scrollLeft - index * step) <= 1 && el.contains(document.activeElement)) {
      focusShot(index);
    }
  }

  function interrupt() {
    pending.current = null;
  }

  const resize = useEffectEvent(() => {
    const el = track.current!;
    const step = slideDistance(el);
    // Preserve any native swipe made before hydration.
    if (stride.current === null) {
      stride.current = step;
      sync();
      return;
    }
    if (Math.abs(step - stride.current) < 1) return;
    stride.current = step;
    interrupt();
    if (!step) dialog.current?.close();
    else el.scrollTo({ left: step * active, behavior: "instant" });
  });

  useLayoutEffect(() => {
    if (!CSS.supports("width", "1cqw") || !CSS.supports("selector(:has(*))")) return;
    if (!dialog.current?.showModal) return;
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(track.current!);
    setReady(true);
    return () => observer.disconnect();
  }, []);

  function move(delta: number) {
    const el = track.current!;
    const index = (pending.current ?? active) + delta;
    if (index < 0 || index >= shots.length) return;
    pending.current = index;
    setActive(index);
    if (el.contains(document.activeElement)) focusShot(index);
    el.scrollTo({ left: slideDistance(el) * index });
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!stride.current || opened !== null) return;
    // Tab can move between thumbnails while a swipe is settling.
    if (event.key === "Tab") setPointerReturn(false);
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    setPointerReturn(false);
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  }

  return (
    <section
      id="screenshots"
      className="gallery"
      data-ready={ready || undefined}
      aria-label={labels.title}
      onKeyDown={onKeyDown}
    >
      <div
        className="gallery-track"
        ref={track}
        data-pointer-return={pointerReturn || undefined}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setPointerReturn(false);
        }}
        onScroll={sync}
        onPointerDown={interrupt}
        onWheel={interrupt}
      >
        {shots.map(({ src, alt, caption, narrow }, index) => (
          <figure className="shot" key={src.src}>
            <div className="gallery-stage">
              <Image
                src={src}
                alt={alt}
                className={narrow ? "shot-narrow" : "shot-wide"}
                sizes={narrow ? "(max-width: 52rem) 100vw, 420px" : "(max-width: 52rem) 100vw, 760px"}
              />
              <button
                type="button"
                className="gallery-open"
                aria-label={labels.open}
                aria-describedby={`screenshot-caption-${index}`}
                aria-haspopup="dialog"
                tabIndex={index === active ? 0 : -1}
                onClick={(event) => {
                  if (index !== active) move(index - active);
                  event.currentTarget.focus({ preventScroll: true });
                  setOpened(index);
                  dialog.current!.showModal();
                }}
              />
            </div>
            <figcaption id={`screenshot-caption-${index}`}>{caption}</figcaption>
          </figure>
        ))}
      </div>
      <div className="gallery-nav">
        {/* Keep focus on the arrow at either end. The image may be offscreen in landscape. */}
        <button type="button" aria-label={labels.previous} aria-disabled={active === 0} onClick={() => move(-1)}>
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div className="gallery-dots" aria-hidden="true">
          {shots.map(({ src }, index) => (
            <span key={src.src} className={index === active ? "gallery-current" : undefined} />
          ))}
        </div>
        <span className="gallery-status" role="status">
          {active + 1} / {shots.length} · {shots[active].caption}
        </span>
        <button type="button" aria-label={labels.next} aria-disabled={active === shots.length - 1} onClick={() => move(1)}>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
      <dialog ref={dialog} className="gallery-dialog" aria-label={labels.title} onClose={() => setOpened(null)}>
        {opened !== null && (
          <Viewer
            shot={shots[opened]}
            labels={labels}
            position={`${opened + 1} / ${shots.length}`}
            onClose={(event) => {
              // WebKit marks the returned focus as visible even after a tap.
              setPointerReturn(event.detail > 0);
              dialog.current!.close();
            }}
          />
        )}
      </dialog>
    </section>
  );
}

function Viewer({ shot, labels, position, onClose }: {
  shot: Shot;
  labels: Labels;
  position: string;
  onClose: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const pane = useRef<HTMLDivElement>(null);
  const point = useRef({ x: 0.5, y: 0.5 });
  const [original, setOriginal] = useState(false);

  useLayoutEffect(() => {
    const el = pane.current!;
    el.scrollLeft = original ? el.scrollWidth * point.current.x - el.clientWidth / 2 : 0;
    el.scrollTop = original ? el.scrollHeight * point.current.y - el.clientHeight / 2 : 0;
  }, [original]);

  function toggle(event?: MouseEvent<HTMLButtonElement>) {
    if (event && event.detail > 0) {
      const rect = event.currentTarget.getBoundingClientRect();
      point.current = {
        x: (event.clientX - rect.left) / rect.width,
        y: (event.clientY - rect.top) / rect.height,
      };
    } else {
      point.current = { x: 0.5, y: 0.5 };
    }
    setOriginal(!original);
  }

  const action = original ? labels.fit : labels.original;
  return (
    <>
      <div className="gallery-toolbar">
        <span>{position}</span>
        <button type="button" className="gallery-toggle" onClick={() => toggle()}>{action}</button>
        <button type="button" className="gallery-close" aria-label={labels.close} onClick={onClose} autoFocus>
          <X size={22} aria-hidden="true" />
        </button>
      </div>
      <div ref={pane} className="gallery-pane" data-original={original}>
        <button
          type="button"
          className="gallery-zoom"
          aria-label={action}
          aria-describedby="gallery-image"
          onClick={toggle}
        >
          <Image
            id="gallery-image"
            src={shot.src}
            alt={shot.alt}
            unoptimized
            loading="eager"
            // Reserve the scroll area even if zoom is tapped before the PNG arrives.
            style={original ? { width: shot.src.width, height: shot.src.height } : undefined}
          />
        </button>
      </div>
    </>
  );
}
