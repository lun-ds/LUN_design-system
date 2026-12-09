import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  OrientationCube,
  RadioGroup,
  StageGroup,
  Switch,
  TextField,
  useAnchorSearch,
  useInspectorPane,
} from '@lun-ds/ui';
import { LabShell } from './lab-shell';
import { createSpatialRenderer, depthAt, type ProjectedPoint } from './lab-spatial-renderer';
import { replaceIn, useReplace } from './lab-replace';
import { ReviewPin, useReview, type Finding, type Thread, PAGE } from './lab-review';

type Vector = [number, number, number];
type Point = { x: number; y: number };
export type ObjectId = 'plate' | 'bracket' | 'housing';
type Transform = { position: Vector; rotation: Vector };
type Camera = { yaw: number; pitch: number; zoom: number; x: number; y: number };
type Handle = { kind: 'move' | 'rotate'; axis: number; points: Point[]; reach?: number };
type Face = { id: ObjectId; points: ProjectedPoint[]; depth: number; tone: number };
const AXES = ['X', 'Y', 'Z'];
const SEED: Thread[] = [
  {
    id: 'model-page',
    target: PAGE,
    author: 'elliot',
    at: '08:55',
    text: 'Is this the revision we send to the workshop?',
    resolved: false,
    replies: [],
  },
  {
    id: 'clearance',
    target: 'housing',
    author: 'maya',
    at: '09:12',
    text: 'Check clearance around the cable in the installed position.',
    resolved: false,
    replies: [
      {
        id: 'clearance-reply',
        author: 'elliot',
        at: '09:40',
        text: 'I’ll check it against the cable drawing.',
      },
    ],
  },
  {
    id: 'access',
    target: 'bracket',
    author: 'elliot',
    at: '10:05',
    text: 'Can we reach the bracket fasteners with the housing installed?',
    resolved: false,
    replies: [],
  },
  {
    id: 'datum',
    target: 'plate',
    author: 'jordan',
    at: '10:31',
    text: 'The mounting plate matches the agreed datum.',
    resolved: true,
    replies: [],
  },
];

/** The lab's checks of the scene: a part below the plate or turned off the 90° grid. */
function checkScene(transforms: Record<ObjectId, Transform>): Finding[] {
  return (['bracket', 'housing'] as const).flatMap((id) => {
    const { position, rotation } = transforms[id];
    return [
      ...(position[1] < 0 ? [{ target: id, reason: 'Sits below the mounting plate' }] : []),
      ...(rotation.some((angle) => Math.round(angle) % 90 !== 0)
        ? [{ target: id, reason: 'Rotation is off the 90° grid' }]
        : []),
    ];
  });
}
const DEFAULT = { yaw: 0.7, pitch: 0.48, zoom: 1, x: 0, y: 0 };
const OBJECTS: readonly { id: ObjectId; label: string; center: Vector; dimensions: Vector }[] = [
  { id: 'plate', label: 'Mounting plate', center: [0, -12, 0], dimensions: [116, 8, 78] },
  { id: 'bracket', label: 'Support bracket', center: [-24, 7, 1], dimensions: [20, 30, 43] },
  { id: 'housing', label: 'Sensor housing', center: [27, 2, -6], dimensions: [38, 20, 29] },
];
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
const SURFACES = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [3, 2, 6, 7],
  [0, 3, 7, 4],
  [1, 2, 6, 5],
];
const VIEWS = [
  { id: 'iso', label: 'Isometric', yaw: DEFAULT.yaw, pitch: DEFAULT.pitch },
  { id: 'front', label: 'Front', yaw: 0, pitch: 0 },
  { id: 'back', label: 'Back', yaw: Math.PI, pitch: 0 },
  { id: 'top', label: 'Top', yaw: 0, pitch: Math.PI / 2 },
  { id: 'bottom', label: 'Bottom', yaw: 0, pitch: -Math.PI / 2 },
  { id: 'left', label: 'Left', yaw: Math.PI / 2, pitch: 0 },
  { id: 'right', label: 'Right', yaw: -Math.PI / 2, pitch: 0 },
] as const;
type View = (typeof VIEWS)[number];
const TO_RAD = Math.PI / 180;
const RING_SEGMENTS = 64;
const rounded = (value: number) => Number(value.toFixed(1));

function rotate(point: Vector, axis: number, radians: number) {
  const first = (axis + 1) % 3;
  const second = (axis + 2) % 3;
  const next = [...point] as Vector;
  next[first] = point[first]! * Math.cos(radians) - point[second]! * Math.sin(radians);
  next[second] = point[first]! * Math.sin(radians) + point[second]! * Math.cos(radians);
  return next;
}

function orient(point: Vector, camera: Camera) {
  return rotate(rotate(point, 1, camera.yaw), 0, camera.pitch);
}

function moveCamera(camera: Camera, dx: number, dy: number, pan: boolean) {
  return pan
    ? { ...camera, x: camera.x + dx, y: camera.y + dy }
    : {
        ...camera,
        yaw: camera.yaw + dx,
        pitch: Math.max(-Math.PI / 2, Math.min(Math.PI / 2, camera.pitch + dy)),
      };
}

function scaleCamera(camera: Camera, factor: number) {
  return { ...camera, zoom: Math.max(0.35, Math.min(3, camera.zoom * factor)) };
}

function segmentDistance(point: Point, a: Point, b: Point) {
  const x = b.x - a.x;
  const y = b.y - a.y;
  const length = x * x + y * y;
  const t =
    length > 0 ? Math.max(0, Math.min(1, ((point.x - a.x) * x + (point.y - a.y) * y) / length)) : 0;
  return Math.hypot(point.x - a.x - x * t, point.y - a.y - y * t);
}

function nearest(point: Point, path: Point[]) {
  let distance = Infinity;
  let segment = 0;
  for (let index = 1; index < path.length; index++) {
    const next = segmentDistance(point, path[index - 1]!, path[index]!);
    if (next < distance) {
      distance = next;
      segment = index - 1;
    }
  }
  return { distance, segment };
}

function Numeric({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(rounded(value)));
  useEffect(() => setDraft(String(rounded(value))), [value]);
  return (
    <TextField
      label={label}
      showLabel
      inputMode="decimal"
      value={draft}
      onChange={setDraft}
      onBlur={() => {
        const next = Number(draft);
        if (draft.trim() && Number.isFinite(next)) onChange(rounded(next));
        else setDraft(String(rounded(value)));
      }}
    />
  );
}

type Drag = {
  start: Point;
  camera: Camera;
  face?: ObjectId;
  handle?: Handle;
  value: number;
  phase: number;
  turn: number;
  pan: boolean;
  moved: boolean;
};

export function SpatialLab() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<Drag | null>(null);
  const [size, setSize] = useState({ x: 720, y: 460 });
  const [camera, setCamera] = useState<Camera>(DEFAULT);
  const [selected, setSelected] = useState<ObjectId>('bracket');
  const [transforms, setTransforms] = useState<Record<ObjectId, Transform>>({
    plate: { position: [0, 0, 0], rotation: [0, 0, 0] },
    bracket: { position: [0, 0, 0], rotation: [0, 0, 0] },
    housing: { position: [0, 0, 0], rotation: [0, 0, 0] },
  });
  const [hot, setHot] = useState('');
  const [readout, setReadout] = useState('');
  const [automatic, setAutomatic] = useState(true);
  const [manual, setManual] = useState(false);
  const [showMove, setShowMove] = useState(true);
  const [showRotate, setShowRotate] = useState(true);
  const [perspective, setPerspective] = useState(false);
  const [names, setNames] = useState(
    () =>
      Object.fromEntries(OBJECTS.map(({ id, label }) => [id, label])) as Record<ObjectId, string>,
  );
  const objects = OBJECTS.map((object) => ({ ...object, label: names[object.id] }));
  const renderer = useRef<ReturnType<typeof createSpatialRenderer>>(null);

  const editable = selected !== 'plate';
  const current = objects.find(({ id }) => id === selected)!;
  const transform = transforms[selected];
  const pane = useInspectorPane({
    mode: 'peek',
    sectionIds: editable
      ? ['objects', 'transform', 'camera', 'comments', 'findings']
      : ['objects', 'camera', 'comments', 'findings'],
  });

  useLayoutEffect(() => {
    if (!canvas.current) return;
    const element = canvas.current;
    const update = () => setSize({ x: element.clientWidth, y: element.clientHeight });
    update();
    const resize = new ResizeObserver(update);
    resize.observe(element);
    return () => resize.disconnect();
  }, []);

  useLayoutEffect(() => {
    const graphics = createSpatialRenderer();
    renderer.current = graphics;
    return () => {
      graphics?.destroy();
      renderer.current = null;
    };
  }, []);

  const scale = (Math.min(size.x, size.y) * camera.zoom) / 164;
  const project = (point: Vector): ProjectedPoint => {
    const [x, y, z] = orient(point, camera);
    const distance = 320;
    const relativeDepth = (distance - z) / distance;
    const w = perspective ? Math.max(0.05, relativeDepth) : 1;
    const near = 16;
    const far = 2400;
    return {
      x: size.x / 2 + camera.x + (x * scale) / w,
      y: size.y / 2 + camera.y - (y * scale) / w,
      z,
      w,
      clipZ: perspective
        ? ((far + near) * relativeDepth - (2 * far * near) / distance) / (far - near)
        : -z / 10000,
    };
  };
  const center = (id: ObjectId) =>
    OBJECTS.find((object) => object.id === id)!.center.map(
      (value, axis) => value + transforms[id].position[axis]!,
    ) as Vector;
  const faces: Face[] = OBJECTS.flatMap((object) => {
    const at = center(object.id);
    const turn = transforms[object.id].rotation;
    const projected = CORNERS.map((corner) => {
      let point = corner.map(
        (direction, axis) => (direction * object.dimensions[axis]!) / 2,
      ) as Vector;
      for (let axis = 0; axis < 3; axis++) point = rotate(point, axis, turn[axis]! * TO_RAD);
      return project(point.map((value, axis) => value + at[axis]!) as Vector);
    });
    return SURFACES.map((surface, tone) => ({
      id: object.id,
      points: surface.map((index) => projected[index]!),
      depth: surface.reduce((sum, index) => sum + projected[index]!.z, 0) / surface.length,
      tone,
    }));
  }).sort((a, b) => a.depth - b.depth);

  const pivot = center(selected);
  const pivotScreen = project(pivot);
  const handles: Handle[] = [];
  if (editable && (automatic || manual)) {
    for (let axis = 0; axis < 3; axis++) {
      const radius = 22 / camera.zoom;
      const direction: Vector = [0, 0, 0];
      direction[axis] = 1;
      if (showRotate && Math.abs(project(direction).z) >= 0.2)
        handles.push({
          kind: 'rotate',
          axis,
          points: Array.from({ length: RING_SEGMENTS + 1 }, (_, index) => {
            const angle = (index / RING_SEGMENTS) * Math.PI * 2;
            const point = [...pivot] as Vector;
            point[(axis + 1) % 3]! += Math.cos(angle) * radius;
            point[(axis + 2) % 3]! += Math.sin(angle) * radius;
            return project(point);
          }),
        });
      if (showMove) {
        const point = [...pivot] as Vector;
        const reach = radius * 1.62;
        point[axis]! += reach;
        const end = project(point);
        if (Math.hypot(end.x - pivotScreen.x, end.y - pivotScreen.y) > 4)
          handles.push({ kind: 'move', axis, points: [pivotScreen, end], reach });
      }
    }
  }

  useLayoutEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx || size.x === 0 || size.y === 0) return;
    const ratio = devicePixelRatio || 1;
    element.width = size.x * ratio;
    element.height = size.y * ratio;
    ctx.scale(ratio, ratio);
    const css = getComputedStyle(element);
    const color = (token: string) => css.getPropertyValue(token).trim();
    const dark = color('--control-on');
    const light = color('--surface-page');
    const soft = color('--surface-selected');
    const line = color('--line');
    const trace = (points: Point[], close = false) => {
      ctx.beginPath();
      ctx.moveTo(points[0]!.x, points[0]!.y);
      for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
      if (close) ctx.closePath();
    };
    ctx.lineWidth = 1;
    ctx.strokeStyle = line;
    for (let coordinate = -80; coordinate <= 80; coordinate += 10) {
      trace([project([coordinate, -17, -65]), project([coordinate, -17, 65])]);
      ctx.stroke();
    }
    for (let coordinate = -60; coordinate <= 60; coordinate += 10) {
      trace([project([-80, -17, coordinate]), project([80, -17, coordinate])]);
      ctx.stroke();
    }
    const fills = [soft, soft, line, light, soft, color('--surface-block')];
    const stroke = color('--line-control');
    const surfaces = faces.map((face) => ({
      points: face.points,
      fill: fills[face.tone]!,
      stroke: face.id === selected ? dark : stroke,
    }));
    const rendered = renderer.current?.draw(surfaces, size.x, size.y, ratio);
    element.dataset.renderer = rendered ? 'webgl' : 'canvas';
    if (rendered) ctx.drawImage(rendered, 0, 0, size.x, size.y);
    else
      for (const surface of surfaces) {
        trace(surface.points, true);
        ctx.fillStyle = surface.fill;
        ctx.fill();
        ctx.strokeStyle = surface.stroke;
        ctx.lineWidth = surface.stroke === dark ? 1.35 : 1;
        ctx.stroke();
      }
    for (const handle of handles) {
      if (
        drag.current?.handle &&
        drag.current.handle.kind + drag.current.handle.axis !== handle.kind + handle.axis
      )
        continue;
      const active = hot === handle.kind + handle.axis;
      const width = active ? 3 : handle.kind === 'move' ? 2 : 1.25;
      trace(handle.points);
      ctx.lineWidth = width + 2;
      ctx.strokeStyle = light;
      ctx.stroke();
      ctx.lineWidth = width;
      ctx.strokeStyle = active || handle.kind === 'move' ? dark : color('--line-control');
      ctx.stroke();
      if (handle.kind === 'move') {
        const end = handle.points.at(-1)!;
        const angle = Math.atan2(end.y - pivotScreen.y, end.x - pivotScreen.x);
        trace(
          [
            end,
            { x: end.x - 9 * Math.cos(angle - 0.45), y: end.y - 9 * Math.sin(angle - 0.45) },
            { x: end.x - 9 * Math.cos(angle + 0.45), y: end.y - 9 * Math.sin(angle + 0.45) },
          ],
          true,
        );
        ctx.fillStyle = dark;
        ctx.fill();
        ctx.font = `500 12px ${css.getPropertyValue('--font-family')}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const x = end.x + Math.cos(angle) * 12,
          y = end.y + Math.sin(angle) * 12;
        ctx.lineWidth = 3;
        ctx.strokeStyle = light;
        ctx.strokeText(AXES[handle.axis]!, x, y);
        ctx.fillText(AXES[handle.axis]!, x, y);
      }
    }
  });

  function pointOf(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function handleAt(point: Point) {
    return handles
      .map((handle) => ({ handle, ...nearest(point, handle.points) }))
      .filter(({ distance }) => distance <= 8)
      .sort((a, b) => a.distance - b.distance)[0];
  }

  function update(kind: keyof Transform, axis: number, value: number) {
    setTransforms((previous) => {
      const next = [...previous[selected][kind]] as Vector;
      next[axis] = rounded(value);
      return { ...previous, [selected]: { ...previous[selected], [kind]: next } };
    });
  }

  function finish(event: PointerEvent<HTMLCanvasElement>, cancel = false) {
    const pending = drag.current;
    if (!pending) return;
    if (cancel) {
      if (pending.handle)
        update(
          pending.handle.kind === 'move' ? 'position' : 'rotation',
          pending.handle.axis,
          pending.value,
        );
      else setCamera(pending.camera);
    } else if (!pending.moved && !pending.handle && pending.face) setSelected(pending.face);
    drag.current = null;
    setHot('');
    setReadout('');
    event.currentTarget.removeAttribute('data-keeps-inspector');
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  }

  // A selection is framed in the middle of the safe area, not under the Rail, Peek, Inspector or Anchor.
  const safe = useRef<HTMLDivElement>(null);
  const focusObject = (id: ObjectId) => {
    const object = project(center(id));
    const area = safe.current?.getBoundingClientRect();
    const view = canvas.current?.getBoundingClientRect();
    const middle =
      area && view
        ? { x: area.left - view.left + area.width / 2, y: area.top - view.top + area.height / 2 }
        : { x: size.x / 2, y: size.y / 2 };
    setCamera({
      ...camera,
      x: camera.x + middle.x - object.x,
      y: camera.y + middle.y - object.y,
    });
  };
  const currentView = VIEWS.find(({ yaw, pitch }) => yaw === camera.yaw && pitch === camera.pitch);
  const snap = (view: View) => {
    setPerspective(false);
    setCamera((previous) => ({ ...previous, yaw: view.yaw, pitch: view.pitch }));
  };
  const zoom = (delta: number) =>
    setCamera((previous) => scaleCamera(previous, delta > 0 ? 0.92 : 1.08));
  const cameraKeys = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const direction = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].indexOf(event.key);
    if (direction >= 0) {
      event.preventDefault();
      const dx = [-1, 0, 1, 0][direction]!;
      const dy = [0, -1, 0, 1][direction]!;
      const step = event.shiftKey ? 16 : 0.12;
      setCamera((previous) => moveCamera(previous, dx * step, dy * step, event.shiftKey));
    } else if (event.key === '+' || event.key === '=' || event.key === '-') {
      event.preventDefault();
      setCamera((previous) => scaleCamera(previous, event.key === '-' ? 0.9 : 1.1));
    }
  };
  const show = (id: string) => {
    setSelected(id as ObjectId);
    focusObject(id as ObjectId);
  };
  const review = useReview({
    targets: objects,
    selected,
    reveal: show,
    open: (section) => pane.select(section, true),
    seed: SEED,
    page: 'Sensor mount',
    kind: 'Object',
    check: () => checkScene(transforms),
    version: JSON.stringify(transforms),
  });
  const search = useAnchorSearch();
  const replace = useReplace({
    context: 'Sensor mount',
    texts: objects.map(({ id, label }) => ({ id, target: id, label, text: label })),
    apply: (request) => {
      const before = names;
      setNames(
        Object.fromEntries(
          OBJECTS.map(({ id }) => [id, replaceIn(names[id], id, request)]),
        ) as Record<ObjectId, string>,
      );
      return () => setNames(before);
    },
    reveal: ({ target }) => show(target),
    closeSearch: () => search.setOpen(false),
  });
  const viewLabel = perspective ? 'Perspective' : (currentView?.label ?? 'Orbit');
  return (
    <LabShell
      path={['Assembly', 'Sensor mount']}
      reach="edge"
      pane={pane}
      sections={[
        {
          id: 'objects',
          label: 'Objects',
          icon: 'list-details',
          body: (
            <RadioGroup
              label="Scene objects"
              options={objects}
              value={selected}
              onChange={(id) => setSelected(id as ObjectId)}
            />
          ),
        },
        ...(editable
          ? [
              {
                id: 'transform',
                label: 'Transform',
                icon: 'arrows-move' as const,
                body: (
                  <>
                    <StageGroup title={current.label}>
                      {/* One line per label (S2): the group names what, the field the axis and unit. */}
                      <p className="lab-vector-title" aria-hidden="true">
                        Position
                      </p>
                      <div className="lab-vector" role="group" aria-label="Position">
                        {AXES.map((axis, index) => (
                          <Numeric
                            key={axis}
                            label={`${axis} (mm)`}
                            value={transform.position[index]!}
                            onChange={(value) => update('position', index, value)}
                          />
                        ))}
                      </div>
                      <p className="lab-vector-title" aria-hidden="true">
                        Rotation
                      </p>
                      <div className="lab-vector" role="group" aria-label="Rotation">
                        {AXES.map((axis, index) => (
                          <Numeric
                            key={axis}
                            label={`${axis} (°)`}
                            value={transform.rotation[index]!}
                            onChange={(value) => update('rotation', index, value)}
                          />
                        ))}
                      </div>
                    </StageGroup>
                    <StageGroup title="Visible handles">
                      <Switch
                        isSelected={automatic}
                        onChange={(on) => {
                          setAutomatic(on);
                          setManual(false);
                        }}
                      >
                        Handles on selection
                      </Switch>
                      {!automatic && (
                        <Switch isSelected={manual} onChange={setManual}>
                          Show transform handles
                        </Switch>
                      )}
                      <Switch isSelected={showMove} onChange={setShowMove}>
                        Move arrows
                      </Switch>
                      <Switch isSelected={showRotate} onChange={setShowRotate}>
                        Rotation rings
                      </Switch>
                    </StageGroup>
                  </>
                ),
              },
            ]
          : []),
        {
          id: 'camera',
          label: 'Camera',
          icon: 'view-360',
          body: (
            <div className="lab-camera-settings">
              <RadioGroup
                label="Standard views"
                options={VIEWS}
                value={perspective ? '' : (currentView?.id ?? '')}
                onChange={(id) => {
                  const view = VIEWS.find((option) => option.id === id);
                  if (view) snap(view);
                }}
              />
              <Switch isSelected={perspective} onChange={setPerspective}>
                Perspective projection
              </Switch>
              <p>
                {viewLabel} · {Math.round(camera.zoom * 100)}%
              </p>
              <p>Drag the model or the cube to orbit. Hold Shift to pan. Scroll to zoom.</p>
            </div>
          ),
        },
        ...review.sections,
      ]}
      slots={{
        actions: replace.open
          ? []
          : [
              {
                id: 'fit',
                label: 'Center selection',
                icon: 'focus-2',
                run: () => focusObject(selected),
              },
              ...review.peekActions,
            ],
        commit: replace.commit,
        remove: null,
      }}
      anchor={{
        label: 'Search',
        context: 'Sensor mount',
        ...search,
        inputRef: search.input,
        clearLabel: 'Clear',
        moreLabel: 'More matches',
        emptyLabel: 'No matches',
        providers: replace.providers,
        onChoose: replace.onChoose,
      }}
      stage={replace.stage}
      closeStage={replace.close}
      feedback={review.feedback || replace.feedback}
    >
      <div className="lab-viewport">
        <div className="lab-safe-area" ref={safe} aria-hidden="true" />
        <canvas
          ref={canvas}
          className="lab-scene-canvas"
          aria-label="3D assembly. Arrow keys orbit, Shift and arrows pan, plus and minus zoom."
          role="img"
          tabIndex={0}
          data-active-handle={hot || undefined}
          onKeyDown={cameraKeys}
          onWheel={(event) => zoom(event.deltaY)}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button > 1) return;
            const start = pointOf(event);
            const pan = event.shiftKey || event.button === 1;
            const hit = pan ? undefined : handleAt(start);
            let object: ObjectId | undefined;
            let closest = Infinity;
            if (!pan && !hit) {
              for (const face of faces) {
                const depth = depthAt(start, face.points);
                if (depth >= closest) continue;
                closest = depth;
                object = face.id;
              }
            }
            event.currentTarget.toggleAttribute(
              'data-keeps-inspector',
              !pan && Boolean(object || hit),
            );
            drag.current = {
              start,
              camera,
              face: object,
              handle: hit?.handle,
              phase: hit?.segment ?? 0,
              turn: 0,
              value: hit
                ? transform[hit.handle.kind === 'move' ? 'position' : 'rotation'][hit.handle.axis]!
                : 0,
              pan,
              moved: false,
            };
            if (hit) setHot(hit.handle.kind + hit.handle.axis);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const point = pointOf(event);
            const pending = drag.current;
            if (!pending) {
              const hit = handleAt(point)?.handle;
              setHot(hit ? hit.kind + hit.axis : '');
              return;
            }
            const dx = point.x - pending.start.x,
              dy = point.y - pending.start.y;
            if (Math.hypot(dx, dy) > 2) pending.moved = true;
            if (!pending.moved) return;
            const handle = pending.handle;
            if (handle) {
              const end = handle.points.at(-1)!;
              const first = handle.points[0]!;
              const x = end.x - first.x,
                y = end.y - first.y;
              let delta: number;
              if (handle.reach !== undefined) {
                delta = (handle.reach * (dx * x + dy * y)) / (x * x + y * y);
              } else {
                const phase = nearest(point, handle.points).segment;
                const half = RING_SEGMENTS / 2;
                pending.turn +=
                  ((phase - pending.phase + RING_SEGMENTS + half) % RING_SEGMENTS) - half;
                pending.phase = phase;
                delta = (pending.turn * 360) / RING_SEGMENTS;
              }
              update(
                handle.kind === 'move' ? 'position' : 'rotation',
                handle.axis,
                pending.value + delta,
              );
              setReadout(
                `${handle.kind === 'move' ? 'Move' : 'Rotate'} ${AXES[handle.axis]} · ${rounded(delta)}${handle.kind === 'move' ? ' mm' : '°'}`,
              );
            } else
              setCamera(
                moveCamera(
                  pending.camera,
                  pending.pan ? dx : dx * 0.009,
                  pending.pan ? dy : dy * 0.009,
                  pending.pan,
                ),
              );
          }}
          onPointerUp={(event) => finish(event)}
          onPointerCancel={(event) => finish(event, true)}
          onPointerLeave={() => {
            if (!drag.current) setHot('');
          }}
        />
        <OrientationCube
          className="lab-orientation-cube"
          yaw={camera.yaw}
          pitch={camera.pitch}
          onOrbit={(yaw, pitch) => setCamera((previous) => ({ ...previous, yaw, pitch }))}
          onPan={(dx, dy) => setCamera((previous) => moveCamera(previous, dx, dy, true))}
          onAlign={(face) => snap(VIEWS.find(({ id }) => id === face)!)}
          onZoom={zoom}
          onKeyDown={cameraKeys}
          labels={{
            name: 'Orientation cube',
            description: `${viewLabel}. Arrow keys orbit, Shift and arrows pan, plus and minus zoom. Enter selects the nearest face. Home returns to isometric.`,
            hint: 'Click a face to align the view. Drag to orbit.',
            faces: {
              front: 'Front',
              back: 'Back',
              top: 'Top',
              bottom: 'Bottom',
              left: 'Left',
              right: 'Right',
            },
          }}
        />
        {review.marks.map((mark) => {
          const point = project(center(mark.target as ObjectId));
          if (
            Math.abs(point.clipZ) > point.w ||
            point.x < 0 ||
            point.x > size.x ||
            point.y < 0 ||
            point.y > size.y
          )
            return null;
          return (
            <ReviewPin
              key={mark.target}
              mark={mark}
              style={{ left: point.x, top: point.y }}
              onOpen={() => review.openMark(mark.target)}
            />
          );
        })}
        {readout && <output className="lab-transform-value">{readout}</output>}
      </div>
    </LabShell>
  );
}
