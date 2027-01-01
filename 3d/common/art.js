// 3D版：キャラ・敵・おかし・飾り・あいぼう・しかけ・コインの3Dモデル（ふんわりフェルト）。
// 2D版（試作/index.html）の絵と同じ名前で作る（体_うさぎ・目_まる・飾り_ベル・クリスマス_プレゼント など）。
// 使い方： const A = buildArt(THREE, {RoundedBoxGeometry, DecalGeometry, mergeVertices})
// 1マス＝1。マスの中心の地面が原点。キャラは +z（カメラ）を向く。
window.buildArt = function (THREE, { RoundedBoxGeometry, DecalGeometry, mergeVertices }) {
  const INK = '#2b1d3a';
  const WHITE = new THREE.Color('#ffffff');

  // ---------- 材質 ----------
  const matCache = {};
  function felt(color, extra = {}) {
    const key = color + JSON.stringify(extra);
    if (matCache[key]) return matCache[key];
    const c = new THREE.Color(color);
    return matCache[key] = new THREE.MeshPhysicalMaterial({
      color: c, roughness: 0.95, sheen: 1, sheenRoughness: 0.7, sheenColor: c.clone().lerp(WHITE, 0.6), ...extra,
    });
  }
  const glow = (color, k = 1.4) => felt(color, { emissive: new THREE.Color(color), emissiveIntensity: k });
  const shiny = (color) => { const key = 'shiny' + color; return matCache[key] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.6 }); };
  const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
  const at = (o, x, y, z, s) => { o.position.set(x, y, z); if (s != null) (typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s)); return o; };
  const sph = (r = 1, w = 24, h = 16) => new THREE.SphereGeometry(r, w, h);
  const rbox = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
  const cyl = (rt, rb, h, n = 24) => new THREE.CylinderGeometry(rt, rb, h, n);
  const group = (...kids) => { const g = new THREE.Group(); kids.forEach(k => g.add(k)); return g; };
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const canvasTex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // 名前の頭（体_ 目_ など）をとる
  const bare = n => n ? String(n).replace(/^(体|目|口|飾り|おかし|あいぼう)_/, '') : n;

  // ---------- 星・ハートなどの形 ----------
  function starShape(r1, r2, n = 5) {
    const s = new THREE.Shape();
    for (let i = 0; i <= n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    return s;
  }
  function heartShape(r) {
    const s = new THREE.Shape();
    s.moveTo(0, -r); s.bezierCurveTo(r * 1.2, -r * 0.2, r * 1.0, r * 0.9, 0, r * 0.45); s.bezierCurveTo(-r * 1.0, r * 0.9, -r * 1.2, -r * 0.2, 0, -r);
    return s;
  }
  const extrude = (shape, depth, bevel = 0.02) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, -depth / 2); return g; };

  // ---------- おばけの体 ----------
  const BODY_GEO = (() => {
    const R = 0.78, H = 1.0, pts = [];
    for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * R, H + Math.cos(a) * R * 0.85)); }
    [[1.0,0.78],[1.02,0.55],[1.06,0.36],[1.11,0.2],[1.15,0.09],[1.16,0.03],[1.12,0.0],[1.02,0.02],[0.85,0.1],[0.55,0.18],[0.0,0.21]]
      .forEach(([r, y]) => pts.push(new THREE.Vector2(r * R, y)));
    pts.reverse();
    let g = new THREE.LatheGeometry(pts, 72);
    g.deleteAttribute('normal'); g.deleteAttribute('uv');
    g = mergeVertices(g, 1e-4);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y < 0.5) { const w = Math.pow(1 - y / 0.5, 2.2); p.setY(i, y - 0.11 * (0.5 + 0.5 * Math.cos(Math.atan2(x, z) * 7)) * w); }
    }
    g.computeVertexNormals();
    return g;
  })();
  const FACE_SIZE = new THREE.Vector3(1.2, 0.86, 1.0);
  const FACE_GEO = (() => { const m = new THREE.Mesh(BODY_GEO); m.updateMatrixWorld(); return new DecalGeometry(m, new THREE.Vector3(0, 0.96, 0.8), new THREE.Euler(), FACE_SIZE); })();

  // 顔（目・口・ほっぺ）を canvas に描く。extra：サンタの肌とひげ／トナカイの口もと
  function drawFace(ctx, W, H, eye, mouth, extra) {
    ctx.clearRect(0, 0, W, H);
    const u = H, ey = 0.34 * H, lx = 0.32 * W, rx = 0.68 * W, mx = 0.5 * W, my = 0.74 * H;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK;
    if (extra === 'サンタ') {
      ctx.fillStyle = '#ffd9bd'; ctx.beginPath(); ctx.ellipse(mx, 0.42 * H, 0.42 * W, 0.36 * H, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffaf3'; ctx.beginPath(); ctx.moveTo(0.1 * W, 0.56 * H);
      ctx.quadraticCurveTo(0.5 * W, 0.5 * H, 0.9 * W, 0.56 * H); ctx.quadraticCurveTo(0.86 * W, 1.0 * H, 0.5 * W, 1.02 * H); ctx.quadraticCurveTo(0.14 * W, 1.0 * H, 0.1 * W, 0.56 * H); ctx.fill();
    }
    if (extra === 'トナカイ') { ctx.fillStyle = '#f4dcb4'; ctx.beginPath(); ctx.ellipse(mx, 0.75 * H, 0.27 * W, 0.24 * H, 0, 0, Math.PI * 2); ctx.fill(); }
    for (const cx of [0.13 * W, 0.87 * W]) {
      const gr = ctx.createRadialGradient(cx, 0.58 * H, 0, cx, 0.58 * H, 0.1 * u);
      gr.addColorStop(0, 'rgba(255,120,150,0.6)'); gr.addColorStop(1, 'rgba(255,120,150,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, 0.58 * H, 0.12 * u, 0.08 * u, 0, 0, Math.PI * 2); ctx.fill();
    }
    const line = (pts, w) => { ctx.lineWidth = w * u; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
    const dot = (x, y, r) => {
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x, y, r * u, r * 1.12 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 0.035 * u, y - 0.045 * u, 0.034 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 0.03 * u, y + 0.035 * u, 0.015 * u, 0, Math.PI * 2); ctx.fill();
    };
    const d = 0.07 * u;
    switch (eye) {
      case 'まる': dot(lx, ey, 0.1); dot(rx, ey, 0.1); break;
      case 'ぎゅっ': line([[lx - d, ey - d], [lx + d * 0.7, ey], [lx - d, ey + d]], 0.045); line([[rx + d, ey - d], [rx - d * 0.7, ey], [rx + d, ey + d]], 0.045); break;
      case 'ちがい': dot(lx, ey, 0.1); line([[rx - d, ey], [rx + d, ey]], 0.045); line([[rx, ey - d], [rx, ey + d]], 0.045); break;
      case 'さんぼん': for (const cx of [lx, rx]) for (let k = -1; k <= 1; k++) line([[cx + k * 0.045 * u - 0.02 * u, ey + d], [cx + k * 0.045 * u + 0.025 * u, ey - d]], 0.028); break;
      case 'ひとつ目': {
        ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(mx, ey, 0.17 * u, 0.11 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd23c'; ctx.beginPath(); ctx.ellipse(mx, ey, 0.145 * u, 0.088 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(mx, ey, 0.028 * u, 0.07 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx - 0.07 * u, ey - 0.03 * u, 0.022 * u, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'ねむい': line([[lx - d, ey], [lx + d, ey]], 0.04); line([[rx - d, ey], [rx + d, ey]], 0.04); break;
      case 'おこり': line([[lx - d, ey - d * 0.8], [lx + d, ey + d * 0.2]], 0.045); line([[rx + d, ey - d * 0.8], [rx - d, ey + d * 0.2]], 0.045);
        dot(lx + 0.01 * u, ey + 0.06 * u, 0.045); dot(rx - 0.01 * u, ey + 0.06 * u, 0.045); break;
      default: dot(lx, ey, 0.1); dot(rx, ey, 0.1);
    }
    const red = '#7a1f35', pink = '#ff6f8e', m = 0.08 * u;
    switch (mouth) {
      case 'ひと': line([[mx - m, my + m * 0.5], [mx, my - m * 0.4], [mx + m, my + m * 0.5]], 0.035); break;
      case 'は': {
        ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(mx - 0.13 * u, my - 0.06 * u, 0.26 * u, 0.12 * u, 0.03 * u); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(mx - 0.115 * u, my - 0.045 * u, 0.23 * u, 0.09 * u, 0.02 * u); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 0.014 * u; ctx.beginPath(); ctx.moveTo(mx - 0.115 * u, my); ctx.lineTo(mx + 0.115 * u, my);
        for (let k = -2; k <= 2; k++) { ctx.moveTo(mx + k * 0.046 * u, my - 0.045 * u); ctx.lineTo(mx + k * 0.046 * u, my + 0.045 * u); } ctx.stroke(); break;
      }
      case 'いち': line([[mx - m, my], [mx + m, my]], 0.035); break;
      case 'さんかく': ctx.fillStyle = red; ctx.beginPath(); ctx.moveTo(mx, my - 0.06 * u); ctx.lineTo(mx + 0.065 * u, my + 0.06 * u); ctx.lineTo(mx - 0.065 * u, my + 0.06 * u); ctx.closePath(); ctx.fill(); break;
      case 'まる': ctx.fillStyle = red; ctx.beginPath(); ctx.ellipse(mx, my, 0.06 * u, 0.055 * u, 0, 0, Math.PI * 2); ctx.fill(); break;
      case 'ハート': {
        ctx.fillStyle = pink; const r = 0.06 * u; ctx.beginPath(); ctx.moveTo(mx, my + r * 1.2);
        ctx.bezierCurveTo(mx + r * 1.9, my, mx + r * 1.2, my - r * 1.4, mx, my - r * 0.4); ctx.bezierCurveTo(mx - r * 1.2, my - r * 1.4, mx - r * 1.9, my, mx, my + r * 1.2); ctx.fill(); break;
      }
      case 'にっこり': default: {
        ctx.fillStyle = red; ctx.beginPath(); ctx.moveTo(mx - 0.09 * u, my - 0.035 * u); ctx.lineTo(mx + 0.09 * u, my - 0.035 * u);
        ctx.quadraticCurveTo(mx + 0.09 * u, my + 0.08 * u, mx, my + 0.08 * u); ctx.quadraticCurveTo(mx - 0.09 * u, my + 0.08 * u, mx - 0.09 * u, my - 0.035 * u); ctx.fill();
        ctx.save(); ctx.clip(); ctx.fillStyle = pink; ctx.beginPath(); ctx.ellipse(mx, my + 0.075 * u, 0.055 * u, 0.04 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
  }
  const faceCache = {};
  function faceMat(eye, mouth, extra) {
    const key = eye + mouth + extra;
    if (faceCache[key]) return faceCache[key];
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * FACE_SIZE.y / FACE_SIZE.x);
    drawFace(cv.getContext('2d'), cv.width, cv.height, eye, mouth, extra);
    return faceCache[key] = new THREE.MeshStandardMaterial({ map: canvasTex(cv), transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false });
  }

  // ---------- 飾り（あたま・もちもの）：高さ 約0.5 の大きさで作る ----------
  function bow(color, pointed) {
    const m = felt(color), g = new THREE.Group();
    for (const s of [-1, 1]) {
      const w = mesh(sph(), m); w.scale.set(0.16, 0.11, 0.07); w.position.set(s * 0.13, 0, 0); w.rotation.z = s * 0.35; g.add(w);
      if (pointed) { const t = mesh(cyl(0.02, 0.045, 0.2, 10), m); t.position.set(s * 0.06, -0.13, 0.01); t.rotation.z = s * 0.35; g.add(t); }
    }
    g.add(at(mesh(sph(0.06, 16, 12), felt(new THREE.Color(color).multiplyScalar(0.85).getStyle())), 0, 0, 0.03));
    return g;
  }
  function santaHat(s = 1) {
    const g = new THREE.Group();
    const cone = mesh(new THREE.ConeGeometry(0.26, 0.5, 28), felt('#e0463c')); cone.position.y = 0.27; cone.rotation.z = -0.35; g.add(cone);
    g.add(at(mesh(new THREE.TorusGeometry(0.25, 0.07, 10, 28), felt('#fffaf3')), 0, 0.04, 0)); g.children[1].rotation.x = Math.PI / 2;
    g.add(at(mesh(sph(0.08, 16, 12), felt('#fffaf3')), 0.17, 0.48, 0));
    g.scale.setScalar(s);
    return g;
  }
  function holly() {
    const g = new THREE.Group(), leaf = felt('#3f9a4a');
    for (const s of [-1, 1]) { const l = mesh(sph(), leaf); l.scale.set(0.16, 0.06, 0.03); l.position.set(s * 0.12, 0.02, 0); l.rotation.z = s * 0.35; g.add(l); }
    for (const [x, y] of [[-0.04, -0.02], [0.05, -0.03], [0, 0.05]]) g.add(at(mesh(sph(0.05, 14, 10), felt('#e0333c')), x, y, 0.03));
    return g;
  }
  const starGeo = extrude(starShape(0.22, 0.1), 0.06, 0.025);
  const star = (color = '#ffd34d') => { const g = new THREE.Group(); g.add(mesh(starGeo, felt(color, { emissive: new THREE.Color(color), emissiveIntensity: 0.15 }))); return g; };
  function jackLantern(kind) {
    // かぼちゃのランタン（て・おけ／しかく／ぎざぎざ）
    const g = new THREE.Group(), o = felt('#ff9a3c'), ink = felt('#4a2a18');
    if (kind === 'しかく') g.add(mesh(rbox(0.34, 0.3, 0.3, 0.06), o));
    else for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, s = mesh(sph(1, 16, 12), o); s.scale.set(0.12, 0.15, 0.15); s.position.set(Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08); s.rotation.y = -a; g.add(s); }
    const faceZ = kind === 'しかく' ? 0.155 : 0.2;
    for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.035, 0.05, 3), ink, false); e.position.set(s * 0.06, 0.03, faceZ); e.rotation.x = Math.PI / 2; g.add(e); }
    const mth = mesh(rbox(kind === 'ぎざぎざ' ? 0.16 : 0.12, 0.03, 0.02, 0.008), ink, false); mth.position.set(0, -0.05, faceZ); g.add(mth);
    if (kind === 'ぎざぎざ') for (let k = -1; k <= 1; k++) g.add(at(mesh(sph(0.05, 10, 8), felt('#5fbf5a')), k * 0.06, 0.15, 0));
    else { const h = mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 20, Math.PI), felt('#8a5a3c')); h.position.y = 0.12; g.add(h); }
    return g;
  }
  function present(w = 0.3, c1 = '#e0463c', c2 = '#58b85a') {
    const g = new THREE.Group();
    g.add(mesh(rbox(w, w * 0.9, w, 0.04), felt(c1)));
    g.add(mesh(rbox(w * 1.02, w * 0.92, w * 0.18, 0.02), felt(c2)));
    g.add(mesh(rbox(w * 0.18, w * 0.92, w * 1.02, 0.02), felt(c2)));
    const b = bow(c2, false); b.scale.setScalar(w * 1.6); b.position.y = w * 0.5; g.add(b);
    return g;
  }
  function bell(s = 1) {
    const g = new THREE.Group();
    const pts = [[0, 0.22], [0.05, 0.21], [0.09, 0.16], [0.11, 0.06], [0.14, -0.04], [0.19, -0.1], [0.18, -0.12], [0, -0.12]].map(([x, y]) => new THREE.Vector2(x, y));
    g.add(mesh(new THREE.LatheGeometry(pts, 28), shiny('#f2c23a')));
    g.add(at(mesh(sph(0.045, 12, 8), shiny('#c89420')), 0, -0.14, 0));
    const b = bow('#e0333c', false); b.scale.setScalar(0.5); b.position.set(0, 0.22, 0.05); g.add(b);
    g.scale.setScalar(s);
    return g;
  }
  function sock() {
    const g = new THREE.Group(), r = felt('#e0463c');
    g.add(at(mesh(cyl(0.08, 0.08, 0.26, 16), r), 0, 0.05, 0));
    const foot = mesh(new THREE.CapsuleGeometry(0.08, 0.1, 6, 12), r); foot.rotation.z = Math.PI / 2; foot.position.set(0.06, -0.1, 0); g.add(foot);
    g.add(at(mesh(cyl(0.095, 0.095, 0.08, 16), felt('#fffaf3')), 0, 0.2, 0));
    return g;
  }
  function cane() {
    const g = new THREE.Group();
    const path = new THREE.CurvePath();
    path.add(new THREE.LineCurve3(new THREE.Vector3(0, -0.25, 0), new THREE.Vector3(0, 0.12, 0)));
    path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(-0.12, 0.24, 0)));
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
    const x = cv.getContext('2d'); x.fillStyle = '#fffaf3'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#e0333c';
    for (let i = -4; i < 20; i++) { x.beginPath(); x.moveTo(0, i * 24); x.lineTo(64, i * 24 + 20); x.lineTo(64, i * 24 + 32); x.lineTo(0, i * 24 + 12); x.fill(); }
    const t = canvasTex(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3);
    g.add(mesh(new THREE.TubeGeometry(path, 40, 0.035, 12), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })));
    return g;
  }

  // ---------- おかし（6種）：ゲームでは地面に置く ----------
  const CANDIES = ['おにぎり', 'ぐるぐる', 'クッキー', '板チョコ', 'しかく', 'わたあめ'];
  function candyShape(kind) {
    const g = new THREE.Group();
    if (kind === 'おにぎり') {
      const sh = new THREE.Shape(), r = 0.17;
      const P = [0, 1, 2].map(i => { const a = Math.PI / 2 + i * Math.PI * 2 / 3; return [Math.cos(a) * r, Math.sin(a) * r]; });
      sh.moveTo((P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2);
      for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3]; sh.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
      g.add(mesh(extrude(sh, 0.08, 0.04), felt('#fffaf2')));
      g.add(at(mesh(rbox(0.15, 0.11, 0.2, 0.02), felt('#2f3b33')), 0, -0.08, 0));
    } else if (kind === 'ぐるぐる') {
      const disc = mesh(cyl(0.16, 0.16, 0.07, 40), felt('#ff7fb0')); disc.rotation.x = Math.PI / 2; disc.position.y = 0.05; g.add(disc);
      for (const [r, c] of [[0.11, '#ffffff'], [0.055, '#ffe066']]) { const t = mesh(new THREE.TorusGeometry(r, 0.018, 10, 40), felt(c), false); t.position.set(0, 0.05, 0.04); g.add(t); }
      g.add(at(mesh(cyl(0.018, 0.018, 0.2, 10), felt('#ffffff')), 0, -0.18, 0));
    } else if (kind === 'クッキー') {
      const c = mesh(cyl(0.16, 0.16, 0.07, 40), felt('#d9a35f')); c.rotation.x = Math.PI / 2; g.add(c);
      const chip = felt('#5a3322'), r = rng(7);
      for (let i = 0; i < 7; i++) { const a = r() * Math.PI * 2, d = 0.03 + r() * 0.1; g.add(at(mesh(sph(0.022, 10, 8), chip, false), Math.cos(a) * d, Math.sin(a) * d, 0.035)); }
    } else if (kind === '板チョコ') {
      g.add(mesh(rbox(0.24, 0.32, 0.06, 0.02), felt('#7a4328')));
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.add(at(mesh(rbox(0.09, 0.08, 0.03, 0.012), felt('#8d5434'), false), -0.05 + i * 0.1, 0.09 - j * 0.09, 0.035));
      g.add(at(mesh(rbox(0.27, 0.15, 0.09, 0.02), felt('#e0463c')), 0, -0.1, 0));
      g.add(at(mesh(rbox(0.275, 0.035, 0.095, 0.01), felt('#ffd34d'), false), 0, -0.08, 0));
    } else if (kind === 'しかく') {
      g.add(mesh(rbox(0.32, 0.24, 0.06, 0.03), felt('#d9a35f')));
      g.add(at(mesh(rbox(0.22, 0.14, 0.03, 0.015), felt('#c68a45'), false), 0, 0, 0.03));
      for (const [x, y] of [[-0.12, 0.08], [0.12, 0.08], [-0.12, -0.08], [0.12, -0.08]]) g.add(at(mesh(sph(0.012, 8, 6), felt('#8a5a2c'), false), x, y, 0.032));
    } else { // わたあめ
      const p = felt('#ffb8dc'), r = rng(3);
      for (let i = 0; i < 9; i++) g.add(at(mesh(sph(0.07 + r() * 0.03, 14, 10), p), (r() - 0.5) * 0.2, 0.08 + (r() - 0.5) * 0.14, (r() - 0.5) * 0.08));
      g.add(at(mesh(cyl(0.016, 0.016, 0.22, 8), felt('#c98a4a')), 0, -0.14, 0));
    }
    return g;
  }
  function candy(kind) {
    const root = new THREE.Group(), g = candyShape(kind); root.add(g);
    g.position.y = 0.3; g.rotation.x = -0.4; g.scale.setScalar(1.45);
    root.userData = { inner: g };
    return root;
  }

  // 飾りの名前 → モデル（高さ0.5ぐらい）
  function accessory(name) {
    const n = bare(name);
    if (CANDIES.includes(n)) { const g = candyShape(n); g.scale.setScalar(1.3); return group(g); }
    switch (n) {
      case 'リボン_とがり': return bow('#ff8fc8', true);
      case 'リボン_まる': return bow('#8f7cf0', false);
      case 'サンタぼうし': return santaHat(0.9);
      case 'ヒイラギ': return holly();
      case 'ほし': return star();
      case 'ランタン_ておけ': return jackLantern('ておけ');
      case 'ランタン_しかく': return jackLantern('しかく');
      case 'ランタン_ぎざぎざ': return jackLantern('ぎざぎざ');
      case 'プレゼント': return present(0.3);
      case 'ベル': return bell();
      case 'くつした': return sock();
      case 'ステッキ': return cane();
    }
    return new THREE.Group();
  }

  // ---------- おばけ ----------
  // look = {body:'体_うさぎ', eye:'目_まる', mouth:'口_ひと', head, hand}（頭の「体_」などは なくてもよい。色は color）
  function ghost(look = {}) {
    const body = bare(look.body) || 'まる', eye = bare(look.eye) || 'まる', mouth = bare(look.mouth) || 'ひと';
    const root = new THREE.Group(), g = new THREE.Group();
    g.scale.setScalar(0.52); root.add(g);
    const bodyColor = look.color || { サンタ: '#e0463c', トナカイ: '#b57a48' }[body] || '#fff8ee';
    const bodyMat = felt(bodyColor), pink = felt('#ffaac4'), brown = felt('#d9a066'), dark = felt('#3a2a3a');
    g.add(mesh(BODY_GEO, bodyMat));
    g.add(new THREE.Mesh(FACE_GEO, faceMat(eye, mouth, body === 'サンタ' || body === 'トナカイ' ? body : '')));
    if (body === 'うさぎ') for (const s of [-1, 1]) {
      const ear = mesh(new THREE.CapsuleGeometry(0.14, 0.52, 8, 20), bodyMat);
      ear.scale.z = 0.7; ear.position.set(s * 0.27, 1.98, -0.05); ear.rotation.z = -s * 0.16; g.add(ear);
      const inn = mesh(new THREE.CapsuleGeometry(0.075, 0.38, 8, 12), pink, false); inn.scale.z = 0.5; inn.position.set(0, 0.02, 0.135); ear.add(inn);
    }
    if (body === 'ねこ') for (const s of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(0.25, 0.5, 32), bodyMat); ear.position.set(s * 0.43, 1.62, 0); ear.rotation.z = -s * 0.38; g.add(ear);
      const inn = mesh(new THREE.ConeGeometry(0.14, 0.3, 24), pink, false); inn.scale.z = 0.4; inn.position.set(0, -0.04, 0.16); ear.add(inn);
    }
    if (body === 'いぬ') {
      for (const s of [-1, 1]) { const ear = mesh(sph(1, 32, 16), brown); ear.scale.set(0.24, 0.46, 0.13); ear.position.set(s * 0.76, 1.2, 0.05); ear.rotation.z = s * 0.3; g.add(ear); }
      g.add(at(mesh(sph(0.07, 24, 12), dark), 0, 0.95, 0.79, [1.35, 0.9, 0.8]));
    }
    if (body === 'サンタ') {
      const hat = santaHat(2.1); hat.position.set(0, 1.55, 0); g.add(hat);
      const belt = mesh(new THREE.TorusGeometry(0.81, 0.06, 10, 48), felt('#2b2230')); belt.rotation.x = Math.PI / 2; belt.position.y = 0.42; g.add(belt);
      g.add(at(mesh(rbox(0.2, 0.15, 0.06, 0.02), shiny('#f2c23a')), 0, 0.42, 0.84));
    }
    if (body === 'トナカイ') {
      g.add(at(mesh(sph(0.1, 20, 14), felt('#e0333c', { emissive: new THREE.Color('#e0333c'), emissiveIntensity: 0.25 })), 0, 0.88, 0.82));
      const ant = felt('#7a5232');
      for (const s of [-1, 1]) {
        const a = new THREE.Group(); a.position.set(s * 0.35, 1.62, -0.05); a.rotation.z = -s * 0.3; g.add(a);
        a.add(at(mesh(cyl(0.05, 0.06, 0.55, 10), ant), 0, 0.27, 0));
        for (const [y, r] of [[0.2, 0.9], [0.38, 0.8]]) { const b = mesh(cyl(0.035, 0.045, 0.28, 8), ant); b.position.set(s * 0.1, y, 0); b.rotation.z = -s * r; a.add(b); }
        const ear = mesh(sph(1, 16, 10), felt('#b57a48')); ear.scale.set(0.2, 0.09, 0.08); ear.position.set(s * 0.72, 1.28, 0); ear.rotation.z = s * 0.3; g.add(ear);
      }
    }
    const arms = [];
    for (const s of [-1, 1]) {
      const arm = mesh(sph(1, 24, 12), bodyMat); arm.scale.set(0.17, 0.12, 0.12); arm.position.set(s * 0.86, 0.62, 0.12); g.add(arm); arms.push(arm);
    }
    if (look.head) { const a = accessory(look.head); a.position.set(0.42, 1.72, 0.25); a.rotation.z = -0.25; a.scale.multiplyScalar(1.15); g.add(a); }
    if (look.hand) { const a = accessory(look.hand); a.position.set(0.8, 0.5, 0.55); a.scale.multiplyScalar(1.05); g.add(a); }
    root.userData = { inner: g, arms, armY: 0.62 };
    return root;
  }

  // ---------- あいぼう ----------
  function buddy(name) {
    const n = bare(name), g = new THREE.Group();
    if (n === 'こうもり') {
      const m = felt('#8a72c8'), d = felt('#6a54a8');
      g.add(at(mesh(sph(0.26, 28, 20), m), 0, 0.3, 0, [1, 0.9, 0.9]));
      for (const s of [-1, 1]) {
        g.add(at(mesh(new THREE.ConeGeometry(0.08, 0.16, 16), m), s * 0.14, 0.56, 0));
        const w = mesh(extrude((() => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.34, 0.14); sh.lineTo(0.3, -0.02); sh.lineTo(0.22, 0.02); sh.lineTo(0.16, -0.08); sh.lineTo(0.08, -0.02); sh.closePath(); return sh; })(), 0.03, 0.01), d);
        w.position.set(s * 0.2, 0.32, -0.04); w.scale.x = s; g.add(w);
        const e = mesh(sph(1, 12, 8), felt('#ffffff'), false); e.scale.set(0.05, 0.035, 0.02); e.position.set(s * 0.09, 0.33, 0.24); e.rotation.z = s * 0.3; g.add(e);
      }
      g.add(at(mesh(rbox(0.08, 0.02, 0.02, 0.008), felt(INK), false), 0, 0.22, 0.24));
      g.userData.fly = true;
    } else if (n === 'くろねこ') {
      const m = felt('#3d3552'), eyeM = glow('#ffd23c', 0.8);
      g.add(at(mesh(sph(0.2, 24, 16), m), 0, 0.2, 0, [1, 1.1, 0.9]));
      g.add(at(mesh(sph(0.17, 24, 16), m), 0, 0.5, 0.03));
      for (const s of [-1, 1]) {
        const ear = mesh(new THREE.ConeGeometry(0.07, 0.14, 16), m); ear.position.set(s * 0.1, 0.66, 0.02); ear.rotation.z = -s * 0.3; g.add(ear);
        g.add(at(mesh(rbox(0.03, 0.07, 0.02, 0.01), eyeM, false), s * 0.065, 0.52, 0.19));
      }
      g.add(at(mesh(rbox(0.05, 0.025, 0.02, 0.01), felt('#ffd9a0'), false), 0, 0.45, 0.2));
      const tail = mesh(new THREE.TorusGeometry(0.14, 0.035, 8, 20, Math.PI * 1.2), m); tail.position.set(0.18, 0.28, -0.05); tail.rotation.set(0, 0.4, 0.6); g.add(tail);
    } else { // かぼちゃ
      const p = jackLantern('ぎざぎざ'); p.scale.setScalar(1.6); p.position.y = 0.26; g.add(p);
    }
    g.userData.name = n;
    return g;
  }

  // ---------- 敵 ----------
  const ENEMY_COLORS = { 赤: '#ff6b81', 青: '#5ec8f8', 紫: '#c38bff', 弱: '#a8b8ff' };
  // kind：どくろ／おめん。setColor('赤'|'青'|'紫'|'弱') で色をかえる。hat：'クリスマス'|'おしょうがつ'
  function enemy(kind = 'どくろ', colorName = '青', hat = null) {
    const root = new THREE.Group(), g = new THREE.Group();
    g.scale.setScalar(0.64); root.add(g);
    const tinted = [];
    const tm = (geo) => { const m = mesh(geo, felt(ENEMY_COLORS[colorName] || colorName)); tinted.push(m); return m; };
    const white = felt('#ffffff'), ink = felt(INK);
    let arms = [], armY = 0.72, headTop = 1.45;
    if (kind === 'おめん') {
      const head = tm(sph(1, 36, 24)); head.scale.set(0.5, 0.42, 0.44); head.position.y = 0.95; g.add(head);
      for (const s of [-1, 1]) {
        const ear = tm(new THREE.ConeGeometry(0.15, 0.3, 20)); ear.position.set(s * 0.3, 1.36, 0); ear.rotation.z = -s * 0.35; g.add(ear);
        const e = mesh(rbox(0.2, 0.06, 0.04, 0.02), felt('#ffd23c'), false); e.position.set(s * 0.18, 1.0, 0.41); e.rotation.z = s * 0.35; g.add(e);
        const p = mesh(sph(0.03, 10, 8), ink, false); p.position.set(s * 0.15, 0.985, 0.44); g.add(p);
        const leg = tm(new THREE.CapsuleGeometry(0.09, 0.12, 6, 12)); leg.position.set(s * 0.12, 0.15, 0); g.add(leg);
        const arm = tm(new THREE.CapsuleGeometry(0.07, 0.2, 6, 12)); arm.rotation.z = Math.PI / 2; arm.position.set(s * 0.36, 0.5, 0.02); g.add(arm); arms.push(arm);
      }
      const mth = mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12, Math.PI), ink, false); mth.position.set(0, 0.86, 0.43); g.add(mth);
      const bd = tm(new THREE.CapsuleGeometry(0.2, 0.18, 8, 16)); bd.position.y = 0.42; g.add(bd);
      const bib = mesh(sph(1, 20, 12), white); bib.scale.set(0.17, 0.13, 0.08); bib.position.set(0, 0.47, 0.17); g.add(bib);
      armY = 0.5; headTop = 1.42;
    } else {
      const body = tm(sph(1, 40, 24)); body.scale.set(0.58, 0.62, 0.5); body.position.y = 0.78; g.add(body);
      for (const s of [-1, 1]) {
        const leg = tm(new THREE.CapsuleGeometry(0.13, 0.16, 6, 16)); leg.position.set(s * 0.22, 0.2, 0); g.add(leg);
        const ear = tm(new THREE.ConeGeometry(0.17, 0.34, 24)); ear.position.set(s * 0.32, 1.32, 0); ear.rotation.z = -s * 0.3; g.add(ear);
        g.add(at(mesh(sph(1, 24, 16), ink, false), s * 0.21, 0.86, 0.43, [0.19, 0.24, 0.08]));
        g.add(at(mesh(sph(1, 24, 16), white, false), s * 0.21, 0.86, 0.47, [0.15, 0.2, 0.08]));
        g.add(at(mesh(sph(1, 16, 12), ink, false), s * 0.2, 0.84, 0.545, [0.055, 0.07, 0.03]));
      }
      const arm = tm(sph(1, 20, 12)); arm.scale.set(0.14, 0.11, 0.11); arm.position.set(-0.6, 0.72, 0.08); g.add(arm); arms = [arm];
    }
    if (hat === 'クリスマス') { const h = santaHat(1.5); h.position.set(0.05, headTop - 0.08, 0); h.rotation.z = -0.15; g.add(h); }
    if (hat === 'おしょうがつ') {
      const band = mesh(new THREE.TorusGeometry(kind === 'おめん' ? 0.46 : 0.5, 0.05, 8, 32), felt('#fffaf3')); band.rotation.x = Math.PI / 2 - 0.1;
      band.position.y = kind === 'おめん' ? 1.15 : 1.12; g.add(band);
      g.add(at(mesh(sph(0.06, 12, 8), felt('#e0333c'), false), 0, band.position.y + 0.02, (kind === 'おめん' ? 0.46 : 0.5)));
      const knot = mesh(sph(1, 12, 8), felt('#fffaf3')); knot.scale.set(0.1, 0.06, 0.06); knot.position.set(0.25, band.position.y, -0.42); g.add(knot);
    }
    root.userData = { inner: g, arms, armY, setColor: (c) => { const m = felt(ENEMY_COLORS[c] || c); tinted.forEach(t => t.material = m); } };
    return root;
  }

  // ---------- しかけ ----------
  function pumpkin(s = 1) {
    const g = new THREE.Group(), m = felt('#ff9a3c'), m2 = felt('#f28a2e');
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2, b = mesh(sph(1, 20, 14), k % 2 ? m : m2);
      b.scale.set(0.2, 0.26, 0.26); b.position.set(Math.cos(a) * 0.14, 0.26, Math.sin(a) * 0.14); b.rotation.y = -a; g.add(b);
    }
    const stem = mesh(cyl(0.035, 0.05, 0.14, 10), felt('#5d8a3c')); stem.position.y = 0.55; stem.rotation.z = 0.2; g.add(stem);
    g.add(at(mesh(sph(1, 12, 8), felt('#7cc46a'), false), 0.08, 0.52, 0.02, [0.11, 0.025, 0.06]));
    g.scale.setScalar(s);
    return g;
  }
  function paperLantern() { // ランタン（おせる・まわりを てらす）
    const g = new THREE.Group();
    g.add(at(mesh(rbox(0.36, 0.42, 0.36, 0.08), glow('#ffe27a', 0.9)), 0, 0.32, 0));
    for (const y of [0.1, 0.54]) g.add(at(mesh(rbox(0.4, 0.05, 0.4, 0.02), felt('#5a3a4a')), 0, y, 0));
    const h = mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 16, Math.PI), felt('#5a3a4a')); h.position.y = 0.58; g.add(h);
    return g;
  }
  function candle() {
    const g = new THREE.Group();
    g.add(at(mesh(cyl(0.2, 0.22, 0.06, 24), felt('#3f9a4a')), 0, 0.03, 0));
    g.add(at(mesh(cyl(0.1, 0.1, 0.42, 20), felt('#fff3e0')), 0, 0.27, 0));
    g.add(at(mesh(sph(0.055, 12, 10), glow('#ffb347', 2.2), false), 0, 0.54, 0, [1, 1.6, 1]));
    for (const s of [-1, 1]) g.add(at(mesh(sph(0.05, 10, 8), felt('#e0333c')), s * 0.13, 0.08, 0.1));
    return g;
  }
  function kagamiMochi() {
    const g = new THREE.Group(), w = felt('#fffaf2');
    g.add(at(mesh(cyl(0.3, 0.32, 0.12, 24), felt('#d8b27a')), 0, 0.06, 0));
    g.add(at(mesh(sph(0.27, 28, 16), w), 0, 0.2, 0, [1, 0.5, 1]));
    g.add(at(mesh(sph(0.2, 28, 16), w), 0, 0.34, 0, [1, 0.55, 1]));
    g.add(at(mesh(sph(0.09, 16, 12), felt('#ffa126')), 0, 0.48, 0));
    g.add(at(mesh(sph(1, 10, 8), felt('#4f9a4a')), 0.05, 0.56, 0, [0.06, 0.02, 0.04]));
    return g;
  }
  function chochin() {
    const g = new THREE.Group();
    g.add(at(mesh(sph(0.22, 24, 16), glow('#ff5a4a', 0.7)), 0, 0.34, 0, [1, 1.25, 1]));
    for (const y of [0.05, 0.63]) g.add(at(mesh(cyl(0.11, 0.11, 0.06, 20), felt('#2b2230')), 0, y, 0));
    for (let k = -1; k <= 1; k++) { const r = mesh(new THREE.TorusGeometry(0.22 * Math.sqrt(1 - (k * 0.55) ** 2), 0.008, 6, 28), felt('#2b2230'), false); r.rotation.x = Math.PI / 2; r.position.y = 0.34 + k * 0.15; g.add(r); }
    return g;
  }
  function charm(theme) { // おまもり（とると てきを やっつけられる）
    if (theme === 'クリスマス') { const b = bell(1.4); b.position.y = 0.35; return group(b); }
    const red = theme === 'おしょうがつ';
    const g = new THREE.Group();
    if (red) {
      g.add(at(mesh(rbox(0.26, 0.34, 0.08, 0.04), felt('#e0333c')), 0, 0.38, 0));
      g.add(at(mesh(rbox(0.14, 0.14, 0.02, 0.01), felt('#ffd34d'), false), 0, 0.36, 0.045));
      g.add(at(mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 12), felt('#ffd34d')), 0, 0.58, 0));
    } else {
      const gem = mesh(new THREE.OctahedronGeometry(0.2, 0), felt('#ff8fd0', { emissive: new THREE.Color('#ff8fd0'), emissiveIntensity: 0.35, flatShading: true }));
      gem.scale.set(0.9, 1.2, 0.9); gem.position.y = 0.4; g.add(gem);
    }
    return g;
  }
  const WARP_COLORS = ['#5ef0d0', '#ffd36e', '#ff9ad5', '#a8c0ff'];
  function numberPlate(no, color) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const x = cv.getContext('2d'); x.fillStyle = color; x.beginPath(); x.arc(64, 64, 60, 0, Math.PI * 2); x.fill();
    x.fillStyle = INK; x.font = 'bold 86px "Hiragino Maru Gothic ProN", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(no, 64, 70);
    return new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), new THREE.MeshBasicMaterial({ map: canvasTex(cv), transparent: true }));
  }
  function warp(no, theme) { // ワープ（おなじ数字どうし）
    const g = new THREE.Group(), color = WARP_COLORS[(no - 1) % 4];
    let plateY = 0.42, plateZ = 0.08;
    if (theme === 'クリスマス') {
      g.add(at(mesh(rbox(0.5, 0.56, 0.5, 0.04), felt('#b5523c')), 0, 0.28, 0));
      g.add(at(mesh(rbox(0.6, 0.12, 0.6, 0.05), felt('#8e3b2c')), 0, 0.6, 0));
      g.add(at(mesh(sph(0.3, 20, 12), felt('#fffaf3')), 0, 0.66, 0, [1.05, 0.3, 1.05]));
      g.add(at(mesh(new THREE.PlaneGeometry(0.42, 0.42), felt('#1a1420')), 0, 0.665, 0)); g.children[3].rotation.x = -Math.PI / 2;
      plateY = 0.32; plateZ = 0.26;
    } else if (theme === 'おしょうがつ') {
      const red = felt('#e0333c');
      for (const s of [-1, 1]) g.add(at(mesh(cyl(0.04, 0.045, 0.62, 12), red), s * 0.24, 0.31, 0));
      g.add(at(mesh(rbox(0.72, 0.07, 0.1, 0.03), felt('#2b2230')), 0, 0.66, 0));
      g.add(at(mesh(rbox(0.6, 0.05, 0.08, 0.02), red), 0, 0.54, 0));
      plateY = 0.42; plateZ = 0.02;
    } else { // おはか
      const stone = felt(new THREE.Color(color).lerp(new THREE.Color('#8e8aa6'), 0.55).getStyle());
      g.add(at(mesh(rbox(0.5, 0.5, 0.16, 0.05), stone), 0, 0.27, -0.12));
      g.add(at(mesh(cyl(0.25, 0.25, 0.16, 24), stone), 0, 0.52, -0.12)); g.children[1].rotation.x = Math.PI / 2;
      g.add(at(mesh(rbox(0.6, 0.06, 0.34, 0.02), felt('#6e6a86')), 0, 0.03, -0.06));
      plateY = 0.38; plateZ = -0.03;
    }
    const pl = numberPlate(no, color); pl.position.set(0, plateY, plateZ); g.add(pl);
    g.add(at(mesh(new THREE.RingGeometry(0.3, 0.38, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 }), false), 0, 0.012, 0));
    g.children[g.children.length - 1].rotation.x = -Math.PI / 2;
    return g;
  }
  // クモの巣のゆか（webbed：1回通って ふさがった）
  function web(theme, webbed) {
    const g = new THREE.Group();
    if (theme === 'クリスマス') { // こおり
      if (!webbed) g.add(at(mesh(rbox(0.9, 0.04, 0.9, 0.02), felt('#bfe8ff', { transparent: true, opacity: 0.85 }), false), 0, 0.02, 0));
      else {
        g.add(at(mesh(rbox(0.86, 0.02, 0.86, 0.01), felt('#1f3550'), false), 0, 0.005, 0));
        const r = rng(9); for (let i = 0; i < 6; i++) { const sh = mesh(new THREE.TetrahedronGeometry(0.12 + r() * 0.06), felt('#d8f2ff', { flatShading: true })); sh.position.set((r() - 0.5) * 0.6, 0.06, (r() - 0.5) * 0.6); sh.rotation.set(r() * 3, r() * 3, r() * 3); g.add(sh); }
      }
      return g;
    }
    if (theme === 'おしょうがつ') { // とびいし
      g.add(at(mesh(rbox(0.9, 0.02, 0.9, 0.01), felt('#3b6a8a'), false), 0, 0.005, 0));
      const s = mesh(cyl(0.33, 0.36, 0.1, 20), felt('#9a98a8')); s.position.y = webbed ? -0.06 : 0.05; s.scale.z = 0.85; g.add(s);
      if (webbed) g.add(at(mesh(new THREE.RingGeometry(0.36, 0.42, 24), new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.6 }), false), 0, 0.02, 0)), g.children[2].rotation.x = -Math.PI / 2;
      return g;
    }
    const line = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: webbed ? 0.95 : 0.45 });
    const lines = new THREE.Group(); lines.rotation.x = -Math.PI / 2; lines.position.y = webbed ? 0.3 : 0.015; g.add(lines);
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.018), line); b.rotation.z = k * Math.PI / 4; lines.add(b); }
    for (const r of [0.15, 0.28, 0.4]) lines.add(new THREE.Mesh(new THREE.RingGeometry(r - 0.009, r + 0.009, 8), line));
    if (webbed) { // ふさがった：白い まく＋ふわふわ
      g.add(at(mesh(sph(0.42, 20, 12), felt('#e8e2f5', { transparent: true, opacity: 0.7 })), 0, 0.02, 0, [1, 0.7, 1]));
    }
    return g;
  }
  // 出口（とびら）。setOpen(0〜1)
  function exitDoor(theme) {
    const root = new THREE.Group();
    const frameC = theme === 'クリスマス' ? '#3f8a4a' : theme === 'おしょうがつ' ? '#c0392b' : '#6b4a78';
    const panelC = theme === 'クリスマス' ? '#c0392b' : theme === 'おしょうがつ' ? '#e8d2a0' : '#a0643c';
    const frame = mesh(rbox(0.72, 0.86, 0.16, 0.06), felt(frameC)); frame.position.set(0, 0.43, -0.36); root.add(frame);
    const arch = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 32, 1, false, Math.PI / 2, Math.PI), felt(frameC)); arch.rotation.set(Math.PI / 2, 0, 0); arch.position.set(0, 0.86, -0.36); root.add(arch);
    root.add(at(mesh(rbox(0.5, 0.7, 0.04, 0.02), felt('#241a33'), false), 0, 0.38, -0.27));
    const light = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.66), new THREE.MeshBasicMaterial({ color: '#9dffb8', transparent: true, opacity: 0 })); light.position.set(0, 0.38, -0.245); root.add(light);
    const hinge = new THREE.Group(); hinge.position.set(-0.25, 0, -0.25); root.add(hinge);
    hinge.add(at(mesh(rbox(0.5, 0.7, 0.06, 0.02), felt(panelC)), 0.25, 0.38, 0));
    hinge.add(at(mesh(sph(0.035, 12, 8), shiny('#f2c23a'), false), 0.42, 0.36, 0.04));
    if (theme === 'クリスマス') { const w = mesh(new THREE.TorusGeometry(0.11, 0.045, 10, 24), felt('#3f9a4a')); w.position.set(0.25, 0.52, 0.05); hinge.add(w); const b = bow('#e0333c', false); b.scale.setScalar(0.5); b.position.set(0.25, 0.42, 0.07); hinge.add(b); }
    if (theme === 'おしょうがつ') {
      const rope = mesh(cyl(0.03, 0.03, 0.74, 10), felt('#e8d48a')); rope.rotation.z = Math.PI / 2; rope.position.set(0, 0.82, -0.27); root.add(rope);
      for (const x of [-0.18, 0.04, 0.2]) root.add(at(mesh(rbox(0.06, 0.12, 0.01, 0.005), felt('#ffffff'), false), x, 0.72, -0.26));
    }
    root.add(at(mesh(rbox(0.62, 0.03, 0.34, 0.015), felt('#8bd17c'), false), 0, 0.015, -0.12));
    root.userData.setOpen = f => { hinge.rotation.y = -f * 1.9; light.material.opacity = f * 0.9; };
    root.userData.setOpen(0);
    return root;
  }
  // おせるブロック（かぼちゃ・ランタン。クリスマス・お正月は見た目だけ変える）
  function block(type, theme) {
    if (type === 'pumpkin') return theme === 'クリスマス' ? group(at(present(0.5, '#4a7fd8', '#ffd34d'), 0, 0.23, 0)) : theme === 'おしょうがつ' ? kagamiMochi() : pumpkin(1.05);
    return theme === 'クリスマス' ? candle() : theme === 'おしょうがつ' ? chochin() : paperLantern();
  }

  // ---------- コイン ----------
  function coin() {
    const g = new THREE.Group();
    const c = mesh(cyl(0.4, 0.4, 0.09, 40), shiny('#f2c23a')); c.rotation.x = Math.PI / 2; g.add(c);
    const rim = mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 40), shiny('#d9a21e')); rim.position.z = 0.046; g.add(rim);
    // まんなかに おばけの形
    const sh = new THREE.Shape(); sh.moveTo(-0.15, -0.16); sh.lineTo(-0.15, 0.04); sh.absarc(0, 0.04, 0.15, Math.PI, 0, true); sh.lineTo(0.15, -0.16);
    for (let k = 0; k < 3; k++) { sh.lineTo(0.15 - 0.05 - k * 0.1, -0.11); sh.lineTo(0.15 - 0.1 - k * 0.1, -0.16); }
    const gh = mesh(extrude(sh, 0.03, 0.01), shiny('#ffe27a')); gh.position.z = 0.055; g.add(gh);
    for (const s of [-1, 1]) g.add(at(mesh(sph(0.025, 10, 8), felt(INK), false), s * 0.055, 0.05, 0.085));
    return g;
  }

  return { felt, glow, shiny, mesh, rbox, rng, canvasTex, bare, ghost, buddy, enemy, ENEMY_COLORS, candy, candyShape, CANDIES, accessory,
    pumpkin, block, charm, warp, web, exitDoor, coin, present, santaHat, star, bell, kagamiMochi, chochin, candle, jackLantern };
};
