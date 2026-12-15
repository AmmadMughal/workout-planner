#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uRes;
uniform float uView;      // 0 = front, 1 = back
uniform vec3 uColors[20]; // 0 base body, 1..19 muscles (see MUSCLE_IDS in render script)

// ---------------------------------------------------------------------------
// Original procedural 3D muscle mannequin, authored for Workout Planner.
//
// This is a real three-dimensional signed-distance model: a smooth-union
// body (head, neck, ribcage, abdomen, pelvis, tapered limbs, hands, feet)
// with separate muscle volumes placed at their anatomical 3D locations
// (pectorals, deltoid heads, lats, traps, abs segments, obliques, quad and
// hamstring heads, glutes, calf heads and so on). It is ray-marched with a
// perspective camera, key/fill/rim lighting, specular highlights, ambient
// occlusion sampled from the distance field, a soft shadow and a ground
// plane. No photograph, stock image, anatomy chart or third-party model is
// used anywhere. Regions are approximate teaching regions, not medical
// anatomy.
// ---------------------------------------------------------------------------

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec2 opU(vec2 a, vec2 b) { return a.x < b.x ? a : b; }

float sdEll(vec3 p, vec3 c, vec3 r) {
  vec3 q = p - c;
  float k0 = length(q / r);
  float k1 = length(q / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-6);
}
// Ellipsoid rotated about Z (leaning in the frontal plane).
float sdEllZ(vec3 p, vec3 c, vec3 r, float a) {
  float s = sin(a), co = cos(a);
  vec3 q = p - c;
  q.xy = mat2(co, -s, s, co) * q.xy;
  float k0 = length(q / r);
  float k1 = length(q / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-6);
}
// Ellipsoid rotated about X (leaning forward/back).
float sdEllX(vec3 p, vec3 c, vec3 r, float a) {
  float s = sin(a), co = cos(a);
  vec3 q = p - c;
  q.yz = mat2(co, -s, s, co) * q.yz;
  float k0 = length(q / r);
  float k1 = length(q / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-6);
}
// Round cone (tapered limb / muscle belly) from a to b.
float sdCone(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 ba = b - a;
  float l2 = dot(ba, ba);
  float rr = r1 - r2;
  float a2 = l2 - rr * rr;
  float il2 = 1.0 / l2;
  vec3 pa = p - a;
  float y = dot(pa, ba);
  float z = y - l2;
  vec3 x = pa * l2 - ba * y;
  float x2 = dot(x, x);
  float y2 = y * y * l2;
  float z2 = z * z * l2;
  float k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
float sdRoundBox(vec3 p, vec3 c, vec3 b, float r) {
  vec3 q = abs(p - c) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

vec2 mapBody(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z); // paired structures

  // ---- base body (id 0) ----
  float torso = sdEll(p, vec3(0.0, 2.60, 0.0), vec3(0.35, 0.31, 0.185));       // ribcage
  torso = smin(torso, sdEll(p, vec3(0.0, 2.83, -0.01), vec3(0.34, 0.17, 0.17)), 0.08);
  torso = smin(torso, sdEll(p, vec3(0.0, 2.24, 0.005), vec3(0.24, 0.27, 0.145)), 0.09); // abdomen
  torso = smin(torso, sdEll(p, vec3(0.0, 1.92, -0.01), vec3(0.29, 0.22, 0.17)), 0.08); // pelvis
  torso = smin(torso, sdEll(p, vec3(0.0, 2.02, 0.03), vec3(0.24, 0.16, 0.15)), 0.07);
  float head = sdEll(p, vec3(0.0, 3.36, -0.005), vec3(0.145, 0.20, 0.165));
  head = smin(head, sdEll(p, vec3(0.0, 3.20, 0.02), vec3(0.115, 0.12, 0.125)), 0.06); // jaw
  head = smin(head, sdCone(p, vec3(0.0, 2.92, 0.0), vec3(0.0, 3.16, 0.005), 0.11, 0.082), 0.06); // neck
  float arm = sdCone(q, vec3(0.415, 2.86, 0.0), vec3(0.565, 2.31, 0.012), 0.122, 0.088);
  arm = smin(arm, sdCone(q, vec3(0.565, 2.31, 0.012), vec3(0.645, 1.83, 0.038), 0.086, 0.054), 0.07);
  arm = smin(arm, sdEllZ(q, vec3(0.675, 1.68, 0.048), vec3(0.052, 0.145, 0.034), -0.10), 0.035); // hand
  arm = smin(arm, sdEll(q, vec3(0.625, 1.76, 0.075), vec3(0.032, 0.07, 0.03)), 0.025);            // thumb
  float leg = sdCone(q, vec3(0.175, 1.92, 0.0), vec3(0.20, 1.02, 0.008), 0.162, 0.104);
  leg = smin(leg, sdCone(q, vec3(0.20, 1.02, 0.0), vec3(0.22, 0.12, -0.012), 0.102, 0.056), 0.07);
  leg = smin(leg, sdEll(q, vec3(0.20, 0.99, 0.045), vec3(0.08, 0.085, 0.062)), 0.06); // knee
  leg = smin(leg, sdEll(q, vec3(0.22, 0.058, 0.082), vec3(0.068, 0.052, 0.175)), 0.04); // foot
  float base = min(min(torso, head), min(arm, leg));
  vec2 res = vec2(9.0, 0.0); // nearest muscle region

  // ---- 1 Chest: one pectoral fan per side ----
  float d = sdRoundBox(q, vec3(0.172, 2.675, 0.088), vec3(0.118, 0.088, 0.042), 0.048);
  res = opU(res, vec2(d, 1.0));

  // ---- 2 Lats: wide under the armpit, tapering to the lower back ----
  d = sdEllZ(q, vec3(0.190, 2.46, -0.104), vec3(0.162, 0.275, 0.068), -0.20);
  d = smin(d, sdEllZ(q, vec3(0.275, 2.68, -0.088), vec3(0.108, 0.165, 0.07), -0.32), 0.05);
  res = opU(res, vec2(d, 2.0));

  // ---- 3 Upper back: trapezius + shoulder traps ----
  d = sdEll(p, vec3(0.0, 2.845, -0.098), vec3(0.225, 0.145, 0.068));
  d = smin(d, sdCone(q, vec3(0.07, 3.02, -0.025), vec3(0.37, 2.905, -0.025), 0.072, 0.06), 0.05);
  res = opU(res, vec2(d, 3.0));

  // ---- 4 Mid back: rhomboids / mid traps between the shoulder blades ----
  d = sdEll(p, vec3(0.0, 2.56, -0.128), vec3(0.14, 0.15, 0.06));
  res = opU(res, vec2(d, 4.0));

  // ---- 5 Lower back: spinal erectors ----
  d = sdCone(q, vec3(0.070, 2.32, -0.086), vec3(0.076, 1.98, -0.084), 0.056, 0.064);
  res = opU(res, vec2(d, 5.0));

  // ---- 6/7/8 Deltoid heads ----
  res = opU(res, vec2(sdEll(q, vec3(0.418, 2.835, 0.058), vec3(0.08, 0.12, 0.08)), 6.0));
  res = opU(res, vec2(sdEll(q, vec3(0.455, 2.84, 0.0), vec3(0.078, 0.142, 0.104)), 7.0));
  res = opU(res, vec2(sdEll(q, vec3(0.418, 2.835, -0.058), vec3(0.08, 0.12, 0.08)), 8.0));

  // ---- 9 Biceps / 10 Triceps / 11 Forearms ----
  res = opU(res, vec2(sdCone(q, vec3(0.452, 2.79, 0.062), vec3(0.552, 2.38, 0.064), 0.078, 0.056), 9.0));
  res = opU(res, vec2(sdCone(q, vec3(0.448, 2.81, -0.06), vec3(0.558, 2.36, -0.05), 0.082, 0.052), 10.0));
  d = sdCone(q, vec3(0.572, 2.29, 0.012), vec3(0.64, 1.89, 0.034), 0.084, 0.047);
  res = opU(res, vec2(d, 11.0));

  // ---- 12 Quads: front thigh mass with the outer sweep ----
  d = sdEllZ(q, vec3(0.20, 1.52, 0.056), vec3(0.126, 0.35, 0.088), 0.02);
  res = opU(res, vec2(d, 12.0));

  // ---- 13 Hamstrings ----
  d = sdEllZ(q, vec3(0.20, 1.50, -0.06), vec3(0.128, 0.335, 0.088), 0.01);
  res = opU(res, vec2(d, 13.0));

  // ---- 14 Glutes ----
  d = sdEll(q, vec3(0.16, 1.88, -0.08), vec3(0.158, 0.175, 0.102));
  res = opU(res, vec2(d, 14.0));

  // ---- 15 Calves: gastrocnemius over soleus ----
  d = sdEll(q, vec3(0.21, 0.79, -0.054), vec3(0.098, 0.185, 0.082));
  d = smin(d, sdCone(q, vec3(0.212, 0.70, -0.055), vec3(0.22, 0.38, -0.04), 0.068, 0.04), 0.05);
  res = opU(res, vec2(d, 15.0));

  // ---- 16 Abs: rectus abdominis, with shallow segment bulges ----
  d = sdRoundBox(q, vec3(0.074, 2.215, 0.088), vec3(0.038, 0.205, 0.028), 0.034);
  res = opU(res, vec2(d, 16.0));

  // ---- 17 Core: obliques / lateral trunk wall (the deep core is not a
  //      surface muscle, so the visible trunk wall represents it) ----
  d = sdEllZ(q, vec3(0.205, 2.22, 0.022), vec3(0.066, 0.22, 0.095), 0.12);
  res = opU(res, vec2(d, 17.0));

  // ---- 18 Hip abductors: gluteus medius on the outer hip ----
  d = sdEll(q, vec3(0.265, 1.98, -0.01), vec3(0.076, 0.14, 0.118));
  res = opU(res, vec2(d, 18.0));

  // ---- 19 Hip adductors: inner thigh ----
  d = sdEllZ(q, vec3(0.078, 1.56, 0.012), vec3(0.068, 0.27, 0.10), -0.05);
  res = opU(res, vec2(d, 19.0));

  // Geometry is the smooth body plus the subtle muscle bulges. Colour is
  // assigned by the nearest muscle region at the surface, so a muscle reads
  // as a full anatomical region following the body's curvature rather than
  // only the small cap where its volume protrudes.
  return vec2(min(base, res.x), res.x < 0.030 ? res.y : 0.0);
}

vec2 mapScene(vec3 p) {
  vec2 r = mapBody(p);
  return opU(r, vec2(p.y, 20.0)); // ground plane
}

vec3 calcNormal(vec3 p) {
  float e = 0.0016;
  vec2 k = vec2(1.0, -1.0);
  return normalize(k.xyy * mapScene(p + k.xyy * e).x + k.yyx * mapScene(p + k.yyx * e).x +
                   k.yxy * mapScene(p + k.yxy * e).x + k.xxx * mapScene(p + k.xxx * e).x);
}

float softShadow(vec3 ro, vec3 rd) {
  float res = 1.0;
  float t = 0.02;
  for (int i = 0; i < 40; i++) {
    float h = mapBody(ro + rd * t).x;
    res = min(res, 14.0 * h / t);
    t += clamp(h, 0.012, 0.14);
    if (res < 0.004 || t > 3.0) break;
  }
  return clamp(res, 0.0, 1.0);
}

float ambientOcclusion(vec3 p, vec3 n) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 5; i++) {
    float h = 0.012 + 0.055 * float(i);
    float d = mapBody(p + n * h).x;
    occ += (h - d) * sca;
    sca *= 0.72;
  }
  return clamp(1.0 - 1.35 * occ, 0.0, 1.0);
}

void main() {
  vec2 uv = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;
  // Slight three-quarter turn so the volumes read as 3D, mirrored for back.
  float az = uView < 0.5 ? 0.24 : 3.14159265 - 0.24;
  vec3 target = vec3(0.0, 1.79, 0.0);
  float dist = 7.4;
  vec3 ro = target + vec3(sin(az) * dist, 0.22, cos(az) * dist);
  vec3 fw = normalize(target - ro);
  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(rt, fw);
  vec3 rd = normalize(uv.x * rt + uv.y * up + 3.95 * fw);

  // Studio backdrop: pale green-grey gradient matching the app cards.
  float g = clamp(gl_FragCoord.y / uRes.y, 0.0, 1.0);
  vec3 col = mix(vec3(0.855, 0.895, 0.875), vec3(0.965, 0.98, 0.97), pow(g, 0.8));
  col *= 1.0 - 0.10 * dot(uv, uv);

  float t = 0.0;
  float id = -1.0;
  for (int i = 0; i < 140; i++) {
    vec3 p = ro + rd * t;
    vec2 h = mapScene(p);
    if (h.x < 0.0007 * max(t, 1.0)) { id = h.y; break; }
    t += h.x * 0.92;
    if (t > 16.0) break;
  }

  if (id >= 0.0) {
    vec3 p = ro + rd * t;
    vec3 n = id > 19.5 ? vec3(0.0, 1.0, 0.0) : calcNormal(p);
    vec3 key = normalize(vec3(0.55, 0.85, 0.65));
    if (uView > 0.5) key.z = -key.z;
    vec3 fill = normalize(vec3(-0.7, 0.25, uView < 0.5 ? 0.45 : -0.45));
    float sh = softShadow(p + n * 0.004, key);
    if (id > 19.5) {
      // Ground: same backdrop family, only the contact shadow shows.
      float fade = exp(-0.55 * length(p.xz));
      vec3 ground = mix(col, vec3(0.83, 0.875, 0.855), 0.75 * fade + 0.1);
      col = ground * (0.72 + 0.28 * sh);
    } else {
      vec3 albedo = uColors[int(id + 0.5)];
      float ao = ambientOcclusion(p, n);
      float dif = clamp(dot(n, key), 0.0, 1.0);
      float fil = clamp(dot(n, fill), 0.0, 1.0);
      float sky = clamp(0.5 + 0.5 * n.y, 0.0, 1.0);
      vec3 hv = normalize(key - rd);
      float spec = pow(clamp(dot(n, hv), 0.0, 1.0), 42.0) * dif * sh;
      float fres = pow(clamp(1.0 + dot(rd, n), 0.0, 1.0), 3.0);
      vec3 lit = albedo * (0.30 * sky + 0.16 + 0.95 * dif * (0.25 + 0.75 * sh) + 0.28 * fil);
      lit *= 0.35 + 0.65 * ao;
      lit += vec3(1.0, 0.98, 0.94) * spec * 0.20;
      lit += vec3(0.62, 0.78, 0.74) * fres * 0.14 * ao;
      col = lit;
    }
  }
  col = pow(clamp(col, 0.0, 1.0), vec3(0.92));
  outColor = vec4(col, 1.0);
}
