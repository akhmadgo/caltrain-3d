// Sky, clouds, sun, moon, stars, haze, shadow and reflections for the Bay Area. Scene unit: kilometres; x east, y up, z south.
(() => {
  const T = THREE, D = Math.PI / 180, LAT = 37.45 * D, LON = -122.17 * D;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => (x = cl((x - a) / (b - a)), x * x * (3 - 2 * x));

  // ---- tone mapping: Khronos PBR Neutral. It leaves out that curve's dark offset, which oversaturates night. Colours below 0.76 keep their hue and value, so aerial imagery is not regraded.
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\([^}]*\}/, `
vec3 CustomToneMapping( vec3 c ) { c *= toneMappingExposure; float p = max( c.r, max( c.g, c.b ) ); if ( p < .76 ) return c;
  float n = 1. - .0576 / ( p + .24 - .76 ); c *= n / p; return mix( vec3( n ), c, 1. / ( .15 * ( p - n ) + 1. ) ); }`);
  const enc = v => v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055;
  const display = c => { // the same curve on the CPU: r128 applies fog after tone mapping and encoding
    const p = Math.max(...c);
    if (p >= .76) { const n = 1 - .0576 / (p + .24 - .76), g = 1 / (.15 * (p - n) + 1); c = c.map(v => n + (v * n / p - n) * g); }
    return c.map(v => enc(cl(v)));
  };

  // ---- sun and moon positions (low precision almanac, about 0.02 and 0.3 degrees)
  const toLocal = (ra, dec, days) => { // equatorial to [x, y, z]
    const H = (280.16 + 360.9856235 * days) * D + LON - ra, sa = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H);
    const el = Math.asin(sa) / D, ref = el > -1.2 ? .0167 / Math.tan((el + 10.3 / (el + 5.11)) * D) * ss(-1.2, -.5, el) : 0;
    const north = Math.cos(LAT) * Math.sin(dec) - Math.sin(LAT) * Math.cos(dec) * Math.cos(H), east = -Math.cos(dec) * Math.sin(H), k = Math.cos((el + ref) * D) / Math.hypot(north, east);
    return new T.Vector3(east * k, Math.sin((el + ref) * D), -north * k);
  };
  const ecl = (l, b, days) => { const e = (23.439 - 4e-7 * days) * D; return [Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)), Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l))]; };
  const daysOf = ms => ms / 864e5 - 10957.5;
  const sunAt = ms => { const d = daysOf(ms), g = (357.528 + .9856003 * d) * D; return toLocal(...ecl((280.46 + .9856474 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * D, 0, d), d); };
  const moonAt = ms => {
    const d = daysOf(ms), M = (134.963 + 13.064993 * d) * D, F = (93.272 + 13.22935 * d) * D, E = (297.85 + 12.190749 * d) * D, Ms = (357.528 + .9856 * d) * D;
    const l = (218.316 + 13.176396 * d + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * E - M) + .658 * Math.sin(2 * E) + .214 * Math.sin(2 * M) - .186 * Math.sin(Ms)) * D;
    return toLocal(...ecl(l, 5.128 * D * Math.sin(F), d), d);
  };

  // ---- scattering through a spherical atmosphere: Rayleigh, haze (Mie), ozone. Solved on the CPU into a small lookup table.
  const RG = 6360, RT = 6440, BR = [5.8e-3, 13.5e-3, 33.1e-3], BM = 5e-3, BO = [.65e-3, 1.88e-3, .085e-3];
  const dens = h => [Math.exp(-h / 8), Math.exp(-h / 1.2), Math.max(0, 1 - Math.abs(h - 25) / 15)];
  const TH = 32, TM = 96, trans = new Float32Array(TH * TM * 3);
  const exit = (r, mu, R) => -r * mu + Math.sqrt(Math.max(0, R * R - r * r * (1 - mu * mu)));
  const muOf = i => { const t = i / (TM - 1) * 2 - 1; return Math.sign(t) * t * t; };
  for (let i = 0; i < TH; i++) for (let j = 0; j < TM; j++) {
    const r = RG + 80 * (i / (TH - 1)) ** 2, mu = muOf(j), L = exit(r, mu, RT), o = [0, 0, 0], N = 40;
    if (mu < 0 && r * r * (1 - mu * mu) < (RG - 1) ** 2) continue; // the planet blocks it
    for (let k = 0; k < N; k++) { const a = L * (k / N) ** 2, b = L * ((k + 1) / N) ** 2, t = (a + b) / 2, d = dens(Math.max(0, Math.sqrt(r * r + t * t + 2 * r * mu * t) - RG)); for (let c = 0; c < 3; c++) o[c] += d[c] * (b - a); }
    for (let c = 0; c < 3; c++) trans[(i * TM + j) * 3 + c] = Math.exp(-BR[c] * o[0] - BM * 1.1 * o[1] - BO[c] * o[2]);
  }
  const sunT = (h, mu, out) => {
    const y = Math.sqrt(cl(h / 80)) * (TH - 1), x = (Math.sign(mu) * Math.sqrt(Math.abs(mu)) + 1) / 2 * (TM - 1), i = Math.min(TH - 2, y | 0), j = Math.min(TM - 2, x | 0), fy = y - i, fx = x - j;
    for (let c = 0, a = (i * TM + j) * 3, b = a + TM * 3; c < 3; c++, a++, b++) out[c] = (trans[a] * (1 - fx) + trans[a + 3] * fx) * (1 - fy) + (trans[b] * (1 - fx) + trans[b + 3] * fx) * fy;
    return out;
  };
  const tmpA = [0, 0, 0], tmpB = [0, 0, 0];
  // light arriving along one direction for a sun of unit irradiance; mie is returned without its phase
  const ray = (h, sinE, cosE, cosA, sunY, N, out, mie) => {
    out[0] = out[1] = out[2] = mie[0] = mie[1] = mie[2] = 0;
    const sunH = Math.sqrt(1 - sunY * sunY), nu = sinE * sunY + cosE * sunH * cosA, pr = 3 / (16 * Math.PI) * (1 + nu * nu);
    let r0 = RG + h, mu = sinE, start = 0;
    if (r0 > RT) { const q = RT * RT - r0 * r0 * (1 - mu * mu); if (mu > 0 || q < 0) return; start = -r0 * mu - Math.sqrt(q); }
    const g = RG * RG - r0 * r0 * (1 - mu * mu), hit = mu < 0 && g > 0, end = hit ? -r0 * mu - Math.sqrt(g) : exit(r0, mu, RT), L = end - start, pw = hit && h > 5 ? 1 : 2;
    let o0 = 0, o1 = 0, o2 = 0;
    for (let k = 0; k < N; k++) {
      const a = L * (k / N) ** pw, b = L * ((k + 1) / N) ** pw, t = start + (a + b) / 2, dt = b - a, r = Math.sqrt(r0 * r0 + t * t + 2 * r0 * mu * t), hh = Math.max(0, r - RG);
      const d0 = Math.exp(-hh / 8), d1 = Math.exp(-hh / 1.2), d2 = Math.max(0, 1 - Math.abs(hh - 25) / 15), ms = (r0 * sunY + t * nu) / r;
      sunT(hh, ms, tmpA); sunT(hh + 4, Math.min(1, ms + .03), tmpB);
      for (let c = 0; c < 3; c++) {
        const ext = BR[c] * d0 + BM * 1.1 * d1 + BO[c] * d2, tv = Math.exp(-BR[c] * o0 - BM * 1.1 * o1 - BO[c] * o2) * (1 - Math.exp(-ext * dt)) / Math.max(ext, 1e-9);
        out[c] += tv * (BR[c] * d0 * (tmpA[c] * pr + tmpB[c] * .034) + BM * d1 * tmpB[c] * .034); mie[c] += tv * BM * d1 * tmpA[c]; // .034 stands in for light scattered more than once
      }
      o0 += d0 * dt; o1 += d1 * dt; o2 += d2 * dt;
    }
    if (hit) { sunT(0, sunY, tmpA); const sea = [.012, .024, .04]; for (let c = 0; c < 3; c++) out[c] += Math.exp(-BR[c] * o0 - BM * 1.1 * o1 - BO[c] * o2) * sea[c] / Math.PI * (tmpA[c] * Math.max(0, sunY) + .25 * tmpA[c]); }
  };
  const hg = (nu, g) => (1 - g * g) / (4 * Math.PI * (1 + g * g - 2 * g * nu) ** 1.5);
  // sky light on flat ground against sun height
  const IR = []; for (let e = -20; e <= 90; e += e < 10 ? 2 : 10) {
    const s = [0, 0, 0], o = [0, 0, 0], m = [0, 0, 0], sy = Math.sin(e * D), sh = Math.cos(e * D);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const u = (i + .5) / 6, y = Math.sqrt(u), q = Math.sqrt(1 - u), ca = Math.cos((j + .5) / 5 * Math.PI); ray(.01, y, q, ca, sy, 10, o, m); const p = hg(y * sy + q * sh * ca, .76); for (let c = 0; c < 3; c++) s[c] += (o[c] + m[c] * p) * Math.PI / 30; }
    IR.push([e, s]);
  }
  const skyIrr = e => { let i = 0; while (i < IR.length - 2 && IR[i + 1][0] < e) i++; const [a, p] = IR[i], [b, q] = IR[i + 1], f = cl((e - a) / (b - a)); return p.map((v, c) => v * (1 - f) + q[c] * f); };

  // ---- lookup table: azimuth from the sun across, height from the true horizon up (square-root spaced); left half gas, right half haze
  const LW = 24, LH = 64, lutData = new Uint16Array(LW * 2 * LH * 4), lut = new T.DataTexture(lutData, LW * 2, LH, T.RGBAFormat, T.HalfFloatType);
  lut.minFilter = lut.magFilter = T.LinearFilter; const lutF = new Float32Array(LW * 2 * LH * 3);
  const fb = new Float32Array(1), ib = new Uint32Array(fb.buffer), half = v => { fb[0] = v; const x = ib[0], e = (x >>> 23) - 112; return e <= 0 ? (e < -10 ? 0 : ((x & 0x7fffff) | 0x800000) >> (14 - e)) : e > 30 ? 0x7bff : e << 10 | (x >> 13) & 1023; };
  const TWI = [.8, .98, 1.5], solve = (h, sunY) => {
    const tw = .7 * (1 - ss(-.02, .11, sunY)); // twilight overhead reads as blue to the eye
    const dip = Math.acos(RG / (RG + h)), o = [0, 0, 0], m = [0, 0, 0];
    for (let j = 0; j < LH; j++) { const v = (j + .5) / LH * 2 - 1, e = Math.sign(v) * v * v * Math.PI / 2 - dip, s = Math.sin(e), c = Math.cos(e), w = tw * (h > 8 ? 1 : ss(.03, .7, e + dip));
      for (let i = 0; i < LW; i++) { ray(h, s, c, Math.cos(i / (LW - 1) * Math.PI), sunY, 14, o, m); const a = (j * LW * 2 + i), b = a + LW, l = .2126 * o[0] + .7152 * o[1] + .0722 * o[2]; for (let k = 0; k < 3; k++) o[k] += (l * TWI[k] - o[k]) * w; for (let k = 0; k < 3; k++) { lutData[a * 4 + k] = half((lutF[a * 3 + k] = o[k] * 100)); lutData[b * 4 + k] = half((lutF[b * 3 + k] = m[k] * 100)); } } }
    lut.needsUpdate = true; return dip;
  };

  // ---- tileable cloud noise
  const cloudTex = () => {
    const N = 256, f = new Float32Array(N * N), h = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
    let lo = 9, hi = -9;
    for (let o = 0, P = 4, A = .5; o < 6; o++, P *= 2, A *= .5) { const g = Array.from({ length: P * P }, (_, i) => h(i % P, i / P | 0, o));
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * P, v = y / N * P, i = u | 0, j = v | 0, a = u - i, b = v - j, q = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), I = (i + 1) % P, J = (j + 1) % P;
        const n = (g[j * P + i] * (1 - q) + g[j * P + I] * q) * (1 - w) + (g[J * P + i] * (1 - q) + g[J * P + I] * q) * w; f[y * N + x] += A * (o > 1 ? Math.abs(2 * n - 1) : n); } }
    for (const v of f) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    const d = new Uint8Array(N * N * 4); f.forEach((v, i) => d.fill((v - lo) / (hi - lo) * 255, i * 4, i * 4 + 4));
    const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  };

  const V = () => new T.Vector3(), U = {
    uLut: { value: lut }, uNoise: { value: null }, uSun: { value: V() }, uMoon: { value: V() }, uSunC: { value: V() }, uCloudSun: { value: V() }, uCloudAmb: { value: V() }, uNightZ: { value: V() }, uNightH: { value: V() },
    uGround: { value: V() }, uE: { value: 1 }, uDip: { value: 0 }, uLow: { value: 1 }, uCloud: { value: 1 }, uOff: { value: new T.Vector2() }, uMoonK: { value: 0 }, uStar: { value: 0 }, uPx: { value: 1 }, uTurn: { value: new T.Matrix3() }, uEnv: { value: 0 }, uSea: { value: V() },
  };
  const cloudGLSL = `uniform sampler2D uNoise; uniform vec2 uOff; uniform float uCloud;
    vec2 cloudAt( vec3 d ) { return d.xz / ( d.y + .05 ) * 2.4 + uOff; }
    float cover( vec2 p ) { vec2 q = p + ( texture2D( uNoise, p * .11 ).r - .5 ) * .5; return texture2D( uNoise, p * .021 + .37 ).r * .62 + texture2D( uNoise, q * .077 ).r * .3 + texture2D( uNoise, q.yx * .31 ).r * .11; }`;
  const domeMat = env => new T.ShaderMaterial({
    uniforms: Object.assign({}, U, { uEnv: { value: env } }), side: T.DoubleSide, depthWrite: false, depthFunc: T.LessEqualDepth, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ); gl_Position.z = gl_Position.w; }',
    fragmentShader: `precision highp float; varying vec3 vD; uniform sampler2D uLut; uniform vec3 uSun, uMoon, uSunC, uCloudSun, uCloudAmb, uNightZ, uNightH, uGround, uSea; uniform float uE, uDip, uLow, uMoonK, uEnv; ${cloudGLSL}
    void main() {
      vec3 d = normalize( vD ); float nu = dot( d, uSun ), e = asin( clamp( d.y, -1., 1. ) ) + uDip, el = uLow > 0. ? mix( e, max( e, .0015 ), uLow ) : e;
      vec2 a = normalize( d.xz + 1e-6 ), b = normalize( uSun.xz + 1e-6 ); float u = acos( clamp( dot( a, b ), -1., 1. ) ) / 3.14159265;
      vec2 t = vec2( ( u * ${LW - 1}. + .5 ) / ${LW * 2}., .5 + .5 * sign( el ) * sqrt( abs( el ) / 1.5707963 ) );
      vec3 gas = texture2D( uLut, t ).rgb, haze = texture2D( uLut, t + vec2( .5, 0. ) ).rgb;
      float ph = .0795775 * ( .4224 / pow( 1.5776 - 1.52 * nu, 1.5 ) ) + ( uEnv > .5 ? 0. : .0795775 * .25 * ( .0591 / pow( 1.9409 - 1.94 * nu, 1.5 ) ) );
      vec3 c = ( gas + haze * ph ) * uE, sky = c; float up = smoothstep( -.004, .004, e );
      float nh = exp( -max( e, 0. ) * 5. ); c += mix( uNightZ, uNightH, nh ) * mix( .35, 1., max( up, uLow ) );
      c = mix( c, uSea, .88 * smoothstep( .02, .35, -e ) * ( 1. - uLow ) ); // the map is drawn clear, so the sea beyond its edge is too
      if ( uEnv < .5 ) {
        c += uSunC * smoothstep( .9999855, .9999905, nu ) * up;
        float m = dot( d, uMoon ); // moon disc, lit from the sun's side
        if ( m > .9999 && uMoonK > 0. ) { vec3 r = ( d - uMoon * m ) / .0075; float q = dot( r, r ); if ( q < 1. ) { vec3 n = r - uMoon * sqrt( 1. - q ); float sea = texture2D( uNoise, r.xy * .16 + .3 ).r; c += vec3( 1., .96, .88 ) * uMoonK * smoothstep( 1., .86, q ) * smoothstep( -.05, .25, dot( n, uSun ) ) * ( .5 + .75 * sea ) * up; } }
        c += vec3( .5, .6, .8 ) * uMoonK * ( .035 * pow( max( m, 0. ), 900. ) + .012 * pow( max( m, 0. ), 60. ) );
      }
      if ( uCloud > 0. && d.y > .004 ) {
        vec2 p = cloudAt( d ); float n = cover( p ), a1 = smoothstep( .54, .76, n );
        vec2 s = uSun.y > -.12 ? b : normalize( uMoon.xz + 1e-6 ); float th = max( 0., cover( p + s * .32 ) - .54 ) * 3.2 + max( 0., n - .56 ) * 1.6;
        float ci = smoothstep( .45, 1., texture2D( uNoise, mat2( .012, .02, -.03, .009 ) * p + .2 ).r ) * .3; // thin high cloud
        vec3 lit = uCloudAmb * ( 1.15 - .45 * a1 ) + uCloudSun * ( .22 + .78 * exp( -th * 2.4 ) ) * ( .8 + .9 * pow( max( nu, 0. ), 8. ) ) , wisp = uCloudAmb + uCloudSun * ( .55 + 1.2 * pow( max( nu, 0. ), 12. ) );
        float far = smoothstep( .015, .2, d.y ); lit = mix( sky * 1.03 + uNightH, lit, .35 + .65 * far );
        c = mix( c, wisp, ci * far * uCloud * ( 1. - a1 ) ); c = mix( c, lit, a1 * .94 * smoothstep( .01, .1, d.y ) * uCloud );
      }
      if ( uEnv > .5 ) { c = mix( uGround, c, smoothstep( -.03, .02, d.y ) ); c = min( c, vec3( 6. ) ); }
      gl_FragColor = vec4( c, 1. );
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      ${env ? '' : 'gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5 ) / 255.;'}
    }`,
  });

  const starField = () => {
    const N = 1500, p = new Float32Array(N * 3), k = new Float32Array(N * 4); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) { const y = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.sqrt(1 - y * y), w = rnd(); p.set([r * Math.cos(a), y, r * Math.sin(a)], i * 3);
      const m = Math.min(1, .07 * rnd() ** -.55); k.set([.75 + .25 * w, .82 + .06 * w, 1 - .3 * w, m], i * 4); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aK', new T.BufferAttribute(k, 4));
    const pts = new T.Points(g, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      vertexShader: `attribute vec4 aK; varying vec4 vK; uniform mat3 uTurn; uniform float uPx, uStar, uDip; ${cloudGLSL}
        void main() { vec3 d = uTurn * position; float up = smoothstep( .01, .3, d.y + uDip ), c = d.y > .02 ? smoothstep( .54, .7, cover( cloudAt( d ) ) ) * uCloud : 0.;
        vK = vec4( aK.rgb, min( 1., aK.a * 4.5 ) * uStar * up * ( 1. - c ) ); gl_Position = projectionMatrix * vec4( mat3( viewMatrix ) * d, 1. ); gl_Position.z = gl_Position.w; gl_PointSize = uPx * ( 1.5 + 2.2 * aK.a ); }`,
      fragmentShader: 'varying vec4 vK; void main(){ float r = length( gl_PointCoord - .5 ) * 2.; gl_FragColor = vec4( vK.rgb * vK.a * smoothstep( 1., .2, r ), 1. ); }' }));
    pts.frustumCulled = false; pts.renderOrder = -1000; pts.matrixAutoUpdate = false; return pts;
  };

  const texels = Math.min(innerWidth, innerHeight) < 600 ? 1024 : 2048; // phones get a lighter shadow
  let scene, R, fog, light, hemi, stars, pm, envScene, envRT = null, envAt = -1e9, envKey = null, solved = [999, 9], solvedAt = 0, dip = 0, tick = 0, anchor = null, wide = false, shadowOn = null;
  const X = V(), Y = V(), c3 = V(), dirL = new T.Vector3(0, 1, 0), S0 = 2.6, sm = [0, 0, 0];
  // radiance near the horizon in a compass direction, matching the shader
  const horizon = (cosA, h) => {
    const j = h < 3 ? LH / 2 + 1 : LH / 2 - 3, i = Math.round(Math.acos(cl(cosA, -1, 1)) / Math.PI * (LW - 1)), a = (j * LW * 2 + i) * 3, b = a + LW * 3, s = U.uSun.value, p = hg(cosA * Math.hypot(s.x, s.z), .76);
    for (let c = 0; c < 3; c++) sm[c] = (lutF[a + c] + lutF[b + c] * p) * U.uE.value + U.uNightH.value.getComponent(c); return sm.slice();
  };

  window.Atmosphere = {
    night: 0, sunDirection: U.uSun.value, moonDirection: U.uMoon.value, sunAt, moonAt,
    init(scene_, renderer) {
      scene = scene_; R = renderer; R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.CustomToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
      U.uNoise.value = cloudTex(); scene.background = null; scene.fog = fog = new T.FogExp2(0x9fb8cc, .02);
      const dome = env => { const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), domeMat(env)); m.frustumCulled = false; m.renderOrder = 1000; m.matrixAutoUpdate = false; return m; };
      this.dome = dome(0); this.stars = stars = starField(); hemi = this.hemi = new T.HemisphereLight(0xffffff, 0x888888, 1); light = this.light = new T.DirectionalLight(0xffffff, 1);
      // castShadow never changes: toggling it would recompile every material. "Off" parks the shadow box away from everything.
      light.castShadow = true; light.shadow.mapSize.set(texels, texels); light.shadow.radius = 1.6; light.shadow.bias = -.00004; light.shadow.normalBias = .00006; light.shadow.autoUpdate = false; tick = 0;
      scene.add(this.dome, stars, hemi, light, light.target); envScene = new T.Scene(); envScene.add(dome(1)); pm = new T.PMREMGenerator(R);
    },
    update({ ms, camera, target, distance }) {
      const sun = U.uSun.value.copy(sunAt(ms)), moon = U.uMoon.value.copy(moonAt(ms)), el = Math.asin(sun.y) / D, h = cl(camera.position.y, .002, 500), night = this.night = 1 - ss(-7, 3, el);
      const now = performance.now(), ds = Math.abs(el - solved[0]) / .04, dh = Math.abs(Math.log((h + 2) / (solved[1] + 2))) / .05;
      if (Math.max(ds, dh) > 10 || (Math.max(ds, dh) > 1 && now - solvedAt > 120)) { dip = solve(h, sun.y); solved = [el, h]; solvedAt = now; }
      // how bright the scene is, and an eye-like adaptation applied to the light itself, so lamps and signs keep their own brightness
      const Ts = sunT(0, sun.y, [0, 0, 0]), vis = ss(-.9, .3, el), lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2], irr = skyIrr(el), flat = Ts.map((v, c) => S0 * (v * vis * Math.max(0, sun.y) + irr[c]));
      { const l = lum(irr), w = .8 * (1 - ss(-1, 7, el)); irr.forEach((v, c) => irr[c] = v * (1 - w) + l * TWI[c] * w); } // the eye reads twilight shade as blue
      const I = Math.max(lum(flat), 1e-7), A = 1.15 / 1.3 * (1.3 / I) ** .62 * ss(-19, -11, el), dark = 1 - ss(-12, -4, el), full = (1 - sun.dot(moon)) / 2, low = 1 - .42 * ss(-5, 1, el) * (1 - ss(7, 24, el)), ml = dark * ss(-.02, .15, moon.y) * full ** 1.5;
      U.uE.value = Math.PI * S0 * A * low / 100; U.uSea.value.set(flat[0] * .012 * A + .0015 * dark, flat[1] * .035 * A + .003 * dark, flat[2] * .075 * A + .007 * dark); U.uDip.value = dip; U.uLow.value = 1 - ss(1, 12, h);
      U.uSunC.value.fromArray(Ts).multiplyScalar(Math.min(A, 5) * 45 * vis);
      U.uNightZ.value.set(.0025 + .003 * ml, .0042 + .006 * ml, .0095 + .0125 * ml).multiplyScalar(dark); U.uNightH.value.set(.02, .019, .024).multiplyScalar(dark * (1 - .6 * ss(2, 60, h)));
      U.uMoonK.value = (.12 + .9 * dark) * ss(-.02, .06, moon.y); U.uStar.value = dark * (1 - .45 * ml); U.uPx.value = R.getPixelRatio();
      const ct = sunT(3, sun.y + .03, [0, 0, 0]); // cloud tops see the sun a little longer
      U.uCloudSun.value.fromArray(ct).multiplyScalar(S0 * A * low * .62 * ss(-7, 1, el)); U.uCloudSun.value.add(c3.set(.06, .075, .105).multiplyScalar(ml));
      U.uCloudAmb.value.fromArray(irr).multiplyScalar(S0 * A * low * 1.1); U.uCloudAmb.value.add(c3.set(.013, .012, .012).multiplyScalar(dark));
      U.uCloud.value = 1 - ss(.7, 2.2, h); const w = ms / 1000 * .007 % 1e4; U.uOff.value.set((camera.position.x + w) % 1000, (camera.position.z + w * .35) % 1000);
      stars.visible = dark > .01; if (stars.visible) { const a = (280.46 + 360.9856235 * daysOf(ms)) % 360 * D + LON, p = new T.Vector3(0, Math.sin(LAT), -Math.cos(LAT)); U.uTurn.value.setFromMatrix4(new T.Matrix4().makeRotationAxis(p, -a)); }

      // one light: the sun, then the moon (or, with no moon up, a faint glow from above)
      const day = el > -3; if (day) { dirL.copy(sun); const k = Math.max(...Ts, 1e-6); light.color.setRGB(Ts[0] / k, Ts[1] / k, Ts[2] / k); light.intensity = S0 * k * Math.min(A, 2.4) * vis; }
      else { dirL.copy(moon); if (moon.y < .1) dirL.y = .1; dirL.normalize(); light.color.setRGB(.62, .76, 1); light.intensity = .3 * ml; }
      if (dirL.y < .02) dirL.y = .02;
      const sky = irr.map(v => v * S0 * A * .8), g = flat.map((v, c) => v * A * .16 * [1, .93, .82][c]);
      hemi.intensity = 1 + 7 * dark * ss(.1, .3, distance) * (1 - ss(2, 8, distance)); /* brighter night when following a train from above, so it can be seen */ hemi.color.setRGB(sky[0] + (.014 + .008 * ml) * dark, sky[1] + (.018 + .014 * ml) * dark, sky[2] + (.032 + .026 * ml) * dark); hemi.groundColor.setRGB(g[0] + .016 * dark, g[1] + .013 * dark, g[2] + .01 * dark);
      U.uGround.value.set(g[0] * 1.1 + .008 * dark, g[1] * 1.1 + .007 * dark, g[2] * 1.1 + .007 * dark);

      // haze: heavy enough at ground level that distance dissolves into the horizon, thin enough that the overview stays clear
      camera.getWorldDirection(X); const n = Math.hypot(X.x, X.z) || 1, sn = Math.hypot(sun.x, sun.z) || 1, up = ss(8, 60, h), sea = U.uSea.value.toArray(), hz = display(horizon((X.x * sun.x + X.z * sun.z) / n / sn, h).map((v, c) => v * (1 - up) + sea[c] * 1.6 * up));
      fog.color.setRGB(...hz); fog.density = Math.min(.11, .16 / Math.max(distance, h, .01));

      // shadow box, held to whole shadow texels around an anchor so edges do not crawl as the target moves
      const on = distance < 1.5 && light.intensity > .02; if (wide ? distance < .5 : distance > .6) wide = !wide;
      const cam = light.shadow.camera, s = wide ? .42 : .21;
      if (on) {
        if (!anchor || anchor.distanceTo(target) > .15) anchor = target.clone();
        X.set(0, 1, 0).cross(dirL).normalize(); Y.crossVectors(dirL, X); const tx = 2 * s / texels, q = c3.copy(target).sub(anchor), a = Math.round(q.dot(X) / tx) * tx, b = Math.round(q.dot(Y) / tx) * tx, z = q.dot(dirL);
        light.target.position.copy(anchor).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(dirL, z); light.position.copy(light.target.position).addScaledVector(dirL, 1);
        if (cam.right !== s) { cam.left = cam.bottom = -s; cam.right = cam.top = s; cam.near = .01; cam.far = 2; cam.updateProjectionMatrix(); tick = 0; }
        if (tick++ % 2 === 0) light.shadow.needsUpdate = true; // every other frame is enough, and halves the cost
      } else {
        light.target.position.copy(target); light.position.copy(target).addScaledVector(dirL, 1);
        if (shadowOn !== false) { cam.left = cam.bottom = -1e-5; cam.right = cam.top = 1e-5; cam.near = .01; cam.far = .0101; cam.updateProjectionMatrix(); light.shadow.needsUpdate = true; }
      }
      shadowOn = on; light.updateMatrixWorld(); light.target.updateMatrixWorld();

      // reflections: redrawn when the sun has moved 1.5 degrees, at most every 2 s
      if (envKey === null || (Math.abs(el - envKey) > 1.5 && now - envAt > 2000)) { envAt = now; envKey = el; const old = envRT; envRT = pm.fromScene(envScene, 0, .1, 100); scene.environment = envRT.texture; if (old) old.dispose(); }
    },
  };
})();
