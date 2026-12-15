// React Bits MorphSlider, variante "melt", David Haz. /licenses/react-bits-flip-card.md
// Worker dedicado à fotografia. Apenas o DOM conhece o recorte CSS da praia.
type Transition = {
  type: "play";
  id: number;
  from: ImageBitmap;
  to: ImageBitmap;
  fromPosition: string;
  toPosition: string;
  width: number;
  height: number;
  dpr: number;
  intensity: number;
  duration: number;
};

export type MorphRequest = Transition | { type: "init"; canvas: OffscreenCanvas } | { type: "pause" | "clear" };
export type MorphResponse = { id: number; type: "playing" | "finished" | "fallback" };

const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D tCurrent, tNext;
uniform vec4 cropCurrent, cropNext;
uniform float progress, intensity;

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1., 0.)), u.x),
             mix(hash21(i + vec2(0., 1.)), hash21(i + 1.), u.x), u.y);
}
float fbm(vec2 p) {
  return .57 * noise(p) + .29 * noise(p * 2.) + .14 * noise(p * 4.);
}
vec2 coverUV(vec2 point, vec4 crop) {
  return point * crop.xy + crop.zw;
}
void main() {
  float p = progress;
  vec2 field = uv * vec2(3.2, 5.4);
  float swell = fbm(field + vec2(.15, -.35) * p);
  float warp = noise(field * 1.7 + .25 * p);
  vec2 g = (vec2(warp, swell) - .5) * vec2(.52, 1.) * intensity;
  vec2 uvC = coverUV(uv + g * p, cropCurrent);
  vec2 uvN = coverUV(uv - g * (1. - p), cropNext);
  float edge = .22 + .56 * (.65 * swell + .35 * (1. - uv.y));
  float blend = smoothstep(edge - .22, edge + .22, p);
  gl_FragColor = mix(texture2D(tCurrent, uvC), texture2D(tNext, uvN), blend);
}`;

function createMorphRenderer(canvas: OffscreenCanvas) {
  const gl = canvas.getContext("webgl", {
    antialias: false, depth: false, stencil: false, powerPreference: "low-power",
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const vertex = gl.createShader(gl.VERTEX_SHADER);
  const pixel = gl.createShader(gl.FRAGMENT_SHADER);
  if (!program || !buffer || !vertex || !pixel) {
    gl.deleteBuffer(buffer);
    gl.deleteShader(vertex);
    gl.deleteShader(pixel);
    gl.deleteProgram(program);
    return null;
  }
  gl.shaderSource(vertex, `
    attribute vec2 point;
    varying vec2 uv;
    void main() {
      uv = point * vec2(.5, -.5) + .5;
      gl_Position = vec4(point, 0., 1.);
    }`);
  gl.shaderSource(pixel, fragment);
  for (const shader of [vertex, pixel]) {
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, "point");
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  const progress = gl.getUniformLocation(program, "progress");
  const textures: WebGLTexture[] = [];

  const upload = (image: ImageBitmap, position: string, aspect: number, index: number, name: string) => {
    const texture = gl.createTexture();
    if (!texture) throw new Error("Textura indisponível");
    textures.push(texture);
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.uniform1i(gl.getUniformLocation(program, "t" + name), index);
    const ratio = aspect * image.height / image.width;
    const sx = Math.min(1, ratio);
    const sy = Math.min(1, 1 / ratio);
    const [x = 50, y = 50] = position.split(" ").map(parseFloat);
    gl.uniform4f(gl.getUniformLocation(program, "crop" + name), sx, sy, (1 - sx) * x / 100, (1 - sy) * y / 100);
  };
  const clear = () => {
    for (const texture of textures.splice(0)) gl.deleteTexture(texture);
  };

  return {
    prepare({ from, to, fromPosition, toPosition, width, height, dpr, intensity }: Transition) {
      if (gl.isContextLost()) return false;
      // Se a praia mudou a meio, amostra o último frame diretamente na GPU.
      // A cópia do framebuffer tem origem em baixo, ao contrário das fotos.
      const interrupted = textures.length === 2;
      if (interrupted) {
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.activeTexture(gl.TEXTURE0);
        gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, canvas.width, canvas.height, 0);
        gl.uniform4f(gl.getUniformLocation(program, "cropCurrent"), 1, -1, 0, 1);
        gl.deleteTexture(textures.pop()!);
      }
      // Evita realocar o framebuffer por causa de uma quebra de linha no
      // título. O recorte usa sempre as dimensões exatas da fotografia.
      const scale = Math.min(dpr, 1.5, Math.sqrt(560000 / (width * height)));
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      if (Math.abs(canvas.width - w) > .15 * w || Math.abs(canvas.height - h) > .35 * h) {
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (!interrupted) upload(from, fromPosition, width / height, 0, "Current");
      upload(to, toPosition, width / height, 1, "Next");
      gl.uniform1f(gl.getUniformLocation(program, "intensity"), intensity);
      return !gl.isContextLost() && gl.getError() === gl.NO_ERROR;
    },
    draw(value: number) {
      gl.uniform1f(progress, value);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    clear,
  };
}

let renderer: ReturnType<typeof createMorphRenderer> = null;
let frame = 0;
let activeId = 0;

function stop(type: "finished" | "fallback") {
  cancelAnimationFrame(frame);
  renderer?.clear();
  postMessage({ id: activeId, type } satisfies MorphResponse);
}

self.onmessage = ({ data }: MessageEvent<MorphRequest>) => {
  cancelAnimationFrame(frame);
  if (data.type === "init") {
    data.canvas.addEventListener("webglcontextlost", () => stop("fallback"));
    renderer = createMorphRenderer(data.canvas);
    return;
  }
  if (data.type === "clear") renderer?.clear();
  if (data.type !== "play") return;
  activeId = data.id;
  const engine = renderer;
  try {
    if (!engine?.prepare(data)) return stop("fallback");
  } catch {
    return stop("fallback");
  } finally {
    data.from.close();
    data.to.close();
  }
  let start: number | undefined;
  let last = -Infinity;
  const draw = (now: number) => {
    start ??= now;
    const progress = Math.max(0, (now - start) / data.duration);
    if (progress >= 1) return stop("finished");
    if (now - last >= 15) {
      engine.draw(progress);
      if (last === -Infinity) postMessage({ id: data.id, type: "playing" } satisfies MorphResponse);
      last = now;
    }
    frame = requestAnimationFrame(draw);
  };
  // Permite cancelar a troca mesmo durante a compilação do primeiro shader.
  frame = requestAnimationFrame(draw);
};
