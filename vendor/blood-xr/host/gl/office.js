// HellDesk's own surface model for SHADE_LIT: one ceiling key light with a real shadow, the lamp on the
// desk, the glow of whatever screen is on, and reflections of the room these things stand in.
// Material grain, smudges and worn edges come from one tiling texture, placed in metres on the model.

/** Added to the end of the Env block. */
export const OFFICE_FLOATS = 36;
export const OFFICE_BLOCK = `
  highp mat4 e_shadow;     // world to the key light's picture, 0 to 1
  highp vec4 e_key;        // where the key light hangs, 1 when its shadow can be used
  highp vec4 e_key_color;  // rgb, one texel of the shadow
  highp vec4 e_glow;       // the middle of the lit screen, how much of the room's light is on
  highp vec4 e_glow_color; // rgb, how strongly the detail texture shows
  highp vec4 e_window;     // rgb of the night outside, how open the blinds are`;

/** Where the light volume lies in the world, in metres, and its cells. The file holds it twice: light, then side. */
export const FIELD_MIN = [-3.9, 0, -3.66], FIELD_SIZE = [7.8, 3, 7.3], FIELD_CELLS = [78, 30, 73];
const float = (n) => (Number.isInteger(n) ? n + '.0' : String(n));

export const OFFICE_VERTEX_OUT = `
out highp vec3 v_office;
out highp vec3 v_metre;
out mediump vec3 v_side;
flat out highp vec4 v_turn;
flat out mediump vec2 v_seed;`;

export const OFFICE_VERTEX_MAIN = `
  v_office = world;
#ifdef ROUND
  v_metre = local * (i_scale.xyz - 2.0 * i_scale.w) + facing * i_scale.w;
#else
  v_metre = local * i_scale.xyz;
#endif
  v_side = facing;
  v_turn = i_rot;
  // From the size, which stays put while the thing is carried around.
  v_seed = fract(vec2(i_scale.x * 37.7 + i_scale.z * 11.3, i_scale.y * 53.1 + i_scale.x * 7.9));`;

export const OFFICE_FRAGMENT = `
in highp vec3 v_office;
in highp vec3 v_metre;
in mediump vec3 v_side;
flat in highp vec4 v_turn;
flat in mediump vec2 v_seed;
uniform highp sampler2DShadow u_shadow;
uniform highp sampler2DShadow u_soft;
uniform mediump sampler2D u_detail;
uniform mediump sampler3D u_field;

vec3 turned(highp vec4 q, vec3 a) { return a + 2.0 * cross(vec3(q.xyz), cross(vec3(q.xyz), a) + float(q.w) * a); }

/** What a mirror at p would show in direction r: ceiling panels, the blinds, and a dim room. */
vec3 room(highp vec3 p, vec3 r, float rough) {
  float soft = 0.05 + rough * 1.5;
  float up = r.y * 0.5 + 0.5;
  vec3 c = mix(e_below.rgb, e_above.rgb, smoothstep(0.5 - soft, 0.5 + soft, up)) * 0.8;
  float dim = 1.0 / (1.0 + 7.0 * rough * rough);
  if (r.y > 0.04) {
    highp vec2 at = p.xz + r.xz * ((2.9 - p.y) / r.y);
    vec2 q = vec2(abs(at - vec2(2.6, 2.4) * clamp(floor(at / vec2(2.6, 2.4) + 0.5), -1.0, 1.0)));
    vec2 e = smoothstep(vec2(0.60, 0.20) + soft, vec2(0.60, 0.20) - soft, q);
    c += e_key_color.rgb * e.x * e.y * dim * e_glow.w * 0.55;
  }
  if (r.z < -0.04) {
    highp vec2 at = p.xy + r.xy * ((-3.5 - p.z) / r.z);
    vec2 e = smoothstep(vec2(2.15, 0.82) + soft, vec2(2.15, 0.82) - soft, vec2(abs(at - vec2(1.13, 1.9))));
    float slat = mix(smoothstep(0.35, 0.65, abs(fract(float(at.y) * 13.5) - 0.5) * 2.0), 0.5, clamp(rough * 3.5, 0.0, 1.0));
    c += e_window.rgb * e.x * e.y * slat * dim * 1.6;
  }
  return c;
}
/** Diffuse and highlight of one small light. */
vec3 shine(vec3 n, vec3 v, vec3 l, vec3 diffuse, vec3 f0, float a) {
  float nl = max(dot(n, l), 0.0);
  vec3 h = normalize(l + v);
  float nh = max(dot(n, h), 0.0), lh = max(dot(l, h), 0.0);
  vec3 nxh = cross(n, h);
  float d = a / (dot(nxh, nxh) + nh * nh * a * a);
  float s = min(d * d / (max(lh * lh, 0.1) * (a * 4.0 + 2.0)), 40.0);
  return (diffuse + f0 * s) * nl;
}
/** How much of the key light arrives, and how open the place is to the ceiling. */
vec2 shade(highp vec3 p, vec3 n) {
  highp vec4 q = e_shadow * vec4(p + n * 0.004, 1.0);
  highp vec3 s = q.xyz / q.w;
  if (e_key.w < 0.5 || q.w < 0.0 || any(greaterThan(abs(s - 0.5), vec3(0.499)))) return vec2(1.0);
  highp float t = e_key_color.w * 1.35;
  float sharp = 0.25 * (texture(u_shadow, s + vec3(-0.35, -0.94, 0.0) * t) + texture(u_shadow, s + vec3(0.94, -0.35, 0.0) * t)
    + texture(u_shadow, s + vec3(0.35, 0.94, 0.0) * t) + texture(u_shadow, s + vec3(-0.94, 0.35, 0.0) * t));
  highp vec4 w = e_shadow * vec4(p + n * 0.024, 1.0);
  highp vec3 o = w.xyz / w.w - vec3(0.0, 0.0, 0.0012);
  highp float g = 1.0 / 256.0;
  float wide = 0.25 * (texture(u_soft, o + vec3(-0.45, -1.3, 0.0) * g) + texture(u_soft, o + vec3(1.3, -0.45, 0.0) * g)
    + texture(u_soft, o + vec3(0.45, 1.3, 0.0) * g) + texture(u_soft, o + vec3(-1.3, 0.45, 0.0) * g));
  return vec2(mix(sharp, wide, 0.42), wide);
}
/**
 * The light of the ceiling panels as traced through the furniture, bounces and all: what arrives at p on
 * a surface facing n, and in w how open the place is. See scripts/light/bake.mjs.
 */
vec4 field(highp vec3 p, vec3 side, vec3 n) {
  highp vec3 at = (p + side * 0.07 - vec3(${FIELD_MIN.map(float)})) / vec3(${FIELD_SIZE.map(float)});
  at.z = clamp(at.z, ${float(0.5 / FIELD_CELLS[2])}, ${float(1 - 0.5 / FIELD_CELLS[2])}) * 0.5;
  vec4 light = texture(u_field, at);
  vec3 lean = texture(u_field, at + vec3(0.0, 0.0, 0.5)).rgb * 2.0 - 1.0;
  return vec4(light.rgb * light.rgb * 4.0 * max(1.0 + 2.0 * dot(lean, n), 0.0), min(light.a * 2.0, 1.0));
}
/** The alpha of the picture, which on a person says what they are made of there: cloth, skin, or something wet. */
float g_made_of = 1.0;

/** Light goes a little way into skin and comes out redder: round the corner, and at the edge of a shadow. */
vec3 flesh_light(vec3 n, vec3 v, vec3 l, vec3 diffuse, float rough, float lit) {
  vec3 reach = vec3(0.38, 0.17, 0.11);
  vec3 wrap = clamp((dot(n, l) + reach) / (1.0 + reach), 0.0, 1.0);
  wrap *= wrap * (1.6 - 0.6 * wrap);
  vec3 into = vec3(pow(lit, 0.62), lit, lit * (0.88 + 0.12 * lit));
  // Oil on top of it, broad and faint with a tighter glint in it.
  float nl = max(dot(n, l), 0.0);
  vec3 h = normalize(l + v);
  float nh = max(dot(n, h), 0.0), lh = max(dot(l, h), 0.1);
  float a = rough * rough, b = a * 0.34, da = nh * nh * (a * a - 1.0) + 1.0, db = nh * nh * (b * b - 1.0) + 1.0;
  float s = 0.028 * (0.80 * a * a / (da * da) + 0.20 * b * b / (db * db)) / (lh * lh * (a * 4.0 + 2.0));
  return diffuse * wrap * into + s * nl * lit;
}
/** Hair shines in a band across the head, not in a spot: each strand is a cylinder that hangs down. */
vec3 hair_light(vec3 n, vec3 v, vec3 l, vec3 base) {
  vec3 t = normalize(vec3(0.0, 1.0, 0.0) - n * (n.y - 0.12) + vec3(0.0001));
  vec3 h = normalize(l + v);
  float th = dot(t, h), first = sqrt(max(1.0 - (th + 0.10) * (th + 0.10), 0.0)), second = sqrt(max(1.0 - (th - 0.16) * (th - 0.16), 0.0));
  float nl = clamp(dot(n, l) * 0.75 + 0.25, 0.0, 1.0);
  return base * nl + (vec3(0.05) * pow(first, 90.0) + base * 0.55 * pow(second, 22.0)) * nl;
}
vec3 office(vec3 base, vec3 n, vec3 v) {
  float rough = m_info.w, metal = m_emissive.w;
  highp vec3 p = v_office;
  float detail = e_glow_color.w;
  // Grain, by the side of the model that faces out most. The axes are the model's own.
  vec3 side = abs(v_side);
  bool flatly = side.y >= max(side.x, side.z), wide = !flatly && side.x > side.z;
  highp vec2 uv = flatly ? v_metre.xz : wide ? v_metre.zy : v_metre.xy;
  vec4 fine = texture(u_detail, uv * 13.0 + v_seed);
  vec4 broad = texture(u_detail, uv * 2.1 + v_seed.yx);
  vec3 tx = turned(v_turn, wide ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0));
  vec3 ty = turned(v_turn, flatly ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0));
  float grain = m_params.x * detail, smudge = m_params.z * detail;
#ifdef TEXTURED
  float skin = m_params.w > 0.5 && m_params.w < 1.5 ? smoothstep(0.62, 0.70, g_made_of) * smoothstep(0.93, 0.85, g_made_of) : 0.0;
  float wet = m_params.w > 0.5 && m_params.w < 1.5 ? smoothstep(0.64, 0.56, g_made_of) : 0.0;
#else
  const float skin = 0.0, wet = 0.0;
#endif
  vec3 smooth_n = n;
  n = normalize(n + (tx * (fine.r - 0.5) + ty * (fine.g - 0.5)) * grain);
  float dirt = broad.b - 0.5;
  rough = mix(rough, 0.11, wet) - 0.10 * skin;
  rough = clamp(rough + dirt * smudge * 0.55 + (fine.a - 0.12) * smudge * 0.22, 0.12, 1.0);
  base *= 1.0 + dirt * smudge * 0.16;
#ifdef ROUND
  // Paint goes from the edges first.
  float edge = smoothstep(0.10, 0.36, 1.0 - max(side.x, max(side.y, side.z)));
  float worn = edge * m_params.w * detail * smoothstep(0.35, 0.75, broad.b + fine.b * 0.35);
  base = mix(base, base * 1.35 + 0.022, worn);
#endif
  // Dust settles on what faces up.
  float dust = smoothstep(0.75, 1.0, smooth_n.y) * smudge * (0.10 + 0.32 * broad.b);
  base = mix(base, vec3(0.20, 0.19, 0.175), dust * 0.32);
  rough = mix(rough, 0.95, dust * 0.5);

  vec3 f0 = mix(vec3(0.04), base, metal);
  vec3 diffuse = base * (1.0 - metal);
  float nv = clamp(dot(n, v), 0.0, 1.0);
  vec3 dx = dFdx(smooth_n), dy = dFdy(smooth_n);
  float a = rough * rough;
  a = sqrt(min(a * a + min(0.5 * (dot(dx, dx) + dot(dy, dy)), 0.18), 1.0));

  vec2 open = shade(p, smooth_n);
  float ao = mix(0.42, 1.0, open.y);

  highp vec3 to = e_key.xyz - p;
  float far = float(dot(to, to));
  vec3 l = vec3(to) * inversesqrt(far);
  highp vec4 q = e_shadow * vec4(p, 1.0);
  float cone = q.w > 0.0 ? 1.0 - smoothstep(0.55, 1.05, float(length(q.xy / q.w * 2.0 - 1.0))) : 0.0;
  vec3 key = e_key_color.rgb * (2.4 / far) * cone, c;
#ifdef TEXTURED
  if (m_params.w > 1.5) c = hair_light(n, v, l, diffuse) * key * open.x;
  else if (skin > 0.01) c = mix(shine(n, v, l, diffuse, f0, a) * open.x, flesh_light(n, v, l, diffuse, rough, open.x), skin) * key;
  else
#endif
  c = shine(n, v, l, diffuse, f0, a) * key * open.x;
  vec4 near = field(p, smooth_n, n);
  // The down on a cheek catches what comes from behind it.
  near.rgb *= 1.0 + skin * vec3(0.30, 0.20, 0.16) * (1.0 - nv) * (1.0 - nv);
  ao *= near.w;
  c += diffuse * near.rgb * e_key_color.rgb * e_glow.w * 0.62 * mix(1.0, 0.42, cone) * mix(open.y, 1.0, 0.3);

  // The desk lamp is a hooded bulb: below it, bright and close.
  to = e_lamp.xyz - p;
  far = float(dot(to, to));
  l = vec3(to) * inversesqrt(far + 0.0004);
  float hood = smoothstep(0.02, 0.62, dot(l, vec3(-0.50, 0.866, 0.0)));
  c += shine(n, v, l, diffuse, f0, a) * e_lamp_color.rgb * hood / (0.10 + far * 5.5) * mix(0.55, 1.0, open.y);

  // A screen is a soft panel that shines forward.
  to = e_glow.xyz - p;
  far = float(dot(to, to));
  l = vec3(to) * inversesqrt(far + 0.0004);
  float ahead = clamp(-l.z * 1.25 + 0.1, 0.0, 1.0);
  c += (diffuse * max(dot(n, l) * 0.8 + 0.2, 0.0) + f0 * 0.5 * pow(max(dot(reflect(-v, n), l), 0.0), 2.0 + 10.0 * (1.0 - rough)))
    * e_glow_color.rgb * ahead / (0.05 + far * 6.0);

  // The night through the blinds from the right, the rack's own lights from the left.
  vec3 night = normalize(vec3(1.5, 2.0, -3.4) - vec3(p));
  c += diffuse * e_window.rgb * 0.30 * max(dot(n, night) * 0.6 + 0.4, 0.0) * ao;
  highp vec3 rack = vec3(-1.66, 1.25, -1.55) - p;
  far = float(dot(rack, rack));
  c += diffuse * vec3(0.85, 0.16, 0.07) * e_window.a * max(dot(n, vec3(rack) * inversesqrt(far)) * 0.7 + 0.3, 0.0) / (0.35 + far * 2.6);

  c += diffuse * mix(e_below.rgb, e_above.rgb, n.y * 0.5 + 0.5) * ao * 1.7;
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float k = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
  vec3 seen = room(p, reflect(-v, n), rough) * mix(0.35, 1.0, open.y) * mix(0.35, 1.0, near.w);
  c += seen * (f0 * (r.z - 1.04 * k) + (r.w + 1.04 * k));
  // Graded a little towards grey, the way a camera would see an office at night.
  return max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 0.84), 0.0);
}`;

const SIZE = 512;
/** Tiling detail: r and g lean with the grain, b is a slow cloud of handling, a holds hairline scratches. */
export function detailPixels() {
  const n = SIZE, out = new Uint8Array(n * n * 4);
  let seed = 90127;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const layer = (cells) => {
    const g = Float32Array.from({ length: cells * cells }, rand);
    return (x, y) => {
      const u = x / n * cells, w = y / n * cells, i = Math.floor(u), j = Math.floor(w);
      const s = u - i, t = w - j, fs = s * s * (3 - 2 * s), ft = t * t * (3 - 2 * t);
      const at = (a, b) => g[(j + b) % cells * cells + (i + a) % cells];
      return (at(0, 0) * (1 - fs) + at(1, 0) * fs) * (1 - ft) + (at(0, 1) * (1 - fs) + at(1, 1) * fs) * ft;
    };
  };
  const fine = [layer(256), layer(128), layer(64)], slow = [layer(5), layer(11), layer(23), layer(61)];
  const height = new Float32Array(n * n);
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) height[i] = fine[0](x, y) * 0.5 + fine[1](x, y) * 0.85 + fine[2](x, y) * 0.5;
  const marks = new Float32Array(n * n);
  for (let i = 0; i < 230; i++) {
    let x = rand() * n, y = rand() * n, a = rand() * 6.283;
    const long = 20 + rand() * 150, level = 0.25 + rand() * 0.75, bend = (rand() - 0.5) * 0.008;
    for (let k = 0; k < long; k++) {
      const at = (Math.floor(y) + n * 4) % n * n + (Math.floor(x) + n * 4) % n;
      marks[at] = Math.max(marks[at], level * Math.sin((k / long) * 3.14));
      x += Math.cos(a); y += Math.sin(a); a += bend;
    }
  }
  const byte = (f) => Math.max(0, Math.min(255, Math.round(f * 255)));
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const h = (a, b) => height[((y + b + n) % n) * n + (x + a + n) % n];
    out[i * 4] = byte(0.5 + (h(-1, 0) - h(1, 0)) * 0.9);
    out[i * 4 + 1] = byte(0.5 + (h(0, -1) - h(0, 1)) * 0.9);
    const cloud = slow[0](x, y) * 0.42 + slow[1](x, y) * 0.28 + slow[2](x, y) * 0.18 + slow[3](x, y) * 0.12;
    out[i * 4 + 2] = byte((cloud - 0.5) * 1.9 + 0.5);
    out[i * 4 + 3] = byte(0.12 + marks[i] * 0.88);
  }
  return { size: n, data: out };
}

const DEPTH_VERTEX = (round, tube) => `#version 300 es
precision highp float;
layout(location=0) in vec3 a_pos;
layout(location=1) in vec4 a_normal;
layout(location=3) in vec3 i_pos;
layout(location=5) in vec4 i_rot;
layout(location=6) in vec4 i_scale;
uniform mat4 u_light;
vec3 turn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  ${round ? 'vec3 at = a_pos * (i_scale.xyz - 2.0 * i_scale.w) + a_normal.xyz * i_scale.w;' : 'vec3 at = a_pos * i_scale.xyz;'}
  gl_Position = u_light * vec4(i_pos + turn(i_rot, at), 1.0);
}`;
const DEPTH_FRAGMENT = '#version 300 es\nprecision lowp float;\nvoid main() {}';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
/** Column-major, from the world to the light's clip space. */
export function lightMatrix(from, to, fov, near, far) {
  const z = unit(from.map((x, i) => x - to[i])), x = unit(cross([0, 0, -1], z)), y = cross(z, x);
  const f = 1 / Math.tan(fov / 2), a = (far + near) / (near - far), b = (2 * far * near) / (near - far);
  const m = new Float32Array(16);
  const rows = [x, y, z], move = rows.map((r) => -dot(r, from));
  for (let c = 0; c < 3; c++) {
    m[c * 4] = f * x[c]; m[c * 4 + 1] = f * y[c]; m[c * 4 + 2] = a * z[c]; m[c * 4 + 3] = -z[c];
  }
  m[12] = f * move[0]; m[13] = f * move[1]; m[14] = a * move[2] + b; m[15] = -move[2];
  return m;
}

/** The key light's depth picture, the small blurry copy of it, and the grain. */
export class Office {
  constructor(gl) {
    this.size = 2048;
    /** Set by the page every time the mood of the room changes. */
    this.mood = {
      key: [-0.42, 2.62, 0.38], aim: [0.02, 0.76, -0.52], keyColor: [1, 0.95, 0.88],
      glow: [0, 1.02, -0.42], glowColor: [0, 0, 0], window: [0.10, 0.17, 0.30], panels: 1, ember: 0.35, detail: 1,
    };
    this.create(gl);
  }

  create(gl) {
    this.gl = gl;
    this.programs = [false, true].map((round) => {
      const p = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, DEPTH_VERTEX(round)], [gl.FRAGMENT_SHADER, DEPTH_FRAGMENT]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s);
      }
      gl.linkProgram(p);
      return { program: p, light: null };
    });
    this.sharp = this.#picture(this.size);
    this.soft = this.#picture(256);
    const { size, data } = detailPixels();
    this.detail = gl.createTexture();
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, this.detail);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE0);
    this.matrix = null;
    this.field = null;
    this.setField(this.fieldData ?? null);
  }

  /** Takes the bytes of a baked light volume, or null for an even light from above. */
  setField(data) {
    const { gl } = this, [x, y, z] = data ? FIELD_CELLS : [1, 1, 1];
    this.fieldData = data;
    if (this.field) gl.deleteTexture(this.field);
    this.field = gl.createTexture();
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_3D, this.field);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, x, y, z * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, data ?? new Uint8Array([110, 110, 110, 200, 128, 172, 128, 255]));
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
  }

  #picture(size) {
    const { gl } = this;
    const texture = gl.createTexture(), frame = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0);
    return { texture, frame, size };
  }

  /** Draws the depth picture. `each(round)` submits what casts a shadow for one of the two programs. */
  cast(each) {
    const { gl, mood, sharp, soft } = this;
    this.matrix = lightMatrix(mood.key, mood.aim, 1.30, 0.35, 5.2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sharp.frame);
    gl.viewport(0, 0, sharp.size, sharp.size);
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    this.programs.forEach((entry, i) => {
      gl.useProgram(entry.program);
      entry.light ??= gl.getUniformLocation(entry.program, 'u_light');
      gl.uniformMatrix4fv(entry.light, false, this.matrix);
      each(i === 1);
    });
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sharp.frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, soft.frame);
    gl.blitFramebuffer(0, 0, sharp.size, sharp.size, 0, 0, soft.size, soft.size, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindVertexArray(null);
  }

  bind() {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.sharp.texture);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.soft.texture);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.detail);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_3D, this.field);
  }

  write(out, at) {
    const { mood, matrix } = this;
    // From clip space to 0..1 in front of the matrix.
    if (matrix) for (let c = 0; c < 4; c++) {
      const w = matrix[c * 4 + 3];
      for (let r = 0; r < 3; r++) out[at + c * 4 + r] = matrix[c * 4 + r] * 0.5 + w * 0.5;
      out[at + c * 4 + 3] = w;
    }
    out.set(mood.key, at + 16); out[at + 19] = matrix ? 1 : 0;
    out.set(mood.keyColor, at + 20); out[at + 23] = 1 / this.size;
    out.set(mood.glow, at + 24); out[at + 27] = mood.panels;
    out.set(mood.glowColor, at + 28); out[at + 31] = mood.detail;
    out.set(mood.window, at + 32); out[at + 35] = mood.ember;
  }
}
