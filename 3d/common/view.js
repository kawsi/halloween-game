// 比較用：カメラの向きと、「3Dで描いた絵」の画像の範囲。ア・イ・書き出しで共通
// 単位は「マス」。画面上の座標は、右が＋x、上が＋y
window.VIEW = {
  pitch: 54 * Math.PI / 180,   // 見おろす角度（水平から）
  P: 160,                      // 絵の解像度：1マス＝160px
  sprite: { l: -0.66, r: 0.66, t: 1.25, b: -0.5 },  // キャラ1体の画像の範囲（マスの中心の地面が原点）
  stage(lv) {                  // ステージの絵の範囲（盤面＋奥の景色）
    const s = Math.sin(this.pitch);
    return { l: -lv.w / 2 - 0.3, r: lv.w / 2 + 0.3, t: lv.h / 2 * s + 3.2, b: -lv.h / 2 * s - 0.4 };
  },
  ground(lv, x, y) {           // マス(x,y) の地面の中心 → 画面上の座標
    return { x: x - (lv.w - 1) / 2, y: -(y - (lv.h - 1) / 2) * Math.sin(this.pitch) };
  },
};
