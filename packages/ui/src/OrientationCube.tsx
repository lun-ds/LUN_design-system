import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';

/** The six faces of the cube, and the isometric view a Home press returns to. */
export type CubeFace = 'front' | 'back' | 'top' | 'bottom' | 'left' | 'right';
type Vector = [number, number, number];

const SIZE = 100;
const SCALE = 25;
const CORNERS: readonly Vector[] = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1],
];
const SURFACES: readonly (readonly number[])[] = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [3, 2, 6, 7],
  [0, 3, 7, 4],
  [1, 2, 6, 5],
];
const FACE_OF_SURFACE: readonly CubeFace[] = ['back', 'front', 'bottom', 'top', 'left', 'right'];

function rotate(point: Vector, axis: number, radians: number): Vector {
  const first = (axis + 1) % 3;
  const second = (axis + 2) % 3;
  const next = [...point] as Vector;
  next[first] = point[first]! * Math.cos(radians) - point[second]! * Math.sin(radians);
  next[second] = point[first]! * Math.sin(radians) + point[second]! * Math.cos(radians);
  return next;
}
const orient = (point: Vector, yaw: number, pitch: number) =>
  rotate(rotate(point, 1, yaw), 0, pitch);

function inside(point: { x: number; y: number }, polygon: readonly { x: number; y: number }[]) {
  let crossings = 0;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i]!;
    const b = polygon[(i + 1) % polygon.length]!;
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    )
      crossings++;
  }
  return crossings % 2 === 1;
}

/**
 * The orientation cube of a 3D Workspace (LUN-12.51): a small cube that turns with the camera. A press on a face aligns the view to it
 * (`onAlign`), a drag orbits (`onOrbit`, the new yaw and pitch), a drag with Shift or the middle button pans (`onPan`, the movement
 * since the last event), the wheel zooms (`onZoom`). With the keyboard Enter or Space aligns to the face that looks at you, Home
 * returns to the isometric view (`onAlign('iso')`); other keys go to `onKeyDown`, where the host maps the arrows to orbit and pan and
 * plus and minus to zoom. It draws in two dimensions from the camera's rotation: no renderer, no dependency. The host places it and
 * gives every word.
 */
export function OrientationCube({
  yaw,
  pitch,
  onOrbit,
  onPan,
  onAlign,
  onZoom,
  onKeyDown,
  labels,
  className,
}: {
  /** The camera's rotation about the vertical and the horizontal axis, in radians. */
  yaw: number;
  pitch: number;
  onOrbit: (yaw: number, pitch: number) => void;
  onPan?: (dx: number, dy: number) => void;
  onAlign: (face: CubeFace | 'iso') => void;
  onZoom?: (delta: number) => void;
  /** The keys the cube does not take itself, such as the arrows. */
  onKeyDown?: (event: KeyboardEvent<HTMLCanvasElement>) => void;
  labels: {
    /** The cube's name. */
    name: string;
    /** What the view is now and which keys work, for a screen reader. */
    description: string;
    /** The tooltip: how to align and orbit. */
    hint: string;
    /** The word on each face. */
    faces: Record<CubeFace, string>;
  };
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{
    yaw: number;
    pitch: number;
    x: number;
    y: number;
    pan: boolean;
    moved: boolean;
    last: { x: number; y: number };
  } | null>(null);
  const [hover, setHover] = useState<CubeFace>();
  const corners = CORNERS.map((corner) => {
    const [x, y, z] = orient(corner, yaw, pitch);
    return { x: SIZE / 2 + x * SCALE, y: SIZE / 2 - y * SCALE, z };
  });
  const faces = SURFACES.map((surface, index) => {
    const points = surface.map((corner) => corners[corner]!);
    const depth = points.reduce((sum, point) => sum + point.z, 0) / points.length;
    return { face: FACE_OF_SURFACE[index]!, points, depth };
  })
    .filter(({ depth }) => depth > 0.0001)
    .sort((a, b) => a.depth - b.depth);

  // A canvas keeps the face it was drawn with: once the system's font has loaded, the words are drawn again in it.
  const [, drawAgain] = useState(0);
  useEffect(() => {
    let live = true;
    const family = getComputedStyle(canvas.current!).getPropertyValue('--font-family').trim();
    void document.fonts
      ?.load(`500 13px ${family}`)
      ?.then(() => live && drawAgain((count) => count + 1));
    return () => {
      live = false;
    };
  }, []);

  useLayoutEffect(() => {
    const element = canvas.current!;
    const ctx = element.getContext('2d');
    if (!ctx) return;
    const css = getComputedStyle(element);
    const token = (name: string) => css.getPropertyValue(name).trim();
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.lineWidth = 1;
    ctx.strokeStyle = token('--line-control');
    ctx.font = `500 13px ${token('--font-family')}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const { face, points, depth } of faces) {
      ctx.beginPath();
      ctx.moveTo(points[0]!.x, points[0]!.y);
      for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
      ctx.closePath();
      ctx.fillStyle =
        face === hover
          ? token('--line')
          : token(
              face === 'top'
                ? '--surface-page'
                : depth < 0.6
                  ? '--surface-selected'
                  : '--surface-block',
            );
      ctx.fill();
      ctx.stroke();
      if (depth > 0.39) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = token('--text-primary');
        ctx.fillText(
          labels.faces[face],
          points.reduce((sum, point) => sum + point.x, 0) / points.length,
          points.reduce((sum, point) => sum + point.y, 0) / points.length,
        );
        ctx.restore();
      }
    }
  });

  function faceAt(event: PointerEvent<HTMLCanvasElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const point = {
      x: ((event.clientX - bounds.left) * SIZE) / bounds.width,
      y: ((event.clientY - bounds.top) * SIZE) / bounds.height,
    };
    return [...faces].reverse().find(({ points }) => inside(point, points))?.face;
  }

  return (
    <canvas
      ref={canvas}
      className={`ui-orientation-cube${className ? ` ${className}` : ''}`}
      width={SIZE * 2}
      height={SIZE * 2}
      role="button"
      tabIndex={0}
      aria-label={labels.name}
      aria-description={labels.description}
      title={labels.hint}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'Home') {
          event.preventDefault();
          const face = event.key === 'Home' ? 'iso' : faces.at(-1)?.face;
          if (face) onAlign(face);
        } else onKeyDown?.(event);
      }}
      onWheel={(event) => onZoom?.(event.deltaY)}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button > 1) return;
        event.currentTarget.focus({ preventScroll: true });
        drag.current = {
          yaw,
          pitch,
          x: event.clientX,
          y: event.clientY,
          pan: Boolean(onPan) && (event.shiftKey || event.button === 1),
          moved: false,
          last: { x: event.clientX, y: event.clientY },
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const pending = drag.current;
        if (!pending) {
          setHover(faceAt(event));
          return;
        }
        const dx = event.clientX - pending.x;
        const dy = event.clientY - pending.y;
        if (Math.hypot(dx, dy) > 3) pending.moved = true;
        if (!pending.moved) return;
        setHover(undefined);
        if (pending.pan) {
          onPan?.(event.clientX - pending.last.x, event.clientY - pending.last.y);
          pending.last = { x: event.clientX, y: event.clientY };
        } else
          onOrbit(
            pending.yaw + dx * 0.009,
            Math.max(-Math.PI / 2, Math.min(Math.PI / 2, pending.pitch + dy * 0.009)),
          );
      }}
      onPointerUp={(event) => {
        const pending = drag.current;
        drag.current = null;
        if (pending && !pending.moved && !pending.pan) {
          const face = faceAt(event);
          if (face) onAlign(face);
        }
      }}
      onPointerCancel={() => {
        const pending = drag.current;
        if (pending?.moved && pending.pan)
          onPan?.(pending.x - pending.last.x, pending.y - pending.last.y);
        else if (pending) onOrbit(pending.yaw, pending.pitch);
        drag.current = null;
        setHover(undefined);
      }}
      onPointerLeave={() => setHover(undefined)}
    />
  );
}
