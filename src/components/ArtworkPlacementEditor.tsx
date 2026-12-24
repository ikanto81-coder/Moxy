"use client";

import { useEffect, useRef, useState } from "react";

type Placement = { x: number; y: number; scaleX: number; scaleY: number; rotation: number };
type Handle = "move" | "rotate" | "corner" | "east" | "west" | "north" | "south";
type Props = {
  artworkUrl: string;
  productUrl: string;
  /** Pixel coordinates relative to the full product image, not CSS units. */
  printArea: { left: number; top: number; width: number; height: number };
  placement?: Placement;
  onPlacementChange?: (placement: Placement) => void;
};

const initialPlacement: Placement = { x: .5, y: .5, scaleX: .82, scaleY: .82, rotation: 0 };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export default function ArtworkPlacementEditor({ artworkUrl, productUrl, printArea, placement: externalPlacement, onPlacementChange }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<Placement>(externalPlacement ?? initialPlacement);
  useEffect(() => {
    if (externalPlacement) setPlacement(externalPlacement);
  }, [externalPlacement?.x, externalPlacement?.y, externalPlacement?.scaleX, externalPlacement?.scaleY, externalPlacement?.rotation]);
  const [productSize, setProductSize] = useState({ width: 1, height: 1 });
  const [gesture, setGesture] = useState<{
    mode: Handle; pointerId: number; startX: number; startY: number; initial: Placement;
  } | null>(null);

  function update(next: Placement) {
    setPlacement(next);
    onPlacementChange?.(next);
  }

  function begin(event: React.PointerEvent<HTMLElement>, mode: Handle) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    setGesture({ mode, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, initial: placement });
  }

  function move(event: React.PointerEvent<HTMLElement>) {
    if (!gesture || gesture.pointerId !== event.pointerId || !stage.current) return;
    const bounds = stage.current.getBoundingClientRect();
    const dx = (event.clientX - gesture.startX) / Math.max(1, bounds.width);
    const dy = (event.clientY - gesture.startY) / Math.max(1, bounds.height);
    const p = gesture.initial;
    const areaWidth = (printArea.width / Math.max(1, productSize.width)) * bounds.width;
    const areaHeight = (printArea.height / Math.max(1, productSize.height)) * bounds.height;

    if (gesture.mode === "move") {
      update({ ...p, x: clamp(p.x + dx / areaWidth, 0, 1), y: clamp(p.y + dy / areaHeight, 0, 1) });
      return;
    }
    if (gesture.mode === "rotate") {
      update({ ...p, rotation: p.rotation + (dx - dy) * 180 });
      return;
    }

    const deltaX = dx / Math.max(.01, areaWidth);
    const deltaY = dy / Math.max(.01, areaHeight);
    let scaleX = p.scaleX;
    let scaleY = p.scaleY;
    if (gesture.mode === "corner") {
      const factor = clamp(1 + (deltaX + deltaY) * .7, .08, 3);
      scaleX = p.scaleX * factor;
      scaleY = p.scaleY * factor;
    } else {
      if (gesture.mode === "east") scaleX = p.scaleX * clamp(1 + deltaX, .08, 3);
      if (gesture.mode === "west") scaleX = p.scaleX * clamp(1 - deltaX, .08, 3);
      if (gesture.mode === "south") scaleY = p.scaleY * clamp(1 + deltaY, .08, 3);
      if (gesture.mode === "north") scaleY = p.scaleY * clamp(1 - deltaY, .08, 3);
    }
    update({ ...p, scaleX: clamp(scaleX, .08, 3), scaleY: clamp(scaleY, .08, 3) });
  }

  function end(event: React.PointerEvent<HTMLElement>) {
    if (gesture?.pointerId === event.pointerId) setGesture(null);
  }

  const pointerProps = (mode: Handle) => ({
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => begin(event, mode),
    onPointerMove: move,
    onPointerUp: end,
    onPointerCancel: end,
  });

  function reset() { update(initialPlacement); }

  const radians = placement.rotation * Math.PI / 180;
  const halfWidth = (Math.abs(Math.cos(radians)) * placement.scaleX + Math.abs(Math.sin(radians)) * placement.scaleY) / 2;
  const halfHeight = (Math.abs(Math.sin(radians)) * placement.scaleX + Math.abs(Math.cos(radians)) * placement.scaleY) / 2;
  const exceedsPrintArea = placement.x - halfWidth < 0 || placement.x + halfWidth > 1 ||
    placement.y - halfHeight < 0 || placement.y + halfHeight > 1;

  return (
    <section className="moxy-placement" aria-label="Artwork placement editor">
      <div className="moxy-placement-toolbar">
        <strong>Design placement</strong>
        <div className="moxy-placement-actions">
          <button type="button" onClick={reset}>Reset</button>
          <button type="button" onClick={() => update({ ...placement, rotation: placement.rotation - 90 })}>−90°</button>
          <button type="button" onClick={() => update({ ...placement, rotation: placement.rotation + 90 })}>+90°</button>
        </div>
      </div>
      <div className="moxy-placement-stage" ref={stage} style={{ aspectRatio: `${productSize.width} / ${productSize.height}` }}>
        <img className="moxy-placement-product" src={productUrl} alt="Selected product template" draggable={false} onLoad={(event) => setProductSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })} />
        <div className="moxy-print-boundary" style={{
          left: `${printArea.left / productSize.width * 100}%`, top: `${printArea.top / productSize.height * 100}%`,
          width: `${printArea.width / productSize.width * 100}%`, height: `${printArea.height / productSize.height * 100}%`,
        }}>
          <div
            className="moxy-artwork-transform"
            {...pointerProps("move")}
            style={{
              left: `${placement.x * 100}%`, top: `${placement.y * 100}%`,
              transform: `translate(-50%, -50%) rotate(${placement.rotation}deg) scale(${placement.scaleX}, ${placement.scaleY})`,
            }}
          >
            <img className="moxy-placement-artwork" src={artworkUrl} alt="Uploaded artwork" draggable={false} />
            <button className="moxy-placement-handle moxy-rotate-handle" type="button" aria-label="Rotate artwork" {...pointerProps("rotate")}>↻</button>
            <button className="moxy-placement-handle moxy-corner-handle" type="button" aria-label="Resize artwork proportionally" {...pointerProps("corner")}>↘</button>
            <button className="moxy-placement-edge moxy-edge-east" type="button" aria-label="Stretch width" {...pointerProps("east")} />
            <button className="moxy-placement-edge moxy-edge-west" type="button" aria-label="Stretch width from left" {...pointerProps("west")} />
            <button className="moxy-placement-edge moxy-edge-north" type="button" aria-label="Stretch height" {...pointerProps("north")} />
            <button className="moxy-placement-edge moxy-edge-south" type="button" aria-label="Stretch height from bottom" {...pointerProps("south")} />
          </div>
        </div>
      </div>
      {exceedsPrintArea && <p className="moxy-placement-warning" role="alert">Your design extends beyond the print area. Move or resize it to keep the full design inside the boundary.</p>}
      <p className="moxy-placement-hint">Drag to move · corner to resize proportionally · side handles to stretch · top handle to rotate.</p>
    </section>
  );
}
