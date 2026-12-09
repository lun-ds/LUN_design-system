export type ProjectedPoint = { x: number; y: number; z: number; w: number; clipZ: number };
type Surface = { points: ProjectedPoint[]; fill: string; stroke: string };

const VERTEX = `
attribute vec4 position;
attribute vec3 color;
varying vec3 ink;
void main() {
  gl_Position = position;
  ink = color;
}`;

const FRAGMENT = `
precision mediump float;
varying vec3 ink;
void main() {
  gl_FragColor = vec4(ink, 1.0);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function rgb(hex: string): [number, number, number] {
  const value = hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1);
  const packed = parseInt(value, 16);
  return [((packed >> 16) & 255) / 255, ((packed >> 8) & 255) / 255, (packed & 255) / 255];
}

export function createSpatialRenderer() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, depth: true });
  if (!gl) return null;
  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const buffer = gl.createBuffer();
  const destroy = () => {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    if (program) gl.deleteProgram(program);
    if (buffer) gl.deleteBuffer(buffer);
  };
  if (!program || !vertex || !fragment || !buffer) {
    destroy();
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    destroy();
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const position = gl.getAttribLocation(program, 'position');
  const color = gl.getAttribLocation(program, 'color');
  gl.enableVertexAttribArray(position);
  gl.enableVertexAttribArray(color);
  gl.vertexAttribPointer(position, 4, gl.FLOAT, false, 28, 0);
  gl.vertexAttribPointer(color, 3, gl.FLOAT, false, 28, 16);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.polygonOffset(1, 1);

  return {
    destroy,
    draw(surfaces: Surface[], width: number, height: number, ratio: number) {
      if (gl.isContextLost()) return null;
      const w = Math.round(width * ratio);
      const h = Math.round(height * ratio);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const fills: number[] = [];
      const edges: number[] = [];
      for (const { points, fill, stroke } of surfaces) {
        const fillColor = rgb(fill);
        const strokeColor = rgb(stroke);
        const push = (data: number[], index: number, ink: [number, number, number]) => {
          const point = points[index]!;
          data.push(
            ((point.x / width) * 2 - 1) * point.w,
            (1 - (point.y / height) * 2) * point.w,
            point.clipZ,
            point.w,
            ...ink,
          );
        };
        for (let i = 1; i < points.length - 1; i++) {
          push(fills, 0, fillColor);
          push(fills, i, fillColor);
          push(fills, i + 1, fillColor);
        }
        for (let i = 0; i < points.length; i++) {
          push(edges, i, strokeColor);
          push(edges, (i + 1) % points.length, strokeColor);
        }
      }

      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(fills), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, fills.length / 7);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(edges), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.LINES, 0, edges.length / 7);
      return canvas;
    },
  };
}

export function depthAt(point: { x: number; y: number }, vertices: ProjectedPoint[]) {
  const a = vertices[0]!;
  let closest = Infinity;
  for (let index = 1; index < vertices.length - 1; index++) {
    const b = vertices[index]!;
    const c = vertices[index + 1]!;
    const area = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
    if (Math.abs(area) < 0.00001) continue;
    const u = ((b.y - c.y) * (point.x - c.x) + (c.x - b.x) * (point.y - c.y)) / area;
    const v = ((c.y - a.y) * (point.x - c.x) + (a.x - c.x) * (point.y - c.y)) / area;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const depth = (u * a.clipZ) / a.w + (v * b.clipZ) / b.w + ((1 - u - v) * c.clipZ) / c.w;
    if (depth >= -1 && depth <= 1) closest = Math.min(closest, depth);
  }
  return closest;
}
