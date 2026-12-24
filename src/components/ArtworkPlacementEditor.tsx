"use client";

import { useRef, useState } from "react";

type Placement = { x: number; y: number; scaleX: number; scaleY: number; rotation: number };
type Props = {
  artworkUrl: string;
  productUrl: string;
  printArea: { left: number; top: number; width: number; height: number };
  onPlacementChange?: (placement: Placement) => void;
};

/**
 * Pointer/touch artwork placement surface.
 * Coordinates are normalized to the product image; the print area is the
 * bounding frame. Rendering must consume the returned transform.
 */
export default function ArtworkPlacementEditor({ artworkUrl, productUrl, printArea, onPlacementChange }: Props) {
  const surface = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<Placement>({ x: .5, y: .5, scaleX: .82, scaleY: .82, rotation: 0 });
  const [gesture, setGesture] = useState<{ mode: "move" | "resize" | "rotate"; pointerId: number; startX: number; startY: number; initial: Placement } | null>(null);

  function update(next: Placement) {
    setPlacement(next);
    onPlacementChange?.(next);
  }

  function begin(event: React.PointerEvent, mode: "move" | "resize" | "rotate") {
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    setGesture({ mode, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, initial: placement });
  }

  function move(event: React.PointerEvent) {
    if (!gesture || gesture.pointerId !== event.pointerId || !surface.current) return;
    const bounds = surface.current.getBoundingClientRect();
    const dx = (event.clientX - gesture.startX) / bounds.width;
    const dy = (event.clientY - gesture.startY) / bounds.height;
    const initial = gesture.initial;
    if (gesture.mode === "move") {
      update({ ...initial, x: Math.max(0, Math.min(1, initial.x + dx / (printArea.width / bounds.width))), y: Math.max(0, Math.min(1, initial.y + dy / (printArea.height / bounds.height))) });
    } else if (gesture.mode === "resize") {
      const factor = Math.max(.08, Math.min(3, 1 + (dx - dy) * 1.4));
      update({ ...initial, scaleX: Math.max(.08, Math.min(3, initial.scaleX * factor)), scaleY: Math.max(.08, Math.min(3, initial.scaleY * factor)) });
    } else {
      update({ ...initial, rotation: initial.rotation + (dx - dy) * 180 });
    }
  }

  function end(event: React.PointerEvent) {
    if (gesture?.pointerId === event.pointerId) setGesture(null);
  }

  return (
    <section className="moxy-placement" aria-label="Artwork placement editor">
      <div className="moxy-placement-toolbar">
        <strong>Design placement</strong>
        <button type="button" onClick={() => update({ x: .5, y: .5, scaleX: .82, scaleY: .82, rotation: 0 })}>Reset</button>
        <button type="button" onClick={() => update({ ...placement, rotation: placement.rotation - 90 })}>−90°</button>
        <button type="button" onClick={() => update({ ...placement, rotation: placement.rotation + 90 })}>+90°</button>
      </div>
      <div className="moxy-placement-stage" ref={surface}>
        <img className="moxy-placement-product" src={productUrl} alt="Selected product template" draggable={false} />
        <div className="moxy-print-boundary" style={{ left: printArea.left, top: printArea.top, width: printArea.width, height: printArea.height }}>
          <img
            className="moxy-placement-artwork"
            src={artworkUrl}
            alt="Uploaded artwork"
            draggable={false}
            onPointerDown={(event) => begin(event, "move")}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            style={{ left: `${placement.x * 100}%`, top: `${placement.y * 100}%`, transform: `translate(-50%, -50%) rotate(${placement.rotation}deg) scale(${placement.scaleX}, ${placement.scaleY})` }}
          />
          <button className="moxy-placement-handle moxy-rotate-handle" type="button" aria-label="Rotate artwork" onPointerDown={(event) => begin(event, "rotate")} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>↻</button>
          <button className="moxy-placement-handle moxy-resize-handle" type="button" aria-label="Resize artwork" onPointerDown={(event) => begin(event, "resize")} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>↘</button>
        </div>
      </div>
      <p className="moxy-placement-hint">Drag to move · corner handle to resize · top handle to rotate. Touch gestures are supported.</p>
    </section>
  );
}
