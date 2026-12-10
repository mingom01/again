// again 물리 시뮬 — 브라우저와 node(솔버) 공용
(function (root) {
  const T = 16;
  const C = {
    G: 1000, VMAX: 560, MAXPULL: 72, MINPULL: 7, PS: 12,
    MAXFALL: 900, WALL_BOUNCE: 0.5, CEIL_BOUNCE: 0.15,
    ICE_FRIC: 140, ICE_KEEP: 0.85, PAD_V: 640, WIND: 480, UPDRAFT: 1500,
    SPIKE_V: 300, PLAT_SPEED: 42, PLAT_RANGE: 6, SLOPE_E: 0.15, DT: 1 / 120,
    STAR_V: 470, STAR_R: 7, ORBIT_R: 26, ORBIT_W: 1.5, COMET_SPEED: 95, COMET_RANGE: 12,
    ORB_R: 88, ORB_G: 1700, NEB_G: 0.4,
  };
  // 타일 코드
  const AIR = 0, STONE = 1, ICE = 2, SP_U = 3, SP_D = 4, SP_L = 5, SP_R = 6, PAD = 7, WR = 8, WL = 9, UP = 10, GOAL = 11, SLL = 12, SLR = 13, NEB = 14;
  // ( : 왼쪽 벽 경사 (왼쪽 아래가 꽉 참, 오른쪽 위를 봄)   ) : 오른쪽 벽 경사
  const CH = { '.': AIR, '#': STONE, '=': ICE, '^': SP_U, 'v': SP_D, '<': SP_L, '>': SP_R, 'B': PAD, 'r': WR, 'l': WL, 'u': UP, 'G': GOAL, 'M': AIR, '(': SLL, ')': SLR, '~': NEB, '*': AIR, '+': AIR, '@': AIR };
  // * 도는 별 (닿으면 튕겨 나감)  + 혜성 (가로로 오가는 별)  @ 중력 구슬 (끌어당김)  ~ 성운 (중력 약함)
  const FLOOR_EXTRA = 2, HELL_FLOOR = 3;

  function buildWorld(L) {
    const FW = L.FULL; // 안쪽 최대 폭
    const COLS = FW + 2;
    const lines = [], zoneOfRow = [], widthOfRow = [], zones = [];
    const top = L.ZONES[L.ZONES.length - 1];
    const pad = (w, fill) => { const l = (FW - w) / 2; return '#'.repeat(l) + fill.repeat(w) + '#'.repeat(FW - w - l); };
    for (let i = 0; i < L.SKY_ROWS; i++) { lines.push(pad(top.w, '.')); zoneOfRow.push(L.ZONES.length - 1); widthOfRow.push(top.w); }
    for (let z = L.ZONES.length - 1; z >= 0; z--) {
      const Z = L.ZONES[z];
      const y0 = lines.length;
      Z.rows.forEach((r, i) => {
        if (r.length !== FW) throw new Error(`zone ${z} row ${i} len ${r.length}`);
        lines.push(r); zoneOfRow.push(z); widthOfRow.push(Z.w);
      });
      zones[z] = { i: z, name: Z.name, sub: Z.sub, theme: Z.theme, w: Z.w, y0: y0 * T, y1: lines.length * T };
    }
    const floorRow = lines.length - 1; // 1구역 맨 아래줄 = 바닥
    for (let i = 0; i < FLOOR_EXTRA; i++) { lines.push('#'.repeat(FW)); zoneOfRow.push(0); widthOfRow.push(L.ZONES[0].w); }
    let hell = null;
    if (L.HELL) {
      const y0 = lines.length;
      L.HELL.rows.forEach((r, i) => { if (r.length !== FW) throw new Error('hell row ' + i); lines.push(r); zoneOfRow.push(-1); widthOfRow.push(L.HELL.w); });
      hell = { i: -1, name: L.HELL.name, sub: L.HELL.sub, theme: L.HELL.theme, w: L.HELL.w, y0: y0 * T, y1: lines.length * T, hell: true };
      for (let i = 0; i < HELL_FLOOR; i++) { lines.push('#'.repeat(FW)); zoneOfRow.push(-1); widthOfRow.push(L.HELL.w); }
    }
    const rows = lines.length;
    const grid = new Uint8Array(rows * COLS);
    const inner = []; // 각 줄의 안쪽 [첫칸, 끝칸] (전체 격자 좌표)
    const plats = [], stars = [], orbs = [];
    let goal = null;
    for (let r = 0; r < rows; r++) {
      const s = '#' + lines[r] + '#';
      const w = widthOfRow[r], l = 1 + (FW - w) / 2;
      inner.push([l, l + w - 1]);
      for (let c = 0; c < COLS; c++) {
        const ch = s[c];
        if (!(ch in CH)) throw new Error('bad char ' + ch);
        grid[r * COLS + c] = CH[ch];
        if (ch === 'G') goal = { x: c * T, y: r * T };
      }
      for (let c = 0; c < COLS; c++) {
        const ch = s[c], cx = c * T + T / 2, cy = r * T + T / 2;
        if (ch === '*') stars.push({ kind: 'orbit', cx, cy, ph: ((c * 7 + r * 13) % 16) / 16 * Math.PI * 2, dir: (c + r) % 2 ? 1 : -1, x: cx, y: cy });
        else if (ch === '+') {
          let lo = c - 1; while (lo > 0 && c - lo <= C.COMET_RANGE && !isSolidCode(CH[s[lo]])) lo--;
          let hi = c + 1; while (hi < COLS - 1 && hi - c <= C.COMET_RANGE && !isSolidCode(CH[s[hi]])) hi++;
          const x0 = (lo + 1) * T + T / 2, x1 = hi * T - T / 2;
          stars.push({ kind: 'comet', x0, range: Math.max(0, x1 - x0), ph: cx - x0, cy, x: cx, y: cy });
        } else if (ch === '@') orbs.push({ x: cx, y: cy });
      }
      for (let c = 0; c < COLS; c++) {
        if (s[c] !== 'M') continue;
        let e = c; while (s[e + 1] === 'M') e++;
        let lo = c - 1; while (lo > 0 && c - lo <= C.PLAT_RANGE && !isSolidCode(CH[s[lo]])) lo--;
        let hi = e + 1; while (hi < COLS - 1 && hi - e <= C.PLAT_RANGE && !isSolidCode(CH[s[hi]])) hi++;
        const wd = (e - c + 1) * T;
        const minX = (lo + 1) * T, maxX = hi * T - wd;
        plats.push({ x0: minX, y: r * T, w: wd, h: 8, range: maxX - minX, phase: c * T - minX, x: c * T, dx: 0 });
        c = e;
      }
    }
    const floorTop = floorRow * T;
    const start = { x: (inner[floorRow][0] + 3) * T + 2, y: floorTop - C.PS };
    return { cols: COLS, rows, grid, plats, stars, orbs, zones, hell, zoneOfRow, widthOfRow, inner, start, goal, floorRow, floorTop,
      floorBottom: (floorRow + 1 + FLOOR_EXTRA) * T, W: COLS * T, H: rows * T };
  }
  function isSolidCode(k) { return k === STONE || k === ICE; }

  function tileAt(w, c, r) {
    if (c < 0 || c >= w.cols) return STONE;
    if (r < 0) return (c < w.inner[0][0] || c > w.inner[0][1]) ? STONE : AIR;
    if (r >= w.rows) return STONE;
    return w.grid[r * w.cols + c];
  }

  function platPos(p, t) {
    if (p.range <= 0) return p.x0;
    const per = p.range * 2;
    let s = (p.phase + t * C.PLAT_SPEED) % per;
    if (s > p.range) s = per - s;
    return p.x0 + s;
  }

  function starPos(st, t) {
    if (st.kind === 'orbit') { const a = st.ph + st.dir * C.ORBIT_W * t; return [st.cx + Math.cos(a) * C.ORBIT_R, st.cy + Math.sin(a) * C.ORBIT_R]; }
    if (st.range <= 0) return [st.x0, st.cy];
    const per = st.range * 2; let q = (st.ph + t * C.COMET_SPEED) % per; if (q > st.range) q = per - q;
    return [st.x0 + q, st.cy];
  }
  function solids(w, x, y, wd, ht, out) {
    out.length = 0;
    const c0 = Math.floor(x / T), c1 = Math.floor((x + wd - 0.001) / T);
    const r0 = Math.floor(y / T), r1 = Math.floor((y + ht - 0.001) / T);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const k = tileAt(w, c, r);
      if (k === STONE || k === ICE) out.push({ x: c * T, y: r * T, w: T, h: T, k });
      else if (k === PAD) {
        const b = { x: c * T + 1, y: r * T + 10, w: 14, h: 6, k };
        if (ov(x, y, wd, ht, b)) out.push(b);
      }
    }
    for (const p of w.plats) {
      const b = { x: p.x, y: p.y, w: p.w, h: p.h, k: 'P', p };
      if (ov(x, y, wd, ht, b)) out.push(b);
    }
    return out;
  }
  function ov(x, y, w, h, b) { return x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y; }

  function newPlayer(w) {
    return { x: w.start.x, y: w.start.y, vx: 0, vy: 0, grounded: true, ground: null, groundY: w.start.y,
      hurt: 0, won: false, airT: 0, peakY: w.start.y, launchY: w.start.y };
  }

  function launch(P, pdx, pdy) {
    if (!P.grounded || P.won) return false;
    const len = Math.hypot(pdx, pdy);
    if (len < C.MINPULL) return false;
    const k = Math.min(len, C.MAXPULL) / C.MAXPULL * C.VMAX / len;
    P.vx = -pdx * k; P.vy = -pdy * k;
    P.grounded = false; P.ground = null; P.airT = 0;
    P.launchY = P.y; P.peakY = P.y;
    return true;
  }

  // 경사면: 밀어내고 미끄러지게
  function slopes(w, P, ev) {
    const PS = C.PS;
    const c0 = Math.floor(P.x / T), c1 = Math.floor((P.x + PS - 0.001) / T);
    const r0 = Math.floor(P.y / T), r1 = Math.floor((P.y + PS - 0.001) / T);
    let hit = false;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const k = tileAt(w, c, r);
      if (k !== SLL && k !== SLR) continue;
      const left = c * T, right = left + T, top = r * T, bottom = top + T;
      if (k === SLR) { // 오른쪽 아래가 꽉 참, 면은 왼쪽 위
        const qx = Math.min(P.x + PS, right), qy = Math.min(P.y + PS, bottom);
        if (qx <= left || qy <= top) continue;
        const s = (qx - left) + (qy - bottom);
        if (s <= 0) continue;
        P.x -= s / 2; P.y -= s / 2;
        const into = P.vx + P.vy;
        if (into > 0) { const d = (1 + C.SLOPE_E) * into / 2; P.vx -= d; P.vy -= d; if (into > 220) ev.push({ t: 'slope', x: P.x, y: P.y, v: into }); }
        hit = true;
      } else { // 왼쪽 아래가 꽉 참, 면은 오른쪽 위
        const qx = Math.max(P.x, left), qy = Math.min(P.y + PS, bottom);
        if (qx >= right || qy <= top) continue;
        const s = (right - qx) + (qy - bottom);
        if (s <= 0) continue;
        P.x += s / 2; P.y -= s / 2;
        const into = P.vy - P.vx;
        if (into > 0) { const d = (1 + C.SLOPE_E) * into / 2; P.vx += d; P.vy -= d; if (into > 220) ev.push({ t: 'slope', x: P.x, y: P.y, v: into }); }
        hit = true;
      }
    }
    return hit;
  }

  const tmp = [];
  function step(w, P, t, ev) {
    const dt = C.DT, PS = C.PS;
    for (const p of w.plats) { const nx = platPos(p, t + dt); p.dx = nx - p.x; p.x = nx; }
    if (w.stars) for (const st of w.stars) { const q = starPos(st, t + dt); st.x = q[0]; st.y = q[1]; }
    if (P.won) return;
    if (P.starCd > 0) P.starCd -= dt;
    if (P.hurt > 0) P.hurt -= dt;

    if (P.grounded) {
      const g = P.ground;
      if (g && g.k === 'P') { P.x += g.p.dx; P.y = g.p.y - PS; }
      if (g && g.k === ICE && Math.abs(P.vx) > 0) {
        const d = Math.min(Math.abs(P.vx), C.ICE_FRIC * dt);
        P.vx -= Math.sign(P.vx) * d;
      } else P.vx = 0;
      if (P.vx || (g && g.k === 'P')) {
        P.x += P.vx * dt;
        for (const b of solids(w, P.x, P.y, PS, PS, tmp)) {
          if (b.k === 'P' && b.p === (g && g.p)) continue;
          if (P.x + PS / 2 < b.x + b.w / 2) P.x = b.x - PS; else P.x = b.x + b.w;
          if (Math.abs(P.vx) > 30) ev.push({ t: 'wall', x: P.x, y: P.y });
          P.vx = -P.vx * 0.3;
        }
      }
      // 딛고 있나? (착지 판정과 똑같은 폭으로 검사해야 모서리에서 떨지 않는다)
      const under = solids(w, P.x, P.y + PS, PS, 1, tmp);
      if (!under.length) { P.grounded = false; P.ground = null; P.vy = 0; P.airT = 0; P.launchY = P.y; P.peakY = P.y; }
      else if (!P.ground || P.ground.k !== under[0].k || (under[0].k === 'P' && under[0].p !== P.ground.p)) {
        const pref = under.find(b => b.k === 'P') || under.find(b => b.k === ICE) || under[0];
        P.ground = pref; if (pref.k === 'P') P.y = pref.y - PS;
      }
    } else {
      P.airT += dt;
      let ax = 0, ay = C.G;
      const cc = Math.floor((P.x + PS / 2) / T), cr = Math.floor((P.y + PS / 2) / T);
      const wk = tileAt(w, cc, cr);
      if (wk === WR) ax = C.WIND; else if (wk === WL) ax = -C.WIND; else if (wk === UP) ay = C.G - C.UPDRAFT; else if (wk === NEB) ay = C.G * C.NEB_G;
      if (w.orbs) for (const o of w.orbs) {
        const dx = o.x - (P.x + PS / 2), dy = o.y - (P.y + PS / 2), d = Math.hypot(dx, dy);
        if (d < C.ORB_R && d > 3) { const f = C.ORB_G * (1 - d / C.ORB_R) / d; ax += dx * f; ay += dy * f; }
      }
      P.vx += ax * dt; P.vy += ay * dt;
      if (P.vy > C.MAXFALL) P.vy = C.MAXFALL;
      if (P.vy < -900) P.vy = -900;
      if (Math.abs(P.vx) > 700) P.vx = Math.sign(P.vx) * 700;
      P.x += P.vx * dt;
      for (const b of solids(w, P.x, P.y, PS, PS, tmp)) {
        if (P.x + PS / 2 < b.x + b.w / 2) P.x = b.x - PS; else P.x = b.x + b.w;
        if (Math.abs(P.vx) > 40) ev.push({ t: 'wall', x: P.x, y: P.y, v: Math.abs(P.vx) });
        P.vx = -P.vx * C.WALL_BOUNCE;
      }
      P.y += P.vy * dt;
      const hits = solids(w, P.x, P.y, PS, PS, tmp).slice();
      for (const b of hits) {
        if (!ov(P.x, P.y, PS, PS, b)) continue;
        if (P.vy > 0 || (b.k === 'P' && P.y + PS / 2 < b.y + b.h / 2)) {
          // 경사면 바로 아래 벽 위(경사 끝 턱)에는 설 수 없음 → 열린 쪽으로 밀어냄
          if (b.k !== 'P' && b.k !== PAD) {
            const above = tileAt(w, Math.floor(b.x / T), Math.floor(b.y / T) - 1);
            if (above === SLR) { P.x = b.x - PS; P.vx = Math.min(P.vx, -30); continue; }
            if (above === SLL) { P.x = b.x + T; P.vx = Math.max(P.vx, 30); continue; }
          }
          P.y = b.y - PS;
          if (b.k === PAD) {
            P.vy = -C.PAD_V; P.vx *= 0.9; P.launchY = P.y; P.peakY = P.y;
            ev.push({ t: 'pad', x: P.x, y: P.y });
            break;
          }
          const fall = P.y - (P.launchY ?? P.y);
          const imp = P.vy;
          P.grounded = true; P.ground = b; P.vy = 0;
          if (b.k === ICE) P.vx *= C.ICE_KEEP; else P.vx = 0;
          ev.push({ t: 'land', x: P.x, y: P.y, v: imp, fall, ice: b.k === ICE });
          break;
        } else {
          P.y = b.y + b.h;
          if (P.vy < -60) ev.push({ t: 'bonk', x: P.x, y: P.y });
          P.vy = Math.abs(P.vy) * C.CEIL_BOUNCE;
        }
      }
      if (!P.grounded) slopes(w, P, ev);
      if (P.y < 0) { P.y = 0; P.vy = Math.abs(P.vy) * 0.2; }
      if (P.y < P.peakY) P.peakY = P.y;
    }
    // 별: 닿으면 별 반대쪽으로 튕겨 나간다
    if (w.stars && !(P.starCd > 0)) for (const st of w.stars) {
      const qx = Math.max(P.x, Math.min(st.x, P.x + PS)), qy = Math.max(P.y, Math.min(st.y, P.y + PS));
      if ((qx - st.x) ** 2 + (qy - st.y) ** 2 > C.STAR_R * C.STAR_R) continue;
      let dx = P.x + PS / 2 - st.x, dy = P.y + PS / 2 - st.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      if (dy > -0.25 && dy < 0.25 && P.grounded) dy = -0.5; // 서 있을 때 맞으면 살짝 띄움
      const n = Math.hypot(dx, dy); dx /= n; dy /= n;
      P.vx = dx * C.STAR_V; P.vy = dy * C.STAR_V;
      if (P.grounded) P.launchY = P.y;
      P.grounded = false; P.ground = null; P.airT = 0; P.starCd = 0.18;
      ev.push({ t: 'star', x: P.x, y: P.y, sx: st.x, sy: st.y });
      break;
    }
    // 가시 & 골
    const c0 = Math.floor(P.x / T), c1 = Math.floor((P.x + PS - 0.01) / T);
    const r0 = Math.floor(P.y / T), r1 = Math.floor((P.y + PS - 0.01) / T);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const k = tileAt(w, c, r);
      if (k === GOAL && ov(P.x, P.y, PS, PS, { x: c * T + 2, y: r * T + 1, w: 12, h: 15 })) {
        P.won = true; ev.push({ t: 'win', x: P.x, y: P.y }); return;
      }
      if (k < SP_U || k > SP_R || P.hurt > 0) continue;
      let b;
      if (k === SP_U) b = { x: c * T + 2, y: r * T + 8, w: 12, h: 8 };
      else if (k === SP_D) b = { x: c * T + 2, y: r * T, w: 12, h: 8 };
      else if (k === SP_L) b = { x: c * T + 7, y: r * T + 2, w: 9, h: 12 };
      else b = { x: c * T, y: r * T + 2, w: 9, h: 12 };
      if (!ov(P.x, P.y, PS, PS, b)) continue;
      const V = C.SPIKE_V;
      if (k === SP_U) { P.vy = -V; P.vx = (P.x + PS / 2 < b.x + b.w / 2 ? -1 : 1) * 110; P.y = Math.min(P.y, b.y - PS); }
      else if (k === SP_D) { P.vy = V * 0.6; P.vx *= 0.5; P.y = Math.max(P.y, b.y + b.h); }
      else if (k === SP_L) { P.vx = -V; P.vy = Math.min(P.vy, -80); P.x = Math.min(P.x, b.x - PS); }
      else { P.vx = V; P.vy = Math.min(P.vy, -80); P.x = Math.max(P.x, b.x + b.w); }
      if (P.grounded) { P.launchY = P.y; }
      P.grounded = false; P.ground = null; P.hurt = 0.25; P.airT = 0;
      ev.push({ t: 'spike', x: P.x, y: P.y });
      return;
    }
  }

  function atRest(P) { return P.grounded && Math.abs(P.vx) < 1; }
  function zoneAt(w, r) { const z = w.zoneOfRow[Math.max(0, Math.min(w.rows - 1, r))]; return z < 0 ? w.hell : w.zones[z]; }

  // 지옥 구멍 범위: 착지 칸(c0..c1)을 반드시 포함, 최소 5칸, 벽에 붙으면 벽까지 (6칸)
  function holeRange(w, c0, c1) {
    const [l, r] = w.inner[w.floorRow];
    const cc = Math.max(l + 3, Math.min(r - 3, Math.round((c0 + c1) / 2)));
    return [Math.max(l, Math.min(c0, cc - 2)), Math.min(r, Math.max(c1, cc + 2))];
  }
  function hellPlatRow(w) { return Math.floor(w.hell.y0 / T) + 2; }
  const api = { starPos, holeRange, hellPlatRow, T, C, buildWorld, newPlayer, launch, step, platPos, tileAt, atRest, solids, zoneAt,
    K: { AIR, STONE, ICE, SP_U, SP_D, SP_L, SP_R, PAD, WR, WL, UP, GOAL, SLL, SLR, NEB } };
  if (typeof module !== 'undefined') module.exports = api; else root.AgainSim = api;
})(this);
