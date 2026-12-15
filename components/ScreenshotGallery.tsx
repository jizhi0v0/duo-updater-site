"use client";

import Image, { type StaticImageData } from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, MouseEvent } from "react";
import { flushSync } from "react-dom";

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

// Reserve the same contained rectangle even before the browser has decoded
// the image. An unloaded img with both dimensions auto can be 0 × 0.
function aspect({ width, height }: StaticImageData) {
  return { "--shot-ratio": width / height } as CSSProperties;
}

function previewProps({ src, alt, narrow }: Shot) {
  return {
    src,
    alt,
    placeholder: "blur" as const,
    // Keep the same preview on rotation instead of fetching a desktop image
    // for a short landscape viewport.
    sizes: `(pointer: coarse) and (max-height: 36rem) 100vmin, (max-width: 52rem) 100vw, ${narrow ? 420 : 760}px`,
  };
}

// Adjacent slides are one image width plus the gap apart. In the desktop
// stack their left edges coincide.
function slideDistance(track: HTMLDivElement) {
  const [first, second] = track.children;
  return second.getBoundingClientRect().left - first.getBoundingClientRect().left;
}

// Input can arrive before scroll, and rotation can deliver a scroll event
// before resize. Only use the live offset when the layout still matches.
function visibleSlide(track: HTMLDivElement, measured: number | null) {
  const step = slideDistance(track);
  if (!step || !measured || Math.abs(step - measured) >= 1) return;
  const nearest = Math.round(track.scrollLeft / step);
  return { step, index: Math.max(0, Math.min(nearest, track.children.length - 1)) };
}

export default function ScreenshotGallery({ shots, labels }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const stride = useRef<number | null>(null);
  const pending = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(0);
  const [opened, setOpened] = useState(false);
  const [pointerFocus, setPointerFocus] = useState(false);

  function focusShot(index: number) {
    const button = track.current!.children[index].querySelector("button")!;
    button.focus({ preventScroll: true });
  }

  function focusDesktopShot() {
    const figure = track.current!.children[active] as HTMLElement;
    figure.focus({ preventScroll: true });
  }

  function sync() {
    if (dialog.current?.open) return;
    const el = track.current!;
    const slide = visibleSlide(el, stride.current);
    if (!slide) return;
    const { step, index } = slide;
    // A second tap should start at the requested slide, even mid-animation.
    if (pending.current !== null && Math.abs(el.scrollLeft - pending.current * step) > 1) return;
    pending.current = null;
    setActive(index);
    // A swipe can leave keyboard focus on an out-of-view screenshot.
    if (Math.abs(el.scrollLeft - index * step) <= 1 && el.contains(document.activeElement)) {
      focusShot(index);
    }
  }

  function interrupt() {
    pending.current = null;
  }

  function selectedIndex() {
    return pending.current ?? visibleSlide(track.current!, stride.current)?.index ?? active;
  }

  function select(index: number) {
    const el = track.current!;
    interrupt();
    setActive(index);
    el.scrollTo({ left: slideDistance(el) * index, behavior: "instant" });
  }

  function close(index: number, pointer = false) {
    if (active !== index) select(index);
    dialog.current!.close();
    setOpened(false);
    if (slideDistance(track.current!)) focusShot(index);
    // WebKit marks the returned focus as visible even after a tap.
    setPointerFocus(pointer);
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
    if (step) {
      el.scrollTo({ left: step * active, behavior: "instant" });
      return;
    }
    // The desktop stack hides both the open dialog and its trigger.
    const restore = opened || el.parentElement!.contains(document.activeElement);
    if (opened) close(active);
    else setPointerFocus(false);
    if (restore) focusDesktopShot();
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
    const index = selectedIndex() + delta;
    if (index < 0 || index >= shots.length) return;
    const left = slideDistance(el) * index;
    // Reversing an unfinished move can land here without a scroll event.
    pending.current = Math.abs(el.scrollLeft - left) > 1 ? index : null;
    setActive(index);
    if (el.contains(document.activeElement)) focusShot(index);
    el.scrollTo({ left });
  }

  function onKeyDown(event: ReactKeyboardEvent) {
    if (event.key === "Tab") {
      setPointerFocus(false);
      // Native tab navigation would scroll the previous tab stop into view.
      if (!opened && stride.current) {
        const index = selectedIndex();
        if (index !== active) flushSync(() => setActive(index));
      }
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    setPointerFocus(false);
    if (!stride.current || opened) return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  }

  return (
    <section
      id="screenshots"
      className="gallery"
      data-ready={ready || undefined}
      data-pointer={pointerFocus || undefined}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setPointerFocus(false);
        // Chrome can blur a hidden mobile control before ResizeObserver runs.
        if (!event.relatedTarget && stride.current && !slideDistance(track.current!)) focusDesktopShot();
      }}
      aria-label={labels.title}
      onKeyDown={onKeyDown}
    >
      <div
        className="gallery-track"
        ref={track}
        onScroll={sync}
        onPointerDown={interrupt}
        onWheel={interrupt}
      >
        {shots.map((shot, index) => (
          <figure className="shot" key={shot.src.src} tabIndex={-1}>
            <div className="gallery-stage" style={aspect(shot.src)}>
              <Image
                {...previewProps(shot)}
                className={shot.narrow ? "shot-narrow" : "shot-wide"}
                loading={index === 0 ? "eager" : "lazy"}
              />
              <button
                type="button"
                className="gallery-open"
                aria-label={labels.open}
                aria-describedby={`screenshot-caption-${index}`}
                aria-haspopup="dialog"
                tabIndex={index === active ? 0 : -1}
                onClick={(event) => {
                  const pointer = event.detail > 0;
                  const next = pointer ? index : selectedIndex();
                  focusShot(next);
                  select(next);
                  setOpened(true);
                  dialog.current!.showModal();
                  setPointerFocus(pointer);
                }}
              />
            </div>
            <figcaption id={`screenshot-caption-${index}`}>{shot.caption}</figcaption>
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
      <dialog ref={dialog} className="gallery-dialog" aria-label={labels.title}>
        {opened && (
          <Viewer
            shots={shots}
            labels={labels}
            index={active}
            onSelect={select}
            onClose={close}
          />
        )}
      </dialog>
    </section>
  );
}

function Viewer({ shots, labels, index, onSelect, onClose }: Props & {
  index: number;
  onSelect: (index: number) => void;
  onClose: (index: number, pointer?: boolean) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const width = useRef(0);
  const point = useRef({ x: 0.5, y: 0.5 });
  const [original, setOriginal] = useState(false);

  function focusZoom(next: number) {
    strip.current!.children[next].querySelector("button")!.focus({ preventScroll: true });
  }

  function select(next: number) {
    if (next === index) return;
    const el = strip.current!;
    const focused = el.contains(document.activeElement);
    // At a slide boundary, commit the new zoom target before moving focus
    // or accepting a tap in the same frame as the scroll event.
    flushSync(() => onSelect(next));
    if (focused) focusZoom(next);
  }

  function visibleIndex() {
    return original ? index : visibleSlide(strip.current!, width.current)?.index ?? index;
  }

  const resize = useEffectEvent(() => {
    const el = strip.current!;
    const step = slideDistance(el);
    if (!step || Math.abs(step - width.current) < 1) return;
    width.current = step;
    el.scrollLeft = step * index;
  });

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Tab") {
      select(visibleIndex());
      return;
    }
    if (original || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const target = visibleIndex() + (event.key === "ArrowLeft" ? -1 : 1);
    const next = Math.max(0, Math.min(target, shots.length - 1));
    const el = strip.current!;
    el.scrollTo({ left: slideDistance(el) * next, behavior: "instant" });
    select(next);
    if (event.target === event.currentTarget) focusZoom(next);
  });

  const onCancel = useEffectEvent((event: Event) => {
    event.preventDefault();
    onClose(visibleIndex());
  });

  useLayoutEffect(() => {
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(strip.current!);
    // A tap on a toolbar button can leave WebKit focus on the dialog itself.
    const dialog = strip.current!.closest("dialog")!;
    dialog.addEventListener("keydown", onKeyDown);
    dialog.addEventListener("cancel", onCancel);
    return () => {
      observer.disconnect();
      dialog.removeEventListener("keydown", onKeyDown);
      dialog.removeEventListener("cancel", onCancel);
    };
  }, []);

  useLayoutEffect(() => {
    if (!original) return;
    const el = strip.current!;
    const pane = el.children[index];
    el.scrollLeft = slideDistance(el) * index;
    pane.scrollLeft = pane.scrollWidth * point.current.x - pane.clientWidth / 2;
    pane.scrollTop = pane.scrollHeight * point.current.y - pane.clientHeight / 2;
  }, [original, index]);

  function toggle(next: number, event?: MouseEvent<HTMLButtonElement>) {
    select(next);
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
        <span role="status">{index + 1} / {shots.length}</span>
        {/* Explicit tab stops keep these controls reachable in WebKit. */}
        <button type="button" tabIndex={0} className="gallery-toggle" onClick={() => toggle(visibleIndex())}>{action}</button>
        <button
          type="button"
          tabIndex={0}
          className="gallery-close"
          aria-label={labels.close}
          onClick={(event) => onClose(visibleIndex(), event.detail > 0)}
          autoFocus
        >
          <X size={22} aria-hidden="true" />
        </button>
      </div>
      <div ref={strip} className="gallery-strip" data-original={original} onScroll={() => select(visibleIndex())}>
        {shots.map((shot, i) => {
          const zoomed = original && i === index;
          return (
            <div
              key={shot.src.src}
              className="gallery-pane"
              data-original={zoomed}
              aria-hidden={i !== index}
              style={aspect(shot.src)}
            >
              <button
                type="button"
                className="gallery-zoom"
                tabIndex={i === index ? 0 : -1}
                aria-label={action}
                aria-describedby={`gallery-image-${i}`}
                onClick={(event) => toggle(event.detail > 0 ? i : visibleIndex(), event)}
              >
                <Image
                  {...previewProps(shot)}
                  id={`gallery-image-${i}`}
                  loading={i === index ? "eager" : "lazy"}
                  // Keep the preview beneath the detail layer while it decodes.
                  style={zoomed ? { width: shot.src.width, height: shot.src.height } : undefined}
                />
                {zoomed && (
                  <Image
                    className="gallery-hd"
                    src={shot.src}
                    alt=""
                    quality={85}
                    loading="eager"
                    onLoad={(event) => { event.currentTarget.style.opacity = "1"; }}
                  />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
