/** Draws the globe of the opening film with WebGL. One picture of the world, one shader. */
import type { Camera, Splash } from '@/opening/film';

/** A colour of tokens.css as red, green, blue from 0 to 1. */
export type Rgb = readonly [number, number, number];
export interface GlobeColours {
  night: Rgb;
  sepiaDark: Rgb;
  sepiaLight: Rgb;
  glow: Rgb;
  air: Rgb;
  shadow: Rgb;
}
export interface GlobeFrame {
  camera: Camera;
  /** Motion blur, in degrees. */
  blur: number;
  splashes: readonly Splash[];
  /** The middle and the radius of the globe, in pixels of the canvas, from the top left. */
  x: number;
  y: number;
  radius: number;
}
export interface Globe {
  draw(frame: GlobeFrame): void;
  destroy(): void;
}

const MAX_SPLASHES = 8;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D world;
uniform vec2 middle;
uniform float radius;
uniform vec4 camera; // longitude, latitude, roll, blur (radians)
uniform vec4 splashes[${MAX_SPLASHES}]; // a point on the globe, and how far its colour goes
uniform vec3 night, sepiaDark, sepiaLight, glow, air, shadow;
out vec4 colour;
const float PI = 3.14159265;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float hash3(vec3 p) { return hash(p.xy + p.z * 17.13); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 o = vec2(0.0, 1.0);
  return mix(
    mix(mix(hash3(i), hash3(i + o.yxx), f.x), mix(hash3(i + o.xyx), hash3(i + o.yyx), f.x), f.y),
    mix(mix(hash3(i + o.xxy), hash3(i + o.yxy), f.x), mix(hash3(i + o.xyy), hash3(i + o.yyy), f.x), f.y),
    f.z);
}
// Two layers of stars. They move less than the globe, so they look far away.
vec3 stars(vec2 p) {
  vec3 sum = vec3(0.0);
  for (int layer = 0; layer < 2; layer++) {
    float size = layer == 0 ? 7.0 : 12.0;
    vec2 q = p * size + vec2(camera.x * (layer == 0 ? 0.9 : 0.5), float(layer) * 9.0);
    vec2 cell = floor(q);
    float chance = hash(cell);
    vec2 at = 0.2 + 0.6 * vec2(hash(cell + 3.1), hash(cell + 7.7));
    float d = length(fract(q) - at);
    sum += mix(vec3(1.0), glow, hash(cell + 1.3)) * step(0.7, chance)
      * smoothstep(0.02 + 0.05 * pow(hash(cell + 5.9), 4.0), 0.0, d) * (0.4 + 0.6 * hash(cell + 2.2));
  }
  return sum;
}
vec3 ground(float longitude, float v) {
  return texture(world, vec2(longitude / (2.0 * PI) + 0.5, v)).rgb;
}

void main() {
  vec2 p = (gl_FragCoord.xy - middle) / radius;
  float d = length(p);
  vec2 sky = (gl_FragCoord.xy - middle) / 420.0;
  vec3 back = night * (1.0 + 0.5 * exp(-d * 0.9)) + stars(sky);

  // How much of the world has its colour: the air around the globe takes it too.
  float awake = clamp(splashes[0].w / 3.2, 0.0, 1.0);
  vec3 halo = mix(mix(sepiaLight, glow, 0.4), air, awake);
  back += halo * (0.55 * exp(-max(d - 1.0, 0.0) * 9.0) + 0.16 * exp(-max(d - 1.0, 0.0) * 2.2));

  float edge = 1.5 / radius;
  float inside = 1.0 - smoothstep(1.0 - edge, 1.0, d);
  if (inside <= 0.0) { colour = vec4(back, 1.0); return; }

  float z = sqrt(max(0.0, 1.0 - d * d));
  float cr = cos(camera.z), sr = sin(camera.z);
  vec2 q = vec2(p.x * cr + p.y * sr, -p.x * sr + p.y * cr);
  float cp = cos(camera.y), sp = sin(camera.y);
  float up = q.y * cp + z * sp;
  float front = z * cp - q.y * sp;
  float longitude = camera.x + atan(q.x, front);
  float v = 0.5 - asin(clamp(up, -1.0, 1.0)) / PI;
  vec3 at = vec3(sin(longitude), 0.0, cos(longitude)) * sqrt(max(0.0, 1.0 - up * up));
  at.y = up;

  vec3 paint = vec3(0.0);
  // Each pixel starts at another place, so a fast turn is soft and shows no copies.
  float start = hash(gl_FragCoord.xy * 0.137);
  for (int i = 0; i < 8; i++)
    paint += ground(longitude + camera.w * ((float(i) + start) / 8.0 - 0.5), v);
  paint /= 8.0;

  // Colour spreads like water on paper: an uneven edge, with a line of gold light.
  float rough = noise(at * 7.0) * 0.6 + noise(at * 19.0) * 0.4 - 0.5;
  float colourful = 0.0, light = 0.0, wave = 0.0;
  for (int i = 0; i < ${MAX_SPLASHES}; i++) {
    float reach = splashes[i].w;
    if (reach <= 0.0) continue;
    float away = acos(clamp(dot(at, splashes[i].xyz), -1.0, 1.0)) + rough * min(0.28, reach * 0.55);
    float here = smoothstep(reach, reach - 0.07, away);
    colourful = max(colourful, here);
    if (i == 0) wave = here;
    // Behind the big wave, the small edges are gone.
    light = max(light, (i == 0 ? 1.0 : 0.35 * (1.0 - wave)) * exp(-abs(away - reach) * 24.0));
  }
  float grey = dot(paint, vec3(0.3, 0.59, 0.11));
  vec3 faded = mix(sepiaDark, sepiaLight, smoothstep(0.12, 0.92, grey));
  vec3 surface = mix(faded, paint * 1.06, colourful);

  vec3 normal = vec3(p, z);
  float sun = clamp(dot(normal, normalize(vec3(-0.45, 0.5, 0.74))), 0.0, 1.0);
  surface *= mix(shadow * 0.9, vec3(1.06), smoothstep(0.0, 0.75, sun));
  surface += glow * light * 0.75;
  surface += glow * 0.22 * pow(sun, 22.0);
  float rim = pow(1.0 - z, 3.0);
  surface = mix(surface, halo, rim * 0.6);
  colour = vec4(mix(back, surface, inside), 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost())
    throw new Error(`Globe shader: ${gl.getShaderInfoLog(shader)}`);
  return shader;
}

const RADIANS = Math.PI / 180;

/** Null when this browser has no WebGL 2, or when the shader does not work there. */
export function createGlobe(
  canvas: HTMLCanvasElement,
  picture: TexImageSource,
  colours: GlobeColours,
): Globe | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) return null;
  const destroy = () => gl.getExtension('WEBGL_lose_context')?.loseContext();
  try {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(`Globe program: ${gl.getProgramInfoLog(program)}`);
    gl.useProgram(program);
    gl.bindVertexArray(gl.createVertexArray());

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const at = (name: string) => gl.getUniformLocation(program, name);
    for (const [name, value] of Object.entries(colours)) gl.uniform3fv(at(name), value);
    const [middle, radius, camera, splashes] = ['middle', 'radius', 'camera', 'splashes'].map(at);
    const spread = new Float32Array(MAX_SPLASHES * 4);

    return {
      draw(frame) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(middle!, frame.x, canvas.height - frame.y);
        gl.uniform1f(radius!, frame.radius * frame.camera.scale);
        gl.uniform4f(
          camera!,
          (frame.camera.longitude % 360) * RADIANS,
          frame.camera.latitude * RADIANS,
          frame.camera.roll,
          frame.blur * RADIANS,
        );
        frame.splashes.forEach((s, i) => spread.set([...s.centre, s.reach], i * 4));
        gl.uniform4fv(splashes!, spread);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      destroy,
    };
  } catch (error) {
    console.error(error);
    destroy();
    return null;
  }
}
