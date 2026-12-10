// again 맵 에디터 (이 컴퓨터에서만 열림)
(function () {
  'use strict';
  const S = window.AgainSim, T = S.T, PS = S.C.PS;
  const $ = id => document.getElementById(id);
  const DRAFT = 'again.draft';
  const clone = o => JSON.parse(JSON.stringify(o));

  // ---------- 데이터 ----------
  let saved = clone(window.AgainLevels);         // 마지막으로 게임에 저장된 맵
  let L = clone(saved);
  let restored = false;
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT));
    if (d && d.ZONES && d.ZONES.length === saved.ZONES.length && d.FULL === saved.FULL && JSON.stringify(d) !== JSON.stringify(saved)) { L = d; restored = true; }
  } catch (e) { }
  const FW = L.FULL, COLS = FW + 2, NZ = L.ZONES.length;

  // 전체 격자 줄 → 원본 데이터 (buildWorld 와 같은 순서)
  let rows = [], floorRow = 0;
  (function buildRows() {
    const top = L.ZONES[NZ - 1];
    const pad = (w, f) => { const l = (FW - w) / 2; return '#'.repeat(l) + f.repeat(w) + '#'.repeat(FW - w - l); };
    for (let i = 0; i < L.SKY_ROWS; i++) rows.push({ ro: pad(top.w, '.'), w: top.w, z: NZ - 1, sky: 1 });
    for (let z = NZ - 1; z >= 0; z--) L.ZONES[z].rows.forEach((_, i) => rows.push({ z, i, w: L.ZONES[z].w }));
    floorRow = rows.length - 1;
    for (let i = 0; i < 2; i++) rows.push({ ro: '#'.repeat(FW), w: L.ZONES[0].w, z: 0 });
    L.HELL.rows.forEach((_, i) => rows.push({ z: -1, i, w: L.HELL.w }));
    for (let i = 0; i < 3; i++) rows.push({ ro: '#'.repeat(FW), w: L.HELL.w, z: -1 });
  })();
  const NR = rows.length;
  const zoneData = z => z < 0 ? L.HELL : L.ZONES[z];
  const str = r => rows[r].ro !== undefined ? rows[r].ro : zoneData(rows[r].z).rows[rows[r].i];
  const charAt = (c, r) => (c <= 0 || c >= COLS - 1 || r < 0 || r >= NR) ? '#' : str(r)[c - 1];
  const innerOf = r => { const R = rows[r], l = 1 + (FW - R.w) / 2; return [l, l + R.w - 1]; };
  function editable(c, r) {
    const R = rows[r]; if (!R || R.ro !== undefined) return false;
    const [l, rr] = innerOf(r); return c >= l && c <= rr;
  }
  function rawSet(c, r, ch) { const R = rows[r], Z = zoneData(R.z), s = Z.rows[R.i]; Z.rows[R.i] = s.slice(0, c - 1) + ch + s.slice(c); }

  // ---------- 블록 ----------
  const PAL = [
    ['#', '돌'], ['=', '얼음'], ['^', '가시 ↑'], ['v', '가시 ↓'], ['<', '가시 ←'], ['>', '가시 →'],
    ['B', '점프 패드'], ['M', '움직이는 발판'], ['r', '바람 →'], ['l', '바람 ←'], ['u', '상승 기류'],
    ['(', '경사 ◣'], [')', '경사 ◢'], ['*', '도는 별'], ['+', '혜성'], ['@', '중력 구슬'], ['~', '성운'], ['G', '정상 깃발'], ['.', '지우개'],
  ];
  const NAME = Object.fromEntries(PAL); NAME['.'] = '빈칸';
  const ZS = ['#5b5048', '#74503e', '#5d7393', '#6d7680', '#6b7280', '#bb7f43', '#6c4fa0', '#dcd8d0', '#8fb0d8', '#8a94a4', '#9a9a96', '#5a3c8c', '#3e4a7a', '#6a3c8a', '#7a6a5a', '#6e6660', '#4a6a8a', '#8a6a8a', '#7a5a44', '#8a3a24', '#9a7a3a', '#7ab0d0', '#6a5a7a', '#3a8a7a'];
  const ZB = ['#241d1a', '#33201f', '#1f2d4a', '#22302f', '#323a58', '#6a3d26', '#2e2249', '#5b7fae', '#2c4b80', '#2a303c', '#101226', '#0c0a1e', '#07081a', '#140a24', '#180c12', '#0a0a14', '#08101e', '#2a1a34', '#3a2a20', '#4a1810', '#5a3e14', '#2a4a66', '#2e2638', '#2a6a8a'];
  const HELL_S = '#6a2a22', HELL_B = '#2a0e0c';
  const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  };

  function drawTile(g, ch, x, y, s, base) {
    const k = s / 16, R = (px, py, pw, ph, col) => { g.fillStyle = col; g.fillRect(x + px * k, y + py * k, Math.max(1, pw * k), Math.max(1, ph * k)); };
    const tri = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(x + a * k, y + b * k) : g.moveTo(x + a * k, y + b * k)); g.closePath(); g.fill(); };
    switch (ch) {
      case '#':
        R(0, 0, 16, 16, base); R(0, 0, 16, 2, shade(base, 0.25)); R(0, 14, 16, 2, shade(base, -0.3));
        R(3, 5, 2, 2, shade(base, -0.15)); R(10, 9, 3, 2, shade(base, -0.15)); R(8, 4, 1, 1, shade(base, 0.2)); break;
      case '=':
        R(0, 0, 16, 16, '#8fd0f5'); R(0, 0, 16, 2, '#e6f7ff'); R(0, 14, 16, 2, '#5aa6d6'); R(3, 4, 2, 6, '#d4f0ff'); R(6, 4, 1, 3, '#d4f0ff'); break;
      case '^': for (let i = 0; i < 3; i++) tri([[i * 5.33, 16], [i * 5.33 + 2.66, 6], [i * 5.33 + 5.33, 16]], i % 2 ? '#d8d8e0' : '#ff6a5a'); R(0, 15, 16, 1, '#7a2a2a'); break;
      case 'v': for (let i = 0; i < 3; i++) tri([[i * 5.33, 0], [i * 5.33 + 2.66, 10], [i * 5.33 + 5.33, 0]], i % 2 ? '#d8d8e0' : '#ff6a5a'); R(0, 0, 16, 1, '#7a2a2a'); break;
      case '>': for (let i = 0; i < 3; i++) tri([[0, i * 5.33], [10, i * 5.33 + 2.66], [0, i * 5.33 + 5.33]], i % 2 ? '#d8d8e0' : '#ff6a5a'); R(0, 0, 1, 16, '#7a2a2a'); break;
      case '<': for (let i = 0; i < 3; i++) tri([[16, i * 5.33], [6, i * 5.33 + 2.66], [16, i * 5.33 + 5.33]], i % 2 ? '#d8d8e0' : '#ff6a5a'); R(15, 0, 1, 16, '#7a2a2a'); break;
      case 'B': R(1, 10, 14, 6, '#5a2a52'); R(1, 10, 14, 2, '#ff86d6'); R(3, 12, 2, 4, '#ffc4ea'); R(7, 12, 2, 4, '#ffc4ea'); R(11, 12, 2, 4, '#ffc4ea'); break;
      case 'M': R(0, 0, 16, 8, '#ffd34e'); R(0, 0, 16, 2, '#fff1b8'); R(0, 6, 16, 2, '#b8901e'); R(3, 3, 1, 2, '#7a5a10'); R(2, 4, 3, 0.8, '#7a5a10'); R(12, 3, 1, 2, '#7a5a10'); R(11, 4, 3, 0.8, '#7a5a10'); break;
      case 'r': case 'l': {
        R(0, 0, 16, 16, 'rgba(127,200,255,0.16)'); const d = ch === 'r' ? 1 : -1;
        for (const yy of [4, 11]) for (let i = 0; i < 3; i++) R(8 + d * (i - 1) * 2 - (d < 0 ? 1 : 0), yy - 1 + (i === 1 ? 0 : 0), 1.5, 1.5, 'rgba(200,235,255,0.8)');
        for (const yy of [4, 11]) { R(d > 0 ? 4 : 5, yy, 7, 1, 'rgba(200,235,255,0.7)'); R(d > 0 ? 10 : 4, yy - 1, 1, 3, 'rgba(200,235,255,0.9)'); }
        break;
      }
      case 'u': R(0, 0, 16, 16, 'rgba(121,210,87,0.18)'); for (const xx of [4, 11]) { R(xx, 4, 1, 9, 'rgba(200,255,180,0.8)'); R(xx - 1, 5, 3, 1, 'rgba(200,255,180,0.9)'); } break;
      case '(': tri([[0, 0], [0, 16], [16, 16]], base); tri([[0, 0], [16, 16], [14, 16], [0, 2]], shade(base, 0.25)); break;
      case ')': tri([[16, 0], [16, 16], [0, 16]], base); tri([[16, 0], [0, 16], [2, 16], [16, 2]], shade(base, 0.25)); break;
      case '*': R(6, 2, 4, 12, '#ffd34e'); R(2, 6, 12, 4, '#ffd34e'); R(4, 4, 8, 8, '#ffd34e'); R(6, 6, 4, 4, '#ffffff'); g.strokeStyle = 'rgba(255,211,78,0.5)'; g.lineWidth = 1; g.beginPath(); g.arc(x + 8 * k, y + 8 * k, 26 / 16 * s, 0, Math.PI * 2); g.stroke(); break;
      case '+': R(1, 7, 8, 2, 'rgba(170,230,255,0.6)'); R(8, 5, 6, 6, '#bfeaff'); R(10, 7, 2, 2, '#ffffff'); R(0, 7, 2, 1, '#bfeaff'); R(14, 7, 2, 1, '#bfeaff'); break;
      case '@': g.fillStyle = 'rgba(180,140,255,0.12)'; g.beginPath(); g.arc(x + 8 * k, y + 8 * k, 88 / 16 * s, 0, Math.PI * 2); g.fill(); R(4, 4, 8, 8, '#4a2a8a'); R(5, 5, 5, 5, '#8a5ae0'); R(5, 5, 2, 1, '#e0d0ff'); R(1, 8, 14, 1, 'rgba(220,200,255,0.8)'); break;
      case '~': R(0, 0, 16, 16, 'rgba(190,90,230,0.28)'); R(2, 4, 5, 1, 'rgba(255,170,230,0.6)'); R(9, 11, 5, 1, 'rgba(255,170,230,0.6)'); break;
      case 'G': R(4, 1, 1, 15, '#e9ecf5'); R(5, 1, 8, 6, '#ff5a5a'); R(5, 1, 8, 2, '#ff9a8a'); R(2, 15, 5, 1, '#8b90a8'); break;
    }
  }

  // 팔레트
  let cur = '#', tool = 'brush';
  const palEl = $('pal'), palBtns = {};
  for (const [ch, nm] of PAL) {
    const b = document.createElement('button'), c = document.createElement('canvas');
    c.width = c.height = 16; const g = c.getContext('2d');
    g.fillStyle = '#20232f'; g.fillRect(0, 0, 16, 16);
    if (ch === '.') { g.strokeStyle = '#8b90a8'; g.beginPath(); g.moveTo(3, 3); g.lineTo(13, 13); g.moveTo(13, 3); g.lineTo(3, 13); g.stroke(); }
    else drawTile(g, ch, 0, 0, 16, '#7a6c60');
    b.appendChild(c); b.appendChild(document.createTextNode(nm));
    b.onclick = () => { setCur(ch); setTool(tool === 'test' || tool === 'check' ? 'brush' : tool); };
    palEl.appendChild(b); palBtns[ch] = b;
  }
  function setCur(ch) { cur = ch; for (const k in palBtns) palBtns[k].classList.toggle('on', k === ch); draw(); }
  function setTool(t) {
    tool = t;
    for (const [id, nm] of [['tBrush', 'brush'], ['tRect', 'rect'], ['tTest', 'test'], ['tCheck', 'check']]) $(id).classList.toggle('on', nm === t);
    cv.style.cursor = t === 'test' ? 'cell' : t === 'check' ? 'help' : 'crosshair';
    if (t === 'test') msg('테스트를 시작할 자리를 누르세요', 'info', 2500);
    if (t === 'check') msg('검사를 시작할 자리를 누르세요 (그 칸에서 떨어져 착지한 곳부터)', 'info', 2500);
  }
  $('tBrush').onclick = () => setTool('brush'); $('tRect').onclick = () => setTool('rect');
  $('tTest').onclick = () => setTool('test'); $('tCheck').onclick = () => setTool('check');

  // ---------- 편집 / 되돌리기 ----------
  const undo = [], redo = [];
  let stroke = null;
  function setChar(c, r, ch, rec) {
    if (!editable(c, r)) return;
    const old = charAt(c, r); if (old === ch) return;
    if (ch === 'G') { // 깃발은 하나만
      for (let rr = 0; rr < NR; rr++) if (rows[rr].ro === undefined && rows[rr].z >= 0) { const s = str(rr); for (let cc = 1; cc <= FW; cc++) if (s[cc - 1] === 'G' && !(cc === c && rr === r)) { rec.push([cc, rr, 'G', '.']); rawSet(cc, rr, '.'); } }
    }
    rec.push([c, r, old, ch]); rawSet(c, r, ch);
  }
  function commit(rec) { if (!rec.length) return; undo.push(rec); if (undo.length > 300) undo.shift(); redo.length = 0; changed(); }
  function doUndo() { const rec = undo.pop(); if (!rec) return; for (let i = rec.length - 1; i >= 0; i--) rawSet(rec[i][0], rec[i][1], rec[i][2]); redo.push(rec); changed(); }
  function doRedo() { const rec = redo.pop(); if (!rec) return; for (const x of rec) rawSet(x[0], x[1], x[3]); undo.push(rec); changed(); }
  $('bUndo').onclick = doUndo; $('bRedo').onclick = doRedo;

  let worldCache = null, draftT = 0;
  function getWorld() { if (!worldCache) { try { worldCache = S.buildWorld(L); } catch (e) { worldCache = { err: e.message }; } } return worldCache; }
  function isDirty() { return JSON.stringify(L) !== JSON.stringify(saved); }
  function changed() {
    worldCache = null; checkRes = null;
    clearTimeout(draftT); draftT = setTimeout(saveDraft, 250);
    $('bUndo').disabled = !undo.length; $('bRedo').disabled = !redo.length;
    $('dirty').textContent = isDirty() ? '● 게임에 저장 안 됨' : '';
    draw();
  }
  function saveDraft() { try { localStorage.setItem(DRAFT, JSON.stringify(L)); } catch (e) { } }

  // ---------- 화면 ----------
  const main = $('main'), cv = $('cv'), g = cv.getContext('2d');
  let dpr = 1, VW = 0, VH = 0, zoom = 2, scrollY = 0, scrollX = 0;
  const ZOOMS = [1, 1.5, 2, 2.5, 3, 4];
  const ts = () => 16 * zoom; // 한 칸 화면 크기 (CSS px)
  function resize() {
    dpr = window.devicePixelRatio || 1; VW = main.clientWidth; VH = main.clientHeight;
    cv.width = Math.round(VW * dpr); cv.height = Math.round(VH * dpr); cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
    clampScroll(); draw();
  }
  function clampScroll() {
    const totalH = NR * ts(), totalW = COLS * ts();
    scrollY = Math.max(0, Math.min(Math.max(0, totalH - VH), scrollY));
    scrollX = totalW <= VW ? -(VW - totalW) / 2 : Math.max(0, Math.min(totalW - VW, scrollX));
  }
  const cellAt = (mx, my) => ({ c: Math.floor((mx + scrollX) / ts()), r: Math.floor((my + scrollY) / ts()) });

  let hover = null, rectA = null, checkRes = null, checking = null;
  function draw() {
    if (!VW) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#0b0c12'; g.fillRect(0, 0, VW, VH);
    const s = ts(), r0 = Math.max(0, Math.floor(scrollY / s)), r1 = Math.min(NR - 1, Math.ceil((scrollY + VH) / s));
    for (let r = r0; r <= r1; r++) {
      const R = rows[r], line = str(r), y = Math.round(r * s - scrollY);
      const base = R.z < 0 ? HELL_S : ZS[R.z], bg = R.z < 0 ? HELL_B : ZB[R.z];
      const [l, rr] = innerOf(r);
      for (let c = 0; c < COLS; c++) {
        const x = Math.round(c * s - scrollX);
        if (x + s < 0 || x > VW) continue;
        const ch = c === 0 || c === COLS - 1 ? '#' : line[c - 1];
        const inside = c >= l && c <= rr;
        g.fillStyle = inside ? bg : '#14151d'; g.fillRect(x, y, Math.ceil(s), Math.ceil(s));
        if (ch !== '.') drawTile(g, ch, x, y, s, inside ? base : shade(base, -0.55));
        if (!editable(c, r)) { g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(x, y, Math.ceil(s), Math.ceil(s)); }
      }
      if ($('optGrid').checked && s >= 24) {
        g.fillStyle = 'rgba(255,255,255,0.05)';
        g.fillRect(Math.round(l * s - scrollX), y, Math.round((rr - l + 1) * s), 1);
        for (let c = l; c <= rr + 1; c++) g.fillRect(Math.round(c * s - scrollX), y, 1, Math.ceil(s));
      }
    }
    // 움직이는 발판 이동 범위
    const w = getWorld();
    if (w && w.plats) for (const p of w.plats) {
      const y = p.y / T * s - scrollY + s * 0.25; if (y < -s || y > VH + s) continue;
      g.fillStyle = 'rgba(255,211,78,0.45)';
      for (let x = p.x0 / T * s; x < (p.x0 + p.range + p.w) / T * s; x += 6) g.fillRect(Math.round(x - scrollX), Math.round(y), 3, 1);
    }
    // 구역 경계 + 이름 + 높이
    g.font = '12px Galmuri11, monospace'; g.textBaseline = 'top';
    for (let r = r0; r <= r1 + 1 && r < NR; r++) {
      const y = Math.round(r * s - scrollY);
      const prev = rows[r - 1];
      if (r > 0 && prev && (prev.z !== rows[r].z || (r === floorRow + 1))) {
        g.fillStyle = 'rgba(255,211,78,0.7)'; g.fillRect(0, y, VW, 2);
      }
      const R = rows[r];
      if (R.ro === undefined && (r === 0 || rows[r - 1].z !== R.z || rows[r - 1].ro !== undefined)) {
        const nm = R.z < 0 ? '지옥' : (R.z + 1) + '. ' + L.ZONES[R.z].name;
        const tw = g.measureText(nm).width + 12;
        g.fillStyle = 'rgba(12,13,20,0.85)'; g.fillRect(6, y + 4, tw, 18);
        g.fillStyle = '#ffd34e'; g.fillText(nm, 12, y + 7);
      }
      if ((floorRow - r) % 10 === 0 && r <= floorRow) {
        const t = (floorRow - r) + 'm'; g.fillStyle = 'rgba(233,236,245,0.55)';
        g.fillText(t, VW - g.measureText(t).width - 8, y + 2);
        g.fillRect(VW - 40, y, 34, 1);
      }
    }
    // 화면 맨 위 구역 이름 (머리글이 위로 지나갔을 때)
    { const R = rows[r0]; if (R && R.ro === undefined) { const nm = R.z < 0 ? '지옥' : (R.z + 1) + '. ' + L.ZONES[R.z].name; const tw = g.measureText(nm).width + 12; g.fillStyle = 'rgba(12,13,20,0.85)'; g.fillRect(6, 4, tw, 18); g.fillStyle = '#ffd34e'; g.fillText(nm, 12, 7); } }
    // 검사 결과
    if (checkRes) {
      const dot = (c, r, col, size) => { g.fillStyle = col; const x = (c + 0.5) * s - scrollX, y = (r + 0.5) * s - scrollY; g.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size); };
      for (const [c, r] of checkRes.spots) dot(c, r, 'rgba(121,210,87,0.75)', Math.max(3, s * 0.22));
      dot(checkRes.start.c, checkRes.start.r, '#7fc8ff', Math.max(6, s * 0.45));
      if (checkRes.end) dot(checkRes.end.c, checkRes.end.r, '#ffd34e', Math.max(8, s * 0.55));
      else {
        dot(checkRes.best.c, checkRes.best.r, '#ff5a5a', Math.max(8, s * 0.55));
        g.strokeStyle = '#ff5a5a'; g.lineWidth = 2; const x = (checkRes.best.c + 0.5) * s - scrollX, y = (checkRes.best.r + 0.5) * s - scrollY;
        g.beginPath(); g.arc(x, y, s * 1.2, 0, Math.PI * 2); g.stroke();
      }
    }
    // 마우스
    if (hover) {
      const { c, r } = hover, x = c * s - scrollX, y = r * s - scrollY;
      if (rectA && tool === 'rect') {
        const c0 = Math.min(rectA.c, c), c1 = Math.max(rectA.c, c), q0 = Math.min(rectA.r, r), q1 = Math.max(rectA.r, r);
        g.fillStyle = rectA.erase ? 'rgba(255,90,90,0.25)' : 'rgba(255,211,78,0.25)';
        g.fillRect(c0 * s - scrollX, q0 * s - scrollY, (c1 - c0 + 1) * s, (q1 - q0 + 1) * s);
      } else if ((tool === 'brush' || tool === 'rect') && editable(c, r)) {
        g.globalAlpha = 0.6; if (cur !== '.') drawTile(g, cur, x, y, s, '#7a6c60'); g.globalAlpha = 1;
      }
      g.strokeStyle = editable(c, r) || tool === 'test' || tool === 'check' ? '#ffffff' : '#ff5a5a'; g.lineWidth = 1;
      g.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(s) - 1, Math.round(s) - 1);
      // 점프 범위: 이 칸 바닥에 서서 끝까지 당겨 쏠 때 닿는 한계
      if ($('optReach').checked && charAt(c, r) === '.') {
        const V = S.C.VMAX, G = S.C.G, H = V * V / (2 * G);
        const fx = (c + 0.5) * s - scrollX, fy = (r + 1) * s - scrollY - PS / 2 / T * s;
        g.fillStyle = 'rgba(255,211,78,0.85)';
        for (let dx = -400; dx <= 400; dx += 3) {
          const h = H - G * dx * dx / (2 * V * V); if (h < -T * 3) continue;
          g.fillRect(Math.round(fx + dx / T * s), Math.round(fy - h / T * s), 2, 2);
        }
        g.fillStyle = 'rgba(255,211,78,0.9)'; g.fillRect(Math.round(fx - 1), Math.round(fy - H / T * s), 3, 3);
      }
    }
  }

  // ---------- 상태 표시 ----------
  function status() {
    if (!hover) return;
    const { c, r } = hover; if (r < 0 || r >= NR) return;
    const R = rows[r];
    $('stPos').innerHTML = `칸 <b>${c}, ${r}</b> · 높이 <b>${floorRow - r}m</b>`;
    $('stZone').innerHTML = `구역 <b>${R.z < 0 ? '지옥' : (R.z + 1) + '. ' + L.ZONES[R.z].name}</b>`;
    $('stTile').innerHTML = `블록 <b>${NAME[charAt(c, r)] || charAt(c, r)}</b>${editable(c, r) ? '' : ' (고칠 수 없음)'}`;
  }

  // ---------- 입력 ----------
  let pan = null, spaceDown = false;
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    const p = cellAt(e.offsetX, e.offsetY);
    if (e.button === 1 || spaceDown) { pan = { x: e.clientX, y: e.clientY, sx: scrollX, sy: scrollY }; return; }
    if (e.button === 0 && e.altKey) { const ch = charAt(p.c, p.r); if (ch in NAME) setCur(ch); return; }
    if (e.button === 0 && tool === 'test') { startTest(p.c, p.r); return; }
    if (e.button === 0 && tool === 'check') { runCheck(p.c, p.r, 'zone'); return; }
    const erase = e.button === 2;
    if (tool === 'rect') { rectA = { c: p.c, r: p.r, erase }; draw(); return; }
    stroke = { rec: [], ch: erase ? '.' : cur, last: p };
    setChar(p.c, p.r, stroke.ch, stroke.rec); worldCache = null; draw();
  });
  cv.addEventListener('pointermove', e => {
    const p = cellAt(e.offsetX, e.offsetY);
    if (pan) { scrollX = pan.sx - (e.clientX - pan.x); scrollY = pan.sy - (e.clientY - pan.y); clampScroll(); draw(); return; }
    if (stroke) { // 빠르게 움직여도 이어지게
      const a = stroke.last, n = Math.max(Math.abs(p.c - a.c), Math.abs(p.r - a.r));
      for (let i = 1; i <= n; i++) setChar(Math.round(a.c + (p.c - a.c) * i / n), Math.round(a.r + (p.r - a.r) * i / n), stroke.ch, stroke.rec);
      stroke.last = p; worldCache = null;
    }
    if (!hover || hover.c !== p.c || hover.r !== p.r || stroke) { hover = p; status(); draw(); }
  });
  function up(e) {
    if (pan) { pan = null; return; }
    if (stroke) { const rec = stroke.rec; stroke = null; commit(rec); }
    if (rectA) {
      const p = cellAt(e.offsetX, e.offsetY), rec = [], ch = rectA.erase ? '.' : cur;
      if (ch === 'G') setChar(p.c, p.r, 'G', rec);
      else for (let r = Math.min(rectA.r, p.r); r <= Math.max(rectA.r, p.r); r++) for (let c = Math.min(rectA.c, p.c); c <= Math.max(rectA.c, p.c); c++) setChar(c, r, ch, rec);
      rectA = null; commit(rec); draw();
    }
  }
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', () => { pan = null; if (stroke) { commit(stroke.rec); stroke = null; } rectA = null; });
  cv.addEventListener('pointerleave', () => { if (!stroke && !pan && !rectA) { hover = null; draw(); } });
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    if (e.ctrlKey) { zoomBy(e.deltaY < 0 ? 1 : -1, e.offsetX, e.offsetY); return; }
    if (e.shiftKey) scrollX += e.deltaY; else scrollY += e.deltaY;
    clampScroll(); hover = cellAt(e.offsetX, e.offsetY); status(); draw();
  }, { passive: false });
  function zoomBy(d, mx = VW / 2, my = VH / 2) {
    const i = ZOOMS.indexOf(zoom), ni = Math.max(0, Math.min(ZOOMS.length - 1, i + d)); if (ni === i) return;
    const wx = (mx + scrollX) / ts(), wy = (my + scrollY) / ts();
    zoom = ZOOMS[ni]; scrollX = wx * ts() - mx; scrollY = wy * ts() - my; clampScroll(); draw();
  }
  $('bZoomIn').onclick = () => zoomBy(1); $('bZoomOut').onclick = () => zoomBy(-1);
  addEventListener('keydown', e => {
    if (e.target.tagName === 'SELECT') return;
    if (e.code === 'Space') { spaceDown = true; e.preventDefault(); }
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); }
    else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); doRedo(); }
    else if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); saveToGame(); }
    else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      if (k === 'b') setTool('brush'); else if (k === 'r') setTool('rect'); else if (k === 't') setTool('test'); else if (k === 'c') setTool('check');
      else if (k === 'escape') { rectA = null; setTool('brush'); }
    }
  });
  addEventListener('keyup', e => { if (e.code === 'Space') spaceDown = false; });
  addEventListener('resize', resize);
  $('optReach').onchange = draw; $('optGrid').onchange = draw;

  // 구역 이동
  const sel = $('zoneSel');
  const zoneTops = [];
  for (let r = 0; r < NR; r++) { const R = rows[r]; if (R.ro === undefined && (r === 0 || rows[r - 1].z !== R.z || rows[r - 1].ro !== undefined)) zoneTops.push({ z: R.z, r }); }
  for (const { z, r } of zoneTops) { const o = document.createElement('option'); o.value = r; o.textContent = z < 0 ? '지옥' : (z + 1) + '. ' + L.ZONES[z].name; sel.appendChild(o); }
  sel.onchange = () => { const r = +sel.value, R = rows[r], n = (R.z < 0 ? L.HELL : L.ZONES[R.z]).rows.length; scrollY = (r + n) * ts() - VH + ts() * 2; clampScroll(); draw(); sel.blur(); };

  // ---------- 메시지 ----------
  let msgT = 0;
  function msg(text, kind = 'info', ms = 3500) {
    const m = $('msg'); m.innerHTML = text; m.className = 'on ' + kind;
    clearTimeout(msgT); if (ms) msgT = setTimeout(() => m.className = '', ms);
  }

  // ---------- 테스트 ----------
  function startTest(c, r) {
    const w = getWorld(); if (w.err) { msg('맵에 문제가 있어요: ' + w.err, 'bad'); return; }
    if (c !== undefined && (charAt(c, r) !== '.' || r >= NR)) { msg('빈칸을 눌러 주세요', 'bad'); return; }
    saveDraft();
    const url = 'index.html?test=1' + (c !== undefined ? `&c=${c}&r=${r}` : '');
    const tab = window.open(url, 'againTest');
    if (!tab) location.href = url;
    setTool('brush');
  }
  $('bTestStart').onclick = () => startTest();

  // ---------- 검사 ----------
  const chk = $('check');
  function runCheck(c, r, kind) {
    const w = getWorld(); if (w.err) { msg('맵에 문제가 있어요: ' + w.err, 'bad'); return; }
    if (checking) checking.terminate();
    checkRes = null; draw();
    const worker = new Worker('editor-worker.js'); checking = worker;
    const t0 = performance.now();
    chk.className = 'on';
    chk.innerHTML = `<b>${kind === 'full' ? '전체 검사 중…' : '검사 중…'}</b><br><span id="chkP">시작</span><br><button id="chkStop" style="margin-top:6px">그만</button>`;
    $('chkStop').onclick = () => { worker.terminate(); checking = null; chk.className = ''; };
    worker.onmessage = e => {
      const d = e.data;
      if (d.type === 'progress') { const p = $('chkP'); if (p) p.textContent = `${d.n}곳 살펴봄 · 가장 높이 ${floorRow - d.bestRow}m`; return; }
      worker.terminate(); checking = null;
      if (d.type === 'error') { chk.className = ''; msg(d.msg, 'bad'); return; }
      checkRes = d; draw();
      const sec = ((performance.now() - t0) / 1000).toFixed(1);
      if (d.won) chk.innerHTML = `<b style="color:#79d257">갈 수 있어요!</b><br>${d.goalText}까지 최소 ${d.depth}번 점프<br><span style="color:#8b90a8">초록 점: 설 수 있는 곳 · 노란 점: 도착 (${sec}초)</span><br><button id="chkClose" style="margin-top:6px">닫기</button>`;
      else chk.innerHTML = `<b style="color:#ff5a5a">${d.goalText}까지 못 가요</b><br>가장 높이 간 곳: ${floorRow - d.best.r}m (빨간 원)${d.limit ? '<br>(너무 넓어서 중간에 멈췄어요)' : ''}<br><span style="color:#8b90a8">초록 점: 설 수 있는 곳 (${sec}초)<br>자동 검사는 몇 가지 각도·세기만 써봐서, 아슬아슬한 길은 못 찾을 수 있어요. 직접 테스트해 보세요.</span><br><button id="chkClose" style="margin-top:6px">닫기</button>`;
      $('chkClose').onclick = () => { chk.className = ''; checkRes = null; draw(); };
      if (!d.won) { scrollY = (d.best.r + 0.5) * ts() - VH / 2; clampScroll(); draw(); }
    };
    worker.onerror = e => { chk.className = ''; checking = null; msg('검사 오류: ' + e.message, 'bad'); };
    worker.postMessage({ L, c, r, kind, maxStates: kind === 'full' ? 30000 : 4000 });
    setTool('brush');
  }
  $('bFull').onclick = () => { if (confirm('출발점부터 정상까지 전부 검사해요. 몇 분 걸릴 수 있어요. 할까요?')) runCheck(0, 0, 'full'); };

  // ---------- 저장 ----------
  async function saveToGame() {
    const w = getWorld(); if (w.err) { msg('맵에 문제가 있어서 저장 못 했어요: ' + w.err, 'bad', 6000); return; }
    if (!w.goal) { msg('정상 깃발(G)이 없어요', 'bad'); return; }
    try {
      const res = await fetch('/api/levels', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(L) });
      if (res.status === 404) { msg('게임 서버가 예전 버전이에요.<br>작업 표시줄의 <b>again server</b> 창을 닫고 <b>실행.bat</b>(또는 에디터.bat)을 다시 실행해 주세요.<br>고친 내용은 초안에 남아 있어요.', 'bad', 0); return; }
      const j = await res.json();
      if (!j.ok) { msg('저장 실패: ' + j.error, 'bad', 6000); return; }
      saved = clone(L); changed();
      msg(`게임에 저장했어요! 게임 창을 새로고침하면 바뀐 맵이에요.<br><span style="color:#8b90a8">예전 맵은 ${j.backup} 에 보관</span>`, 'ok', 6000);
    } catch (e) { msg('서버에 연결이 안 돼요. 실행.bat 으로 서버를 켜 주세요.', 'bad', 6000); }
  }
  $('bSave').onclick = saveToGame;
  $('bRevert').onclick = () => {
    if (!isDirty()) { msg('바꾼 게 없어요', 'info'); return; }
    if (!confirm('저장 안 한 수정을 전부 버리고 게임에 저장된 맵으로 돌아갈까요?')) return;
    localStorage.removeItem(DRAFT); location.reload();
  };

  // ---------- 시작 ----------
  resize(); setCur('#');
  // 처음엔 가로가 화면에 다 들어오는 크기로
  { let z = ZOOMS[0]; for (const q of ZOOMS) if (COLS * 16 * q <= VW) z = q; zoom = z; resize(); }
  scrollY = (floorRow + 3) * ts() - VH; clampScroll();
  $('bUndo').disabled = true; $('bRedo').disabled = true;
  changed();
  if (restored) msg('저장 안 한 초안을 불러왔어요. (버리려면 "초안 버리기")', 'info', 5000);
  fetch('/api/ping').then(r => { if (r.status !== 200) throw 0; }).catch(() => msg('게임 서버가 예전 버전이라 저장이 안 돼요.<br><b>again server</b> 창을 닫고 <b>실행.bat</b>을 다시 실행해 주세요. (편집·테스트는 돼요)', 'bad', 9000));
  window.__ed = { get L() { return L; }, setChar: (c, r, ch) => { const rec = []; setChar(c, r, ch, rec); commit(rec); }, charAt, rows, floorRow, runCheck, saveToGame, getWorld, get checkRes() { return checkRes; } };
})();
