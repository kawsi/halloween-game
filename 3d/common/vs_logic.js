// 3D版：ふたりで たいせん のルール（画面に依存しない部分）。
// 試作/index.html の「ふたりで たいせん」（VS_STAGES・VS・vsStepPlayer など）を、描画と切りはなして写したもの。
// ルールを変えたら、こちらも合わせて直すこと。
// 描画側へは V.events に {type:'get'|'hit'|'drop'|'spawn', ...} を積んで知らせる（描画側が読んだら空にする）。
window.VSRules = (function () {
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  // マップ記号：A＝1P（した） B＝2P（うえ） .＝おかし（の出る場所） # かべ  O かぼちゃ（おせる）
  //   R おいかけおばけ（近い方を追う）  H/h いったりきたり よこ（右むき／左むき）  V/v たて（下むき／上むき）
  const STAGES = [
    { name: 'おかし ひろば', text: 'てきは いないよ。はやいもの がち！', map: [
      '#########',
      '#.. . ..#',
      '#.#.B.#.#',
      '#   .   #',
      '#.#. .#.#',
      '#   .   #',
      '#.#.A.#.#',
      '#.. . ..#',
      '#########'] },
    { name: 'かぼちゃ ころころ', text: 'かぼちゃを おして あいての みちを ふさごう', map: [
      '#########',
      '#. . . .#',
      '# O#B#O #',
      '#.H. . .#',
      '#. .#. .#',
      '#. . .h.#',
      '# O#A#O #',
      '#. . . .#',
      '#########'] },
    { name: 'おばけが くるよ', text: 'てきに ぶつかると おかしを おとすよ', map: [
      '#########',
      '#.  .  .#',
      '#.##B##.#',
      '#.R . . #',
      '#.#. .#.#',
      '# . . R.#',
      '#.##A##.#',
      '#.  .  .#',
      '#########'] },
  ];
  // ゲームバランスの つまみ（試作版と同じ値）
  const VS = { stepMs: 170, chaserMs: 430, bouncerMs: 330, enemyWait: 1000, drop: 3, safeMs: 2000, spawnMs: 2500, startRatio: 0.4 };

  let V = null;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const mirror = i => V.w * V.h - 1 - i;
  const idx = (x, y) => y * V.w + x;
  const wall = (x, y) => x < 0 || y < 0 || x >= V.w || y >= V.h || V.tiles[idx(x, y)] === 'wall';
  const blockAt = (x, y) => V.blocks.find(b => b.x === x && b.y === y);
  const playerAt = (x, y) => V.players.find(p => p.x === x && p.y === y);
  const enemyAt = (x, y) => V.enemies.find(e => e.x === x && e.y === y);
  const ent = (x, y, more) => ({ x, y, fx: x, fy: y, t0: 0, ...more });
  const moveTo = (o, x, y, now) => { o.fx = o.x; o.fy = o.y; o.x = x; o.y = y; o.t0 = now; };
  const addCandy = (i, now) => { V.candy.set(i, { kind: Math.floor(Math.random() * 4), t0: now }); V.events.push({ type: 'spawn', i }); };

  function start(cfg, now) {
    const def = STAGES[cfg.stage], rows = def.map;
    V = { stage: cfg.stage, mode: cfg.candy, time: cfg.time, w: rows[0].length, h: rows.length, tiles: [], spots: [],
      players: [], enemies: [], blocks: [], candy: new Map(), events: [], phase: 'count', startAt: now + 3000, pausedAt: 0 };
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      const i = y * V.w + x;
      V.tiles[i] = ch === '#' ? 'wall' : 'floor';
      if (ch === '.') V.spots.push(i);
      else if (ch === 'A') V.players[0] = ent(x, y, { no: 0, dir: 'down' });
      else if (ch === 'B') V.players[1] = ent(x, y, { no: 1, dir: 'up' });
      else if (ch === 'O') V.blocks.push(ent(x, y));
      else if (ch === 'R') V.enemies.push(ent(x, y, { type: 'chaser', dx: 0, dy: 0 }));
      else if ('HhVv'.includes(ch)) V.enemies.push(ent(x, y, { type: 'bouncer', dx: { H: 1, h: -1 }[ch] || 0, dy: { V: 1, v: -1 }[ch] || 0 }));
    }));
    V.players.forEach(p => Object.assign(p, { score: 0, safe: 0, hold: null }));
    V.enemies.forEach(e => { e.t0 = V.startAt + VS.enemyWait; });
    V.endAt = V.startAt + cfg.time * 1000;
    V.max = V.spots.length;
    if (V.mode === 'all') V.spots.forEach(i => addCandy(i, now));
    else {
      const pairs = V.spots.filter(i => i <= mirror(i)).sort(() => Math.random() - 0.5);
      pairs.slice(0, Math.ceil(pairs.length * VS.startRatio)).forEach(i => { addCandy(i, now); addCandy(mirror(i), now); });
      V.nextSpawn = V.startAt + VS.spawnMs;
    }
    V.events.length = 0; // さいしょの おかしは「出てきた」あつかいにしない
    return V;
  }

  function stepPlayer(p, dir, now) {
    const [dx, dy] = DIRS[dir], nx = p.x + dx, ny = p.y + dy;
    p.dir = dir;
    if (wall(nx, ny) || playerAt(nx, ny)) return;
    const b = blockAt(nx, ny);
    if (b) {
      const bx = nx + dx, by = ny + dy;
      if (wall(bx, by) || blockAt(bx, by) || playerAt(bx, by) || enemyAt(bx, by) || V.candy.has(idx(bx, by))) return;
      moveTo(b, bx, by, now);
    }
    moveTo(p, nx, ny, now - p.t0 < VS.stepMs * 1.5 ? p.t0 + VS.stepMs : now);
    const i = idx(nx, ny);
    if (V.candy.has(i)) { V.candy.delete(i); p.score++; V.events.push({ type: 'get', i, no: p.no }); }
  }
  function stepEnemy(e, now) {
    e.fx = e.x; e.fy = e.y; e.t0 = now;
    e.ms = e.type === 'chaser' ? VS.chaserMs : VS.bouncerMs;
    const go = (mx, my) => {
      if ((!mx && !my) || wall(e.x + mx, e.y + my) || blockAt(e.x + mx, e.y + my)) return false;
      e.x += mx; e.y += my; e.dx = mx; e.dy = my; return true;
    };
    if (e.type === 'chaser') {
      const dist = p => Math.abs(p.x - e.x) + Math.abs(p.y - e.y) + (now < p.safe ? 100 : 0);
      const tg = V.players.slice().sort((a, b) => dist(a) - dist(b))[0];
      const ddx = tg.x - e.x, ddy = tg.y - e.y, hx = Math.sign(ddx), vy = Math.sign(ddy);
      const order = Math.abs(ddx) >= Math.abs(ddy) ? [[hx, 0], [0, vy]] : [[0, vy], [hx, 0]];
      order.some(([mx, my]) => go(mx, my));
    } else if (!go(e.dx, e.dy) && !go(-e.dx, -e.dy)) { e.dx = -e.dx; e.dy = -e.dy; }
  }
  function hit(p, now) {
    const n = Math.min(VS.drop, p.score);
    p.score -= n; p.safe = now + VS.safeMs;
    V.events.push({ type: 'hit', no: p.no, n });
    const seen = new Set([idx(p.x, p.y)]), queue = [[p.x, p.y]];
    let left = n;
    while (queue.length && left > 0) {
      const [x, y] = queue.shift();
      for (const [dx, dy] of Object.values(DIRS)) {
        const nx = x + dx, ny = y + dy, i = idx(nx, ny);
        if (seen.has(i) || wall(nx, ny) || blockAt(nx, ny)) continue;
        seen.add(i); queue.push([nx, ny]);
        if (left > 0 && !V.candy.has(i) && !playerAt(nx, ny)) { addCandy(i, now); V.candy.get(i).from = [p.x, p.y]; left--; }
      }
    }
  }
  function spawn(now) {
    if (V.candy.size >= V.max) return;
    const empty = i => !V.candy.has(i) && !playerAt(i % V.w, Math.floor(i / V.w)) && !blockAt(i % V.w, Math.floor(i / V.w));
    const list = V.spots.filter(i => i <= mirror(i) && empty(i) && empty(mirror(i)));
    if (!list.length) return;
    const i = pick(list);
    addCandy(i, now); addCandy(mirror(i), now);
  }
  function tick(now) {
    if (V.phase === 'count' && now >= V.startAt) V.phase = 'play';
    if (V.phase !== 'play') return;
    V.players.forEach(p => { if (p.hold && now - p.t0 >= VS.stepMs) stepPlayer(p, p.hold, now); });
    V.enemies.forEach(e => { if (now - e.t0 >= (e.ms || 0) && now >= V.startAt + VS.enemyWait) stepEnemy(e, now); });
    V.players.forEach(p => { if (now >= p.safe && enemyAt(p.x, p.y)) hit(p, now); });
    if (V.mode === 'grow' && now >= V.nextSpawn) { spawn(now); V.nextSpawn += VS.spawnMs; }
    if (now >= V.endAt || (V.mode === 'all' && V.candy.size === 0)) finish();
  }
  function finish() {
    V.phase = 'end';
    V.players.forEach(p => p.hold = null);
    const [a, b] = V.players.map(p => p.score);
    V.result = a === b ? ['ひきわけ', 'ひきわけ'] : a > b ? ['かち！', 'まけ…'] : ['まけ…', 'かち！'];
  }
  function pause(now) {
    if (!V || V.phase === 'end' || V.phase === 'pause') return false;
    V.prevPhase = V.phase; V.phase = 'pause'; V.pausedAt = now;
    V.players.forEach(p => p.hold = null);
    return true;
  }
  function resume(now) {
    const dt = now - V.pausedAt;
    ['startAt', 'endAt', 'nextSpawn'].forEach(k => { if (V[k]) V[k] += dt; });
    [...V.players, ...V.enemies, ...V.blocks].forEach(o => { o.t0 += dt; });
    V.players.forEach(p => { if (p.safe) p.safe += dt; });
    V.candy.forEach(c => c.t0 += dt);
    V.phase = V.prevPhase;
    return dt;
  }
  return { STAGES, VS, DIRS, start, tick, pause, resume, get V() { return V; }, wall: (x, y) => wall(x, y) };
})();
