// 比較用：ステージ1を遊ぶための共通部分（画面・操作・1手もどす・結果）。
// 盤面の描き方は、各ページが渡す renderer（R）にまかせる。
//   R.mount(el, lv, s)       盤面を用意する
//   R.show(s, prev, dir)     状態が変わった（prev があれば、そこから動くアニメーション）
//   R.resize()               盤面の大きさが変わった
// R は毎フレーム perf.frame(描画にかかった時間ms) を呼ぶと、右上に速さが出る。
const ANIM = 200;

window.startPlay = function (meta, R) {
  const def = LEVELS[0];
  document.body.insertAdjacentHTML('beforeend', `
  <div id="app">
    <div class="top">
      <div class="kind"><b>${meta.kind}</b>${meta.name}</div>
      <div class="badge" id="badge">…</div>
    </div>
    <div class="info">
      <span class="stage">ステージ 1　${def.name}</span>
      <span>おかし <b id="left">0</b>　てすう <b id="moves">0</b> / ${def.par}</span>
    </div>
    <div id="board"></div>
    <div class="tip">${def.tip}</div>
    <div class="pad">
      <div class="sub"><button id="undo">1て もどす</button><button id="reset">さいしょから</button></div>
      <div class="arrows">
        <button data-dir="up" class="up">▲</button>
        <button data-dir="left" class="left">◀</button>
        <button data-dir="right" class="right">▶</button>
        <button data-dir="down" class="down">▼</button>
      </div>
      <a class="other" href="${meta.other.href}">${meta.other.label} ▶</a>
    </div>
  </div>
  <div id="overlay" class="hidden"><div class="card" id="card"></div></div>`);
  const $ = id => document.getElementById(id);

  const p = parseLevel(def);
  const lv = p.lv, first = p.state;
  let S = cloneState(first), hist = [], lock = 0;

  const info = () => { $('left').textContent = S.candy.length; $('moves').textContent = S.moves; };
  function move(dir) {
    if (S.status !== 'play' || !$('overlay').classList.contains('hidden')) return;
    const n = step(lv, S, dir);
    if (!n) return;
    const prev = S; hist.push(S); S = n; info();
    R.show(S, prev, dir);
    if (S.status !== 'play') { clearTimeout(lock); lock = setTimeout(result, ANIM + 380); }
  }
  function undo() { if (!hist.length) return; hide(); S = hist.pop(); info(); R.show(S, null); }
  function reset() { hide(); hist = []; S = cloneState(first); info(); R.show(S, null); }
  function hide() { clearTimeout(lock); $('overlay').classList.add('hidden'); }
  function result() {
    const card = $('card');
    if (S.status === 'win') {
      const st = S.moves <= def.par ? 3 : S.moves <= def.par*1.5 ? 2 : 1;
      card.innerHTML = `<h2>クリア！</h2><div class="stars">${'★'.repeat(st)}<span>${'★'.repeat(3-st)}</span></div><p>${S.moves} て（めやす ${def.par} て）</p><button id="again">もういちど</button>`;
      card.querySelector('#again').onclick = reset;
    } else {
      card.innerHTML = `<h2>つかまった！</h2><p>1て もどして やりなおそう</p><button id="back1">1て もどす</button>`;
      card.querySelector('#back1').onclick = undo;
    }
    $('overlay').classList.remove('hidden');
  }

  document.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); move(b.dataset.dir); }));
  $('undo').onclick = undo; $('reset').onclick = reset;
  addEventListener('keydown', e => {
    const k = {ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right'}[e.key];
    if (k) { e.preventDefault(); move(k); }
    else if (e.key === 'z' || e.key === 'Z') undo();
    else if (e.key === 'r' || e.key === 'R') reset();
  });
  // スワイプ
  let sx = 0, sy = 0, sw = false;
  const board = $('board');
  board.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; sw = true; });
  board.addEventListener('pointerup', e => {
    if (!sw) return; sw = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  });

  // 速さの表示（1秒ごと）
  let frames = 0, cpu = 0, t0 = performance.now();
  window.perf = {
    frame(ms) {
      frames++; cpu += ms;
      const now = performance.now();
      if (now - t0 >= 1000) {
        const fps = Math.round(frames * 1000 / (now - t0));
        $('badge').textContent = `${fps} コマ/秒・1コマ ${(cpu / frames).toFixed(1)}ms`;
        frames = 0; cpu = 0; t0 = now;
      }
    }
  };

  R.mount(board, lv, S);
  new ResizeObserver(() => R.resize()).observe(board);
  info();
  R.show(S, null);
};
