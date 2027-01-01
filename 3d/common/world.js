// 3D版：ステージの場所（床・壁・景色・光）。2D版の 背景/ と同じ13か所。
// 使い方： const W = buildWorld(THREE, A)   （A は buildArt の結果）
//   W.stage(lv, place, {low})   盤面（床とかべ）。low＝真上から見る用（かべを低く、手前の面のかざりなし）
//   W.scenery(lv, place)        盤面のうしろの景色（ななめのカメラ用）
//   W.border(lv, place)         盤面のまわりのかざり（真上から見る用）
//   W.lights(scene, lv, place)  光   W.sky(place) 空の色（テクスチャ）
window.buildWorld = function (THREE, A) {
  const { felt, glow, mesh, rbox, rng } = A;
  const at = (o, x, y, z, s) => { o.position.set(x, y, z); if (s != null) (typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s)); return o; };
  const sph = (r = 1, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
  const cyl = (rt, rb, h, n = 20) => new THREE.CylinderGeometry(rt, rb, h, n);
  const box = (w, h, d, r = 0.04) => rbox(w, h, d, r);

  // 場所ごとの色。floor：床2色／wall：かべの形／sky：空（上・中・下）／ground：まわりの地面／indoor：部屋の中
  const PLACES = {
    まち: { floor: ['#626a8e', '#5a6188'], wall: 'roof', sky: ['#1e1a4a', '#4b3a86', '#8a5fa8'], ground: '#3b3360' },
    もり: { floor: ['#6a4a34', '#5e4230'], wall: 'hedge', sky: ['#0f2a26', '#1e4a40', '#2f6a55'], ground: '#243a2c' },
    みずうみ: { floor: ['#8a5e3c', '#7a5234'], wall: 'water', sky: ['#1a1646', '#40307a', '#6a4a9a'], ground: '#1e2e5a' },
    はたけ: { floor: ['#6a4430', '#5e3c2a'], wall: 'hay', sky: ['#3a2450', '#a0485a', '#f08a4a'], ground: '#4a3424' },
    まじょのいえ: { floor: ['#4a3a72', '#3a2c5e'], wall: 'shelf', sky: ['#2a1e40', '#3a2a56', '#4a3668'], ground: '#2a2040', indoor: '#3e2c5c' },
    おはか: { floor: ['#3f6a44', '#36603c'], wall: 'stone', sky: ['#0f2a2e', '#1f4a4a', '#2f5a52'], ground: '#243a30' },
    やしき: { floor: ['#6a4a34', '#5c4030'], wall: 'paper', sky: ['#2a1a2a', '#3a2438', '#4a2e46'], ground: '#2a1c28', indoor: '#4a2e4a' },
    おしろ: { floor: ['#8a86a6', '#7c7898'], wall: 'castle', sky: ['#1a1440', '#4a2a6a', '#8a4a7a'], ground: '#3a3458' },
    どうくつ: { floor: ['#3a3440', '#332e3a'], wall: 'rock', sky: ['#0a0f18', '#13202a', '#1a2a34'], ground: '#1a2026' },
    ゆきのまち: { floor: ['#c8d6ee', '#b8c8e6'], wall: 'snowroof', sky: ['#0f1a4a', '#243a7a', '#4a5aa0'], ground: '#e8eef8' },
    おかしのいえ: { floor: ['#6ac4a4', '#5ab496'], wall: 'cookie', sky: ['#3a2a6a', '#a05a9a', '#f0a0c0'], ground: '#f4c8dc' },
    サンタのこうじょう: { floor: ['#8a5a3c', '#7c5034'], wall: 'toy', sky: ['#3a1c1c', '#4a2420', '#5a2c24'], ground: '#3a2420', indoor: '#6a2e2a' },
    じんじゃ: { floor: ['#a8a4b0', '#9c98a6'], wall: 'pine', sky: ['#2a2a5a', '#a05a6a', '#f0a050'], ground: '#e4e6ee' },
  };
  const P = id => PLACES[id] || PLACES.まち;

  // ---------- 床 ----------
  const FLOOR_GEO = box(0.97, 0.14, 0.97, 0.045);
  function floorTile(p, x, y, r) {
    const g = new THREE.Group(), c = p.floor[(x + y) % 2];
    if (p.wall === 'water') { // さんばしの板（3まい）
      for (let k = -1; k <= 1; k++) g.add(at(mesh(box(0.3, 0.12, 0.98, 0.03), felt(k ? p.floor[0] : p.floor[1]), false), k * 0.32, -0.02, 0));
      return g;
    }
    g.add(at(mesh(FLOOR_GEO, felt(c), false), 0, -0.07, 0));
    const deco = r();
    if (p.wall === 'hedge' && deco < 0.35) g.add(at(mesh(sph(0.05, 8, 6), felt(['#e0843a', '#c8a03a', '#a8502a'][Math.floor(r() * 3)]), false), (r() - 0.5) * 0.6, 0.005, (r() - 0.5) * 0.6, [1, 0.25, 0.7]));
    if (p.wall === 'stone' && deco < 0.4) g.add(at(mesh(sph(0.06, 8, 6), felt('#5a9a5a'), false), (r() - 0.5) * 0.6, 0.01, (r() - 0.5) * 0.6, [1, 0.6, 1]));
    if (p.wall === 'hay') for (let k = -1; k <= 1; k++) g.add(at(mesh(box(0.9, 0.04, 0.12, 0.02), felt('#4e3222'), false), 0, 0.005, k * 0.3));
    if (p.wall === 'pine' && (x + y) % 2) g.add(at(mesh(box(0.6, 0.04, 0.6, 0.02), felt('#c4c0cc'), false), 0, 0.01, 0));
    if (p.wall === 'shelf' && (x + y) % 2) g.add(at(mesh(box(0.46, 0.02, 0.46, 0.01), felt('#56447e'), false), 0, 0.005, 0));
    if (p.wall === 'rock' && deco < 0.3) g.add(at(mesh(new THREE.DodecahedronGeometry(0.05), felt('#5a5466', { flatShading: true }), false), (r() - 0.5) * 0.6, 0.01, (r() - 0.5) * 0.6));
    if (p.wall === 'snowroof' && deco < 0.3) g.add(at(mesh(sph(0.05, 8, 6), felt('#ffffff'), false), (r() - 0.5) * 0.6, 0.005, (r() - 0.5) * 0.6, [1, 0.3, 1]));
    return g;
  }

  // ---------- かべ ----------
  // face：手前（カメラがわ）が床なら、手前の面にかざりをつける。h：高さの倍率（真上から＝低め）
  function wallTile(p, x, y, face, r, h) {
    const g = new THREE.Group();
    const add = (o, px, py, pz, s) => g.add(at(o, px, py * h, pz, s));
    const faceZ = 0.505;
    switch (p.wall) {
      case 'roof': { // まち：家（かべ＋赤い屋根＋まど）
        add(mesh(box(1, 0.44 * h, 1, 0.05), felt('#ecd2ac')), 0, 0.22, 0);
        add(mesh(box(1.02, 0.16 * h, 1.02, 0.06), felt((x + y) % 2 ? '#e0645a' : '#d85a52')), 0, 0.5, 0);
        if (face) { add(mesh(box(0.42, 0.3, 0.04, 0.015), felt('#8a5a3c'), false), 0, 0.23, faceZ); add(mesh(box(0.34, 0.22, 0.04, 0.012), glow('#ffd66b', 1.3), false), 0, 0.23, faceZ + 0.015); }
        break;
      }
      case 'hedge': { // もり：しげみ
        add(mesh(box(1, 0.4 * h, 1, 0.12), felt('#3f7a44')), 0, 0.2, 0);
        for (let k = 0; k < 4; k++) add(mesh(sph(0.3 + r() * 0.06, 16, 12), felt(k % 2 ? '#4f8f52' : '#468748')), (k % 2 - 0.5) * 0.44, 0.44, (Math.floor(k / 2) - 0.5) * 0.44, [1, 0.75 * h + 0.1, 1]);
        if (face && r() < 0.4) add(mesh(sph(0.04, 8, 6), felt('#e0333c'), false), (r() - 0.5) * 0.6, 0.3, faceZ + 0.02);
        break;
      }
      case 'water': { // みずうみ：水（床より低い）
        add(mesh(box(1, 0.08, 1, 0.01), felt('#2f4f9a', { transparent: true, opacity: 0.9, roughness: 0.3, sheen: 0 }), false), 0, -0.12, 0);
        if (r() < 0.35) { const ring = mesh(new THREE.RingGeometry(0.1, 0.13, 20), new THREE.MeshBasicMaterial({ color: '#8fb4ff', transparent: true, opacity: 0.5 }), false); ring.rotation.x = -Math.PI / 2; add(ring, (r() - 0.5) * 0.5, -0.075, (r() - 0.5) * 0.5); }
        g.userData.low = true;
        break;
      }
      case 'hay': { // はたけ：ほし草
        add(mesh(box(0.96, 0.42 * h, 0.96, 0.1), felt('#e0b84a')), 0, 0.21, 0);
        for (const zz of [-0.25, 0.25]) add(mesh(box(0.98, 0.05 * h, 0.06, 0.02), felt('#b88a2a'), false), 0, 0.42, zz);
        if (face) add(mesh(box(0.98, 0.05, 0.04, 0.02), felt('#b88a2a'), false), 0, 0.2, faceZ - 0.02);
        break;
      }
      case 'shelf': { // まじょのいえ：本だな
        add(mesh(box(1, 0.6 * h, 1, 0.04), felt('#7a5236')), 0, 0.3, 0);
        add(mesh(box(1.02, 0.06 * h, 1.02, 0.02), felt('#5e3e28')), 0, 0.6, 0);
        if (face) {
          add(mesh(box(0.86, 0.44, 0.04, 0.01), felt('#3a2418'), false), 0, 0.3, faceZ - 0.01);
          const cols = ['#e0645a', '#5ab4e0', '#8fd06a', '#f0c84a', '#b07ae0', '#ff9ad5'];
          let xx = -0.38;
          while (xx < 0.36) { const w = 0.05 + r() * 0.05, hh = 0.14 + r() * 0.06; add(mesh(box(w, hh, 0.06, 0.01), felt(cols[Math.floor(r() * 6)]), false), xx + w / 2, 0.38 + hh / 2 - 0.1, faceZ); xx += w + 0.01; }
          add(mesh(box(0.86, 0.03, 0.08, 0.01), felt('#5e3e28'), false), 0, 0.2, faceZ);
        }
        break;
      }
      case 'stone': { // おはか：古い石がき
        add(mesh(box(1, 0.36 * h, 1, 0.06), felt('#7a7a86')), 0, 0.18, 0);
        for (let k = 0; k < 3; k++) add(mesh(box(0.34 + r() * 0.1, 0.12 * h, 0.9, 0.05), felt(['#8a8a96', '#6e6e7a', '#7e808c'][k])), -0.32 + k * 0.32, 0.42, 0);
        if (r() < 0.6) add(mesh(sph(0.16, 12, 8), felt('#4f8a4f')), (r() - 0.5) * 0.5, 0.48, (r() - 0.5) * 0.5, [1, 0.35, 1]);
        break;
      }
      case 'paper': { // やしき：しまもようのかべ紙
        add(mesh(box(1, 0.56 * h, 1, 0.03), felt('#6a4470')), 0, 0.28, 0);
        add(mesh(box(1.02, 0.06 * h, 1.02, 0.02), felt('#3a2030')), 0, 0.58, 0);
        if (face) { for (let k = -2; k <= 2; k++) add(mesh(box(0.06, 0.46, 0.02, 0.01), felt('#7e5684'), false), k * 0.18, 0.28, faceZ); add(mesh(box(1, 0.08, 0.04, 0.01), felt('#3a2030'), false), 0, 0.05, faceZ); }
        break;
      }
      case 'castle': { // おしろ：石かべ
        add(mesh(box(1, 0.5 * h, 1, 0.03), felt('#9a96b6')), 0, 0.25, 0);
        for (const s of [-1, 1]) add(mesh(box(0.3, 0.14 * h, 0.3, 0.03), felt('#aaa6c4')), s * 0.25, 0.57, 0);
        if (face) { add(mesh(box(0.1, 0.2, 0.03, 0.01), glow('#ffd66b', 1.1), false), 0, 0.28, faceZ); for (const yy of [0.12, 0.4]) add(mesh(box(1, 0.015, 0.02, 0.005), felt('#7c7898'), false), 0, yy, faceZ); }
        break;
      }
      case 'rock': { // どうくつ：岩＋光る石
        const rock = mesh(new THREE.DodecahedronGeometry(0.55), felt(['#4a6a72', '#52727a', '#44626a'][Math.floor(r() * 3)], { flatShading: true }));
        add(rock, 0, 0.22, 0, [0.95, 0.5 * h + 0.05, 0.95]); rock.rotation.y = r() * 3;
        if (face && r() < 0.5) { const c = mesh(new THREE.OctahedronGeometry(0.1), glow(r() < 0.5 ? '#6af0f0' : '#c08aff', 0.8)); add(c, (r() - 0.5) * 0.4, 0.3, faceZ - 0.05, [0.7, 1.4, 0.7]); }
        break;
      }
      case 'snowroof': { // ゆきのまち：レンガ＋雪の屋根＋まど・リース
        add(mesh(box(1, 0.44 * h, 1, 0.05), felt('#a8523c')), 0, 0.22, 0);
        add(mesh(box(1.04, 0.14 * h, 1.04, 0.07), felt('#ffffff')), 0, 0.5, 0);
        add(mesh(sph(0.3, 12, 8), felt('#ffffff')), (r() - 0.5) * 0.4, 0.56, (r() - 0.5) * 0.4, [1, 0.35, 1]);
        if (face) {
          if ((x + y) % 2) { add(mesh(box(0.32, 0.24, 0.04, 0.012), glow('#ffd66b', 1.2), false), 0, 0.24, faceZ); add(mesh(box(0.4, 0.04, 0.05, 0.01), felt('#ffffff'), false), 0, 0.37, faceZ); }
          else { const w = mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 20), felt('#3f9a4a')); add(w, 0, 0.26, faceZ + 0.02); add(mesh(sph(0.03, 8, 6), felt('#e0333c')), 0, 0.17, faceZ + 0.04); }
        }
        break;
      }
      case 'cookie': { // おかしのいえ：クッキー＋アイシング
        add(mesh(box(1, 0.42 * h, 1, 0.08), felt('#c98a4a')), 0, 0.21, 0);
        add(mesh(box(1.02, 0.08 * h, 1.02, 0.05), felt('#fffaf3')), 0, 0.45, 0);
        for (let k = 0; k < 3; k++) add(mesh(sph(0.04, 8, 6), felt(['#ff7fb0', '#5ab4e0', '#ffd34d', '#8fd06a'][Math.floor(r() * 4)])), (r() - 0.5) * 0.7, 0.5, (r() - 0.5) * 0.7);
        if (face) for (let k = -2; k <= 2; k++) add(mesh(sph(0.05, 8, 6), felt('#fffaf3'), false), k * 0.2, 0.36 - (k % 2 ? 0.04 : 0), faceZ, [1, 0.6, 0.4]);
        break;
      }
      case 'toy': { // サンタのこうじょう：赤いかべ＋おもちゃのたな
        add(mesh(box(1, 0.5 * h, 1, 0.04), felt('#b83a36')), 0, 0.25, 0);
        add(mesh(box(1.02, 0.06 * h, 1.02, 0.02), felt('#7a2420')), 0, 0.53, 0);
        if (face) {
          add(mesh(box(0.9, 0.03, 0.1, 0.01), felt('#7a5236'), false), 0, 0.2, faceZ);
          const cols = ['#5ab4e0', '#ffd34d', '#8fd06a', '#ff9ad5'];
          for (let k = -1; k <= 1; k++) add(mesh(box(0.14, 0.14, 0.1, 0.02), felt(cols[Math.floor(r() * 4)]), false), k * 0.28, 0.29, faceZ + 0.01);
        }
        break;
      }
      case 'pine': { // じんじゃ：雪ののった松の生けがき＋赤いたまがき
        add(mesh(box(1, 0.4 * h, 1, 0.12), felt('#2f6a44')), 0, 0.2, 0);
        for (let k = 0; k < 3; k++) add(mesh(sph(0.12, 10, 8), felt('#ffffff')), (r() - 0.5) * 0.7, 0.41, (r() - 0.5) * 0.7, [1, 0.35, 1]);
        if (face) {
          for (let k = -2; k <= 2; k++) add(mesh(box(0.05, 0.3, 0.03, 0.01), felt('#d8402e'), false), k * 0.2, 0.16, faceZ + 0.02);
          add(mesh(box(1, 0.04, 0.04, 0.01), felt('#d8402e'), false), 0, 0.28, faceZ + 0.03);
        }
        break;
      }
    }
    return g;
  }

  function stage(lv, place, opts = {}) {
    const p = P(place), g = new THREE.Group(), r = rng(11 + Object.keys(PLACES).indexOf(place));
    const cx = (lv.w - 1) / 2, cz = (lv.h - 1) / 2, h = opts.low ? 0.5 : 1;
    for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w; x++) {
      const t = lv.tiles[y * lv.w + x], X = x - cx, Z = y - cz;
      const isWall = t === 'wall';
      const o = isWall ? wallTile(p, x, y, !opts.low && y + 1 < lv.h && lv.tiles[(y + 1) * lv.w + x] !== 'wall', r, h) : floorTile(p, x, y, r);
      o.position.set(X, 0, Z); g.add(o);
    }
    return g;
  }

  // ---------- 景色（盤面のうしろ） ----------
  const moon = (x, y, z, s = 0.75, color = '#fff1c2') => at(new THREE.Mesh(sph(s, 28, 16), new THREE.MeshBasicMaterial({ color })), x, y, z);
  function houseRow(g, r, back, w, cols, roofC, winC, snow) {
    for (let x = -w / 2 - 4; x < w / 2 + 4;) {
      const bw = 0.9 + r() * 0.8, bh = 0.6 + r() * 1.1, z = back - r() * 1.6;
      g.add(at(mesh(box(bw, bh, 0.9, 0.06), felt(cols[Math.floor(r() * cols.length)])), x + bw / 2, bh / 2 - 0.15, z));
      const rf = mesh(new THREE.ConeGeometry(bw * 0.72, 0.6, 4), felt(snow ? '#ffffff' : roofC)); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.7; g.add(at(rf, x + bw / 2, bh + 0.15, z));
      for (let k = 0; k < 2; k++) if (r() < 0.6) g.add(at(mesh(box(0.18, 0.2, 0.04, 0.01), glow(winC, 1.6), false), x + bw / 2 + (k ? 0.2 : -0.2), bh * (0.35 + r() * 0.35), z + 0.46));
      x += bw + 0.1 + r() * 0.4;
    }
  }
  function bareTree(s, color = '#1a2a2a') {
    const g = new THREE.Group(), m = felt(color);
    g.add(at(mesh(cyl(0.08, 0.14, 2.2, 8), m), 0, 1.1, 0));
    for (let k = 0; k < 4; k++) { const b = mesh(cyl(0.03, 0.06, 1.0, 6), m); b.position.set((k % 2 ? 1 : -1) * 0.3, 1.4 + k * 0.2, 0); b.rotation.z = (k % 2 ? -1 : 1) * 0.8; g.add(b); }
    g.scale.setScalar(s);
    return g;
  }
  function pineTree(s, snow) {
    const g = new THREE.Group();
    g.add(at(mesh(cyl(0.08, 0.1, 0.4, 8), felt('#6a4a34')), 0, 0.2, 0));
    for (let k = 0; k < 3; k++) { g.add(at(mesh(new THREE.ConeGeometry(0.6 - k * 0.15, 0.7, 12), felt('#2f7a4a')), 0, 0.6 + k * 0.38, 0)); if (snow) g.add(at(mesh(new THREE.ConeGeometry(0.3 - k * 0.07, 0.25, 12), felt('#ffffff')), 0, 0.86 + k * 0.38, 0)); }
    g.scale.setScalar(s);
    return g;
  }
  function castle(g, x, z, s, c = '#2a2050') {
    const m = felt(c), win = glow('#ffd66b', 1.6), r = rng(4), grp = new THREE.Group();
    grp.add(at(mesh(box(2.4, 2, 1, 0.05), m), 0, 1, 0));
    for (const [tx, th] of [[-1.3, 2.8], [1.3, 2.8], [0, 3.6]]) {
      grp.add(at(mesh(cyl(0.4, 0.45, th, 12), m), tx, th / 2, 0));
      grp.add(at(mesh(new THREE.ConeGeometry(0.55, 0.9, 12), felt('#3a2a6a')), tx, th + 0.45, 0));
      grp.add(at(mesh(box(0.2, 0.12, 0.02, 0.01), felt('#ff7a8a'), false), tx + 0.12, th + 1.0, 0));
    }
    for (let k = 0; k < 9; k++) grp.add(at(mesh(box(0.1, 0.16, 0.04, 0.01), win, false), -1 + r() * 2, 0.5 + r() * 2.5, 0.52));
    grp.position.set(x, -0.15, z); grp.scale.setScalar(s); g.add(grp);
    return grp;
  }
  function scenery(lv, place) {
    const p = P(place), g = new THREE.Group(), r = rng(5);
    const back = -lv.h / 2 - 1.4, w = lv.w;
    // 地面は奥で止めて、その先に空を見せる（部屋の中は おくの かべまで）
    const gFront = lv.h / 2 + 8, gBack = p.indoor ? back - 0.6 : back - 9;
    const ground = mesh(new THREE.PlaneGeometry(60, gFront - gBack), felt(p.ground), false); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.15, (gFront + gBack) / 2); g.add(ground);
    if (!p.indoor) { const hill = mesh(new THREE.PlaneGeometry(60, 0.6), felt(p.ground), false); hill.position.set(0, 0.15, gBack); g.add(hill); }
    if (p.indoor) { // 部屋の中：おくの かべ
      const wall = mesh(new THREE.PlaneGeometry(40, 12), felt(p.indoor), false); wall.position.set(0, 5.5, back - 0.6); g.add(wall);
      const trim = mesh(box(40, 0.3, 0.3, 0.05), felt('#2a1c28')); trim.position.set(0, 0, back - 0.5); g.add(trim);
    }
    const B = back - 1;
    switch (place) {
      case 'まち': {
        houseRow(g, r, back, w, ['#4b3f78', '#54468a', '#433870'], '#67549c', '#ffcf5c');
        const tx = -2.6, tz = back - 2.2;
        g.add(at(mesh(box(1.0, 3.6, 1.0, 0.08), felt('#3f3468')), tx, 1.65, tz));
        const tr = mesh(new THREE.ConeGeometry(0.8, 1.1, 4), felt('#67549c')); tr.rotation.y = Math.PI / 4; g.add(at(tr, tx, 4.0, tz));
        const clock = mesh(cyl(0.3, 0.3, 0.06, 32), glow('#fff1c2', 0.9), false); clock.rotation.x = Math.PI / 2; g.add(at(clock, tx, 2.9, tz + 0.52));
        g.add(moon(3.4, 5.0, back - 5));
        break;
      }
      case 'もり':
        for (let k = 0; k < 9; k++) { const t = bareTree(0.9 + r() * 0.7, k % 2 ? '#152624' : '#1c302c'); t.position.set(-w / 2 - 2 + k * (w + 4) / 8 + (r() - 0.5), -0.15, B - r() * 2.5); g.add(t); }
        g.add(moon(-2.2, 5.2, back - 6, 1.1));
        break;
      case 'みずうみ': {
        const water = mesh(new THREE.PlaneGeometry(60, 14), felt('#2a3a7a', { roughness: 0.3, sheen: 0 }), false); water.rotation.x = -Math.PI / 2; water.position.set(0, -0.13, back - 5); g.add(water);
        for (let k = 0; k < 4; k++) g.add(at(mesh(sph(3, 16, 10), felt('#3a2e66'), false), -8 + k * 5.5, -0.5, back - 11, [1.4, 0.6, 0.5]));
        castle(g, 0.5, back - 9, 0.9);
        g.add(moon(3, 5.2, back - 10));
        break;
      }
      case 'はたけ': {
        for (let x = -w / 2 - 3; x < w / 2 + 3; x += 0.8) { g.add(at(mesh(box(0.08, 0.5, 0.08, 0.02), felt('#3a2418')), x, 0.1, back - 0.4)); if (r() < 0.6) { const pk = A.pumpkin(0.7); pk.position.set(x + 0.4, -0.15, back - 0.9 - r()); g.add(pk); } }
        g.add(at(mesh(box(w + 6, 0.06, 0.06, 0.02), felt('#3a2418')), 0, 0.28, back - 0.4));
        const sc = new THREE.Group(); sc.add(at(mesh(cyl(0.05, 0.05, 2, 8), felt('#3a2418')), 0, 1, 0)); sc.add(at(mesh(box(1.2, 0.08, 0.08, 0.02), felt('#3a2418')), 0, 1.4, 0));
        sc.add(at(mesh(sph(0.22, 12, 10), felt('#e0b84a')), 0, 1.75, 0)); sc.add(at(mesh(new THREE.ConeGeometry(0.34, 0.3, 12), felt('#3a2418')), 0, 1.98, 0)); sc.position.set(-2.4, -0.15, back - 2.5); g.add(sc);
        const barn = new THREE.Group(); barn.add(at(mesh(box(1.8, 1.6, 1.4, 0.05), felt('#5a1f24')), 0, 0.8, 0));
        const rf = mesh(new THREE.ConeGeometry(1.4, 0.9, 4), felt('#3a1418')); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.75; barn.add(at(rf, 0, 2.05, 0));
        barn.add(at(mesh(box(0.4, 0.5, 0.04, 0.01), glow('#ffcf5c', 1.4), false), 0, 1.2, 0.72)); barn.position.set(2.8, -0.15, back - 3); g.add(barn);
        g.add(moon(-3.2, 4.2, back - 7, 0.9, '#ff9a4a'));
        break;
      }
      case 'まじょのいえ': {
        const pot = new THREE.Group(); pot.add(at(mesh(sph(0.7, 20, 14), felt('#2a2230')), 0, 0.5, 0, [1, 0.8, 1]));
        pot.add(at(mesh(cyl(0.55, 0.55, 0.05, 20), glow('#7af06a', 0.9), false), 0, 0.98, 0));
        for (let k = 0; k < 4; k++) pot.add(at(mesh(sph(0.1 + r() * 0.08, 10, 8), glow('#8af07a', 0.6)), (r() - 0.5) * 0.6, 1.1 + k * 0.25, (r() - 0.5) * 0.3));
        pot.position.set(0, -0.15, back - 0.2); g.add(pot);
        for (const s of [-1, 1]) {
          g.add(at(mesh(box(1.0, 1.4, 0.05, 0.03), felt('#1a1440')), s * 2.8, 2.6, back - 0.55));
          g.add(moon(s * 2.8 + 0.2, 2.9, back - 0.5, 0.15));
          g.add(at(mesh(box(1.4, 0.06, 0.3, 0.02), felt('#5e3e28')), s * 4.4, 1.6, back - 0.45));
          for (let k = 0; k < 3; k++) g.add(at(mesh(cyl(0.06, 0.08, 0.22, 10), glow(['#b07ae0', '#5ab4e0', '#8fd06a'][k], 0.5)), s * 4.4 - 0.4 + k * 0.4, 1.75, back - 0.45));
        }
        break;
      }
      case 'おはか': {
        for (let x = -w / 2 - 3; x < w / 2 + 3; x += 0.3) g.add(at(mesh(box(0.05, 0.7, 0.05, 0.01), felt('#1a2a2a')), x, 0.2, back - 0.5));
        for (let k = 0; k < 6; k++) { const gs = A.warp(1, null); gs.children.splice(-2); gs.position.set(-w / 2 + k * (w / 5) + (r() - 0.5), -0.15, back - 1.6 - r() * 1.5); gs.scale.setScalar(0.9); g.add(gs); }
        const t = bareTree(1.4, '#142424'); t.position.set(3.4, -0.15, back - 3); g.add(t);
        g.add(moon(1.5, 4.6, back - 6, 0.6, '#f4f0c2'));
        break;
      }
      case 'やしき': {
        for (const s of [-1, 1]) {
          const fr = at(mesh(box(0.8, 1.0, 0.08, 0.03), felt('#c8a03a')), s * 2.6, 2.4, back - 0.5); g.add(fr);
          g.add(at(mesh(box(0.6, 0.8, 0.02, 0.01), felt('#4a3a5a'), false), s * 2.6, 2.4, back - 0.45));
          g.add(at(A.ghost({ body: 'まる', eye: 'まる', mouth: 'まる' }), s * 2.6, 2.1, back - 0.4, 0.55));
        }
        g.add(at(mesh(box(1.0, 1.6, 0.05, 0.03), felt('#141030')), 0, 2.6, back - 0.55));
        g.add(moon(0.2, 2.9, back - 0.5, 0.2));
        const ch = new THREE.Group(); ch.add(at(mesh(cyl(0.6, 0.6, 0.06, 16), felt('#c8a03a')), 0, 0, 0));
        for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ch.add(at(mesh(sph(0.06, 8, 6), glow('#ffb347', 2)), Math.cos(a) * 0.55, 0.12, Math.sin(a) * 0.55)); }
        ch.position.set(-2, 4.4, back - 1.5); g.add(ch);
        break;
      }
      case 'おしろ':
        castle(g, 0, back - 3, 1.3);
        g.add(moon(0, 3.4, back - 3.2, 0.9));
        break;
      case 'どうくつ': {
        for (let k = 0; k < 14; k++) { const s = mesh(new THREE.ConeGeometry(0.3 + r() * 0.3, 1.5 + r() * 2, 6), felt('#1a2830', { flatShading: true })); s.rotation.x = Math.PI; s.position.set(-w / 2 - 3 + k * (w + 6) / 13, 5.5 - r(), back - 2 - r() * 2); g.add(s); }
        for (let k = 0; k < 8; k++) { const c = mesh(new THREE.OctahedronGeometry(0.25 + r() * 0.3), glow(k % 2 ? '#6af0f0' : '#c08aff', 0.7), true); c.scale.y = 2; c.position.set(-w / 2 - 2 + k * (w + 4) / 7, 0.2, back - 0.6 - r() * 1.5); g.add(c); }
        const pond = mesh(new THREE.CircleGeometry(0.9, 24), glow('#2ab0c0', 0.35), false); pond.rotation.x = -Math.PI / 2; pond.scale.x = 2.2; pond.position.set(0.5, -0.14, back - 1.6); g.add(pond);
        g.add(moon(1.2, 4.0, back - 7, 0.5));
        break;
      }
      case 'ゆきのまち': {
        houseRow(g, r, back, w, ['#3a3a7a', '#42428a', '#343470'], '#ffffff', '#ffcf5c', true);
        const tree = pineTree(2.2, true); tree.position.set(0.5, -0.15, back - 2.5); g.add(tree);
        const str = A.star('#ffd34d'); str.position.set(0.5, 3.4, back - 2.5); str.scale.setScalar(1.6); g.add(str);
        for (let k = 0; k < 10; k++) g.add(at(mesh(sph(0.06, 8, 6), glow(['#ff6b6b', '#ffd34d', '#6af0f0'][k % 3], 1.5)), 0.5 + (r() - 0.5) * 1.6, 0.6 + r() * 2.2, back - 2.5 + 0.9 - r() * 0.2));
        g.add(moon(-2.8, 5, back - 6));
        break;
      }
      case 'おかしのいえ': {
        for (let k = 0; k < 4; k++) g.add(at(mesh(sph(3, 16, 10), felt(k % 2 ? '#f8c0d8' : '#f0a8c8'), false), -8 + k * 5, -0.8, back - 6, [1.4, 0.6, 0.6]));
        const h = new THREE.Group(); h.add(at(mesh(box(2, 1.6, 1.4, 0.08), felt('#c98a4a')), 0, 0.8, 0));
        const rf = mesh(new THREE.ConeGeometry(1.6, 1.1, 4), felt('#7a4328')); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.7; h.add(at(rf, 0, 2.15, 0));
        h.add(at(mesh(box(0.5, 0.8, 0.05, 0.03), felt('#7a4328')), 0, 0.4, 0.72)); h.add(at(mesh(box(0.4, 0.4, 0.05, 0.02), glow('#ffd66b', 1.2), false), 0.6, 1.0, 0.72));
        h.position.set(0, -0.15, back - 3); g.add(h);
        for (const x of [-3.5, -2.2, 2.4, 3.6]) { const l = new THREE.Group(); l.add(at(mesh(cyl(0.04, 0.04, 1.4, 8), felt('#ffffff')), 0, 0.7, 0)); const c = A.candyShape('ぐるぐる'); c.scale.setScalar(3); c.position.y = 1.8; l.add(c); l.position.set(x, -0.15, back - 1.5 - r() * 1.5); g.add(l); }
        g.add(moon(3, 5, back - 7));
        break;
      }
      case 'サンタのこうじょう': {
        const fp = new THREE.Group(); fp.add(at(mesh(box(2.2, 2, 0.8, 0.05), felt('#a8523c')), 0, 1, 0));
        fp.add(at(mesh(box(1.2, 1.0, 0.1, 0.05), felt('#1a1010'), false), 0, 0.6, 0.38));
        for (let k = 0; k < 3; k++) fp.add(at(mesh(new THREE.ConeGeometry(0.15, 0.5, 8), glow(k % 2 ? '#ffd34d' : '#ff7a3a', 1.8)), -0.25 + k * 0.25, 0.35, 0.3));
        const wr = mesh(new THREE.TorusGeometry(0.3, 0.1, 8, 20), felt('#3f9a4a')); fp.add(at(wr, 0, 2.5, 0.2));
        fp.position.set(0, -0.15, back - 0.3); g.add(fp);
        for (const s of [-1, 1]) { g.add(at(mesh(box(1.0, 1.4, 0.05, 0.03), felt('#1a1440')), s * 3, 2.6, back - 0.55)); g.add(at(mesh(box(2.4, 0.12, 0.6, 0.03), felt('#4a4a5a')), s * 3.2, 0.2, back - 0.3));
          for (let k = 0; k < 3; k++) { const pr = A.present(0.3, ['#5ab4e0', '#ffd34d', '#8fd06a'][k], '#e0333c'); pr.position.set(s * 3.2 - 0.8 + k * 0.8, 0.45, back - 0.3); g.add(pr); } }
        for (let k = 0; k < 16; k++) g.add(at(mesh(sph(0.07, 8, 6), glow(['#ff6b6b', '#ffd34d', '#6af0f0', '#8fd06a'][k % 4], 1.5)), -6 + k * 0.8, 4.4 - Math.sin(k * 0.8) * 0.2, back - 0.5));
        const tr = pineTree(1.2, false); tr.position.set(1.8, -0.15, back - 0.2); g.add(tr);
        break;
      }
      case 'じんじゃ': {
        const fuji = mesh(new THREE.ConeGeometry(3, 2.4, 24), felt('#4a4a8a')); fuji.position.set(-3.4, 1.0, back - 8.5); g.add(fuji);
        g.add(at(mesh(new THREE.ConeGeometry(0.95, 0.75, 24), felt('#ffffff')), -3.4, 1.85, back - 8.45));
        g.add(moon(2, 1.0, back - 9.5, 0.9, '#ffcf6a'));
        const to = A.warp(1, 'おしょうがつ'); to.children.splice(-2); to.scale.setScalar(4); to.position.set(0.4, -0.15, back - 3); g.add(to);
        const sh = new THREE.Group(); sh.add(at(mesh(box(2, 1.2, 1.4, 0.05), felt('#a8402e')), 0, 0.6, 0));
        const rf = mesh(new THREE.ConeGeometry(1.7, 0.8, 4), felt('#3a3a4a')); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.75; sh.add(at(rf, 0, 1.6, 0));
        sh.position.set(3.4, -0.15, back - 3.5); g.add(sh);
        for (const x of [-2.2, 2]) { const c = A.chochin(); c.position.set(x, 2.2, back - 1.5); c.scale.setScalar(1.3); g.add(c); }
        break;
      }
    }
    return g;
  }

  // 真上から見る用：盤面のまわりに、場所に合うかざりを点対称に置く
  function border(lv, place) {
    const p = P(place), g = new THREE.Group(), rr = rng(3);
    const ground = mesh(new THREE.PlaneGeometry(40, 40), felt(p.ground), false); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.15; g.add(ground);
    const put = (o, x, z) => { o.position.set(x, -0.15, z); g.add(o); };
    const kindOf = {
      はたけ: () => A.pumpkin(0.8), おはか: () => { const w = A.warp(1, null); w.children.splice(-2); w.scale.setScalar(0.8); return w; },
      ゆきのまち: () => pineTree(0.6, true), じんじゃ: () => pineTree(0.6, true), おかしのいえ: () => { const c = A.candyShape('ぐるぐる'); c.scale.setScalar(2); c.position.y = 0.4; return new THREE.Group().add(c); },
      どうくつ: () => { const c = mesh(new THREE.OctahedronGeometry(0.2), glow('#6af0f0', 0.7)); c.scale.y = 1.8; c.position.y = 0.3; return new THREE.Group().add(c); },
    };
    for (let k = 0; k < 14; k++) {
      const side = rr() < 0.5 ? 1 : -1;
      const x = (rr() - 0.5) * (lv.w + 1.5), z = side * (lv.h / 2 + 0.6 + rr() * 1.8), kind = rr();
      for (const s of [1, -1]) {
        let o;
        if (kindOf[place] && kind < 0.5) o = kindOf[place]();
        else if (kind < 0.25) o = A.pumpkin(0.8);
        else {
          o = new THREE.Group(); const n = 2 + Math.floor(rr() * 2), c = place === 'ゆきのまち' || place === 'じんじゃ' ? ['#e8eef8', '#ffffff'] : ['#4f8a5a', '#5d9c66'];
          for (let j = 0; j < n; j++) { const s2 = mesh(sph(0.22 + j * 0.05, 16, 12), felt(c[j % 2])); s2.scale.y = 0.75; s2.position.set((j - n / 2) * 0.25, 0.12, (j % 2) * 0.12); o.add(s2); }
        }
        o.rotation.y = rr() * 6; put(o, s * x, s * z);
      }
    }
    return g;
  }

  function lights(scene, lv, place, top) {
    const p = P(place), warm = !!p.indoor;
    const hemi = new THREE.HemisphereLight(warm ? '#fff0e0' : '#fff6ee', p.ground, 1.15); scene.add(hemi);
    const key = new THREE.DirectionalLight(warm ? '#ffe4c4' : '#fff0dc', 2.4);
    if (top) key.position.set(0.6, 10, 0.3); else key.position.set(3, 8, 6);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    const e = Math.max(lv.w, lv.h) / 2 + 2.5, c = key.shadow.camera;
    c.left = c.bottom = -e; c.right = c.top = e; c.near = 1; c.far = 30;
    key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
    scene.add(key); scene.add(key.target);
    const rim = new THREE.DirectionalLight('#a9b8ff', 0.7); rim.position.set(-4, 3, -6); scene.add(rim);
    return [hemi, key, rim];
  }
  function sky(place) {
    const p = P(place);
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
    const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, p.sky[0]); gr.addColorStop(0.55, p.sky[1]); gr.addColorStop(1, p.sky[2]);
    x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  return { PLACES, stage, scenery, border, lights, sky };
};
