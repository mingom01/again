// again — 렌더링 · 입력 · 사운드 · 저장 · 지옥 · 연습 모드
(function () {
  'use strict';
  const S = window.AgainSim, LV = window.AgainLevels, K = S.K, T = S.T, DT = S.C.DT, PS = S.C.PS;
  const world = S.buildWorld(LV);
  const WW = world.W, WH = world.H, NZ = world.zones.length;
  const PULL_CSS = 120;
  const FLOOR_TOP = world.floorTop;
  const SURFACE_Y = world.zones[4].y1;           // 땅 위/아래 경계 (지상의 숲 바닥)
  const HELL_PLAT_ROW = S.hellPlatRow(world);

  // ---------- 테마 ----------
  // s/l/d/o 타일, top/top2 윗면, bg/bm 뒷벽(null이면 뚫림), lamp 조명색, tile 타일 무늬, deco 장식
  const TH = [
    /* 0 지하 동굴 */ { s: '#5b5048', l: '#7a6c60', d: '#3e3530', o: '#15100d', top: '#6e8f5a', top2: '#4a6a3e', bg: '#241d1a', bm: '#1a1412', lamp: '#5cf2c8', tile: 'stone', deco: 'cave' },
    /* 1 가시 굴 */ { s: '#74503e', l: '#946a53', d: '#4d3227', o: '#1a0f0d', top: '#a77a5f', top2: '#74503e', bg: '#33201f', bm: '#261517', lamp: '#ff5a3c', tile: 'stone', deco: 'spike' },
    /* 2 얼음 동굴 */ { s: '#5d7393', l: '#84a0c4', d: '#43566f', o: '#161e2e', top: '#f2faff', top2: '#bcd6f0', bg: '#1f2d4a', bm: '#17233c', lamp: '#7fe7ff', tile: 'stone', deco: 'ice' },
    /* 3 톱니 공장 */ { s: '#6d7680', l: '#a0aab4', d: '#4a525a', o: '#171b20', top: '#d6ae40', top2: '#8f7124', bg: '#22302f', bm: '#182423', lamp: '#ffe08a', tile: 'metal', deco: 'factory' },
    /* 4 지상의 숲 */ { s: '#6b7280', l: '#8f97a6', d: '#4b5160', o: '#1c1f29', top: '#79d257', top2: '#3f8f34', bg: '#323a58', bm: '#262c45', lamp: '#ffb347', tile: 'stone', deco: 'forest' },
    /* 5 바람 협곡 */ { s: '#bb7f43', l: '#dca468', d: '#8a5629', o: '#341d0c', top: '#f0cc8a', top2: '#c4934d', bg: '#6a3d26', bm: '#55301e', lamp: '#fff0c0', tile: 'stone', deco: 'canyon' },
    /* 6 스프링 탑 */ { s: '#6c4fa0', l: '#9479cc', d: '#4c3576', o: '#1b122c', top: '#ff86d6', top2: '#c4529c', bg: '#2e2249', bm: '#23193a', lamp: '#ff6fd0', tile: 'stone', deco: 'spring' },
    /* 7 구름 계단 */ { s: '#dcd8d0', l: '#f8f5ef', d: '#aaa59b', o: '#3e3a35', top: '#ffd34e', top2: '#d9a92e', bg: null, bm: null, lamp: '#fff6c8', tile: 'stone', deco: 'cloud' },
    /* 8 성층권 */ { s: '#8fb0d8', l: '#c4dcf4', d: '#5f7fa8', o: '#1a2640', top: '#ffffff', top2: '#cfe4ff', bg: null, bm: null, lamp: '#9fffe0', tile: 'stone', deco: 'strato' },
    /* 9 궤도 정거장 */ { s: '#8a94a4', l: '#c3cbd6', d: '#5a6272', o: '#161a22', top: '#ff9f40', top2: '#b86a20', bg: '#2a303c', bm: '#1e232d', lamp: '#bfe4ff', tile: 'metal', deco: 'station' },
    /* 10 달 표면 */ { s: '#9a9a96', l: '#c8c8c2', d: '#6a6a66', o: '#232322', top: '#d8d8d2', top2: '#a8a8a2', bg: null, bm: null, lamp: '#ffffff', tile: 'moon', deco: 'moon' },
    /* 11 우주의 끝 */ { s: '#5a3c8c', l: '#8a6ccf', d: '#3a2460', o: '#120a22', top: '#ffd34e', top2: '#c79a2a', bg: null, bm: null, lamp: '#ffd34e', tile: 'crystal', deco: 'space' },
    /* 12 지옥 */ { s: '#6a2a22', l: '#94402e', d: '#401812', o: '#140605', top: '#ff6a2a', top2: '#b8341a', bg: '#2a0e0c', bm: '#1c0807', lamp: '#ff5a1a', tile: 'stone', deco: 'hell' },
    /* 13 별의 바다 */ { s: '#3e4a7a', l: '#6a7ac0', d: '#28305a', o: '#0c0e20', top: '#9fd8ff', top2: '#5a8ad0', bg: null, bm: null, lamp: '#bfe4ff', tile: 'crystal', deco: 'stars' },
    /* 14 성운 */ { s: '#6a3c8a', l: '#9a6ccf', d: '#45245e', o: '#160a22', top: '#ff9ae0', top2: '#c45aa8', bg: null, bm: null, lamp: '#ff9ae0', tile: 'crystal', deco: 'nebula' },
    /* 15 쌍성계 */ { s: '#7a6a5a', l: '#a8957e', d: '#544638', o: '#1e1810', top: '#ffcf6a', top2: '#d0922e', bg: null, bm: null, lamp: '#ffd88a', tile: 'moon', deco: 'binary' },
    /* 16 소행성대 */ { s: '#6e6660', l: '#9a928a', d: '#4a4440', o: '#1a1816', top: '#c8c0b4', top2: '#8a827a', bg: null, bm: null, lamp: '#e8e0d0', tile: 'moon', deco: 'asteroid' },
    /* 17 혜성의 길 */ { s: '#4a6a8a', l: '#7aa0c4', d: '#304a64', o: '#0e1620', top: '#d4f4ff', top2: '#8ac8e8', bg: null, bm: null, lamp: '#d4f4ff', tile: 'crystal', deco: 'comet' },
    /* 18 행성 대기권 */ { s: '#8a6a8a', l: '#b494b4', d: '#604460', o: '#22142a', top: '#ffd0a0', top2: '#d09070', bg: null, bm: null, lamp: '#ffc890', tile: 'stone', deco: 'atmos' },
    /* 19 지각 */ { s: '#7a5a44', l: '#a07a5c', d: '#523a2a', o: '#1e140c', top: '#c89a6a', top2: '#8a6a4a', bg: '#3a2a20', bm: '#2a1e16', lamp: '#ffb060', tile: 'stone', deco: 'crust' },
    /* 20 맨틀 */ { s: '#8a3a24', l: '#c0583a', d: '#5a2216', o: '#200a06', top: '#ffa040', top2: '#d0602a', bg: '#4a1810', bm: '#341008', lamp: '#ff7a2a', tile: 'stone', deco: 'mantle' },
    /* 21 외핵 */ { s: '#9a7a3a', l: '#d0aa5a', d: '#6a5224', o: '#241a08', top: '#fff0a0', top2: '#e8c050', bg: '#5a3e14', bm: '#42300e', lamp: '#ffe07a', tile: 'metal', deco: 'outercore' },
    /* 22 내핵 */ { s: '#7ab0d0', l: '#c0e8ff', d: '#4a7a9a', o: '#10202c', top: '#ffffff', top2: '#c0f0ff', bg: '#2a4a66', bm: '#1e3850', lamp: '#e0f8ff', tile: 'crystal', deco: 'core' },
    /* 23 반대편 지각 */ { s: '#6a5a7a', l: '#9484a8', d: '#463a54', o: '#18121e', top: '#a8e0d0', top2: '#6ab0a0', bg: '#2e2638', bm: '#221c2a', lamp: '#a8ffe0', tile: 'stone', deco: 'crust2' },
    /* 24 새로운 하늘 */ { s: '#3a8a7a', l: '#6ac0a8', d: '#246052', o: '#0a201c', top: '#ffe080', top2: '#c0e070', bg: null, bm: null, lamp: '#fff0b0', tile: 'stone', deco: 'alien' },
  ];
  const SPACEY = new Set(['strato', 'space', 'stars', 'nebula', 'binary', 'asteroid', 'comet', 'atmos', 'alien']);
  const ROCKY = new Set(['crust', 'mantle', 'outercore', 'core', 'crust2']);
  // 구역별 하늘 (위, 아래) — 뚫린 곳·창문·탑 바깥에서 보임
  const SKY = [
    ['#1a120e', '#140d0a'], ['#1a0f0c', '#140b08'], ['#121626', '#0e121e'], ['#141a18', '#121614'],
    ['#2a3a72', '#f09a74'], ['#e8956a', '#ffe0a6'], ['#3a2a78', '#c06aa0'], ['#5a9ae8', '#bfe0ff'],
    ['#0e1a48', '#2a5aa8'], ['#03040c', '#0a1430'], ['#020208', '#04050e'], ['#05020c', '#0c0618'],
    ['#04030e', '#06081a'], ['#140624', '#0a0418'], ['#1e0e0a', '#0c0614'], ['#06060c', '#0a0a14'],
    ['#040a1a', '#060a18'], ['#3a1e3a', '#0a0a20'], ['#1a0c08', '#2a1408'], ['#2a0c06', '#1a0806'],
    ['#2a1e06', '#2a1206'], ['#0c1a2a', '#201806'], ['#3a4a70', '#0e1a2a'], ['#3aa0c8', '#f0a0b8'],
  ];
  const zoneAtY = y => S.zoneAt(world, Math.floor(y / T));
  const themeAtRow = r => S.zoneAt(world, r).theme;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgbInt = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
  const hexInt = h => { const [r, g, b] = hex(h); return rgbInt(r, g, b); };
  function hash(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function mixInt(c, rgb, a) {
    const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
    return rgbInt(Math.round(r + (rgb[0] - r) * a), Math.round(g + (rgb[1] - g) * a), Math.round(b + (rgb[2] - b) * a));
  }
  const mix3 = (A, B, a) => [0, 1, 2].map(i => Math.round(A[i] + (B[i] - A[i]) * a));
  const rgbStr = (c, a) => a === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const BLACK = [0, 0, 0], WHITE = [255, 255, 255];
  const DIG = { '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111', 'm': '000000111111101', '-': '000000111000000' };

  const tk = (c, r) => S.tileAt(world, c, r);
  const isSol = (c, r) => { const k = tk(c, r); return k === K.STONE || k === K.ICE; };
  const isAirish = (c, r) => { const k = tk(c, r); return k === K.AIR || k === K.WR || k === K.WL || k === K.UP || k === K.NEB; };
  const inInner = (c, r) => { const I = world.inner[Math.max(0, Math.min(world.rows - 1, r))]; return c >= I[0] && c <= I[1]; };

  // ---------- 정적 레이어 ----------
  const stat = document.createElement('canvas');
  stat.width = WW; stat.height = WH;
  const sctx = stat.getContext('2d');
  const lamps = [];
  const thI = TH.map(t => { const o = {}; for (const k in t) o[k] = (typeof t[k] === 'string' && t[k][0] === '#') ? hexInt(t[k]) : t[k]; return o; });

  // 뒷벽 한 픽셀 (부서진 타일 자리를 다시 그릴 때도 씀)
  function wallPix(gx, gy) {
    const r = Math.floor(gy / T), c = Math.floor(gx / T);
    if (!inInner(c, r)) return 0;
    const th = themeAtRow(r), P = thI[th];
    if (!P.bg) return 0;
    if (P.deco === 'canyon') {
      const lx = gx % 64, ay = gy % 96;
      if (lx > 14 && lx < 50 && (ay > 40 || Math.hypot(lx - 32, ay - 40) < 18)) return 0;
    }
    const n = hash(gx, gy);
    if (ROCKY.has(P.deco)) { // 행성 속: 층층이 쌓인 바위 + 빛나는 결
      const band = Math.floor((gy + Math.sin(gx * 0.05) * 6) / 7), cell = hash(Math.floor(gx / 13), band);
      let col = mixInt(P.bg, cell > 0.5 ? WHITE : BLACK, Math.abs(cell - 0.5) * 0.2);
      if ((gy + Math.round(Math.sin(gx * 0.05) * 6)) % 7 === 0) col = P.bm;
      if (P.deco === 'mantle' && hash(Math.floor(gx / 3), Math.floor(gy / 40)) < 0.04) col = mixInt(col, [255, 120, 40], 0.5);
      if (P.deco === 'outercore' && Math.abs(Math.sin(gx * 0.08 + gy * 0.03)) < 0.04) col = mixInt(col, [255, 220, 120], 0.35);
      if (P.deco === 'core' && n < 0.012) col = hexInt('#e0f8ff');
      return col;
    }
    if (P.deco === 'cave' || P.deco === 'hell') { // 울퉁불퉁 바위벽
      const cell = hash(Math.floor(gx / 11), Math.floor(gy / 9) + (Math.floor(gx / 11) % 2) * 3);
      let col = mixInt(P.bg, cell > 0.5 ? WHITE : BLACK, Math.abs(cell - 0.5) * 0.16);
      if ((gx % 11 === 0 && hash(gx, Math.floor(gy / 9)) < 0.7) || gy % 9 === 0 && hash(Math.floor(gx / 11), gy) < 0.6) col = P.bm;
      if (n < 0.05) col = mixInt(col, BLACK, 0.2);
      return col;
    }
    if (P.deco === 'station' || P.deco === 'factory' && false) {
      const px = gx % 32, py = gy % 24;
      let col = (px === 0 || py === 0) ? P.bm : P.bg;
      if (px === 1 || py === 1) col = mixInt(col, WHITE, 0.06);
      if ((px === 3 || px === 28) && (py === 3 || py === 20)) col = mixInt(P.bg, WHITE, 0.2);
      return col;
    }
    const brow = Math.floor(gy / 8), off = (brow % 2) * 8, bid = Math.floor((gx + off) / 16);
    const mortar = gy % 8 === 7 || (gx + off) % 16 === 15;
    const tint = (hash(bid, brow) - 0.5) * 0.12;
    let col = mortar ? P.bm : mixInt(P.bg, tint > 0 ? WHITE : BLACK, Math.abs(tint));
    if (!mortar && n < 0.06) col = mixInt(col, BLACK, 0.15);
    if (!mortar && gy % 8 === 0) col = mixInt(col, WHITE, 0.06);
    return col;
  }

  (function buildStatic() {
    const img = sctx.createImageData(WW, WH);
    const px = new Uint32Array(img.data.buffer);
    const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < WW && y < WH) px[y * WW + x] = c; };
    const get = (x, y) => (x >= 0 && y >= 0 && x < WW && y < WH) ? px[y * WW + x] : 0;
    const shade = (x, y, rgb, a) => { const c = get(x, y); if (c >>> 24) set(x, y, mixInt(c, rgb, a)); };
    // 1) 뒷벽
    for (let gy = 0; gy < WH; gy++) for (let gx = 0; gx < WW; gx++) { const c = wallPix(gx, gy); if (c) px[gy * WW + gx] = c; }
    // 기둥 그림자 (안쪽 벽 가장자리)
    for (let r = 0; r < world.rows; r++) {
      const [l, rr] = world.inner[r];
      for (let y = r * T; y < r * T + T; y++) for (let k = 0; k < 6; k++) { shade(l * T + k, y, BLACK, 0.3 - k * 0.05); shade((rr + 1) * T - 1 - k, y, BLACK, 0.3 - k * 0.05); }
    }
    // 2) 창문 (아치/둥근 창): 숲·스프링·정거장
    const freeRect = (c0, r0, w, h) => { for (let r = r0 - 1; r <= r0 + h; r++) for (let c = c0 - 1; c <= c0 + w; c++) if (!isAirish(c, r) || !inInner(c - 1, r) || !inInner(c + 1, r)) return false; return true; };
    world.zones.forEach((Z, zi) => {
      const P = thI[Z.theme]; if (!P.bg || !['forest', 'spring', 'station', 'spike', 'factory'].includes(P.deco)) return;
      const [l, rr] = world.inner[Math.floor((Z.y0 + Z.y1) / 2 / T)];
      let made = 0;
      for (let tries = 0; tries < 80 && made < 4; tries++) {
        const c0 = l + 1 + Math.floor(hash(zi * 97 + tries, 11) * (rr - l - 3)), r0 = Math.floor(Z.y0 / T) + 1 + Math.floor(hash(zi * 97 + tries, 12) * ((Z.y1 - Z.y0) / T - 7));
        if (!freeRect(c0, r0, 2, 4)) continue;
        made++;
        const x0 = c0 * T + 4, y0 = r0 * T + 4, w = 24, h = 56;
        if (P.deco === 'station') { // 둥근 창
          for (let y = -3; y < 27; y++) for (let x = -3; x < 27; x++) {
            const d = Math.hypot(x - 11.5, y - 11.5);
            if (d < 11) set(x0 + x, y0 + y, 0); else if (d < 14) set(x0 + x, y0 + y, d < 12 ? P.o : (d < 13 ? P.l : P.d));
          }
          continue;
        }
        if (P.deco === 'spike' || P.deco === 'factory') { // 땅속 창: 흙이 보이는 구멍 대신 쇠창살 환기구
          for (let y = 0; y < 20; y++) for (let x = 0; x < w; x++) set(x0 + x, y0 + y, (x % 4 === 0 || y === 0 || y === 19 || x === w - 1) ? P.o : mixInt(P.bm, BLACK, 0.4));
          continue;
        }
        for (let y = -3; y < h + 4; y++) for (let x = -3; x < w + 3; x++) {
          const ax = x - w / 2 + 0.5, inArch = y >= w / 2 || Math.hypot(ax, y - w / 2) <= w / 2;
          const inFrame = y >= w / 2 ? (x >= -3 && x < w + 3) : Math.hypot(ax, y - w / 2) <= w / 2 + 3;
          if (inArch && x >= 0 && x < w && y < h) {
            if (x === Math.floor(w / 2) || x === Math.floor(w / 2) - 1 || y === 30) set(x0 + x, y0 + y, P.o);
            else set(x0 + x, y0 + y, 0);
          } else if (inFrame && y < h + 4) set(x0 + x, y0 + y, y >= h ? (y === h ? P.l : P.d) : ((x + y) % 5 === 0 ? P.d : P.s));
        }
      }
    });
    // 3) 장식
    const zonesAll = [...world.zones, world.hell];
    zonesAll.forEach((Z, zi) => {
      const th = Z.theme, P = thI[th], deco = P.deco;
      const r0 = Math.floor(Z.y0 / T), r1 = Math.floor(Z.y1 / T);
      let lampN = 0;
      for (let tries = 0; tries < 120 && lampN < 5; tries++) {
        const r = r0 + 1 + Math.floor(hash(zi * 31 + tries, 6) * (r1 - r0 - 2));
        const [l, rr] = world.inner[r];
        const c = l + Math.floor(hash(zi * 31 + tries, 5) * (rr - l + 1));
        if (!isAirish(c, r) || !isAirish(c, r - 1) || !isAirish(c, r + 1)) continue;
        if (lamps.some(q => Math.abs(q.x - c * T) < 56 && Math.abs(q.y - r * T) < 56)) continue;
        if (!P.bg && !SPACEY.has(deco)) continue;
        const x = c * T + 8, y = r * T + 8;
        const kind = deco === 'ice' || deco === 'core' ? 'crystal' : SPACEY.has(deco) && deco !== 'strato' && deco !== 'space' ? 'star' : deco === 'outercore' ? 'bulb' : deco === 'cave' ? 'shroom' : deco === 'factory' || deco === 'station' ? 'bulb' : deco === 'spring' ? 'neon' : deco === 'strato' || deco === 'space' ? 'star' : 'torch';
        lamps.push({ x, y: y - 4, col: TH[th].lamp, kind, ph: hash(c, r) * 10 });
        lampN++;
        if (kind === 'crystal') {
          for (let y2 = 0; y2 < 9; y2++) for (let x2 = -3; x2 <= 3; x2++) if (Math.abs(x2) <= (y2 < 3 ? y2 : 3 - (y2 - 3) * 0.4)) set(x + x2, y - 6 + y2, x2 < 0 ? hexInt('#e6fbff') : hexInt('#8ad8f0'));
        } else if (kind === 'shroom') { // 벽에 붙은 빛나는 버섯 무리
          for (const [dx, dy, s] of [[0, 0, 3], [4, 2, 2], [-4, 3, 2]]) {
            for (let k = 0; k < 3; k++) set(x + dx, y + dy - 4 + k, hexInt('#d8e8d0'));
            for (let k = -s; k <= s; k++) { set(x + dx + k, y + dy - 5, hexInt('#5cf2c8')); if (Math.abs(k) < s) set(x + dx + k, y + dy - 6, hexInt('#b8fff0')); }
          }
        } else if (kind === 'bulb') {
          for (let y2 = -2; y2 < 2; y2++) set(x, y + y2 - 6, P.o);
          for (let x2 = -2; x2 <= 2; x2++) set(x + x2, y - 4, P.o);
          set(x - 1, y - 3, hexInt('#fff4c0')); set(x, y - 3, hexInt('#fff4c0')); set(x + 1, y - 3, hexInt('#ffe08a')); set(x, y - 2, hexInt('#ffe08a'));
        } else if (kind === 'neon') {
          for (let x2 = -8; x2 <= 8; x2++) { set(x + x2, y - 4, hexInt('#ffb8ea')); set(x + x2, y - 3, hexInt('#ff6fd0')); }
        } else if (kind === 'torch') {
          set(x, y - 2, P.o); set(x, y - 1, P.o); set(x, y, P.o); set(x - 1, y - 3, hexInt('#6a4a2a')); set(x, y - 3, hexInt('#8a6a3a')); set(x + 1, y - 3, hexInt('#6a4a2a'));
          set(x - 1, y + 1, P.o); set(x + 1, y + 1, P.o);
        }
      }
      const [l, rr] = world.inner[Math.floor((r0 + r1) / 2)];
      const xl = l * T, xr = (rr + 1) * T;
      if (deco === 'factory' || deco === 'station') {
        for (let r = r0 + 2; r < r1 - 1; r += 7) {
          const py = r * T + Math.floor(hash(r, 3) * 8);
          for (let gx = xl; gx < xr; gx++) for (let k = 0; k < 6; k++) {
            if (!(get(gx, py + k) >>> 24)) continue;
            const joint = gx % 40 < 3;
            const c = k === 0 || k === 5 ? P.o : k === 1 ? (joint ? P.l : hexInt('#7a8a7a')) : k === 4 ? hexInt('#3a463c') : (joint ? P.s : hexInt('#5a6a5c'));
            set(gx, py + k, deco === 'station' ? mixInt(c, [120, 140, 170], 0.4) : c);
          }
        }
        if (deco === 'factory') for (let i = 0; i < 4; i++) {
          const cx = xl + 24 + Math.floor(hash(zi, i + 40) * (xr - xl - 48)), cy = Z.y0 + 40 + Math.floor(hash(zi, i + 50) * (Z.y1 - Z.y0 - 80)), R = 9 + Math.floor(hash(zi, i) * 6);
          for (let y = -R - 2; y <= R + 2; y++) for (let x = -R - 2; x <= R + 2; x++) {
            const d = Math.hypot(x, y), a = Math.atan2(y, x), tooth = Math.cos(a * 8) > 0.3 ? 2 : 0;
            if (d <= R + tooth && d > R * 0.35) shade(cx + x, cy + y, d > R - 1 + tooth ? BLACK : WHITE, d > R - 1 + tooth ? 0.35 : 0.08);
          }
        }
      }
      if (['spike', 'cave', 'hell', 'forest'].includes(deco)) for (let i = 0; i < 14; i++) {
        let x = xl + Math.floor(hash(zi * 7 + i, 21) * (xr - xl)), y = Z.y0 + Math.floor(hash(zi * 7 + i, 22) * (Z.y1 - Z.y0));
        for (let j = 0; j < 14; j++) { shade(x, y, BLACK, 0.3); x += hash(x, y) < 0.5 ? 1 : 0; y += 1; x += hash(y, x) < 0.2 ? -1 : 0; }
      }
      if (deco === 'forest' || deco === 'cave') for (let i = 0; i < 70; i++) {
        const x = xl + Math.floor(hash(i, zi + 77) * (xr - xl)), y = Z.y0 + Math.floor(hash(i, zi + 78) * (Z.y1 - Z.y0));
        for (let j = 0; j < 5; j++) shade(x + Math.floor(hash(i, j) * 5), y + Math.floor(hash(j, i) * 3), deco === 'cave' ? [60, 120, 100] : [70, 140, 60], 0.3);
      }
      if (deco === 'mantle' || deco === 'outercore') for (let i = 0; i < 50; i++) { // 녹은 줄기
        const x = xl + Math.floor(hash(i, 310 + zi) * (xr - xl)), y = Z.y0 + Math.floor(hash(i, 311 + zi) * (Z.y1 - Z.y0)), len = 5 + Math.floor(hash(i, 312) * 14);
        for (let j = 0; j < len; j++) shade(x, y + j, deco === 'mantle' ? [255, 110, 40] : [255, 230, 140], 0.45 - j * 0.025);
      }
      if (deco === 'hell') for (let i = 0; i < 40; i++) { // 용암 줄기
        const x = xl + Math.floor(hash(i, 300) * (xr - xl)), y = Z.y0 + Math.floor(hash(i, 301) * (Z.y1 - Z.y0)), len = 4 + Math.floor(hash(i, 302) * 10);
        for (let j = 0; j < len; j++) shade(x, y + j, [255, 110, 40], 0.5 - j * 0.03);
      }
    });
    // 구역 경계 들보
    world.zones.forEach((Z, zi) => {
      if (zi === 0) return;
      const P = thI[Z.theme]; if (!P.bg) return;
      const by = Z.y1 - 3;
      for (let gx = 0; gx < WW; gx++) for (let k = 0; k < 5; k++) {
        if (!(get(gx, by + k) >>> 24) || !inInner(Math.floor(gx / T), Math.floor((by + k) / T))) continue;
        set(gx, by + k, k === 0 || k === 4 ? P.o : k === 1 ? P.l : (gx % 24 === 3 ? P.o : P.d));
      }
    });
    // 높이 표시 (10m마다)
    for (let h = 10; FLOOR_TOP - h * T > 40; h += 10) {
      const y = FLOOR_TOP - h * T - 3, r = Math.floor(y / T);
      let x = world.inner[r][0] * T + 4;
      for (const ch of h + 'm') {
        const d = DIG[ch];
        for (let i = 0; i < 15; i++) if (d[i] === '1') shade(x + (i % 3), y + Math.floor(i / 3), WHITE, 0.3);
        x += 4;
      }
    }
    // 4) 발판 그림자
    for (let r = 0; r < world.rows; r++) for (let c = 0; c < world.cols; c++) {
      if (!isSol(c, r) || isSol(c, r + 1) || !inInner(c, r + 1)) continue;
      for (let k = 0; k < 7; k++) for (let x = -1; x < T + 2; x++) shade(c * T + x, (r + 1) * T + k, BLACK, 0.42 - k * 0.055);
    }
    // 5) 타일
    for (let r = 0; r < world.rows; r++) for (let c = 0; c < world.cols; c++) {
      const k = tk(c, r);
      if (k !== K.STONE && k !== K.ICE && k !== K.SLL && k !== K.SLR && (k < K.SP_U || k > K.SP_R)) continue;
      // 탑 바깥 두꺼운 벽은 2칸까지만 그림 (그 너머는 바깥 풍경)
      if (k === K.STONE && !inInner(c, r)) {
        let near = false;
        for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) if (!isSol(c + dx, r + dy) && r + dy >= 0 && r + dy < world.rows) { near = true; break; }
        if (!near) continue;
      }
      drawTileInto(px, c, r, k, set);
    }
    // 5.5) 성운 칸: 보랏빛 안개 (안에선 몸이 가볍다)
    for (let r = 0; r < world.rows; r++) for (let c = 0; c < world.cols; c++) {
      if (tk(c, r) !== K.NEB) continue;
      const core = thI[themeAtRow(r)].deco === 'core';
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const gx = c * T + x, gy = r * T + y, n = hash(Math.floor(gx / 3), Math.floor(gy / 3)), cur = get(gx, gy);
        const tint = core ? [150, 220, 255] : (n < 0.5 ? [190, 90, 230] : [255, 110, 190]);
        if (cur >>> 24) { if ((gx + gy) % 2 === 0) set(gx, gy, mixInt(cur, tint, 0.14 + n * 0.08)); }
        else if (((gx + gy) % 2 === 0 && n < 0.75) || n < 0.12) set(gx, gy, rgbInt(tint[0], tint[1], tint[2], Math.round(34 + n * 40)));
      }
    }
    // 6) 윗면 장식 · 아랫면 매달린 것
    for (let r = 0; r < world.rows; r++) for (let c = 0; c < world.cols; c++) {
      const k = tk(c, r);
      if (k !== K.STONE && k !== K.ICE) continue;
      const th = themeAtRow(r), P = thI[th];
      if (isAirish(c, r - 1) && inInner(c, r - 1)) {
        for (let x = 0; x < T; x++) {
          const gx = c * T + x, n = hash(gx, r * 7);
          if (k === K.STONE && (P.deco === 'forest' || P.deco === 'cave') && n < 0.45) { set(gx, r * T - 1, P.top); if (n < 0.12) set(gx, r * T - 2, P.top); if (n < 0.025) set(gx, r * T - 3, P.deco === 'cave' ? hexInt('#5cf2c8') : [0xff8a6aff, 0xff5ae1ff, 0xffffffff][Math.floor(n * 120) % 3]); }
          if ((P.deco === 'ice' || P.deco === 'strato' || k === K.ICE) && n < 0.5) set(gx, r * T - 1, hexInt('#ffffff'));
          if ((P.deco === 'cloud' || P.deco === 'space') && k === K.STONE && x % 4 === 1) set(gx, r * T - 1, P.top2);
        }
        // 버섯 (지하 동굴)
        if (P.deco === 'cave' && hash(c, r) < 0.25) {
          const x = c * T + 4 + Math.floor(hash(r, c) * 8), y = r * T - 1;
          for (let j = 0; j < 3; j++) set(x, y - j, hexInt('#d8e8d0'));
          for (let j = -2; j <= 2; j++) set(x + j, y - 3, hexInt('#5cf2c8')); for (let j = -1; j <= 1; j++) set(x + j, y - 4, hexInt('#b8fff0'));
        }
      }
      if (isAirish(c, r + 1) && inInner(c, r + 1)) {
        for (let x = 1; x < T - 1; x++) {
          const gx = c * T + x, n = hash(gx, r * 13 + 5), y0 = (r + 1) * T;
          if ((P.deco === 'forest' || P.deco === 'cave') && n < 0.22) { const len = 2 + Math.floor(hash(gx, 99) * 12); for (let j = 0; j < len; j++) set(gx, y0 + j, P.deco === 'cave' ? (j % 3 === 2 ? hexInt('#6a5040') : hexInt('#4a3a2e')) : (j % 4 === 3 ? P.top : P.top2)); }
          if ((P.deco === 'ice' || k === K.ICE) && n < 0.16) { const len = 3 + Math.floor(hash(gx, 98) * 8); for (let j = 0; j < len; j++) { set(gx, y0 + j, j < len - 2 ? hexInt('#e2f5ff') : hexInt('#ffffff')); if (j < len / 2) set(gx + 1, y0 + j, hexInt('#a3d8f2')); } }
          if ((P.deco === 'spike' || P.deco === 'hell') && n < 0.13) { const len = 2 + Math.floor(hash(gx, 97) * 6); for (let j = 0; j < len; j++) { set(gx, y0 + j, P.d); if (j < len - 2) set(gx + 1, y0 + j, P.s); } }
        }
      }
    }
    sctx.putImageData(img, 0, 0);
  })();

  // 타일 하나를 픽셀 버퍼에 그림
  function drawTileInto(px, c, r, k, set) {
    const th = themeAtRow(r), P = thI[th];
    const ICEC = P.deco === 'hell'
      ? { s: hexInt('#2a1838'), l: hexInt('#6a4a8a'), d: hexInt('#1a0e24'), o: hexInt('#080410'), w: hexInt('#b08ad8'), m: hexInt('#24142e') }
      : { s: hexInt('#a3d8f2'), l: hexInt('#e2f5ff'), d: hexInt('#6fa9cf'), o: hexInt('#23405e'), w: hexInt('#ffffff'), m: hexInt('#c4e8fa') };
    const SPK = { o: hexInt('#191b24'), l: hexInt('#e3e7ef'), d: hexInt('#8b93a2'), t: hexInt('#ffffff') };
    const solidish = (cc, rr) => { const q = tk(cc, rr); return q === K.STONE || q === K.ICE || q === K.SLL || q === K.SLR; };
    const aU = !solidish(c, r - 1), aD = !solidish(c, r + 1), aL = !solidish(c - 1, r), aR = !solidish(c + 1, r);
    const outer = !inInner(c, r);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const gx = c * T + x, gy = r * T + y, n = hash(gx, gy);
      let col = 0;
      if (k === K.SLL || k === K.SLR) {
        const inside = k === K.SLL ? (x <= y) : (15 - x <= y);
        if (!inside) continue;
        const edge = k === K.SLL ? (y - x <= 1) : (y - (15 - x) <= 1);
        col = edge ? (y - (k === K.SLL ? x : 15 - x) === 0 ? P.o : P.l) : (n < 0.1 ? P.d : P.s);
      } else if (k === K.STONE) {
        if ((aU && aL && x + y < 2) || (aU && aR && (15 - x) + y < 2) || (aD && aL && x + (15 - y) < 2) || (aD && aR && (15 - x) + (15 - y) < 2)) continue;
        if (P.tile === 'metal') {
          const seam = gx % 16 === 0 || gy % 16 === 0;
          col = seam ? P.d : (n < 0.05 ? P.d : P.s);
          if (gy % 16 === 1) col = mixInt(col, WHITE, 0.15);
          if ((gx % 16 === 3 || gx % 16 === 12) && (gy % 16 === 3 || gy % 16 === 12)) col = P.l;
        } else if (P.tile === 'moon') {
          col = n < 0.12 ? P.d : n > 0.9 ? P.l : P.s;
          const cr = hash(Math.floor(gx / 8), Math.floor(gy / 8));
          if (cr < 0.2) { const dx = gx % 8 - 3.5, dy = gy % 8 - 3.5, d = Math.hypot(dx, dy); if (d < 3) col = mixInt(P.s, BLACK, 0.18); else if (d < 3.8) col = dy < 0 ? P.d : P.l; }
        } else if (P.tile === 'crystal') {
          const dg = (gx * 2 + gy) % 9;
          col = dg < 2 ? P.l : (n < 0.08 ? P.d : P.s);
          if ((gx + gy * 3) % 23 === 0) col = hexInt('#fff6c8');
        } else {
          const brow = Math.floor(gy / 8), off = (brow % 2) * 8, bid = Math.floor((gx + off) / 16);
          const seam = gy % 8 === 0 || (gx + off) % 16 === 0;
          const bt = (hash(bid, brow * 3 + 1) - 0.5) * 0.16;
          col = seam ? P.d : mixInt(n < 0.1 ? P.d : n > 0.93 ? P.l : P.s, bt > 0 ? WHITE : BLACK, Math.abs(bt));
          if (!seam && gy % 8 === 1) col = mixInt(col, WHITE, 0.1);
          if (!seam && gy % 8 === 7) col = mixInt(col, BLACK, 0.12);
        }
        if (outer) col = mixInt(col, BLACK, 0.18);
        if (aU) {
          if (y === 0) col = P.o;
          else if (y <= 2 && (['forest', 'cave', 'ice', 'spring', 'cloud', 'strato', 'space', 'hell'].includes(P.deco) || SPACEY.has(P.deco) || ROCKY.has(P.deco))) col = y === 1 ? P.top : P.top2;
          else if (y === 3 && (P.deco === 'forest' || P.deco === 'ice') && hash(gx, 7) < 0.4) col = P.top2;
          else if (y === 1) col = P.l;
        }
        if (aD) { if (y === 15) col = P.o; else if (y === 14) col = P.d; else if (y === 13) col = mixInt(col, BLACK, 0.1); }
        if (aL) { if (x === 0) col = P.o; else if (x === 1 && !(aU && y < 3)) col = mixInt(col, WHITE, 0.15); }
        if (aR) { if (x === 15) col = P.o; else if (x === 14 && !(aU && y < 3)) col = mixInt(col, BLACK, 0.2); }
      } else if (k === K.ICE) {
        if ((aU && aL && x + y < 2) || (aU && aR && (15 - x) + y < 2)) continue;
        const dg = (gx + gy) % 13;
        col = (dg === 0 || dg === 1) && hash(Math.floor((gx + gy) / 13), r) < 0.6 ? ICEC.l : (n < 0.07 ? ICEC.d : y > 9 ? ICEC.m : ICEC.s);
        if (y > 11) col = mixInt(col, [80, 140, 190], (y - 11) * 0.08);
        if (aU) { if (y === 0) col = ICEC.o; else if (y <= 2) col = ICEC.w; }
        if (aD) { if (y === 15) col = ICEC.o; else if (y === 14) col = ICEC.d; }
        if (aL && x === 0) col = ICEC.o; else if (aL && x === 1) col = ICEC.l;
        if (aR && x === 15) col = ICEC.o;
      } else {
        const sp = spikePix(k, x, y);
        if (sp) col = sp === 1 ? SPK.o : sp === 2 ? SPK.l : sp === 3 ? SPK.d : SPK.t;
      }
      if (col) set(gx, gy, col);
    }
  }
  function spikeIn(k, x, y) {
    let h, u;
    if (k === K.SP_U) { h = 15 - y; u = x; } else if (k === K.SP_D) { h = y; u = x; }
    else if (k === K.SP_L) { h = 15 - x; u = y; } else { h = x; u = y; }
    if (h < 0 || h > 7 || u < 0 || u > 15) return null;
    const uu = u % 8;
    return Math.abs(uu - 3.5) <= (7.6 - h) / 2 ? { h, uu } : null;
  }
  function spikePix(k, x, y) {
    const s = spikeIn(k, x, y);
    if (!s) return 0;
    if (!spikeIn(k, x + 1, y) || !spikeIn(k, x - 1, y) || !spikeIn(k, x, y + 1) || !spikeIn(k, x, y - 1)) { if (s.h > 0) return 1; }
    if (s.h >= 6) return 4;
    return s.uu < 3.5 ? 2 : 3;
  }

  // ---------- 블록 부수기 / 되돌리기 ----------
  const broken = new Map(); // idx -> {c,r,k,img}
  function tileColors(img) { const d = img.data, out = []; for (let i = 0; i < 12; i++) { const p = (Math.floor(Math.random() * 256)) * 4; if (d[p + 3]) out.push(`rgb(${d[p]},${d[p + 1]},${d[p + 2]})`); } return out.length ? out : ['#888']; }
  function breakTile(c, r, quiet) {
    const idx = r * world.cols + c;
    const k = world.grid[idx];
    if (broken.has(idx) || k === K.AIR || k === K.SLL || k === K.SLR || k === K.WR || k === K.WL || k === K.UP || k === K.NEB || k === K.GOAL) return false;
    if (!inInner(c, r)) return false;
    const img = sctx.getImageData(c * T, r * T, T, T);
    broken.set(idx, { c, r, k, img });
    world.grid[idx] = K.AIR;
    const bgImg = sctx.createImageData(T, T), bp = new Uint32Array(bgImg.data.buffer);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) bp[y * T + x] = wallPix(c * T + x, r * T + y);
    sctx.putImageData(bgImg, c * T, r * T);
    if (!quiet) {
      const cols = tileColors(img);
      for (let i = 0; i < 7; i++) part(c * T + 2 + Math.random() * 12, r * T + 2 + Math.random() * 12, (Math.random() - 0.5) * 120, -40 - Math.random() * 160, 0.6 + Math.random() * 0.5, cols[i % cols.length], 650, 2);
      if (Math.random() < 0.4) parts.push({ x: c * T + 6, y: r * T + 6, vx: (Math.random() - 0.5) * 60, vy: -120 - Math.random() * 80, life: 1.4, max: 1.4, col: cols[0], g: 600, sz: 4, item: true, spin: Math.random() * 6 });
    }
    return true;
  }
  function restoreTile(c, r) {
    const idx = r * world.cols + c, b2 = broken.get(idx); if (!b2) return;
    world.grid[idx] = b2.k; sctx.putImageData(b2.img, c * T, r * T); broken.delete(idx);
    for (let i = 0; i < 4; i++) part(c * T + Math.random() * T, r * T + Math.random() * T, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 0.4, '#ff9a5a', 0, 1);
  }
  function restoreAll(force) {
    let left = 0;
    for (const [idx, b2] of broken) {
      const bx = b2.c * T, by = b2.r * T;
      if (!force && P.x < bx + T && P.x + PS > bx && P.y < by + T && P.y + PS > by) { left++; continue; }
      world.grid[idx] = b2.k;
      sctx.putImageData(b2.img, bx, by);
      broken.delete(idx);
      if (!force) for (let i = 0; i < 3; i++) part(bx + Math.random() * T, by + Math.random() * T, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 0.4, '#ffffff', 0, 1);
    }
    return left;
  }

  // 빛 스프라이트
  const glowCache = {};
  function glowSprite(col, R) {
    const key = col + R; if (glowCache[key]) return glowCache[key];
    const c = document.createElement('canvas'); c.width = c.height = R * 2;
    const g = c.getContext('2d'), [r, gg, bb] = hex(col);
    const gr = g.createRadialGradient(R, R, 0, R, R, R);
    gr.addColorStop(0, `rgba(${r},${gg},${bb},0.55)`); gr.addColorStop(0.35, `rgba(${r},${gg},${bb},0.18)`); gr.addColorStop(1, `rgba(${r},${gg},${bb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, R * 2, R * 2);
    const id = g.getImageData(0, 0, R * 2, R * 2), d = id.data;
    for (let i = 3; i < d.length; i += 4) d[i] = Math.round(d[i] / 18) * 18;
    g.putImageData(id, 0, 0);
    return (glowCache[key] = c);
  }

  // ---------- 캔버스 ----------
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  const buf = document.createElement('canvas'), b = buf.getContext('2d');
  let dpr = 1, scale = 3, lw = 320, lh = 360, offX = 0, offY = 0, ox = 0, vign = null;
  function resize() {
    dpr = window.devicePixelRatio || 1;
    const dw = Math.round(innerWidth * dpr), dh = Math.round(innerHeight * dpr);
    cv.width = dw; cv.height = dh;
    scale = Math.max(1, Math.floor(Math.min(dw / 330, dh / 280)));
    lw = Math.ceil(dw / scale); lh = Math.ceil(dh / scale);
    buf.width = lw; buf.height = lh;
    offX = Math.floor((dw - lw * scale) / 2); offY = Math.floor((dh - lh * scale) / 2);
    ctx.imageSmoothingEnabled = false; b.imageSmoothingEnabled = false;
    vign = b.createRadialGradient(lw / 2, lh / 2, Math.min(lw, lh) * 0.35, lw / 2, lh / 2, Math.max(lw, lh) * 0.75);
    vign.addColorStop(0, 'rgba(0,0,0,0)'); vign.addColorStop(1, 'rgba(0,0,0,0.45)');
  }
  addEventListener('resize', resize); resize();

  // ---------- 상태 ----------
  let P = S.newPlayer(world), t = 0, acc = 0, paused = true, started = false;
  let mode = 'main', pz = 0, pStart = null, pRespawn = -1;
  let stats = freshStats();
  function freshStats() { return { jumps: 0, falls: 0, time: 0, best: 0, maxFall: 0, zoneSeen: 0, won: false, hells: 0 }; }
  let camY = WH - lh, camX = 0, shake = 0;
  const fx = { q: 0, qv: 0, qx: 0, qxv: 0, blink: 2, flash: 0, hold: 0, rattle: 0 };
  const parts = [], trail = [], rings = [];
  const padAnim = new Map();
  let aim = null;
  let winTimer = -1, lastLevelK = 0, trailT = 0;
  // 지옥
  let hellOpen = false, lift = null, chain = { last: 0, on: false }, inHellShown = false;
  const heightM = () => Math.round((world.start.y - P.y) / T);
  const TOTAL_M = Math.round((world.start.y - (world.goal ? world.goal.y : 0)) / T);

  // ---------- 저장 ----------
  const TEST = window.AGAIN_TEST, KP = TEST ? 'again.test.' : 'again.';
  const SAVE = KP + 'v4', UNLOCK = KP + 'unlock4', PBEST = KP + 'pbest3';
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
  function save() {
    if (mode !== 'main' || !started) return;
    ls.set(SAVE, JSON.stringify({ x: P.x, y: P.y, t, stats, hell: hellOpen ? [...broken.keys()] : null }));
  }
  function loadSave() { try { const s = JSON.parse(ls.get(SAVE)); return s && typeof s.x === 'number' ? s : null; } catch (e) { return null; } }
  // 스테이지 해금은 본 게임에서 도착한 구역만 (연습 클리어는 해금 X). 예전 키엔 연습 해금이 섞여 있어 본 게임 저장에서 다시 계산
  if (ls.get(UNLOCK) === null) { const s0 = loadSave(); ls.set(UNLOCK, String(s0 && s0.stats && s0.stats.zoneSeen < 99 ? s0.stats.zoneSeen || 0 : 0)); }
  const getUnlock = () => +(ls.get(UNLOCK) || 0);
  const setUnlock = z => { if (z > getUnlock()) ls.set(UNLOCK, String(Math.min(NZ - 1, z))); };
  const getPBest = () => { try { return JSON.parse(ls.get(PBEST)) || {}; } catch (e) { return {}; } };

  // ---------- 사운드 ----------
  let AC = null, master = null, muted = ls.get('again.mute') === '1';
  function ac() {
    if (!AC) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
      AC = new A(); master = AC.createGain(); master.gain.value = 0.45; master.connect(AC.destination);
    }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(type, f0, f1, dur, vol, delay = 0) {
    if (muted) return; const a = ac(); if (!a) return;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  let noiseBuf = null;
  function noise(dur, vol, freq, typ = 'lowpass', delay = 0) {
    if (muted) return; const a = ac(); if (!a) return;
    if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * 0.6, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t0 = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; f.type = typ; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + dur + 0.02);
  }
  const sfx = {
    stretch: k => tone('triangle', 160 + k * 260, 150 + k * 250, 0.05, 0.05),
    rattle: () => { tone('square', 90 + Math.random() * 30, 70, 0.04, 0.025); },
    launch: k => { tone('square', 170, 380 + k * 420, 0.14, 0.07); noise(0.08, 0.06 + k * 0.05, 2200, 'highpass'); },
    land: (v, ice) => { const k = Math.min(1, v / 800); noise(0.09 + k * 0.08, 0.1 + k * 0.25, ice ? 2600 : 500); if (ice) tone('sine', 1500, 1200, 0.08, 0.04); tone('sine', 140, 70, 0.08 + k * 0.06, 0.06 + k * 0.08); },
    wall: v => { noise(0.05, 0.05 + Math.min(0.15, v / 3000), 1100); tone('square', 260, 180, 0.04, 0.03); },
    slope: () => noise(0.12, 0.05, 1600),
    bonk: () => { tone('square', 220, 120, 0.07, 0.05); noise(0.05, 0.08, 900); },
    spike: () => { tone('sawtooth', 620, 140, 0.22, 0.09); noise(0.14, 0.12, 3000, 'highpass'); },
    star: () => { tone('square', 880, 1760, 0.09, 0.06); tone('sine', 1320, 660, 0.22, 0.08); },
    pad: () => { tone('sine', 220, 980, 0.28, 0.14); tone('square', 110, 440, 0.12, 0.04); },
    fall: m => { tone('triangle', 520, 110, 0.5 + Math.min(1, m / 60) * 0.6, 0.07); if (m >= 30) tone('sawtooth', 200, 60, 0.9, 0.04, 0.1); },
    fizz: () => tone('square', 120, 90, 0.06, 0.03),
    crunch: n => { for (let i = 0; i < Math.min(5, n); i++) { noise(0.12, 0.16, 700 + Math.random() * 900, 'lowpass', i * 0.03); tone('square', 120 + Math.random() * 80, 50, 0.08, 0.04, i * 0.03); } },
    rumble: () => { noise(0.9, 0.25, 160); tone('sawtooth', 70, 40, 0.9, 0.08); },
    place: () => { noise(0.08, 0.12, 400); tone('square', 180, 140, 0.06, 0.04); },
    hellDoor: () => { [196, 233, 277, 330].forEach((f, i) => tone('triangle', f, f, 0.18, 0.05, i * 0.1)); },
    win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('square', f, f, i === 5 ? 0.5 : 0.13, 0.06, i * 0.12)); },
    clear: () => { [523, 784, 1047].forEach((f, i) => tone('square', f, f, 0.15, 0.06, i * 0.1)); },
    zone: () => { tone('triangle', 392, 392, 0.12, 0.05); tone('triangle', 587, 587, 0.25, 0.05, 0.12); },
  };

  // ---------- UI ----------
  const $ = id => document.getElementById(id);
  const hud = { H: $('hH'), B: $('hB') };
  const fmtT = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0'); };
  (function buildProg() {
    const bar = $('progBar');
    world.zones.forEach(z => {
      const seg = document.createElement('div'); seg.className = 'seg';
      const lo = Math.max(0, (world.start.y - z.y1) / T) / TOTAL_M, hi = Math.min(1, (world.start.y - z.y0) / T / TOTAL_M);
      seg.style.bottom = (lo * 100) + '%'; seg.style.height = ((hi - lo) * 100) + '%';
      seg.style.background = TH[z.theme].s; seg.title = z.name;
      bar.appendChild(seg);
    });
  })();
  let hudCache = '';
  function updHud() {
    const h = heightM(), key = mode + pz + '|' + h + '|' + stats.best;
    if (key === hudCache) return; hudCache = key;
    hud.H.textContent = h + 'm'; hud.B.textContent = mode === 'practice' ? world.zones[pz].name : stats.best + 'm';
    $('hBl').textContent = mode === 'practice' ? '연습' : '최고';
    $('progCur').style.bottom = Math.max(0, Math.min(100, h / TOTAL_M * 100)) + '%';
    $('progBest').style.bottom = Math.min(100, stats.best / TOTAL_M * 100) + '%';
    $('progCur').classList.toggle('hell', h < 0);
  }
  let bannerT = 0, toastT = 0;
  function banner(Z, label) { $('bnN').textContent = Z.name; $('bnI').textContent = label || (Z.hell ? '' : String(Z.i + 1).padStart(2, '0')); $('bnS').textContent = Z.sub; $('banner').classList.toggle('hell', !!Z.hell); $('banner').classList.add('on'); bannerT = 2.6; }
  function toast(msg, big, col, sub) { const e = $('toast'); e.textContent = msg; if (sub) { const s = document.createElement('small'); s.textContent = sub; e.appendChild(s); } e.classList.toggle('big', !!big); e.style.color = col || ''; e.classList.add('on'); toastT = big ? 2.2 : 1.4; }
  const setMuteBtn = () => { $('bMute').classList.toggle('off', muted); };
  setMuteBtn();
  $('bMute').onclick = e => { e.stopPropagation(); muted = !muted; ls.set('again.mute', muted ? '1' : '0'); setMuteBtn(); if (!muted) sfx.zone(); };
  $('bMenu').onclick = e => { e.stopPropagation(); if (!started && mode === 'main') return; openPause(); };
  const showScreen = id => { ['scMenu', 'scEnd', 'scPrac', 'scPause', 'scClear'].forEach(s => $(s).classList.toggle('on', s === id)); };
  function openMenu() { paused = true; aim = null; refreshMenu(); showScreen('scMenu'); }
  function refreshMenu() {
    const s = loadSave();
    const canCont = mode === 'main' ? (started || s) : !!s;
    $('bCont').style.display = canCont ? 'block' : 'none';
    $('bCont').textContent = (mode === 'main' && started) ? '계속하기' : '이어하기';
    const st = mode === 'main' && started ? stats : s && s.stats;
    $('menuRec').textContent = st ? `최고 ${st.best}m / ${TOTAL_M}m` : `정상까지 ${TOTAL_M}m`;
  }
  refreshMenu();
  $('bCont').onclick = () => {
    ac();
    if (mode !== 'main' || !started) { mode = 'main'; const s = loadSave(); if (s) applySave(s); started = true; }
    showScreen(null); paused = false; acc = 0;
  };
  $('bNew').onclick = () => {
    ac();
    if ((mode === 'main' && started && stats.jumps > 0) || loadSave()) { if (!confirm('처음부터 다시 시작할까요? 지금 기록은 사라져요.')) return; }
    newGame(); showScreen(null);
  };
  $('bPrac').onclick = () => { ac(); openPracList(); };
  $('bPracBack').onclick = () => openMenu();
  $('bAgain').onclick = () => { ac(); newGame(); showScreen(null); };
  function resetWorldState() {
    restoreAll(true); pendingHole = null; predDirty = false; wallFix = []; hellOpen = false; lift = null; chain = { last: 0, on: false }; inHellShown = false;
    parts.length = 0; trail.length = 0; rings.length = 0; winTimer = -1; pRespawn = -1;
  }
  function newGame() {
    mode = 'main'; resetWorldState();
    P = S.newPlayer(world); t = 0; stats = freshStats(); ls.del(SAVE);
    camY = maxCam(); paused = false; started = true; acc = 0; banner(world.zones[0]); hudCache = '';
    $('hint').classList.add('on');
  }
  function applySave(s) {
    resetWorldState();
    P = S.newPlayer(world); P.x = s.x; P.y = s.y; P.grounded = true; P.ground = null; P.vx = P.vy = 0;
    t = s.t || 0; stats = Object.assign(freshStats(), s.stats || {});
    if (s.hell && s.hell.length) { for (const idx of s.hell) breakTile(idx % world.cols, Math.floor(idx / world.cols), true); hellOpen = true; }
    camY = clampCam(P.y - lh * 0.55); hudCache = '';
    banner(zoneAtY(P.y + PS / 2));
    if (stats.jumps === 0) $('hint').classList.add('on');
  }
  const zoneIdx = y => world.zoneOfRow[Math.max(0, Math.min(world.rows - 1, Math.floor((y + PS / 2) / T)))];
  const maxCam = () => (hellOpen || P.y > world.floorBottom) ? WH - lh : Math.min(WH - lh, world.floorBottom + 6 - lh);
  const clampCam = y => Math.max(0, Math.min(maxCam(), y));

  // ---------- 연습 모드 ----------
  function practiceStart(z) {
    if (z === 0) return { x: world.start.x, y: world.start.y };
    const Z = world.zones[z - 1];
    for (let r = Math.floor(Z.y0 / T); r < Math.floor(Z.y1 / T); r++) {
      const [l, rr] = world.inner[r];
      for (let c = l; c <= rr; c++) if (isSol(c, r) && isAirish(c, r - 1) && inInner(c, r - 1)) return { x: c * T + 2, y: r * T - PS };
    }
    return { x: world.start.x, y: world.start.y };
  }
  function openPracList() {
    paused = true; aim = null;
    const un = getUnlock(), pb = getPBest(), list = $('pracList');
    list.innerHTML = '';
    world.zones.forEach((Z, i) => {
      const btn = document.createElement('button');
      const locked = i > un;
      btn.className = 'stage' + (locked ? ' locked' : '');
      btn.style.setProperty('--c', TH[Z.theme].s);
      btn.innerHTML = `<span class="no">${i + 1}</span><span class="nm">${locked ? '······' : Z.name}</span><span class="pb">${locked ? '' : (pb[i] ? fmtT(pb[i]) : '')}</span>`;
      btn.onclick = () => { if (locked) { sfx.fizz(); btn.classList.add('shk'); setTimeout(() => btn.classList.remove('shk'), 300); return; } startPractice(i); };
      list.appendChild(btn);
    });
    $('pracInfo').textContent = `${un + 1} / ${NZ} 열림. 본 게임에서 올라간 곳까지만 열린다.`;
    showScreen('scPrac');
  }
  function startPractice(z) {
    if (mode === 'main' && started) save();
    mode = 'practice'; pz = z; resetWorldState();
    pStart = practiceStart(z);
    P = S.newPlayer(world); P.x = pStart.x; P.y = pStart.y;
    t = 0; stats = freshStats(); stats.zoneSeen = 99;
    camY = clampCam(P.y - lh * 0.55); hudCache = ''; acc = 0;
    showScreen(null); paused = false; banner(world.zones[z], '연습');
    $('hint').classList.remove('on');
  }
  function openPause() {
    paused = true; aim = null;
    const pr = mode === 'practice';
    $('sH').textContent = heightM() + 'm'; $('sB').textContent = pr ? '-' : stats.best + 'm';
    $('sT').textContent = fmtT(stats.time); $('sJ').textContent = stats.jumps; $('sF').textContent = stats.falls;
    $('sM').textContent = (stats.maxFall || 0) + 'm'; $('sX').textContent = (stats.hells || 0) + '번';
    $('sHellRow').style.display = pr ? 'none' : '';
    $('bPRetry').style.display = $('bPList').style.display = pr ? '' : 'none';
    $('bPSound').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
    showScreen('scPause');
  }
  $('bPSound').onclick = e => { $('bMute').onclick(e); $('bPSound').textContent = muted ? '소리 꺼짐' : '소리 켜짐'; };
  $('bPResume').onclick = () => { showScreen(null); paused = false; acc = 0; };
  $('bPRetry').onclick = () => startPractice(pz);
  $('bPList').onclick = () => openPracList();
  $('bPMain').onclick = () => { if (mode === 'main') { openMenu(); return; } mode = 'main'; started = false; resetWorldState(); P = S.newPlayer(world); stats = freshStats(); openMenu(); };
  $('bCRetry').onclick = () => startPractice(pz);
  $('bCNext').onclick = () => startPractice(Math.min(NZ - 1, pz + 1));
  $('bCList').onclick = () => openPracList();
  function practiceClear() {
    paused = true; aim = null; sfx.clear();
    const pb = getPBest(), prev = pb[pz];
    const isBest = !prev || stats.time < prev;
    if (isBest) { pb[pz] = Math.round(stats.time * 10) / 10; ls.set(PBEST, JSON.stringify(pb)); }
    $('cTitle').textContent = (pz + 1) + '. ' + world.zones[pz].name;
    $('cT').textContent = fmtT(stats.time) + (isBest ? '  최고 기록' : ''); $('cJ').textContent = stats.jumps; $('cF').textContent = stats.falls;
    $('bCNext').style.display = pz < NZ - 1 && pz + 1 <= getUnlock() ? 'block' : 'none';
    showScreen('scClear');
  }

  // ---------- 입력 ----------
  const toBufX = cx => (cx * dpr - offX) / scale, toBufY = cy => (cy * dpr - offY) / scale;
  function pullVec() {
    if (!aim) return null;
    const f = S.C.MAXPULL / PULL_CSS;
    return { x: (aim.cx - aim.sx) * f, y: (aim.cy - aim.sy) * f };
  }
  cv.addEventListener('pointerdown', e => {
    if (paused || aim) return;
    ac();
    aim = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY };
    lastLevelK = 0; fx.hold = 0;
    try { cv.setPointerCapture(e.pointerId); } catch (er) { }
  });
  cv.addEventListener('pointermove', e => {
    if (!aim || e.pointerId !== aim.id) return;
    aim.cx = e.clientX; aim.cy = e.clientY;
    const v = pullVec(), k = Math.min(1, Math.hypot(v.x, v.y) / S.C.MAXPULL);
    const lvl = Math.floor(k * 5);
    if (lvl !== lastLevelK && P.grounded) { if (lvl > lastLevelK) sfx.stretch(k); lastLevelK = lvl; }
  });
  function release(e) {
    if (!aim || e.pointerId !== aim.id) return;
    const v = pullVec(); aim = null; fx.hold = 0;
    if (paused || lift) return;
    if (!P.grounded) { sfx.fizz(); return; }
    const len = Math.hypot(v.x, v.y);
    if (S.launch(P, v.x, v.y)) {
      stats.jumps++;
      sfx.launch(Math.min(1, len / S.C.MAXPULL));
      fx.q = -0.35; fx.qv = 0;
      dust(P.x + PS / 2, P.y + PS, 5, 40);
      $('hint').classList.remove('on');
    }
  }
  cv.addEventListener('pointerup', release);
  cv.addEventListener('pointercancel', e => { if (aim && e.pointerId === aim.id) aim = null; });
  cv.addEventListener('contextmenu', e => { e.preventDefault(); aim = null; });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (aim) { aim = null; return; }
      const open = ['scMenu', 'scPause', 'scPrac'].find(s => $(s).classList.contains('on'));
      if (open === 'scPause') $('bPResume').onclick();
      else if (open === 'scMenu' && started && mode === 'main') $('bCont').onclick();
      else if (!open) $('bMenu').onclick(e);
    }
    if (e.key === 'm' || e.key === 'M') $('bMute').onclick(e);
  });
  addEventListener('blur', () => { aim = null; });

  // ---------- 파티클 ----------
  function part(x, y, vx, vy, life, col, g = 400, sz = 1) { parts.push({ x, y, vx, vy, life, max: life, col, g, sz }); }
  function dust(x, y, n, sp) {
    const th = TH[themeAtRow(Math.floor(y / T))];
    for (let i = 0; i < n; i++) part(x + (Math.random() - 0.5) * 10, y - 1, (Math.random() - 0.5) * sp * 2, -Math.random() * sp * 0.8, 0.3 + Math.random() * 0.35, i % 2 ? th.l : '#ecebe4', 300, Math.random() < 0.3 ? 2 : 1);
  }

  // ---------- 지옥 ----------
  // 떨어지는 중에 착지 지점을 미리 계산 → 맨 아래 바닥에 떨어질 것 같고 한 번에, 또는 (직전 추락 + 이번 추락) 40m 이상이면
  // 도착하기 전에 바닥을 부숴서 그대로 지옥까지 떨어지게 한다
  let pendingHole = null, predDirty = false, wallFix = [];
  const predEv = [];
  function predictLanding() {
    const saved = world.plats.map(p => [p.x, p.dx]);
    const Q = Object.assign({}, P);
    let tt = t, out = null;
    for (let i = 0; i < 900; i++) {
      predEv.length = 0;
      S.step(world, Q, tt, predEv); tt += DT;
      if (Q.grounded) { out = Q; break; }
    }
    world.plats.forEach((p, i) => { p.x = saved[i][0]; p.dx = saved[i][1]; });
    return out;
  }
  function checkHellAhead() {
    if (mode !== 'main' || hellOpen || P.y > world.floorBottom) return;
    const Q = predictLanding();
    if (!Q || Math.round(Q.y + PS) !== FLOOR_TOP) return;
    const fallM = Math.round((Q.y - Q.launchY) / T);
    const sum = (chain.on ? chain.last : 0) + fallM;
    if (fallM < 4 || sum < 40) return;
    const c0 = Math.floor(Q.x / T), c1 = Math.floor((Q.x + PS - 0.01) / T);
    pendingHole = { range: S.holeRange(world, c0, c1), sum };
  }
  function openHole([a, b], sum) {
    let n = 0;
    for (let row = world.floorRow; row < world.floorRow + 3; row++) for (let c = a; c <= b; c++) if (breakTile(c, row)) n++;
    for (let c = a; c <= b; c++) if (breakTile(c, HELL_PLAT_ROW)) n++;
    // 벽에 붙은 구멍은 떨어진 뒤 벽쪽 한 줄을 다시 막아 디딤 턱을 만든다 (탈출 가능하게)
    const [l, r] = world.inner[world.floorRow];
    wallFix = []; if (a === l) wallFix.push(a); if (b === r) wallFix.push(b);
    hellOpen = true; chain.on = false; stats.hells++;
    sfx.crunch(n); sfx.rumble(); shake = 6;
    toast('바닥이 무너진다', true, '#ff8a3c', sum ? '-' + sum + 'm' : '');
  }
  // ---------- 지옥 엘리베이터: 구멍 아래 금빛 기둥에 뛰어들면 바닥 위까지 자동으로 올려준다 ----------
  function liftRange() {
    let a = 1e9, b2 = -1;
    for (const v of broken.values()) if (v.r >= world.floorRow && v.r < world.floorRow + 3) { a = Math.min(a, v.c); b2 = Math.max(b2, v.c); }
    if (b2 < 0) return null;
    const [l, r] = world.inner[world.floorRow];
    return [Math.max(l, a - 1), Math.min(r, b2 + 1)]; // 양옆 한 칸씩 넉넉하게
  }
  function liftHole() { let a = 1e9, b2 = -1; for (const v of broken.values()) if (v.r >= world.floorRow && v.r < world.floorRow + 3) { a = Math.min(a, v.c); b2 = Math.max(b2, v.c); } return [a, b2]; }
  function liftActive() { return hellOpen && inHellShown && !lift && mode === 'main'; }
  function liftCheck() {
    // 지옥 맨 위 받침에 올라서면 그때 자동으로 끌어올린다
    // (받침에 서거나, 옆 틈으로 받침 높이보다 위까지 뛰어오르면)
    if (!liftActive() || P.y < world.floorBottom - 1) return;
    if (!liftRange()) return;
    if (P.y + PS <= HELL_PLAT_ROW * T + 0.5) {
      const [l, r] = world.inner[world.floorRow];
      const H = liftHole(), left = H[0] - 1 >= l && world.grid[world.floorRow * world.cols + H[0] - 1];
      const tx = left ? (H[0] - 1) * T + (T - PS) / 2 : (H[1] + 1) * T + (T - PS) / 2;
      lift = { cx: (H[0] + H[1] + 1) / 2 * T - PS / 2, tx, v: 120, phase: -1, hy: P.y - 6 };
      aim = null; sfx.pad(); toast('끌어올린다', false);
    }
  }
  function liftStep() {
    for (const p of world.plats) { const nx = S.platPos(p, t + DT); p.dx = nx - p.x; p.x = nx; }
    P.vx = 0; P.grounded = false; P.ground = null;
    const topY = FLOOR_TOP - PS - T * 1.5;
    if (lift.phase === -1) { // 받침 위에서 살짝 떠서 구멍 아래로 이동
      P.vy = 0; P.y += (lift.hy - P.y) * Math.min(1, 10 * DT);
      P.x += Math.sign(lift.cx - P.x) * Math.min(Math.abs(lift.cx - P.x), 160 * DT);
      if (Math.random() < 0.3) part(P.x + Math.random() * PS, P.y + PS, (Math.random() - 0.5) * 20, 30, 0.4, '#ffd34e', 0, 1);
      if (Math.abs(lift.cx - P.x) < 0.5) { P.x = lift.cx; lift.phase = 0; }
    } else if (lift.phase === 0) {
      lift.v = Math.min(700, lift.v + 900 * DT);
      P.y -= lift.v * DT; P.vy = -lift.v;
      if (Math.random() < 0.5) part(P.x + Math.random() * PS, P.y + PS, (Math.random() - 0.5) * 30, 60, 0.4, '#ffd34e', 0, 1);
      if (P.y <= topY) { P.y = topY; lift.phase = 1; }
    } else {
      P.vy = 0; P.y = topY;
      P.x += Math.sign(lift.tx - P.x) * Math.min(Math.abs(lift.tx - P.x), 140 * DT);
      if (Math.abs(lift.tx - P.x) < 0.5) {
        P.x = lift.tx; P.vy = 0; P.launchY = P.y; P.peakY = P.y; chain.on = false; lift = null;
      }
    }
    t += DT;
  }
  function drawLiftBeam(b, ox, sy, now) {
    if (!liftActive()) return;
    const R = liftRange(); if (!R) return;
    const x0 = R[0] * T + ox, wd = (R[1] - R[0] + 1) * T;
    const yTop = FLOOR_TOP - sy, yBot = HELL_PLAT_ROW * T - sy;
    b.globalCompositeOperation = 'lighter';
    for (let i = 0; i < wd; i++) {
      const e = Math.min(i, wd - 1 - i), a = Math.min(1, e / 6) * (0.10 + 0.04 * Math.sin(now * 3 + i * 0.4));
      b.fillStyle = 'rgba(255,200,80,' + a.toFixed(3) + ')'; b.fillRect(Math.round(x0 + i), Math.round(yTop), 1, Math.round(yBot - yTop));
    }
    b.fillStyle = 'rgba(255,230,140,0.5)';
    for (let k = 0; k < 14; k++) {
      const yy = yBot - ((now * 60 + k * 53) % (yBot - yTop)), xx = x0 + ((k * 37) % Math.max(1, wd - 2)) + 1;
      b.fillRect(Math.round(xx), Math.round(yy), 1, 3);
    }
    b.globalCompositeOperation = 'source-over';
  }

  function triggerHell() { // 테스트용: 플레이어 아래 바닥에 바로 구멍
    openHole(S.holeRange(world, Math.floor(P.x / T), Math.floor((P.x + PS - 0.01) / T)));
  }

  // ---------- 이벤트 ----------
  function handle(ev) {
    for (const e of ev) {
      if (e.t === 'land') {
        const k = Math.min(1, e.v / 750);
        if (e.v > 60) {
          fx.q += 0.15 + k * 0.55; dust(e.x + PS / 2, e.y + PS, 3 + Math.round(k * 10), 30 + k * 80);
          sfx.land(e.v, e.ice);
        }
        if (k > 0.85) { shake = Math.max(shake, 2.5); rings.push({ x: e.x + PS / 2, y: e.y + PS, r: 2, life: 0.35 }); }
        const fallM = Math.round(e.fall / T);
        if (fallM >= 4) {
          stats.falls++; stats.maxFall = Math.max(stats.maxFall, fallM);
          const big = fallM >= 40;
          const sum = chain.on ? chain.last + fallM : fallM;
          if (e.y > FLOOR_TOP) { // 지옥까지 떨어짐
            toast('-' + fallM + 'm', true); sfx.fall(fallM); shake = 7; chain.on = false;
          } else {
            if (fallM >= 30) toast('-' + fallM + 'm', big, '', chain.on && mode === 'main' && !hellOpen && sum > fallM ? '연달아 -' + sum + 'm' : '');
            sfx.fall(fallM); shake = Math.max(shake, big ? 6 : 3);
            chain = { last: fallM, on: true };
          }
        } else if (e.fall < -T) chain.on = false; // 올라가면 연속 끊김
      } else if (e.t === 'wall') {
        fx.qx += Math.min(0.5, (e.v || 200) / 900); sfx.wall(e.v || 200);
        for (let i = 0; i < 3; i++) part(e.x + PS / 2, e.y + PS / 2, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, 0.25, '#ffffff', 0);
      } else if (e.t === 'slope') {
        if (Math.random() < 0.5) sfx.slope();
        for (let i = 0; i < 2; i++) part(e.x + PS / 2, e.y + PS, (Math.random() - 0.5) * 40, -Math.random() * 30, 0.3, '#ffffff', 100);
      } else if (e.t === 'bonk') { fx.q -= 0.3; sfx.bonk(); }
      else if (e.t === 'spike') {
        sfx.spike(); shake = 4; fx.flash = 0.35; fx.q += 0.4;
        for (let i = 0; i < 12; i++) part(e.x + PS / 2, e.y + PS / 2, (Math.random() - 0.5) * 220, (Math.random() - 0.5) * 220, 0.4, i % 2 ? '#ff5a5a' : '#ffd34e', 300);
      } else if (e.t === 'star') {
        sfx.star(); shake = Math.max(shake, 3); fx.q -= 0.4;
        rings.push({ x: e.sx, y: e.sy, r: 2, life: 0.35, col: '#ffd34e' });
        for (let i = 0; i < 14; i++) part(e.sx, e.sy, (Math.random() - 0.5) * 260, (Math.random() - 0.5) * 260, 0.45, i % 2 ? '#ffd34e' : '#ffffff', 120);
      } else if (e.t === 'pad') {
        sfx.pad(); fx.q = -0.5;
        padAnim.set(Math.floor((e.x + PS / 2) / T) + ',' + Math.floor((e.y + PS + 4) / T), 1);
        rings.push({ x: e.x + PS / 2, y: e.y + PS, r: 2, life: 0.35, col: '#ff86d6' });
        for (let i = 0; i < 10; i++) part(e.x + PS / 2, e.y + PS, (Math.random() - 0.5) * 120, -Math.random() * 60, 0.4, '#ff86d6', 200);
      } else if (e.t === 'win') {
        if (mode === 'practice') { practiceClear(); continue; }
        sfx.win(); stats.won = true; winTimer = 1.8; save();
        for (let i = 0; i < 70; i++) part(e.x + PS / 2, e.y, (Math.random() - 0.5) * 300, -Math.random() * 320, 1.2 + Math.random(), ['#ffd34e', '#ff5a5a', '#79d257', '#7fc8ff', '#ffffff'][i % 5], 300, 2);
      }
    }
  }

  // ---------- 시뮬 스텝 ----------
  const ev = [];
  function simStep() {
    ev.length = 0;
    const wasG = P.grounded, vy0 = P.vy;
    if (lift) { liftStep(); if (!stats.won) stats.time += DT; return; }
    S.step(world, P, t, ev);
    t += DT;
    if (!stats.won) stats.time += DT;
    handle(ev);
    liftCheck();
    if (!P.grounded && P.vy > 0 && (vy0 <= 0 || wasG)) predDirty = true; // 정점을 지나 내려가기 시작
    for (const e of ev) if (e.t === 'wall' || e.t === 'slope' || e.t === 'spike' || e.t === 'bonk' || e.t === 'pad') predDirty = true;
    if (P.grounded) { predDirty = false; pendingHole = null; }
    else if (predDirty && P.vy > 0) { predDirty = false; pendingHole = null; checkHellAhead(); }
    if (pendingHole && P.y + PS > FLOOR_TOP - 16 * T) { openHole(pendingHole.range, pendingHole.sum); pendingHole = null; }
    if (wallFix.length && P.y > world.floorBottom + 2 * T) {
      for (const c of wallFix) for (let row = world.floorRow; row < world.floorRow + 3; row++) restoreTile(c, row);
      wallFix = [];
    }
    fx.qv += (-fx.q * 420 - fx.qv * 14) * DT; fx.q += fx.qv * DT;
    fx.qxv += (-fx.qx * 380 - fx.qxv * 12) * DT; fx.qx += fx.qxv * DT;
    if (fx.flash > 0) fx.flash -= DT;
    const h = heightM();
    if (h > stats.best && mode === 'main') stats.best = h;
    const z = zoneIdx(P.y);
    if (mode === 'main') {
      if (z > stats.zoneSeen) { stats.zoneSeen = z; setUnlock(z); banner(world.zones[z]); sfx.zone(); }
      if (z < 0 && !inHellShown && P.grounded) { inHellShown = true; banner(world.hell); toast('지옥', true, '', '맨 위 받침까지 올라가면 끌어올려 준다'); }
      // 지옥 닫기: 바닥 위로 올라오면
      if (hellOpen && !lift && P.grounded && P.y + PS <= FLOOR_TOP + 0.5) {
        const left = restoreAll(false);
        if (!left) { hellOpen = false; inHellShown = false; chain.on = false; sfx.place(); sfx.hellDoor(); toast('바닥이 닫혔다', false); shake = 3; }
      }
    } else if (mode === 'practice' && !P.won) {
      if (pz < NZ - 1 && P.grounded && z >= pz + 1 && P.y < world.zones[pz].y0) { practiceClear(); return; }
      if (pRespawn < 0 && P.grounded && P.y > pStart.y + T * 1.5) { pRespawn = 0.7; toast('다시', false); }
      if (pRespawn > 0) { pRespawn -= DT; if (pRespawn <= 0) { pRespawn = -1; P = S.newPlayer(world); P.x = pStart.x; P.y = pStart.y; } }
    }
    if (P.grounded && !wasG) save();
    if (!wasG || !P.grounded) $('hint').classList.toggle('on', stats.jumps === 0 && mode === 'main' && !TEST);
    if (!P.grounded && Math.hypot(P.vx, P.vy) > 280) {
      trailT += DT;
      if (trailT > 0.025) { trailT = 0; trail.push({ x: P.x, y: P.y, life: 0.2, red: !!lift }); }
    }
    if (winTimer > 0) { winTimer -= DT; if (winTimer <= 0) showEnd(); }
  }
  function showEnd() {
    paused = true; aim = null;
    $('eT').textContent = fmtT(stats.time); $('eJ').textContent = stats.jumps; $('eF').textContent = stats.falls; $('eM').textContent = stats.maxFall + 'm';
    $('eH').textContent = stats.hells;
    showScreen('scEnd'); ls.del(SAVE);
  }

  // ---------- 배경 ----------
  // 하늘색: 구역 위/아래 색을 이어 붙임
  const skyPts = [];
  world.zones.forEach((z, i) => { const h = z.y1 - z.y0; skyPts.push([z.y0 + h * 0.1, SKY[i][0]], [z.y1 - h * 0.1, SKY[i][1]]); });
  skyPts.sort((a, q) => a[0] - q[0]);
  function skyAt(y) {
    if (y <= skyPts[0][0]) return hex(skyPts[0][1]);
    for (let i = 1; i < skyPts.length; i++) if (y <= skyPts[i][0]) return mix3(hex(skyPts[i - 1][1]), hex(skyPts[i][1]), (y - skyPts[i - 1][0]) / (skyPts[i][0] - skyPts[i - 1][0]));
    return hex(skyPts[skyPts.length - 1][1]);
  }
  const clamp01 = v => Math.max(0, Math.min(1, v));
  // ---------- 우주 풍경 (별의 바다 ~ 새로운 하늘) ----------
  const ZW = world.zones;
  const zoneFade = (i, cy) => { const Z = ZW[i]; if (!Z) return 0; const h = Z.y1 - Z.y0; return clamp01(1.3 - Math.abs(cy - (Z.y0 + Z.y1) / 2) / h); };
  function disc(x, y, R, col) { b.fillStyle = col; b.beginPath(); b.arc(Math.round(x), Math.round(y), R, 0, Math.PI * 2); b.fill(); }
  function drawSun(x, y, R, c1, c2, now) {
    b.globalCompositeOperation = 'lighter';
    b.globalAlpha = 0.9; b.drawImage(glowSprite(c1, Math.round(R * 3)), Math.round(x - R * 3), Math.round(y - R * 3));
    b.globalAlpha = 0.5; b.fillStyle = c1;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + now * 0.15, L2 = R * (1.5 + 0.35 * Math.sin(now * 2 + i)); for (let k = R; k < L2; k += 2) b.fillRect(Math.round(x + Math.cos(a) * k), Math.round(y + Math.sin(a) * k), 2, 2); }
    b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
    disc(x, y, R, c1); disc(x - R * 0.15, y - R * 0.15, R * 0.75, c2);
    b.fillStyle = 'rgba(255,255,255,0.7)'; b.fillRect(Math.round(x - R * 0.4), Math.round(y - R * 0.45), Math.max(2, Math.round(R * 0.25)), 2);
  }
  function drawPlanet(x, y, R, c1, c2, ring, now) {
    if (ring) { b.strokeStyle = ring; b.lineWidth = 2; b.beginPath(); b.ellipse(Math.round(x), Math.round(y), R * 1.9, R * 0.45, -0.25, Math.PI, Math.PI * 2); b.stroke(); }
    b.save(); b.beginPath(); b.arc(Math.round(x), Math.round(y), R, 0, Math.PI * 2); b.clip();
    b.fillStyle = c1; b.fillRect(x - R, y - R, R * 2, R * 2);
    b.fillStyle = c2; for (let k = -R; k < R; k += 5) b.fillRect(Math.round(x - R), Math.round(y + k + Math.sin(k + now * 0.3) * 1.5), R * 2, 2);
    b.fillStyle = 'rgba(0,0,0,0.38)'; b.beginPath(); b.arc(Math.round(x + R * 0.45), Math.round(y + R * 0.25), R, 0, Math.PI * 2); b.fill();
    b.restore();
    if (ring) { b.strokeStyle = ring; b.lineWidth = 2; b.beginPath(); b.ellipse(Math.round(x), Math.round(y), R * 1.9, R * 0.45, -0.25, 0, Math.PI); b.stroke(); }
  }
  // 구역마다 옆에 떠 있는 천체: [구역, 종류, 높이(0 아래~1 위), 좌우(-1/1), 크기, 색1, 색2, 고리]
  const BODIES = [
    [12, 'sun', 0.3, 1, 16, '#9fd8ff', '#e8f6ff'], [12, 'cluster', 0.75, -1, 34], [12, 'planet', 0.95, 1, 9, '#c06a4a', '#e09a6a'],
    [13, 'cloud', 0.3, -1, 70, '#c060e0'], [13, 'cloud', 0.7, 1, 80, '#ff70b0'], [13, 'planet', 0.55, -1, 7, '#6ad0c0', '#a0f0e0', 'rgba(220,255,250,0.6)'],
    [14, 'sun', 0.35, -1, 22, '#ffb040', '#fff0b0'], [14, 'sun', 0.65, 1, 13, '#ff6a4a', '#ffc0a0'],
    [15, 'rocks', 0.5, 0, 0], [15, 'planet', 0.8, 1, 11, '#8a8a9a', '#a8a8b8'],
    [16, 'galaxy', 0.3, 1, 40], [16, 'planet', 0.75, -1, 18, '#d0a060', '#e8c890', 'rgba(255,230,180,0.7)'], [16, 'comets', 0.5, 0, 0],
    [17, 'cluster', 0.2, 1, 30],
    [23, 'sun', 0.6, 1, 24, '#ffb060', '#fff0c0'], [23, 'sun', 0.85, -1, 10, '#a0e0ff', '#ffffff'], [23, 'planet', 0.4, -1, 14, '#e0a0d0', '#f0c8e8', 'rgba(255,240,255,0.7)'],
  ];
  function drawSpace(cy, sy, now) {
    if (cy > ZW[11].y0 + 600) return;
    for (const [zi, kind, hy, side, R, c1, c2, ring] of BODIES) {
      const Z = ZW[zi]; if (!Z) continue;
      const a = zoneFade(zi, cy); if (a <= 0) continue;
      const ay = Z.y1 - (Z.y1 - Z.y0) * hy;
      const y = lh / 2 + (ay - (sy + lh / 2)) * 0.45;
      const x = side < 0 ? lw * 0.13 : side > 0 ? lw * 0.87 : lw / 2;
      if (y < -R * 4 - 40 || y > lh + R * 4 + 40) continue;
      b.globalAlpha = a;
      if (kind === 'sun') drawSun(x, y, R, c1, c2, now);
      else if (kind === 'planet') drawPlanet(x, y, R, c1, c2, ring, now);
      else if (kind === 'cluster') for (let i = 0; i < 46; i++) { const ang = hash(i, 401) * 6.283, d = Math.pow(hash(i, 402), 1.6) * R; b.fillStyle = `rgba(255,255,255,${(0.3 + 0.7 * Math.abs(Math.sin(now + i))) * a})`; b.fillRect(Math.round(x + Math.cos(ang) * d), Math.round(y + Math.sin(ang) * d * 0.7), hash(i, 403) < 0.1 ? 2 : 1, 1); }
      else if (kind === 'galaxy') for (let i = 0; i < 120; i++) { const t2 = i / 120, arm = i % 2, ang = t2 * 7 + arm * Math.PI + now * 0.05, d = t2 * R; b.fillStyle = i % 5 ? `rgba(200,180,255,${0.55 * a})` : `rgba(255,255,255,${0.8 * a})`; b.fillRect(Math.round(x + Math.cos(ang) * d), Math.round(y + Math.sin(ang) * d * 0.45), 1, 1); }
      else if (kind === 'cloud') { const [r, gg, bb] = hex(c1); for (let k = 0; k < 6; k++) { b.fillStyle = `rgba(${r},${gg},${bb},${0.07 * a})`; const w2 = R * (2 - k * 0.25), h2 = R * (0.9 - k * 0.12); b.fillRect(Math.round(x - w2 / 2 + Math.sin(now * 0.2 + k) * 6), Math.round(y - h2 / 2 + k * 3), Math.round(w2), Math.round(h2)); } }
      else if (kind === 'rocks') for (let i = 0; i < 26; i++) { const sp = 4 + hash(i, 410) * 10, rx = ((hash(i, 411) * (lw + 40) + now * sp) % (lw + 40)) - 20, ry = y + (hash(i, 412) - 0.5) * lh * 1.4, s2 = 2 + Math.floor(hash(i, 413) * 5); b.fillStyle = '#5a544e'; b.fillRect(Math.round(rx), Math.round(ry), s2 + 1, s2); b.fillStyle = '#8a827a'; b.fillRect(Math.round(rx), Math.round(ry), s2, 1); }
      else if (kind === 'comets') for (let i = 0; i < 4; i++) { const per = 9 + hash(i, 420) * 6, ph = ((now + hash(i, 421) * per) % per) / per, hx = lw * (1.2 - ph * 1.6), hy2 = y + (hash(i, 422) - 0.5) * lh + ph * 60; for (let k = 0; k < 24; k++) { b.fillStyle = `rgba(200,240,255,${(1 - k / 24) * 0.6 * a})`; b.fillRect(Math.round(hx + k * 3), Math.round(hy2 - k * 1.2), 2, 1); } b.fillStyle = `rgba(255,255,255,${a})`; b.fillRect(Math.round(hx) - 1, Math.round(hy2) - 1, 3, 3); }
      b.globalAlpha = 1;
    }
    // 대기권 빛 (행성에 가까워질수록)
    const atm = zoneFade(17, cy);
    if (atm > 0) { const gr = b.createLinearGradient(0, 0, 0, lh); gr.addColorStop(0, `rgba(255,170,120,${0.25 * atm})`); gr.addColorStop(1, 'rgba(255,170,120,0)'); b.fillStyle = gr; b.fillRect(0, 0, lw, lh); }
    drawBigPlanet(sy, now);
  }
  // 뚫고 지나가는 행성: 실제 위치에 그린 단면 (지각 → 맨틀 → 외핵 → 내핵)
  function drawBigPlanet(sy, now) {
    if (!ZW[22]) return;
    const top = ZW[22].y0 + 6, bot = ZW[18].y1 - 6, PR = (bot - top) / 2, PCY = (top + bot) / 2, cx = WW / 2 + ox;
    if (sy > bot + 140 || sy + lh < top - 140) return;
    const L = [[PR + 90, 'rgba(150,200,255,0.07)'], [PR + 40, 'rgba(170,215,255,0.12)'], [PR, '#3a8a7a'], [PR - 8, '#6a5240'], [PR * 0.86, '#9a3a1a'], [PR * 0.58, '#d89a30'], [PR * 0.3, '#dff4ff']];
    for (let y = 0; y < lh; y += 2) {
      const wy = sy + y, dy = wy - PCY;
      if (Math.abs(dy) >= PR + 90) continue;
      for (let i = 0; i < L.length; i++) {
        const r = L[i][0]; if (Math.abs(dy) >= r) continue;
        const hw = Math.sqrt(r * r - dy * dy);
        let col = L[i][1];
        if (i >= 3) { const bnd = hash(Math.floor((wy + Math.sin(now * 0.5 + wy * 0.01) * 4) / 10), i * 7); if (bnd < 0.3) col = i === 6 ? '#ffffff' : i === 5 ? '#f0c050' : i === 4 ? '#c0502a' : '#5a4434'; }
        b.fillStyle = col; b.fillRect(Math.round(cx - hw), y, Math.round(hw * 2), 2);
      }
    }
  }
  function drawBackground(sy, now) {
    // 하늘 (지표면 위)
    const sSurf = SURFACE_Y - sy; // 화면에서 지표면 y
    if (sSurf > 0) {
      const g = b.createLinearGradient(0, 0, 0, lh);
      for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, rgbStr(skyAt(sy + lh * i / 4)));
      b.fillStyle = g; b.fillRect(0, 0, lw, Math.min(lh, sSurf));
      const cy = sy + lh / 2;
      // 별
      const starA = clamp01((world.zones[7].y0 - cy) / (world.zones[7].y0 - world.zones[9].y0));
      if (starA > 0) for (let i = 0; i < 140; i++) {
        const x = Math.floor(hash(i, 1) * lw), yy = Math.floor(((hash(i, 2) * 1000 - sy * 0.05) % 1000 + 1000) % 1000);
        if (yy > Math.min(lh, sSurf)) continue;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(now * (0.5 + hash(i, 9)) + i));
        b.fillStyle = `rgba(255,255,255,${tw * starA})`; b.fillRect(x, yy, 1, 1);
        if (hash(i, 3) < 0.06) { b.fillRect(x - 1, yy, 3, 1); b.fillRect(x, yy - 1, 1, 3); }
      }
      // 오로라 (성층권)
      const au = clamp01(1 - Math.abs(cy - (world.zones[8].y0 + world.zones[8].y1) / 2) / 500);
      if (au > 0) for (let k = 0; k < 3; k++) {
        const base = lh * (0.2 + k * 0.12);
        for (let x = 0; x < lw; x += 2) {
          const y = Math.round(base + Math.sin(x * 0.015 + now * 0.4 + k * 2) * 14 + Math.sin(x * 0.04 - now * 0.7) * 5);
          b.fillStyle = `rgba(${k === 1 ? '120,255,200' : '90,220,255'},${0.12 * au})`; b.fillRect(x, y, 2, 18);
          b.fillStyle = `rgba(200,255,230,${0.18 * au})`; b.fillRect(x, y, 2, 2);
        }
      }
      // 지구 (궤도 이상)
      const ea = clamp01((world.zones[9].y1 - cy) / (world.zones[9].y1 - world.zones[11].y0));
      const eFade = clamp01((cy - world.zones[14].y0) / (world.zones[12].y1 - world.zones[14].y0));
      if (ea > 0 && eFade > 0) {
        b.globalAlpha = eFade;
        const R = lw * (1.5 - ea * 0.9), ex = lw / 2, ey = lh * (0.82 + ea * 0.25) + R;
        b.save(); b.beginPath(); b.arc(ex, ey, R, 0, Math.PI * 2); b.clip();
        b.fillStyle = '#2a5db0'; b.fillRect(0, ey - R, lw, R * 2);
        for (let i = 0; i < 14; i++) { const a = hash(i, 50) * Math.PI * 2 + now * 0.01, d = hash(i, 51) * R * 0.9; b.fillStyle = i % 3 ? '#4f9a4a' : '#d8c88a'; b.fillRect(Math.round(ex + Math.cos(a) * d), Math.round(ey + Math.sin(a) * d * 0.5 - R * 0.4), 20 + hash(i, 52) * 50, 8 + hash(i, 53) * 16); }
        b.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 10; i++) b.fillRect(Math.round(ex - R + hash(i, 60) * R * 2 + now * 2) , Math.round(ey - R + 6 + hash(i, 61) * 40), 30, 3);
        b.restore();
        b.strokeStyle = 'rgba(140,210,255,0.8)'; b.lineWidth = 2; b.beginPath(); b.arc(ex, ey, R + 1, Math.PI, Math.PI * 2); b.stroke();
        b.strokeStyle = 'rgba(140,210,255,0.25)'; b.lineWidth = 6; b.beginPath(); b.arc(ex, ey, R + 5, Math.PI, Math.PI * 2); b.stroke();
        b.globalAlpha = 1;
      }
      // 성운 · 행성 (우주)
      const sa = clamp01((world.zones[10].y1 - cy) / (world.zones[10].y1 - world.zones[11].y0)) * clamp01((cy - world.zones[13].y0) / (world.zones[12].y1 - world.zones[13].y0));
      if (sa > 0) {
        for (let i = 0; i < 6; i++) {
          const x = hash(i, 70) * lw, y = hash(i, 71) * lh * 0.7, r = 30 + hash(i, 72) * 50;
          b.fillStyle = `rgba(${i % 2 ? '180,80,220' : '255,90,160'},${0.06 * sa})`;
          for (let k = 0; k < 4; k++) b.fillRect(Math.round(x - r + k * 8), Math.round(y - r / 2 + k * 5), Math.round(r * 2 - k * 16), Math.round(r - k * 10));
        }
        const px0 = Math.round(lw * 0.8), py0 = Math.round(lh * 0.22);
        b.globalAlpha = sa;
        b.fillStyle = '#d89a5a'; b.beginPath(); b.arc(px0, py0, 12, 0, Math.PI * 2); b.fill();
        b.fillStyle = '#b8743a'; b.fillRect(px0 - 11, py0 - 2, 22, 3);
        b.fillStyle = 'rgba(255,230,180,0.8)'; b.fillRect(px0 - 22, py0 + 1, 44, 1);
        b.globalAlpha = 1;
      }
      drawSpace(cy, sy, now);
      // 산 · 나무 (지표면 근처)
      if (sSurf < lh + 200 && sSurf > -10) {
        for (let layer = 0; layer < 2; layer++) {
          b.fillStyle = layer === 0 ? '#5a4a78' : '#2e2a48';
          for (let x = 0; x < lw; x += 2) {
            const wx = x + camX * (0.3 + layer * 0.3) + layer * 400;
            const hgt = (layer ? 40 : 70) + 22 * Math.sin(wx * 0.017 + layer) + 14 * Math.sin(wx * 0.051 + 2) + 6 * Math.sin(wx * 0.13);
            const top = Math.round(sSurf - hgt);
            b.fillRect(x, top, 2, sSurf - top);
          }
        }
        b.fillStyle = '#1c2a24';
        for (let x = 0; x < lw; x += 3) { const wx = x + camX; const th2 = 8 + hash(Math.floor(wx / 6), 3) * 16; b.fillRect(x, Math.round(sSurf - th2), 3, th2); }
      }
      // 구름
      const cl = clamp01(1 - Math.abs(cy - world.zones[6].y0) / 1400);
      const nC = Math.round(4 + cl * 18);
      for (let i = 0; i < nC; i++) {
        const spd = 3 + hash(i, 7) * 6;
        const x = ((hash(i, 5) * (lw + 160) + now * spd - camX * 0.4) % (lw + 160) + lw + 160) % (lw + 160) - 80;
        const y = Math.floor(((hash(i, 6) * 1400 - sy * 0.35) % 1400 + 1400) % 1400) - 100;
        if (y < -30 || y > Math.min(lh, sSurf) + 30) continue;
        const wdt = 24 + Math.floor(hash(i, 8) * 44);
        b.fillStyle = 'rgba(255,255,255,' + (0.18 + cl * 0.45) + ')';
        b.fillRect(Math.round(x), y, wdt, 6); b.fillRect(Math.round(x) + 5, y - 4, wdt - 14, 4); b.fillRect(Math.round(x) + 10, y - 7, Math.max(6, wdt - 28), 3);
      }
    }
    // 땅속 (지표면 아래): 지층
    if (sSurf < lh) {
      const top = Math.max(0, Math.floor(sSurf));
      for (let y = top; y < lh; y += 2) {
        const wy = sy + y, depth = (wy - SURFACE_Y) / (WH - SURFACE_Y);
        const band = hash(Math.floor(wy / 14), 9);
        const base = mix3([86, 62, 46], [60, 18, 14], clamp01(depth * 1.3));
        const c = mix3(base, BLACK, 0.35 + band * 0.25 + (wy > world.floorBottom ? 0.1 : 0));
        b.fillStyle = rgbStr(c); b.fillRect(0, y, lw, 2);
      }
      // 돌멩이 · 화석
      const c0 = Math.floor(-ox / T) - 1, c1 = c0 + Math.ceil(lw / T) + 2;
      for (let r = Math.floor((sy + top) / T); r <= Math.floor((sy + lh) / T); r++) for (let c = c0; c <= c1; c++) {
        const hh = hash(c, r * 3 + 1);
        if (hh > 0.12) continue;
        const x = c * T + ox + Math.floor(hash(c, r) * 10), y = r * T - sy + Math.floor(hash(r, c) * 10);
        b.fillStyle = hh < 0.02 ? 'rgba(255,220,140,0.35)' : 'rgba(0,0,0,0.25)'; b.fillRect(x, y, 4 + Math.floor(hh * 40), 3);
        b.fillStyle = 'rgba(255,255,255,0.08)'; b.fillRect(x, y, 4 + Math.floor(hh * 40), 1);
      }
      // 지표면 풀
      if (sSurf >= 0) { b.fillStyle = '#3f8f34'; b.fillRect(0, Math.floor(sSurf) - 2, lw, 3); b.fillStyle = '#79d257'; b.fillRect(0, Math.floor(sSurf) - 3, lw, 1); }
      // 지옥 근처 붉은 빛
      const hs = world.hell.y0 - sy;
      if (hs < lh) { const g2 = b.createLinearGradient(0, hs, 0, hs + 500); g2.addColorStop(0, 'rgba(255,60,20,0)'); g2.addColorStop(1, 'rgba(255,80,20,0.35)'); b.fillStyle = g2; b.fillRect(0, Math.max(0, hs), lw, lh); }
    }
  }

  function drawPad(x, y, k) {
    const comp = Math.round(k * 3);
    b.fillStyle = '#1b122c'; b.fillRect(x + 1, y + 13, 14, 3);
    b.fillStyle = '#9479cc'; b.fillRect(x + 2, y + 14, 12, 1);
    const top = y + 9 + comp;
    b.fillStyle = '#c9ccd6'; b.fillRect(x + 4, top + 1, 8, y + 13 - top - 1);
    b.fillStyle = '#6b7380'; for (let yy = top + 2; yy < y + 13; yy += 2) b.fillRect(x + 4, yy, 8, 1);
    b.fillStyle = '#1b122c'; b.fillRect(x + 1, top - 1, 14, 3);
    b.fillStyle = '#ff5aa8'; b.fillRect(x + 2, top, 12, 1);
    b.fillStyle = '#ffc4e6'; b.fillRect(x + 2, top, 4, 1);
  }
  // ---------- 별 · 혜성 · 중력 구슬 ----------
  function drawSpaceObjs(sy, now) {
    const vis = (x, y, m) => x + ox > -m && x + ox < lw + m && y - sy > -m && y - sy < lh + m;
    for (const o of world.orbs || []) {
      if (!vis(o.x, o.y, S.C.ORB_R + 10)) continue;
      const x = Math.round(o.x + ox), y = Math.round(o.y - sy);
      // 끌어당기는 범위: 안쪽으로 빨려드는 점선 고리
      for (let k = 0; k < 3; k++) {
        const rr = S.C.ORB_R * (1 - ((now * 0.35 + k / 3) % 1));
        b.fillStyle = `rgba(190,150,255,${0.32 * (1 - rr / S.C.ORB_R) + 0.05})`;
        for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2 + now * 0.4; b.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr), 1, 1); }
      }
      b.globalCompositeOperation = 'lighter'; b.globalAlpha = 0.5;
      b.drawImage(glowSprite('#b48cff', 22), x - 22, y - 22);
      b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
      disc(x, y, 6, '#4a2a8a'); disc(x - 1, y - 1, 4, '#8a5ae0'); b.fillStyle = '#e0d0ff'; b.fillRect(x - 3, y - 3, 2, 1);
      b.strokeStyle = 'rgba(220,200,255,0.8)'; b.lineWidth = 1; b.beginPath(); b.ellipse(x, y, 10, 3, now * 0.6, 0, Math.PI * 2); b.stroke();
    }
    for (const st of world.stars || []) {
      if (!vis(st.x, st.y, 40)) continue;
      const x = st.x + ox, y = st.y - sy;
      if (st.kind === 'orbit') { // 궤도 점선
        b.fillStyle = 'rgba(255,230,150,0.18)';
        for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; b.fillRect(Math.round(st.cx + ox + Math.cos(a) * S.C.ORBIT_R), Math.round(st.cy - sy + Math.sin(a) * S.C.ORBIT_R), 1, 1); }
      } else { // 혜성 꼬리 (움직이는 반대쪽)
        const dir = st.px === undefined ? 0 : Math.sign(st.x - st.px) || st.ld || 1; st.ld = dir; st.px = st.x;
        for (let k = 1; k < 16; k++) { b.fillStyle = `rgba(170,230,255,${(1 - k / 16) * 0.55})`; b.fillRect(Math.round(x - dir * k * 2.2), Math.round(y - 1 + Math.sin(now * 9 + k) * 0.8), 2, k < 6 ? 3 : 2); }
      }
      const comet = st.kind === 'comet', col = comet ? '#bfeaff' : '#ffd34e';
      b.globalCompositeOperation = 'lighter'; b.globalAlpha = 0.75;
      b.drawImage(glowSprite(col, 18), Math.round(x - 18), Math.round(y - 18));
      b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
      const R = 4 + (Math.sin(now * 6 + st.cy) > 0.6 ? 1 : 0), rx = Math.round(x), ry = Math.round(y);
      b.fillStyle = col; b.fillRect(rx - 2, ry - 2, 5, 5); b.fillRect(rx - R - 1, ry, R * 2 + 3, 1); b.fillRect(rx, ry - R - 1, 1, R * 2 + 3);
      b.fillRect(rx - 3, ry - 1, 7, 3); b.fillRect(rx - 1, ry - 3, 3, 7);
      b.fillStyle = '#ffffff'; b.fillRect(rx - 1, ry - 1, 3, 3);
    }
  }
  function drawPlat(p, sy, now) {
    const x = Math.round(p.x) + ox, y = Math.round(p.y - sy), w = p.w;
    if (y < -20 || y > lh + 20) return;
    b.fillStyle = 'rgba(0,0,0,0.25)'; b.fillRect(Math.round(p.x0) + ox, y + 3, p.range + w, 2);
    b.fillStyle = 'rgba(0,0,0,0.3)'; b.fillRect(x, y + p.h, w, 4);
    b.fillStyle = '#171b20'; b.fillRect(x, y, w, p.h);
    b.fillStyle = '#7d8790'; b.fillRect(x + 1, y + 1, w - 2, p.h - 2);
    b.fillStyle = '#b4bec8'; b.fillRect(x + 1, y + 1, w - 2, 1);
    b.fillStyle = '#4a525a'; b.fillRect(x + 1, y + p.h - 2, w - 2, 1);
    for (let i = 0; i < w - 2; i++) { b.fillStyle = ((i + Math.floor(p.x)) >> 2) % 2 === 0 ? '#e6b84a' : '#26222a'; b.fillRect(x + 1 + i, y + 2, 1, 2); }
    b.fillStyle = Math.floor(now * 3) % 2 ? '#ff5a3c' : '#5a1a10';
    b.fillRect(x + 1, y + 5, 2, 1); b.fillRect(x + w - 3, y + 5, 2, 1);
  }
  function drawGoal(sy, now) {
    const g = world.goal; if (!g) return;
    const x = g.x + ox, y = g.y - sy;
    if (y < -60 || y > lh + 40) return;
    b.globalCompositeOperation = 'lighter';
    b.globalAlpha = 0.6 + Math.sin(now * 3) * 0.15;
    b.drawImage(glowSprite('#ffd34e', 40), x + 8 - 40, y - 4 - 40);
    b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
    b.fillStyle = '#3e3a35'; b.fillRect(x + 3, y - 18, 2, 34);
    b.fillStyle = '#ffd34e'; b.fillRect(x + 2, y - 21, 4, 3);
    for (let i = 0; i < 13; i++) {
      const wv = Math.round(Math.sin(now * 6 - i * 0.5) * 1.3 * (i / 12));
      b.fillStyle = '#141522'; b.fillRect(x + 5 + i, y - 18 + wv, 1, 1); b.fillRect(x + 5 + i, y - 9 + wv, 1, 1);
      b.fillStyle = i < 2 ? '#d9a92e' : '#ffd34e'; b.fillRect(x + 5 + i, y - 17 + wv, 1, 8);
      b.fillStyle = '#fff1b0'; if (i > 2 && i < 8) b.fillRect(x + 5 + i, y - 16 + wv, 1, 1);
    }
    b.fillStyle = '#141522'; b.fillRect(x + 18, y - 18 + Math.round(Math.sin(now * 6 - 6.5) * 1.3), 1, 10);
  }
  function drawLamps(sy, now) {
    b.globalCompositeOperation = 'lighter';
    for (const l of lamps) {
      const y = l.y - sy; if (y < -60 || y > lh + 60) continue;
      const fl = l.kind === 'torch' ? 0.75 + 0.25 * Math.sin(now * 13 + l.ph) * Math.sin(now * 7.3 + l.ph * 2) : 0.8 + 0.2 * Math.sin(now * 2 + l.ph);
      b.globalAlpha = fl * (l.kind === 'star' ? 0.5 : 1);
      b.drawImage(glowSprite(l.col, l.kind === 'star' ? 20 : 36), l.x + ox - (l.kind === 'star' ? 20 : 36), y - (l.kind === 'star' ? 20 : 36));
    }
    b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
    for (const l of lamps) {
      const y = l.y - sy; if (y < -20 || y > lh + 20) continue;
      const x = l.x + ox;
      if (l.kind === 'torch') {
        const f = Math.floor(now * 10 + l.ph) % 3;
        b.fillStyle = '#ff7a1a'; b.fillRect(x - 1, y - 3, 3, 3);
        b.fillStyle = '#ffd34e'; b.fillRect(x, y - 3 - (f === 1 ? 2 : 1), 1, 2 + (f === 1 ? 1 : 0));
        b.fillStyle = '#fff6c8'; b.fillRect(x, y - 2, 1, 1);
      } else if (l.kind === 'star') {
        const s = Math.floor(now * 2 + l.ph) % 2;
        b.fillStyle = l.col; b.fillRect(x, y - 2, 1, 5); b.fillRect(x - 2, y, 5, 1); if (s) { b.fillStyle = '#ffffff'; b.fillRect(x, y, 1, 1); }
      }
    }
  }

  function drawBlob(cx, cy, ang, sx, sy, look, eyeH, fill, alpha = 1, noFace = false) {
    const c = Math.cos(ang), s = Math.sin(ang);
    const m00 = c * c * sx + s * s * sy, m01 = c * s * (sx - sy), m11 = s * s * sx + c * c * sy;
    const det = m00 * m11 - m01 * m01;
    const i00 = m11 / det, i01 = -m01 / det, i11 = m00 / det;
    const R = Math.ceil(9 * Math.max(sx, sy));
    const x0 = Math.floor(cx - R), y0 = Math.floor(cy - R), N = R * 2 + 1;
    const ins = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const dx = x0 + i + 0.5 - cx, dy = y0 + j + 0.5 - cy;
      const lx = i00 * dx + i01 * dy, ly = i01 * dx + i11 * dy;
      const ax = Math.abs(lx), ay = Math.abs(ly);
      if (ax <= 6 && ay <= 6 && !(ax > 4.6 && ay > 4.6 && (ax - 4.6) + (ay - 4.6) > 1.6)) ins[j * N + i] = (lx + ly > 4.5) ? 2 : (lx + ly < -6.5 ? 3 : 1);
    }
    const at = (i, j) => (i < 0 || j < 0 || i >= N || j >= N) ? 0 : ins[j * N + i];
    b.globalAlpha = alpha;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const v = ins[j * N + i]; if (!v) continue;
      const edge = !at(i + 1, j) || !at(i - 1, j) || !at(i, j + 1) || !at(i, j - 1);
      b.fillStyle = edge ? (noFace ? fill[1] : '#141522') : v === 2 ? fill[1] : v === 3 ? fill[2] : fill[0];
      b.fillRect(x0 + i, y0 + j, 1, 1);
    }
    b.globalAlpha = 1;
    if (noFace) return;
    for (const ex of [-2.6, 2.6]) {
      const lx = ex + look[0] * 1.4, ly = -1.2 + look[1] * 1.4;
      const px = cx + m00 * lx + m01 * ly, py = cy + m01 * lx + m11 * ly;
      b.fillStyle = '#141522'; b.fillRect(Math.round(px - 0.5), Math.round(py - eyeH / 2), 1, eyeH);
      const bx = ex * 1.25 + look[0] * 1.4, by = 1.4 + look[1] * 1.4;
      const qx = cx + m00 * bx + m01 * by, qy = cy + m01 * bx + m11 * by;
      b.fillStyle = 'rgba(255,140,160,0.55)'; b.fillRect(Math.round(qx - 0.5), Math.round(qy), 1, 1);
    }
  }

  function render(now, dtR) {
    // 카메라
    const target = clampCam(P.y + PS / 2 - lh * 0.56);
    const dy = target - camY;
    camY += dy * Math.min(1, dtR * (lift ? 14 : Math.abs(dy) > lh * 0.4 ? 9 : 5));
    camY = clampCam(camY);
    const pr = Math.max(0, Math.min(world.rows - 1, Math.floor((P.y + PS / 2) / T)));
    const [il, ir] = world.inner[pr];
    const span = (ir - il + 3) * T;
    let tx;
    if (span <= lw) tx = (il + ir + 1) / 2 * T - lw / 2;
    else tx = Math.max((il - 1) * T, Math.min((ir + 2) * T - lw, P.x + PS / 2 - lw / 2));
    camX += (tx - camX) * Math.min(1, dtR * 6);
    let sh = 0, shx = 0;
    if (shake > 0) { shake = Math.max(0, shake - dtR * 14); sh = Math.round((Math.random() - 0.5) * shake); shx = Math.round((Math.random() - 0.5) * shake); }
    const sy = Math.round(camY) + sh;
    ox = -Math.round(camX) + shx;
    const camZ = zoneAtY(camY + lh / 2), camTh = camZ.theme;
    drawBackground(sy, now);
    // 정적 레이어
    const wx0 = Math.max(0, -ox), wx1 = Math.min(WW, lw - ox), wy0 = Math.max(0, sy), wy1 = Math.min(WH, sy + lh);
    if (wx1 > wx0 && wy1 > wy0) b.drawImage(stat, wx0, wy0, wx1 - wx0, wy1 - wy0, wx0 + ox, wy0 - sy, wx1 - wx0, wy1 - wy0);
    drawLamps(sy, now);
    const r0 = Math.max(0, Math.floor(sy / T)), r1 = Math.min(world.rows - 1, Math.floor((sy + lh) / T));
    const c0 = Math.max(0, Math.floor(-ox / T)), c1 = Math.min(world.cols - 1, Math.floor((lw - ox) / T));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const k = S.tileAt(world, c, r);
      if (k === K.PAD) {
        const key = c + ',' + r; let a = padAnim.get(key) || 0;
        if (a > 0) { a = Math.max(0, a - dtR * 4); padAnim.set(key, a); }
        drawPad(c * T + ox, r * T - sy, a > 0.5 ? (1 - a) * 2 : a * 2);
      } else if ((k === K.WR || k === K.WL || k === K.UP) && Math.random() < dtR * 1.4) {
        const dir = k === K.WR ? [1, 0] : k === K.WL ? [-1, 0] : [0, -1];
        const hot = k === K.UP && TH[themeAtRow(r)].deco === 'mantle';
        parts.push({ x: c * T + Math.random() * T, y: r * T + Math.random() * T, vx: dir[0] * 170, vy: dir[1] * 150, life: 0.45, max: 0.45, col: hot ? (Math.random() < 0.5 ? '#ff7a2a' : '#ffd060') : 'rgba(240,250,255,0.6)', g: 0, sz: 1, streak: dir });
      }
    }
    for (let r = r0; r <= r1; r++) {
      const [l, rr] = world.inner[r];
      const k = S.tileAt(world, l + 1, r);
      if (k !== K.WR && k !== K.WL) continue;
      const d = k === K.WR ? 1 : -1, y = r * T - sy + 8, off = Math.floor(now * 20) % 8;
      b.fillStyle = 'rgba(255,255,255,0.18)';
      for (let x = l * T + 4 + off * d; x < (rr + 1) * T - 8; x += 32) { const xx = x + ox; b.fillRect(xx, y, 5, 1); b.fillRect(xx + (d > 0 ? 3 : 0), y - 1, 2, 1); b.fillRect(xx + (d > 0 ? 3 : 0), y + 1, 2, 1); }
    }
    // 환경 파티클
    const rndX = () => (il + Math.random() * (ir - il + 1)) * T;
    const deco = TH[camTh].deco;
    if ((deco === 'ice' || deco === 'cloud' || deco === 'strato') && Math.random() < dtR * 14) parts.push({ x: rndX(), y: sy - 4, vx: (Math.random() - 0.5) * 12, vy: 16 + Math.random() * 14, life: 7, max: 7, col: 'rgba(240,248,255,0.85)', g: 0, sz: 1 });
    if ((deco === 'spike' || deco === 'hell') && Math.random() < dtR * (deco === 'hell' ? 16 : 6)) parts.push({ x: rndX(), y: sy + lh + 2, vx: (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 20, life: 6, max: 6, col: deco === 'hell' ? (Math.random() < 0.5 ? '#ff5a1a' : '#ffb040') : '#ff7a3c', g: 0, sz: 1 });
    if ((deco === 'cave' || deco === 'forest' || deco === 'spring' || deco === 'space') && Math.random() < dtR * 5) parts.push({ x: rndX(), y: sy + Math.random() * lh, vx: (Math.random() - 0.5) * 6, vy: -3 - Math.random() * 4, life: 3, max: 3, col: deco === 'cave' ? '#5cf2c8' : deco === 'spring' ? '#ff86d6' : deco === 'space' ? '#c9a2ff' : '#fff2b0', g: 0, sz: 1, blink: true });
    if ((deco === 'stars' || deco === 'comet' || deco === 'binary' || deco === 'alien') && Math.random() < dtR * 6) parts.push({ x: rndX(), y: sy + Math.random() * lh, vx: 0, vy: 0, life: 1.6, max: 1.6, col: deco === 'alien' ? '#fff0b0' : '#ffffff', g: 0, sz: 1, blink: true });
    if ((deco === 'nebula' || deco === 'core') && Math.random() < dtR * 10) parts.push({ x: rndX(), y: sy + Math.random() * lh, vx: (Math.random() - 0.5) * 10, vy: -4 - Math.random() * 6, life: 4, max: 4, col: deco === 'core' ? '#c0f0ff' : (Math.random() < 0.5 ? '#ff9ae0' : '#c08aff'), g: 0, sz: 1, blink: true });
    if ((deco === 'mantle' || deco === 'outercore') && Math.random() < dtR * 12) parts.push({ x: rndX(), y: sy + lh + 2, vx: (Math.random() - 0.5) * 8, vy: -18 - Math.random() * 22, life: 6, max: 6, col: deco === 'mantle' ? (Math.random() < 0.5 ? '#ff5a1a' : '#ffb040') : '#fff0a0', g: 0, sz: 1 });
    if (deco === 'crust' || deco === 'crust2') { if (Math.random() < dtR * 3) parts.push({ x: rndX(), y: sy - 2, vx: 0, vy: 0, life: 2, max: 2, col: 'rgba(200,170,130,0.7)', g: 300, sz: 1 }); }
    if (deco === 'cave' && Math.random() < dtR * 2) parts.push({ x: rndX(), y: sy - 2, vx: 0, vy: 0, life: 2, max: 2, col: 'rgba(150,200,255,0.7)', g: 500, sz: 1 }); // 물방울
    for (const p of world.plats) drawPlat(p, sy, now);
    drawSpaceObjs(sy, now);
    drawGoal(sy, now);

    // 조준
    const pv = pullVec();
    const aiming = pv && P.grounded && !P.won && !lift;
    let k = 0;
    if (aiming) {
      const len = Math.hypot(pv.x, pv.y); k = Math.min(1, len / S.C.MAXPULL);
      if (k >= 0.98) fx.hold += dtR; else fx.hold = 0;
      if (len >= S.C.MINPULL) {
        const f = Math.min(len, S.C.MAXPULL) / S.C.MAXPULL * S.C.VMAX / len;
        let vx = -pv.x * f, vy = -pv.y * f, x = P.x + PS / 2, y = P.y + PS / 2;
        for (let i = 1; i <= 8; i++) {
          for (let j = 0; j < 4; j++) { vy += S.C.G * 0.012; x += vx * 0.012; y += vy * 0.012; }
          b.fillStyle = `rgba(255,255,255,${0.2 + (1 - i / 9) * 0.7})`;
          const s = i < 3 ? 2 : 1;
          b.fillRect(Math.round(x + ox - s / 2), Math.round(y - sy - s / 2), s, s);
        }
        const gx = Math.round(P.x + ox - 4), gy = Math.round(P.y - sy - 10);
        b.fillStyle = '#141522'; b.fillRect(gx, gy, 20, 4);
        b.fillStyle = '#2a2c40'; b.fillRect(gx + 1, gy + 1, 18, 2);
        const full = fx.hold > 0.1 && Math.floor(now * 12) % 2;
        b.fillStyle = full ? '#ffffff' : k < 0.5 ? '#79d257' : k < 0.85 ? '#ffd34e' : '#ff5a5a'; b.fillRect(gx + 1, gy + 1, Math.round(18 * k), 2);
        b.fillStyle = 'rgba(255,255,255,0.5)'; b.fillRect(gx + 1, gy + 1, Math.round(18 * k), 1);
      }
    } else fx.hold = 0;
    drawLiftBeam(b, ox, sy, now);
    // 플레이어 빛
    b.globalCompositeOperation = 'lighter'; b.globalAlpha = lift ? 0.8 : 0.35;
    b.drawImage(glowSprite(lift ? '#ffd34e' : '#dfe8ff', lift ? 40 : 26), Math.round(P.x + PS / 2 + ox - (lift ? 40 : 26)), Math.round(P.y + PS / 2 - sy - (lift ? 40 : 26)));
    b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
    for (let i = trail.length - 1; i >= 0; i--) {
      const tr = trail[i]; tr.life -= dtR; if (tr.life <= 0) { trail.splice(i, 1); continue; }
      drawBlob(tr.x + PS / 2 + ox, tr.y + PS / 2 - sy, 0, 0.8, 0.8, [0, 0], 0, tr.red ? ['#ff8a3a', '#ff5a1a', '#ffd34e'] : ['#ffffff', '#cfd6ec', '#ffffff'], tr.life / 0.2 * 0.35, true);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i]; rg.life -= dtR; rg.r += dtR * 70; if (rg.life <= 0) { rings.splice(i, 1); continue; }
      b.fillStyle = rg.col || 'rgba(255,255,255,0.7)'; b.globalAlpha = rg.life / 0.35;
      const x = Math.round(rg.x + ox), y = Math.round(rg.y - sy), r = Math.round(rg.r);
      b.fillRect(x - r, y - 1, 3, 1); b.fillRect(x + r - 2, y - 1, 3, 1); b.fillRect(x - r + 2, y - 2, 2, 1); b.fillRect(x + r - 3, y - 2, 2, 1);
      b.globalAlpha = 1;
    }
    // 플레이어
    let ang = 0, ssx = 1, ssy = 1, look = [0, 0], eyeH = 2;
    let cx = P.x + PS / 2, cy = P.y + PS / 2;
    if (aiming && Math.hypot(pv.x, pv.y) > 2) {
      ang = Math.atan2(pv.y, pv.x);
      ssx = 1 + 0.5 * k; ssy = 1 - 0.28 * k;
      cx += Math.cos(ang) * 2.5 * k; cy += Math.sin(ang) * 2.5 * k;
      look = [-Math.cos(ang), -Math.sin(ang)];
      if (k > 0.65) eyeH = 1;
    } else if (lift) {
      ssx = 0.85; ssy = 1.2; eyeH = 2; look = [0, -1];
    } else if (!P.grounded) {
      const v = Math.hypot(P.vx, P.vy), s = Math.min(1, v / 900) * 0.3;
      if (v > 1) { ang = Math.atan2(P.vy, P.vx); ssx = 1 + s; ssy = 1 - s * 0.6; look = [P.vx / (v + 1), P.vy / (v + 1)]; }
      const q = fx.q; ssy *= 1 - q * 0.5; ssx *= 1 + q * 0.3;
      if (P.vy > 500) eyeH = 3;
    } else {
      const breathe = Math.sin(now * 3) * 0.025;
      const q = Math.max(-0.6, Math.min(0.75, fx.q + breathe)), qx = Math.max(-0.5, Math.min(0.5, fx.qx));
      ssx = 1 + q * 0.55 - qx * 0.5; ssy = 1 - q + qx * 0.4;
      look = [Math.sin(now * 0.7) > 0.6 ? 0.6 : Math.sin(now * 0.7) < -0.6 ? -0.6 : 0, 0];
    }
    if (P.grounded) {
      const c = Math.cos(ang), s = Math.sin(ang);
      const m01 = c * s * (ssx - ssy), m11 = s * s * ssx + c * c * ssy;
      const hy = 6 * (Math.abs(m01) + Math.abs(m11));
      cy = aiming ? P.y + PS - hy : Math.min(cy, P.y + PS - hy);
    }
    // 끝까지 당긴 채 1.5초 넘으면 덜덜 떤다
    if (aiming && fx.hold > 0.1) {
      const amp = Math.min(1.6, 0.6 + (fx.hold - 0.1) * 0.8);
      cx += Math.round((Math.random() - 0.5) * 2 * amp); cy += Math.round((Math.random() - 0.5) * 2 * amp * 0.6);
      fx.rattle -= dtR; if (fx.rattle <= 0) { fx.rattle = 0.07; sfx.rattle(); }
      if (Math.random() < dtR * 10) part(P.x + PS / 2 + (Math.random() - 0.5) * 14, P.y + 2, (Math.random() - 0.5) * 30, -20 - Math.random() * 20, 0.3, '#ffffff', 100);
      eyeH = 1;
    }
    fx.blink -= dtR; if (fx.blink < -0.12) fx.blink = 2 + Math.random() * 3;
    if (fx.blink < 0 && eyeH < 3) eyeH = 1;
    const fill = lift ? ['#fff3c0', '#ffd34e', '#ffffff'] : fx.flash > 0 ? ['#ffb0b0', '#ff8a8a', '#ffd8d8'] : ['#f7f7f2', '#d3d7e3', '#ffffff'];
    if (P.grounded) { b.fillStyle = 'rgba(0,0,0,0.3)'; b.fillRect(Math.round(P.x + ox), Math.round(P.y + PS - sy), PS, 1); }
    drawBlob(cx + ox, cy - sy, ang, ssx, ssy, look, eyeH, fill);
    // 파티클
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dtR; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.g * dtR; p.x += p.vx * dtR; p.y += p.vy * dtR;
      const x = Math.round(p.x + ox), y = Math.round(p.y - sy);
      if (y < -10 || y > lh + 10) { if (p.life < p.max - 0.5) parts.splice(i, 1); continue; }
      let a = Math.min(1, p.life / p.max * 1.6);
      if (p.blink) a *= 0.4 + 0.6 * Math.abs(Math.sin(p.life * 5));
      b.globalAlpha = a;
      if (p.item) { // 떨어진 블록 아이템 (작은 정육면체)
        const bob = Math.round(Math.sin(now * 6 + p.spin));
        b.fillStyle = '#141522'; b.fillRect(x - 1, y - 1 + bob, 6, 6);
        b.fillStyle = p.col; b.fillRect(x, y + bob, 4, 4);
        b.fillStyle = 'rgba(255,255,255,0.35)'; b.fillRect(x, y + bob, 4, 1);
      } else {
        b.fillStyle = p.col;
        if (p.streak) b.fillRect(x, y, p.streak[0] ? 5 : 1, p.streak[1] ? 5 : 1);
        else b.fillRect(x, y, p.sz, p.sz);
      }
    }
    b.globalAlpha = 1;
    if (!P.grounded && P.vy > 650) {
      const a = Math.min(0.5, (P.vy - 600) / 500);
      b.fillStyle = lift ? `rgba(255,220,110,${a})` : `rgba(255,255,255,${a})`;
      for (let i = 0; i < 10; i++) { const x = Math.floor(Math.random() * lw), y = Math.floor(Math.random() * lh); b.fillRect(x, y, 1, 6 + Math.floor(Math.random() * 10)); }
    }
    if (deco === 'hell') { b.fillStyle = `rgba(255,40,10,${0.06 + 0.03 * Math.sin(now * 2)})`; b.fillRect(0, 0, lw, lh); }
    b.fillStyle = vign; b.fillRect(0, 0, lw, lh);
    if (aim) {
      const ax = toBufX(aim.sx), ay = toBufY(aim.sy), bx = toBufX(aim.cx), by = toBufY(aim.cy);
      const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.floor(d / 4));
      b.fillStyle = P.grounded ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.18)';
      for (let i = 0; i <= n; i++) b.fillRect(Math.round(ax + (bx - ax) * i / n), Math.round(ay + (by - ay) * i / n), 1, 1);
      b.fillRect(Math.round(ax) - 2, Math.round(ay), 5, 1); b.fillRect(Math.round(ax), Math.round(ay) - 2, 1, 5);
      b.fillRect(Math.round(bx) - 1, Math.round(by) - 1, 3, 3);
    }
    ctx.fillStyle = '#0e0f1a'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(buf, 0, 0, lw, lh, offX, offY, lw * scale, lh * scale);
  }

  // ---------- 루프 ----------
  let last = performance.now();
  function frame(now) {
    const dtR = Math.min(0.1, (now - last) / 1000); last = now;
    if (!paused) {
      acc += dtR; let n = 0;
      while (acc >= DT && n < 30 && !paused) { simStep(); acc -= DT; n++; }
    }
    if (bannerT > 0) { bannerT -= dtR; if (bannerT <= 0) $('banner').classList.remove('on'); }
    if (toastT > 0) { toastT -= dtR; if (toastT <= 0) $('toast').classList.remove('on'); }
    updHud();
    render(now / 1000, dtR);
    requestAnimationFrame(frame);
  }
  camX = (world.inner[world.floorRow][0] + world.inner[world.floorRow][1] + 1) / 2 * T - lw / 2;
  if (TEST) { // 에디터 테스트 플레이
    newGame(); showScreen(null); ls.del(SAVE);
    if (TEST.r > 0) { P.x = TEST.c * T + (T - PS) / 2; P.y = (TEST.r + 1) * T - PS; P.grounded = false; P.launchY = P.y; P.peakY = P.y; camY = clampCam(P.y - lh * 0.55); }
    $('hint').classList.remove('on');
    toast('테스트 플레이', false, '#7fc8ff', '저장 안 됨 · 에디터에서 고치고 새로고침');
    document.title = '테스트 — again';
  }
  requestAnimationFrame(frame);
  setInterval(() => { if (started && !paused && P.grounded && !stats.won && !lift) save(); }, 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && started && !paused && !lift) save(); });

  // ---------- 테스트 훅 ----------
  window.__tc = {
    world, S, lamps, broken,
    get P() { return P; }, get t() { return t; }, get stats() { return stats; }, get mode() { return mode; },
    get hell() { return { hellOpen, lift: !!lift, chain }; },
    start() { newGame(); showScreen(null); paused = false; },
    pause(v = true) { paused = v; },
    launch(dx, dy) { const ok = S.launch(P, dx, dy); if (ok) stats.jumps++; return ok; },
    step(n = 1) { for (let i = 0; i < n; i++) simStep(); },
    teleport(zone, rowFromTop = 22) {
      const z = zone < 0 ? world.hell : world.zones[zone]; P = S.newPlayer(world);
      for (let r = Math.floor(z.y0 / T) + rowFromTop; r < world.rows; r++) { const [l, rr] = world.inner[r]; for (let c = l; c <= rr; c++) {
        if (isSol(c, r) && isAirish(c, r - 1) && inInner(c, r - 1)) { P.x = c * T + 2; P.y = r * T - PS; camY = clampCam(P.y - lh * 0.55); return { c, r }; }
      } }
    },
    setPos(x, y) { P = S.newPlayer(world); P.x = x; P.y = y; camY = clampCam(P.y - lh * 0.55); },
    triggerHell, practice: startPractice, setUnlock,
    get cam() { return { camY, camX, lw, lh, scale }; },
  };
})();
