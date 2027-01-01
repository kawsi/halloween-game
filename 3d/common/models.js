// 比較用：フェルト質感の3Dモデル（おばけ・敵・おかし・出口・まちのステージ）。
// ア（本当の3D）と、イの絵の書き出し（tools/書き出し.html）の両方で使う。
// three.js はページ側で読み込んで渡す： const M = buildModels(THREE, {RoundedBoxGeometry, DecalGeometry, mergeVertices})
// 1マス＝1。マスの中心の地面が原点。
window.buildModels = function (THREE, { RoundedBoxGeometry, DecalGeometry, mergeVertices }) {
  const INK = '#2b1d3a';
  const WHITE = new THREE.Color('#ffffff');

  // ---------- 材質（ふんわりフェルト） ----------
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
  const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };

  // 決まった順に出る乱数（毎回おなじ景色にするため）
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---------- おばけ ----------
  const BODY_GEO = (() => {
    const R = 0.78, H = 1.0, pts = [];
    for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * R, H + Math.cos(a) * R * 0.85)); }
    [[1.0,0.78],[1.02,0.55],[1.06,0.36],[1.11,0.2],[1.15,0.09],[1.16,0.03],[1.12,0.0],[1.02,0.02],[0.85,0.1],[0.55,0.18],[0.0,0.21]]
      .forEach(([r, y]) => pts.push(new THREE.Vector2(r * R, y)));
    pts.reverse();
    let g = new THREE.LatheGeometry(pts, 96);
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
  const FACE_SIZE = new THREE.Vector3(1.2, 0.78, 1.0);
  const FACE_GEO = (() => { const m = new THREE.Mesh(BODY_GEO); m.updateMatrixWorld(); return new DecalGeometry(m, new THREE.Vector3(0, 0.98, 0.8), new THREE.Euler(), FACE_SIZE); })();

  function drawFace(ctx, W, H, eye, mouth) {
    ctx.clearRect(0, 0, W, H);
    const u = H, ey = 0.36 * H, lx = 0.32 * W, rx = 0.68 * W, mx = 0.5 * W, my = 0.76 * H;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK;
    for (const cx of [0.15 * W, 0.85 * W]) {
      const gr = ctx.createRadialGradient(cx, 0.6 * H, 0, cx, 0.6 * H, 0.1 * u);
      gr.addColorStop(0, 'rgba(255,120,150,0.6)'); gr.addColorStop(1, 'rgba(255,120,150,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, 0.6 * H, 0.12 * u, 0.08 * u, 0, 0, Math.PI * 2); ctx.fill();
    }
    const line = (pts, w) => { ctx.lineWidth = w * u; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
    const dot = (x, y, r) => {
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x, y, r * u, r * 1.12 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 0.035 * u, y - 0.045 * u, 0.034 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 0.03 * u, y + 0.035 * u, 0.015 * u, 0, Math.PI * 2); ctx.fill();
    };
    if (eye === 'まる') { dot(lx, ey, 0.1); dot(rx, ey, 0.1); }
    else if (eye === 'ぎゅっ') { line([[lx-0.07*u,ey-0.07*u],[lx+0.05*u,ey],[lx-0.07*u,ey+0.07*u]], 0.045); line([[rx+0.07*u,ey-0.07*u],[rx-0.05*u,ey],[rx+0.07*u,ey+0.07*u]], 0.045); }
    else if (eye === 'ねむい') { line([[lx-0.07*u,ey],[lx+0.07*u,ey]], 0.04); line([[rx-0.07*u,ey],[rx+0.07*u,ey]], 0.04); }
    const red = '#7a1f35', pink = '#ff6f8e';
    if (mouth === 'にっこり') {
      ctx.fillStyle = red; ctx.beginPath(); ctx.moveTo(mx - 0.09 * u, my - 0.035 * u); ctx.lineTo(mx + 0.09 * u, my - 0.035 * u);
      ctx.quadraticCurveTo(mx + 0.09 * u, my + 0.08 * u, mx, my + 0.08 * u); ctx.quadraticCurveTo(mx - 0.09 * u, my + 0.08 * u, mx - 0.09 * u, my - 0.035 * u); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = pink; ctx.beginPath(); ctx.ellipse(mx, my + 0.075 * u, 0.055 * u, 0.04 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (mouth === 'まる') { ctx.fillStyle = red; ctx.beginPath(); ctx.ellipse(mx, my, 0.06 * u, 0.05 * u, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  function faceMat(eye, mouth) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * FACE_SIZE.y / FACE_SIZE.x);
    drawFace(cv.getContext('2d'), cv.width, cv.height, eye, mouth);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false });
  }

  // look = {body:'うさぎ'|'ねこ'|'いぬ'|'まる', eye, mouth, color}
  function ghost(look = { body: 'うさぎ', eye: 'まる', mouth: 'にっこり', color: '#fff8ee' }) {
    const root = new THREE.Group(), g = new THREE.Group();
    g.scale.setScalar(0.52); root.add(g);
    const bodyMat = felt(look.color), pink = felt('#ffaac4'), brown = felt('#d9a066'), dark = felt('#3a2a3a');
    g.add(mesh(BODY_GEO, bodyMat));
    g.add(new THREE.Mesh(FACE_GEO, faceMat(look.eye, look.mouth)));
    if (look.body === 'うさぎ') for (const s of [-1, 1]) {
      const ear = mesh(new THREE.CapsuleGeometry(0.14, 0.52, 8, 20), bodyMat);
      ear.scale.z = 0.7; ear.position.set(s * 0.27, 1.98, -0.05); ear.rotation.z = -s * 0.16; g.add(ear);
      const inn = mesh(new THREE.CapsuleGeometry(0.075, 0.38, 8, 12), pink, false); inn.scale.z = 0.5; inn.position.set(0, 0.02, 0.135); ear.add(inn);
    }
    if (look.body === 'ねこ') for (const s of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(0.25, 0.5, 32), bodyMat); ear.position.set(s * 0.43, 1.62, 0); ear.rotation.z = -s * 0.38; g.add(ear);
      const inn = mesh(new THREE.ConeGeometry(0.14, 0.3, 24), pink, false); inn.scale.z = 0.4; inn.position.set(0, -0.04, 0.16); ear.add(inn);
    }
    if (look.body === 'いぬ') {
      for (const s of [-1, 1]) { const ear = mesh(new THREE.SphereGeometry(1, 32, 16), brown); ear.scale.set(0.24, 0.46, 0.13); ear.position.set(s * 0.76, 1.2, 0.05); ear.rotation.z = s * 0.3; g.add(ear); }
      const nose = mesh(new THREE.SphereGeometry(0.07, 24, 12), dark); nose.scale.set(1.35, 0.9, 0.8); nose.position.set(0, 0.93, 0.79); g.add(nose);
    }
    const arms = [];
    for (const s of [-1, 1]) {
      const arm = mesh(new THREE.SphereGeometry(1, 24, 12), bodyMat); arm.scale.set(0.17, 0.12, 0.12); arm.position.set(s * 0.86, 0.62, 0.12); g.add(arm); arms.push(arm);
    }
    root.userData = { inner: g, arms, armY: 0.62 };
    return root;
  }

  // ---------- 敵（どくろ・青） ----------
  function enemy(color = '#5ec8f8') {
    const root = new THREE.Group(), g = new THREE.Group();
    g.scale.setScalar(0.64); root.add(g);
    const m = felt(color), white = felt('#ffffff'), ink = felt(INK);
    const body = mesh(new THREE.SphereGeometry(1, 40, 24), m); body.scale.set(0.58, 0.62, 0.5); body.position.y = 0.78; g.add(body);
    for (const s of [-1, 1]) {
      const leg = mesh(new THREE.CapsuleGeometry(0.13, 0.16, 6, 16), m); leg.position.set(s * 0.22, 0.2, 0); g.add(leg);
      const ear = mesh(new THREE.ConeGeometry(0.17, 0.34, 24), m); ear.position.set(s * 0.32, 1.32, 0); ear.rotation.z = -s * 0.3; g.add(ear);
      const rim = mesh(new THREE.SphereGeometry(1, 24, 16), ink, false); rim.scale.set(0.19, 0.24, 0.08); rim.position.set(s * 0.21, 0.86, 0.43); g.add(rim);
      const eye = mesh(new THREE.SphereGeometry(1, 24, 16), white, false); eye.scale.set(0.15, 0.2, 0.08); eye.position.set(s * 0.21, 0.86, 0.47); g.add(eye);
      const pupil = mesh(new THREE.SphereGeometry(1, 16, 12), ink, false); pupil.scale.set(0.055, 0.07, 0.03); pupil.position.set(s * 0.2, 0.84, 0.545); g.add(pupil);
    }
    const arm = mesh(new THREE.SphereGeometry(1, 20, 12), m); arm.scale.set(0.14, 0.11, 0.11); arm.position.set(-0.6, 0.72, 0.08); g.add(arm);
    root.userData = { inner: g, arms: [arm], armY: 0.72 };
    return root;
  }

  // ---------- おかし ----------
  const CANDIES = ['おにぎり', 'ぐるぐる', 'クッキー', '板チョコ'];
  function candy(kind) {
    const root = new THREE.Group(), g = new THREE.Group(); root.add(g);
    g.position.y = 0.3; g.rotation.x = -0.4; g.scale.setScalar(1.45);
    if (kind === 'おにぎり') {
      const sh = new THREE.Shape(), r = 0.17;
      const P = [0, 1, 2].map(i => { const a = Math.PI / 2 + i * Math.PI * 2 / 3; return [Math.cos(a) * r, Math.sin(a) * r]; });
      sh.moveTo((P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2);
      for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3]; sh.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4, curveSegments: 12 });
      geo.translate(0, 0, -0.04);
      g.add(mesh(geo, felt('#fffaf2')));
      const nori = mesh(new RoundedBoxGeometry(0.15, 0.11, 0.2, 2, 0.02), felt('#2f3b33')); nori.position.set(0, -0.08, 0); g.add(nori);
    } else if (kind === 'ぐるぐる') {
      const disc = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 40), felt('#ff7fb0')); disc.rotation.x = Math.PI / 2; disc.position.y = 0.05; g.add(disc);
      for (const [r, c] of [[0.11, '#ffffff'], [0.055, '#ffe066']]) { const t = mesh(new THREE.TorusGeometry(r, 0.018, 10, 40), felt(c), false); t.position.set(0, 0.05, 0.04); g.add(t); }
      const stick = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 10), felt('#ffffff')); stick.position.y = -0.18; g.add(stick);
    } else if (kind === 'クッキー') {
      const c = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 40), felt('#d9a35f')); c.rotation.x = Math.PI / 2; g.add(c);
      const chip = felt('#5a3322'), r = rng(7);
      for (let i = 0; i < 7; i++) { const a = r() * Math.PI * 2, d = 0.03 + r() * 0.1; const s = mesh(new THREE.SphereGeometry(0.022, 10, 8), chip, false); s.position.set(Math.cos(a) * d, Math.sin(a) * d, 0.035); g.add(s); }
    } else {
      const bar = mesh(new RoundedBoxGeometry(0.24, 0.32, 0.06, 2, 0.02), felt('#7a4328')); g.add(bar);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const b = mesh(new RoundedBoxGeometry(0.09, 0.08, 0.03, 2, 0.012), felt('#8d5434'), false); b.position.set(-0.05 + i * 0.1, 0.09 - j * 0.09, 0.035); g.add(b); }
      const wrap = mesh(new RoundedBoxGeometry(0.27, 0.15, 0.09, 2, 0.02), felt('#e0463c')); wrap.position.y = -0.1; g.add(wrap);
      const band = mesh(new RoundedBoxGeometry(0.275, 0.035, 0.095, 2, 0.01), felt('#ffd34d'), false); band.position.y = -0.08; g.add(band);
    }
    root.userData = { inner: g };
    return root;
  }

  // ---------- 出口（とびら） ----------
  function exitDoor() {
    const root = new THREE.Group();
    const frame = mesh(new RoundedBoxGeometry(0.72, 0.86, 0.16, 3, 0.06), felt('#6b4a78')); frame.position.set(0, 0.43, -0.36); root.add(frame);
    const arch = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 32, 1, false, Math.PI / 2, Math.PI), felt('#6b4a78')); arch.rotation.set(Math.PI / 2, 0, 0); arch.position.set(0, 0.86, -0.36); root.add(arch);
    const hole = mesh(new RoundedBoxGeometry(0.5, 0.7, 0.04, 2, 0.02), felt('#241a33'), false); hole.position.set(0, 0.38, -0.27); root.add(hole);
    const light = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.66), new THREE.MeshBasicMaterial({ color: '#9dffb8', transparent: true, opacity: 0 })); light.position.set(0, 0.38, -0.245); root.add(light);
    const hinge = new THREE.Group(); hinge.position.set(-0.25, 0, -0.25); root.add(hinge);
    const panel = mesh(new RoundedBoxGeometry(0.5, 0.7, 0.06, 2, 0.02), felt('#a0643c')); panel.position.set(0.25, 0.38, 0); hinge.add(panel);
    const knob = mesh(new THREE.SphereGeometry(0.035, 12, 8), felt('#ffd34d'), false); knob.position.set(0.42, 0.36, 0.04); hinge.add(knob);
    const mat = mesh(new RoundedBoxGeometry(0.62, 0.03, 0.34, 2, 0.015), felt('#8bd17c'), false); mat.position.set(0, 0.015, -0.12); root.add(mat);
    root.userData.setOpen = f => { hinge.rotation.y = -f * 1.9; light.material.opacity = f * 0.9; };
    root.userData.setOpen(0);
    return root;
  }

  // ---------- ステージ（まち） ----------
  const FLOOR_GEO = new RoundedBoxGeometry(0.97, 0.14, 0.97, 2, 0.045);
  const WALL_GEO = new RoundedBoxGeometry(1.0, 0.44, 1.0, 2, 0.05);
  const ROOF_GEO = new RoundedBoxGeometry(1.02, 0.16, 1.02, 2, 0.06);
  function stage(lv) {
    const g = new THREE.Group(), r = rng(11);
    const floors = ['#626a8e', '#5a6188', '#6c7498'].map(c => felt(c));
    const wallM = felt('#ecd2ac'), roofM = felt('#e0645a'), roofM2 = felt('#d85a52'), winM = glow('#ffd66b', 1.3), frameM = felt('#8a5a3c');
    const cx = (lv.w - 1) / 2, cz = (lv.h - 1) / 2;
    for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w; x++) {
      const t = lv.tiles[y * lv.w + x], X = x - cx, Z = y - cz;
      if (t === 'wall') {
        const w = mesh(WALL_GEO, wallM); w.position.set(X, 0.22, Z); g.add(w);
        const rf = mesh(ROOF_GEO, (x + y) % 2 ? roofM : roofM2); rf.position.set(X, 0.5, Z); g.add(rf);
        const face = y + 1 < lv.h && lv.tiles[(y + 1) * lv.w + x] !== 'wall';
        if (face) {
          const fr = mesh(new RoundedBoxGeometry(0.42, 0.3, 0.04, 2, 0.015), frameM, false); fr.position.set(X, 0.23, Z + 0.505); g.add(fr);
          const wi = mesh(new RoundedBoxGeometry(0.34, 0.22, 0.04, 2, 0.012), winM, false); wi.position.set(X, 0.23, Z + 0.52); g.add(wi);
        }
      } else {
        const f = mesh(FLOOR_GEO, floors[(x + y) % 2 ? 0 : 1 + Math.floor(r() * 2)], false); f.position.set(X, -0.07, Z); g.add(f);
      }
    }
    return g;
  }
  function scenery(lv) {
    const g = new THREE.Group(), r = rng(5);
    const ground = mesh(new THREE.PlaneGeometry(60, 40), felt('#3b3360'), false); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.15; g.add(ground);
    const back = -lv.h / 2 - 1.4;
    const houseM = [felt('#4b3f78'), felt('#54468a'), felt('#433870')], roofM = felt('#67549c'), winM = glow('#ffcf5c', 1.6);
    for (let x = -lv.w / 2 - 4; x < lv.w / 2 + 4;) {
      const w = 0.9 + r() * 0.8, h = 0.6 + r() * 1.1, z = back - r() * 1.6;
      const b = mesh(new RoundedBoxGeometry(w, h, 0.9, 2, 0.06), houseM[Math.floor(r() * 3)]); b.position.set(x + w / 2, h / 2 - 0.15, z); g.add(b);
      const rf = mesh(new THREE.ConeGeometry(w * 0.72, 0.6, 4), roofM); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.7; rf.position.set(x + w / 2, h + 0.15, z); g.add(rf);
      for (let k = 0; k < 2; k++) if (r() < 0.6) { const wi = mesh(new RoundedBoxGeometry(0.18, 0.2, 0.04, 1, 0.01), winM, false); wi.position.set(x + w / 2 + (k ? 0.2 : -0.2), h * (0.35 + r() * 0.35), z + 0.46); g.add(wi); }
      x += w + 0.1 + r() * 0.4;
    }
    // 時計台
    const tx = -2.6, tz = back - 2.2;
    const tower = mesh(new RoundedBoxGeometry(1.0, 3.6, 1.0, 2, 0.08), felt('#3f3468')); tower.position.set(tx, 1.65, tz); g.add(tower);
    const tr = mesh(new THREE.ConeGeometry(0.8, 1.1, 4), roofM); tr.rotation.y = Math.PI / 4; tr.position.set(tx, 4.0, tz); g.add(tr);
    const clock = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 32), glow('#fff1c2', 0.9), false); clock.rotation.x = Math.PI / 2; clock.position.set(tx, 2.9, tz + 0.52); g.add(clock);
    // 月
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.75, 32, 16), new THREE.MeshBasicMaterial({ color: '#fff1c2' })); moon.position.set(3.4, 5.0, back - 5); g.add(moon);
    return g;
  }
  function lights(scene, lv) {
    scene.add(new THREE.HemisphereLight('#fff6ee', '#5a4a8a', 1.15));
    const key = new THREE.DirectionalLight('#fff0dc', 2.4);
    key.position.set(3, 8, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    const e = Math.max(lv.w, lv.h) / 2 + 1.5, c = key.shadow.camera;
    c.left = c.bottom = -e; c.right = c.top = e; c.near = 1; c.far = 30;
    key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
    scene.add(key);
    const rim = new THREE.DirectionalLight('#a9b8ff', 0.7); rim.position.set(-4, 3, -6); scene.add(rim);
  }
  function skyTexture() {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
    const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#1e1a4a'); gr.addColorStop(0.55, '#4b3a86'); gr.addColorStop(1, '#8a5fa8');
    x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  return { felt, ghost, enemy, candy, CANDIES, exitDoor, stage, scenery, lights, skyTexture };
};
