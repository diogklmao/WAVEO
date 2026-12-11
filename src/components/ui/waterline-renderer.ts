/*! WAVEO adaptation of Nimbus UI Waterline, © 2026 Guglielmo Giannattasio.
 * MIT license and attribution: /licenses/nimbus-waterline.txt */

// Coordinates are CSS pixels. Only the backing store changes with pixel density.
const fragment = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 size;
uniform vec2 resolution;
uniform vec4 drop; // centre, half width, trailing bead, satellite bead
uniform vec3 ripple; // origin and age in seconds
uniform float beads;

float capsule(vec2 p, float halfWidth, float radius) {
  p.x = max(abs(p.x) - max(halfWidth - radius, 0.0), 0.0);
  return length(p) - radius;
}
float mergeWater(float a, float b) {
  float blend = max(8.0 - abs(a-b), 0.0) / 8.0;
  return min(a,b) - blend*blend*2.0;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, resolution.y-gl_FragCoord.y) / resolution * size;
  vec2 centre = vec2(drop.x, size.y*.5);
  float d = capsule(p-centre, drop.y, centre.y-1.0);
  if (beads > .02) {
    d = mergeWater(d, length(p-vec2(drop.z, centre.y+2.0))-5.5*beads);
    d = mergeWater(d, length(p-vec2(drop.w, centre.y-1.5))-3.2*beads);
  }
  float alpha = (1.0-smoothstep(-.8,.8,d))*.92;
  if (alpha < .001) { gl_FragColor=vec4(0.0); return; }
  float lens = 1.0-smoothstep(0.0,7.0,-d);
  vec2 normal = normalize(vec2(p.x-clamp(p.x, centre.x-max(drop.y-centre.y,0.0),
    centre.x+max(drop.y-centre.y,0.0)), p.y-centre.y)+vec2(.01)) * lens;
  // The lens bends the reflected sunset bands near the curved rim.
  vec2 bent = p + normal*6.0;
  float travel = length(bent-ripple.xy)-ripple.z*205.0;
  float wave = sin(travel*.24)*exp(-abs(travel)*.085)*max(0.0,1.0-ripple.z*1.6);
  float band = clamp(bent.y/size.y + wave*.09,0.0,1.0);
  vec3 colour = mix(vec3(1.,.88,.59),vec3(.99,.74,.34),band);
  float end = smoothstep(.60,1.0,abs(p.x-centre.x)/max(drop.y,1.0));
  colour = mix(colour,vec3(.96,.45,.48),end*.54+band*.12);
  colour = mix(colour,vec3(.67,.29,.49),end*lens*.35);
  colour += vec3(.14,.11,.08)*max(0.0,dot(normal,vec2(-.4,-.92))) + wave*.035;
  gl_FragColor = vec4(colour*alpha,alpha);
}`;

export function createWaterlineRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    alpha: true, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: true, powerPreference: "low-power",
  });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  const shaders: WebGLShader[] = [];
  function compile(type: number, source: string) {
    const shader = gl!.createShader(type);
    if (!shader) return false;
    shaders.push(shader);
    gl!.shaderSource(shader, source);
    gl!.compileShader(shader);
    gl!.attachShader(program!, shader);
    return true;
  }
  const compiled = compile(gl.VERTEX_SHADER, "attribute vec2 point; void main(){gl_Position=vec4(point,0.,1.);}") &&
    compile(gl.FRAGMENT_SHADER, fragment);
  if (compiled) gl.linkProgram(program);
  for (const shader of shaders) {
    gl.detachShader(program, shader);
    gl.deleteShader(shader);
  }
  if (!compiled || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  const buffer = gl.createBuffer();
  if (!buffer) { gl.deleteProgram(program); return null; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, "point");
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  const size = gl.getUniformLocation(program, "size");
  const resolution = gl.getUniformLocation(program, "resolution");
  const drop = gl.getUniformLocation(program, "drop");
  const beads = gl.getUniformLocation(program, "beads");
  const ripple = gl.getUniformLocation(program, "ripple");
  return {
    resize(width: number, height: number) {
      const density = Math.min(window.devicePixelRatio || 1, navigator.hardwareConcurrency <= 4 ? 1 : 1.5);
      canvas.width = Math.max(1, Math.round(width*density));
      canvas.height = Math.max(1, Math.round(height*density));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, width, height);
      gl.uniform2f(resolution, canvas.width, canvas.height);
    },
    draw(x: number, halfWidth: number, tail: number, satellite: number, strength: number,
      rippleX: number, rippleY: number, age: number) {
      gl.uniform4f(drop, x, halfWidth, tail, satellite);
      gl.uniform1f(beads, strength);
      gl.uniform3f(ripple, rippleX, rippleY, age);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose(releaseContext = false) {
      gl.useProgram(null);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      if (releaseContext) gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
