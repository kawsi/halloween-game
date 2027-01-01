// 試作/index.html の「ゲームのルール」部分をそのまま写したもの（2027-01-01）。ルールを変えたら、ここも写し直す
/*
  マップ記号
  #  かべ           .  ゆか＋おかし     (空白) ゆか
  P  プレイヤー      E  でぐち（おかしを全部とると開く）
  R  おいかけおばけ（赤）  H  いったりきたり（青・よこ）  V  いったりきたり（青・たて）
  M  かがみおばけ（紫：プレイヤーと左右反対に動く）
  O  かぼちゃ（押せる）    L  ランタン（押せる・まわり1マスに敵が入れない）
  C  おまもり（とると数ターン敵をやっつけられる）
  1〜4 ワープ（同じ数字どうしでつながる）
  ~  クモの巣のゆか（1回通ると通れなくなる）   *  クモの巣のゆか＋おかし
*/
const DIRS = {up:[0,-1], down:[0,1], left:[-1,0], right:[1,0]};
const DIR_LIST = ['up','down','left','right'];
const POWER_TURNS = 5;
// 背景（場所）の表示名。画像は 背景/32x32 の 床_〇〇・壁_〇〇・景色_〇〇
const PLACE = {まち:'まち', もり:'もり', みずうみ:'みずうみ', はたけ:'かぼちゃばたけ', まじょのいえ:'まじょの いえ', おはか:'おはか', やしき:'おばけやしき', おしろ:'おしろ', どうくつ:'どうくつ', ゆきのまち:'ゆきの まち', おかしのいえ:'おかしの いえ', サンタのこうじょう:'サンタの こうじょう', じんじゃ:'じんじゃ'};

const LEVELS = [
  { name:'おかしを あつめよう', bg:'まち', par:20,
    tip:'おかしを ぜんぶ とると でぐちが ひらくよ。あおい てきは いったりきたり するだけ。',
    map:[
      '#########',
      '#P  .  E#',
      '# # # # #',
      '#.  H  .#',
      '# # # # #',
      '#   .   #',
      '#########',
    ]},
  { name:'おいかけてくる', bg:'もり', par:24,
    tip:'あかい てきは まっすぐ ちかづいてくる。かべに ひっかけて にげよう。',
    map:[
      '#########',
      '#P   .  #',
      '# ## ## #',
      '#.  #  .#',
      '# #   # #',
      '#   #   #',
      '# ## ## #',
      '#E  .  R#',
      '#########',
    ]},
  { name:'かがみの てき', bg:'みずうみ', par:25,
    tip:'むらさきの てきは きみと 左右はんたいに うごく。うえ・したは おなじ。',
    map:[
      '#########',
      '#.   # .#',
      '# # #   #',
      '#P     M#',
      '# #   # #',
      '#.  E  .#',
      '#########',
    ]},
  { name:'かぼちゃで とおせんぼ', bg:'はたけ', par:23,
    tip:'オレンジの かぼちゃは おせるよ。みちを ふさいで てきを とおせんぼ！',
    map:[
      '#########',
      '## #E#  #',
      '# .  # ##',
      '#      ##',
      '# O #. .#',
      '#P     R#',
      '#########',
    ]},
  { name:'おまもりの ちから', bg:'まじょのいえ', par:25,
    tip:'ピンクの おまもりを とると しばらく てきを おうちに かえせるよ。',
    map:[
      '#########',
      '#C    .R#',
      '# # # # #',
      '#.  P  .#',
      '# # # # #',
      '#R.    C#',
      '###.E.###',
      '#########',
    ]},
  { name:'ワープの おはか', bg:'おはか', par:18,
    tip:'おなじ いろの おはかに はいると ワープするよ。',
    map:[
      '#########',
      '#P  #  1#',
      '# # # # #',
      '# . # . #',
      '# # # # #',
      '#1  #  R#',
      '#.      #',
      '#E#######',
      '#########',
    ]},
  { name:'クモの す', bg:'やしき', par:18,
    tip:'しろい あみの ゆかは 1かい とおると すが はって とおれなくなる。てきも とおれないよ。',
    map:[
      '#########',
      '#P ~ ~ E#',
      '# # # # #',
      '#*  *  *#',
      '# # # # #',
      '#*  ~  R#',
      '#########',
    ]},
  { name:'ランタンの あかり', bg:'おしろ', par:15,
    tip:'きいろい ランタンの まわりには てきが はいれない。おして あんぜんな ばしょを つくろう。',
    map:[
      '#########',
      '##P. R ##',
      '# E     #',
      '# #L #  #',
      '#       #',
      '#   #..##',
      '#########',
    ]},
  // ここから下はショップで買うステージ。set は SETS の id。
  // 星の記録は並び順で保存しているので、新しいステージは必ずいちばん下に足す
  { name:'ワープと かぼちゃ', bg:'どうくつ', set:'どうくつ', par:20,
    tip:'かぼちゃで みちを ふさいで、ワープで にげよう。どっちも つかわないと クリアできないよ。',
    map:[
      '#########',
      '# P#  1##',
      '# ###  E#',
      '#.  .# ##',
      '#    #.##',
      '### 1O R#',
      '#########',
    ]},
  { name:'あかりと クモの す', bg:'どうくつ', set:'どうくつ', par:22,
    tip:'クモの すは 1かいしか とおれない。ランタンを どこに おすか よく かんがえよう。',
    map:[
      '#########',
      '#     ~ #',
      '#   #.~ #',
      '# # #  ##',
      '#  .R P.#',
      '#~ #LE# #',
      '#########',
    ]},
  { name:'おまもりの ぬけみち', bg:'どうくつ', set:'どうくつ', par:25,
    tip:'あかい てきが 2ひき！ ワープと おまもりを つかう じゅんばんが だいじだよ。',
    map:[
      '#########',
      '##R ##  #',
      '##.  #1 #',
      '##   ##R#',
      '#1 # P .#',
      '# .EC#  #',
      '#########',
    ]},
  // クリスマス（3セット）。記号とルールは同じで、見た目だけクリスマスの絵に変わる（THEME_PROPS を参照）
  { name:'こおりと プレゼント', bg:'ゆきのまち', set:'ゆきのまち', par:24,
    tip:'こおりは 1かい とおると われるよ。てきも とおれない。プレゼントは おして うごかせるよ。',
    map:[
      '#########',
      '# P # E #',
      '#     #.#',
      '#~. #~  #',
      '## O#.  #',
      '#   # R##',
      '#########',
    ]},
  { name:'えんとつと ベル', bg:'ゆきのまち', set:'ゆきのまち', par:22,
    tip:'えんとつに はいると もうひとつの えんとつへ ワープ！ ベルを とると しばらく てきを おうちに かえせるよ。',
    map:[
      '#########',
      '#  1#.1.#',
      '## ##  ##',
      '## #E ###',
      '#    #P #',
      '#M.#  C##',
      '#########',
    ]},
  { name:'プレゼントの はいたつ', bg:'ゆきのまち', set:'ゆきのまち', par:22,
    tip:'プレゼントで みちを ふさいで、えんとつで ワープ。てきが 2ひき いるよ。',
    map:[
      '#########',
      '# .P# 1.#',
      '#O  # #.#',
      '# #   E##',
      '##VR#   #',
      '## ## #1#',
      '#########',
    ]},
  { name:'キャンドルの あかり', bg:'おかしのいえ', set:'おかしのいえ', par:27,
    tip:'キャンドルの まわりには てきが はいれない。おして あんぜんな ばしょを つくろう。',
    map:[
      '#########',
      '# 1R E# #',
      '# L##   #',
      '#.#1  P #',
      '## ## #.#',
      '# .    ##',
      '#########',
    ]},
  { name:'あまい とおせんぼ', bg:'おかしのいえ', set:'おかしのいえ', par:26,
    tip:'キャンドルと プレゼント、どっちを どこに おすか よく かんがえよう。',
    map:[
      '#########',
      '#   # . #',
      '#H  ROL #',
      '# . #E.##',
      '#       #',
      '# ###  P#',
      '#########',
    ]},
  { name:'ベルと うすい こおり', bg:'おかしのいえ', set:'おかしのいえ', par:21,
    tip:'あかい てきが 2ひき！ ベルを とるのは いつが いいかな？',
    map:[
      '#########',
      '####.# ##',
      '# R .~ P#',
      '#.##R# ##',
      '#   ## ##',
      '#  E#C ~#',
      '#########',
    ]},
  { name:'こうじょう たんけん', bg:'サンタのこうじょう', set:'サンタのこうじょう', par:23,
    tip:'ここからは しかけが 3つ！ キャンドルと えんとつと こおり、ぜんぶ つかおう。',
    map:[
      '#########',
      '#V#     #',
      '# ##ER ##',
      '#  .~   #',
      '# 1~1 .L#',
      '##P ##. #',
      '#########',
    ]},
  { name:'よるの みまわり', bg:'サンタのこうじょう', set:'サンタのこうじょう', par:26,
    tip:'あかい てきが 2ひき。プレゼントと ベルと えんとつで きりぬけよう。',
    map:[
      '#########',
      '#P##   E#',
      '# # R# ##',
      '#C#.  .##',
      '#  R O1 #',
      '#  1#.# #',
      '#########',
    ]},
  { name:'サンタの ひみつきち', bg:'サンタのこうじょう', set:'サンタのこうじょう', par:30,
    tip:'さいごの ステージ！ プレゼントと キャンドルと えんとつ、ぜんぶ つかって クリアしよう。',
    map:[
      '#########',
      '#   E   #',
      '#  1O.RL#',
      '#1  .  P#',
      '## #   ##',
      '# .#H   #',
      '#########',
    ]},
  // お正月（1セット）。記号とルールは同じで、見た目だけお正月の絵に変わる（THEME_PROPS を参照）
  { name:'かがみもちと とびいし', bg:'じんじゃ', set:'じんじゃ', par:23,
    tip:'とびいしは 1かい のると しずむよ。てきも わたれない。かがみもちは おして うごかせるよ。',
    map:[
      '#########',
      '#   #PH #',
      '##  O.# #',
      '#.  # E #',
      '##~R    #',
      '#  . # ~#',
      '#########',
    ]},
  { name:'とりいと おまもり', bg:'じんじゃ', set:'じんじゃ', par:24,
    tip:'とりいを くぐると もうひとつの とりいへ ワープ！ おまもりで あかい てきを おいかえそう。',
    map:[
      '#########',
      '#. ##  R#',
      '#  .#1  #',
      '#1   C  #',
      '#    ##P#',
      '# .RE   #',
      '#########',
    ]},
  { name:'はつもうで', bg:'じんじゃ', set:'じんじゃ', par:30,
    tip:'さいごの ステージ！ とりいと おまもりと とびいし、ぜんぶ つかって クリアしよう。',
    map:[
      '#########',
      '## .#   #',
      '#R ### 1#',
      '#R   ~# #',
      '# E## . #',
      '##P.C1# #',
      '#########',
    ]},
];
// ショップで売るステージのセット（1セット3ステージ）
const SETS = [
  {id:'どうくつ', name:'ひかる どうくつ', text:'しかけが 2つ くみあわさった 3ステージ'},
  {id:'ゆきのまち', name:'クリスマス① ゆきの まち', text:'プレゼント・えんとつ・こおりの 3ステージ'},
  {id:'おかしのいえ', name:'クリスマス② おかしの いえ', text:'キャンドルや ベルを つかう 3ステージ'},
  {id:'サンタのこうじょう', name:'クリスマス③ サンタの こうじょう', text:'しかけが 3つ！ むずかしい 3ステージ'},
  {id:'じんじゃ', name:'おしょうがつ じんじゃ', text:'かがみもち・とりい・とびいしの 3ステージ'},
];

function parseLevel(def){
  const rows = def.map;
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const tiles = new Array(w*h).fill('floor');
  const warpGroups = {};
  const s = {px:0, py:0, enemies:[], candy:[], charms:[], blocks:[], webbed:[], power:0, moves:0, status:'play'};
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
    const ch = rows[y][x] ?? '#';
    const i = y*w + x;
    const enemy = (type, dx, dy) => s.enemies.push({type, x, y, dx, dy, hx:x, hy:y, hdx:dx, hdy:dy});
    switch (ch){
      case '#': tiles[i] = 'wall'; break;
      case '.': s.candy.push(i); break;
      case 'P': s.px = x; s.py = y; break;
      case 'E': tiles[i] = 'exit'; break;
      case 'R': enemy('chaser', 0, 0); break;
      case 'H': enemy('bouncer', 1, 0); break;
      case 'V': enemy('bouncer', 0, 1); break;
      case 'M': enemy('mirror', 0, 0); break;
      case 'O': s.blocks.push({type:'pumpkin', x, y}); break;
      case 'L': s.blocks.push({type:'lantern', x, y}); break;
      case 'C': s.charms.push(i); break;
      case '~': tiles[i] = 'web'; break;
      case '*': tiles[i] = 'web'; s.candy.push(i); break;
      default:
        if (/[1-4]/.test(ch)){ tiles[i] = 'warp'; (warpGroups[ch] ||= []).push(i); }
    }
  }
  const warpTo = {}, warpNo = {};
  for (const [no, list] of Object.entries(warpGroups)){
    list.forEach(i => warpNo[i] = +no);
    if (list.length === 2){ warpTo[list[0]] = list[1]; warpTo[list[1]] = list[0]; }
  }
  return { lv:{w, h, tiles, warpTo, warpNo}, state:s };
}

function cloneState(s){
  return {px:s.px, py:s.py, enemies:s.enemies.map(e => ({...e})), candy:s.candy.slice(),
    charms:s.charms.slice(), blocks:s.blocks.map(b => ({...b})), webbed:s.webbed.slice(),
    power:s.power, moves:s.moves, status:s.status};
}
function tileAt(lv, x, y){ return (x < 0 || y < 0 || x >= lv.w || y >= lv.h) ? 'wall' : lv.tiles[y*lv.w + x]; }
function blockAt(s, x, y){ return s.blocks.findIndex(b => b.x === x && b.y === y); }
function enemyAt(s, x, y){ return s.enemies.some(e => e.x === x && e.y === y); }
function isWebbed(lv, s, x, y){ return s.webbed.includes(y*lv.w + x); }
function exitOpen(s){ return s.candy.length === 0; }
function litCells(lv, s){
  const set = new Set();
  for (const b of s.blocks) if (b.type === 'lantern')
    for (const [dx, dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) set.add((b.y+dy)*lv.w + (b.x+dx));
  return set;
}
function playerBlocked(lv, s, x, y){
  const t = tileAt(lv, x, y);
  return t === 'wall' || (t === 'exit' && !exitOpen(s)) || isWebbed(lv, s, x, y);
}
function blockCanEnter(lv, s, x, y){
  const t = tileAt(lv, x, y);
  return !(t === 'wall' || t === 'exit' || isWebbed(lv, s, x, y) || blockAt(s, x, y) >= 0 || enemyAt(s, x, y));
}
function enemyBlocked(lv, s, x, y, lit){
  const t = tileAt(lv, x, y);
  return t === 'wall' || t === 'exit' || isWebbed(lv, s, x, y) || blockAt(s, x, y) >= 0 || lit.has(y*lv.w + x);
}
function tryEnemyMove(lv, s, e, mx, my, lit){
  if (mx === 0 && my === 0) return false;
  if (enemyBlocked(lv, s, e.x+mx, e.y+my, lit)) return false;
  e.x += mx; e.y += my; e.dx = mx; e.dy = my;
  return true;
}
function moveEnemy(lv, s, e, pdx, pdy, lit){
  if (e.type === 'chaser'){
    // まっすぐ近づく（距離の大きい方の軸を優先）。おまもり中は逃げる
    let ddx = s.px - e.x, ddy = s.py - e.y;
    if (s.power > 0){ ddx = -ddx; ddy = -ddy; }
    const hx = Math.sign(ddx), vy = Math.sign(ddy);
    const order = Math.abs(ddx) >= Math.abs(ddy) ? [[hx,0],[0,vy]] : [[0,vy],[hx,0]];
    for (const [mx, my] of order) if (tryEnemyMove(lv, s, e, mx, my, lit)) return;
  } else if (e.type === 'bouncer'){
    if (!tryEnemyMove(lv, s, e, e.dx, e.dy, lit)){
      const rx = -e.dx, ry = -e.dy;
      if (!tryEnemyMove(lv, s, e, rx, ry, lit)){ e.dx = rx; e.dy = ry; }
    }
  } else if (e.type === 'mirror'){
    tryEnemyMove(lv, s, e, -pdx, pdy, lit);
  }
}
// ぶつかり判定。おまもり中なら敵をおうちへ、そうでなければつかまる
function resolveHits(s, olds, ox, oy){
  for (let i = 0; i < s.enemies.length; i++){
    const e = s.enemies[i];
    let hit = e.x === s.px && e.y === s.py;
    if (!hit && olds) hit = olds[i].x === s.px && olds[i].y === s.py && e.x === ox && e.y === oy; // すれちがい
    if (!hit) continue;
    if (s.power > 0){ e.x = e.hx; e.y = e.hy; e.dx = e.hdx; e.dy = e.hdy; }
    else { s.status = 'caught'; s.caughtBy = i; return false; }
  }
  return true;
}
// 1手すすめる。動けないときは null
function step(lv, s0, dir){
  if (s0.status !== 'play') return null;
  const [dx, dy] = DIRS[dir];
  const nx = s0.px + dx, ny = s0.py + dy;
  if (playerBlocked(lv, s0, nx, ny)) return null;
  const s = cloneState(s0);
  const bi = blockAt(s, nx, ny);
  if (bi >= 0){
    if (!blockCanEnter(lv, s, nx+dx, ny+dy)) return null;
    s.blocks[bi].x += dx; s.blocks[bi].y += dy;
  }
  const ox = s.px, oy = s.py;
  if (tileAt(lv, ox, oy) === 'web') s.webbed.push(oy*lv.w + ox);
  s.px = nx; s.py = ny;
  const ni = ny*lv.w + nx;
  if (lv.tiles[ni] === 'warp' && lv.warpTo[ni] != null){
    const to = lv.warpTo[ni], tx = to % lv.w, ty = Math.floor(to / lv.w);
    if (blockAt(s, tx, ty) < 0){ s.px = tx; s.py = ty; s.warped = true; }
  }
  s.moves++;
  const pi = s.py*lv.w + s.px;
  let k = s.candy.indexOf(pi); if (k >= 0) s.candy.splice(k, 1);
  k = s.charms.indexOf(pi); if (k >= 0){ s.charms.splice(k, 1); s.power = POWER_TURNS + 1; }
  if (tileAt(lv, s.px, s.py) === 'exit' && exitOpen(s)){ s.status = 'win'; return s; }
  if (!resolveHits(s, null)) return s;
  const lit = litCells(lv, s);
  const olds = s.enemies.map(e => ({x:e.x, y:e.y}));
  for (const e of s.enemies) moveEnemy(lv, s, e, dx, dy, lit);
  if (!resolveHits(s, olds, ox, oy)) return s;
  if (s.power > 0) s.power--;
  return s;
}
function stateKey(s){
  return [s.px+','+s.py,
    s.enemies.map(e => e.x+','+e.y+(e.type === 'bouncer' ? ','+e.dx+','+e.dy : '')).join(';'),
    s.candy.join(','), s.charms.join(','), s.blocks.map(b => b.x+','+b.y).join(';'),
    s.webbed.slice().sort((a,b) => a-b).join(','), s.power].join('|');
}
