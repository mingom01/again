// 맵 생성기: node tools/genmap.js [seed]  → levels.js 덮어씀
// - 발판은 서로 겹쳐 쌓이지 않게 → 실수하면 길게 떨어진다
// - 위로 갈수록 탑이 넓어지는 깔때기 모양, 구역 경계 벽은 경사면이라 떨어지면 안쪽으로 미끄러진다
// - 맨 아래 바닥 밑에는 지옥
const fs = require('fs');
const path = require('path');
const SEED = +(process.argv[2] || 7);
let s = SEED >>> 0;
const rnd = () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; s ^= s >>> 13; return (s >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
// 검증기(solve)가 못 넘는 발판은 순하게(얼음·가시·바람 제거). 난수 소비는 그대로라 나머지 맵은 안 바뀜
const TAME = new Set(((process.env.TAME !== undefined ? process.env.TAME : (fs.existsSync(path.join(__dirname, 'tame.json')) ? require('./tame.json').join(',') : '')) || '').split(',').filter(Boolean).map(Number));

const FW = 38, ZROWS = 30;
const ZONES = [
  { name: '지하 동굴', sub: '저 위에 빛이 있다', theme: 0, w: 18, lw: [4, 5], d: [5, 9] },
  { name: '가시 굴', sub: '닿으면 튕겨 나간다', theme: 1, w: 18, lw: [3, 4], d: [5, 10], spikes: true },
  { name: '얼음 동굴', sub: '멈추지 않는 바닥', theme: 2, w: 20, lw: [4, 5], d: [5, 9], ice: true },
  { name: '톱니 공장', sub: '발판은 기다려 주지 않는다', theme: 3, w: 22, lw: [3, 4], d: [5, 9], moving: true },
  { name: '지상의 숲', sub: '드디어 하늘이 보인다', theme: 4, w: 24, lw: [3, 4], d: [6, 11] },
  { name: '바람 협곡', sub: '바람이 등을 밀어 준다', theme: 5, w: 26, lw: [4, 4], d: [5, 10], wind: true },
  { name: '스프링 탑', sub: '분홍 패드를 밟으면 높이 튀어오른다', theme: 6, w: 28, lw: [3, 4], d: [5, 10], pads: true },
  { name: '구름 계단', sub: '구름 위를 걷는다', theme: 7, w: 30, lw: [3, 4], d: [6, 11], chaos: true },
  { name: '성층권', sub: '공기가 얇아진다', theme: 8, w: 32, lw: [3, 4], d: [6, 11], wind: true, ice: true },
  { name: '궤도 정거장', sub: '지구가 내려다보인다', theme: 9, w: 34, lw: [3, 3], d: [6, 11], moving: true, pads: true },
  { name: '달 표면', sub: '조용하고, 차갑다', theme: 10, w: 36, lw: [3, 3], d: [6, 11], spikes: true },
  { name: '우주의 끝', sub: '떨어지면 끝까지', theme: 11, w: 38, lw: [2, 3], d: [7, 11], summit: true },
];
const TOTAL = ZONES.length * ZROWS;
const zoneOf = b => Math.min(ZONES.length - 1, Math.floor(b / ZROWS));
const bounds = b => { const w = ZONES[zoneOf(b)].w, l = (FW - w) / 2; return [l, l + w - 1]; };
const grid = [];
for (let b = 0; b < TOTAL; b++) { const [l, r] = bounds(b); grid.push(Array.from({ length: FW }, (_, c) => c < l || c > r ? '#' : '.')); }
const get = (b, c) => (b < 0 || b >= TOTAL || c < 0 || c >= FW) ? '#' : grid[b][c];
const put = (b, c, ch) => { if (b >= 0 && b < TOTAL && c >= 0 && c < FW) grid[b][c] = ch; };
for (let c = 0; c < FW; c++) put(0, c, '#');
// 구역 경계 경사면
for (let z = 1; z < ZONES.length; z++) {
  const dw = (ZONES[z].w - ZONES[z - 1].w) / 2; if (dw <= 0) continue;
  const b0 = z * ZROWS, l = (FW - ZONES[z].w) / 2, r = l + ZONES[z].w - 1;
  for (let i = 0; i < dw; i++) {
    for (let k = 0; k < dw - 1 - i; k++) { put(b0 + i, l + k, '#'); put(b0 + i, r - k, '#'); }
    put(b0 + i, l + dw - 1 - i, '('); put(b0 + i, r - (dw - 1 - i), ')');
  }
}
const ledges = [{ b: 0, c0: 0, c1: FW - 1, static: true }];
function dropDepth(b, c0, c1) {
  let best = b;
  for (const L of ledges) {
    if (!L.static || L.b >= b) continue;
    if (L.c1 >= c0 - 1 && L.c0 <= c1 + 1) best = Math.min(best, b - L.b);
  }
  return best;
}

let b = 5, prev = { b: 0, c0: 10, c1: 27 };
let movingToggle = 0;
while (b < TOTAL - 4) {
  const z = ZONES[zoneOf(b)];
  const [lo, hi] = bounds(b);
  let w = ri(z.lw[0], z.lw[1]);
  let kind = 'stone';
  if (z.ice) kind = rnd() < (z.wind ? 0.4 : 0.8) ? 'ice' : 'stone';
  if (z.moving) kind = (movingToggle++ % 2 === 0) ? 'move' : (z.pads && rnd() < 0.5 ? 'pad' : 'stone');
  else if (z.pads) kind = rnd() < 0.6 ? 'pad' : 'stone';
  if (z.chaos) kind = pick(['stone', 'ice', 'move', 'stone', 'spikeunder', 'pad']);
  if (kind === 'spikeunder' && prev.kind === 'pad') kind = 'stone'; // 패드 바로 위 가시 천장 금지
  if (kind === 'move') w = 3;
  const cands = [];
  for (let c0 = lo; c0 + w - 1 <= hi; c0++) {
    const c1 = c0 + w - 1, cen = (c0 + c1) / 2, pc = (prev.c0 + prev.c1) / 2;
    const dist = Math.abs(cen - pc);
    let ok = true;
    for (let c = c0 - 1; c <= c1 + 1; c++) for (let bb = b - 1; bb <= b + 2; bb++) { const g = get(bb, c); if (g === '(' || g === ')') ok = false; }
    for (let c = c0; c <= c1; c++) if (get(b, c) !== '.' || get(b + 1, c) !== '.') ok = false;
    if (!ok) continue;
    if (prev.b > 0) {
      if (dist < z.d[0] || dist > z.d[1]) continue;
      if (!(c1 < prev.c0 - 1 || c0 > prev.c1 + 1)) continue;
    } else if (c0 < lo + 5) continue;
    let score = Math.min(70, dropDepth(b, c0, c1)) + rnd() * 8;
    if (c0 === lo || c1 === hi) score += 3;
    if (prev.kind === 'pad' && dist <= 6) score += 40; // 패드 다음 발판은 패드로 닿는 거리 우선
    cands.push({ c0, c1, score });
  }
  if (!cands.length) { b += 1; continue; }
  cands.sort((a, q) => q.score - a.score);
  const C = cands[0];
  // 패드는 다음 발판 쪽 끝에 둔다 (패드로 뛰어오른 방향 그대로 다음 발판에 닿게)
  if (prev.kind === 'pad' && prev.pad !== undefined) {
    const side = (C.c0 + C.c1) / 2 < (prev.c0 + prev.c1) / 2 ? prev.c0 : prev.c1;
    if (side !== prev.pad) { put(prev.b + 1, prev.pad, '.'); put(prev.b + 1, side, 'B'); prev.pad = side; }
  }
  const tame = TAME.has(b);
  if (tame && (kind === 'ice' || kind === 'spikeunder')) kind = 'stone';
  const L = { b, c0: C.c0, c1: C.c1, static: kind !== 'move', kind };
  ledges.push(L);
  const ch = kind === 'ice' ? '=' : kind === 'move' ? 'M' : '#';
  for (let c = C.c0; c <= C.c1; c++) put(b, c, ch);
  if (kind === 'pad') { const pc = rnd() < 0.5 ? C.c0 : C.c1; put(b + 1, pc, 'B'); L.pad = pc; }
  const spk = kind === 'spikeunder' || (z.spikes && rnd() < 0.55);
  if (spk && !tame && prev.kind !== 'pad') for (let c = C.c0; c <= C.c1; c++) if (get(b - 1, c) === '.') put(b - 1, c, 'v');
  if (z.spikes && w >= 4 && rnd() < 0.5) { const sc = rnd() < 0.5 ? C.c0 : C.c1; if (!tame) put(b + 1, sc, '^'); }
  if ((z.wind || (z.chaos && rnd() < 0.3)) && prev.b > 0) {
    const toRight = (C.c0 + C.c1) / 2 > (prev.c0 + prev.c1) / 2;
    const helpful = z.chaos ? rnd() < 0.5 : rnd() < 0.8;
    const ch2 = (toRight === helpful) ? 'r' : 'l';
    if (!tame) for (const rb of [b - 3, b - 2]) for (let c = 0; c < FW; c++) if (get(rb, c) === '.') put(rb, c, ch2);
  }
  prev = L;
  let gap = 5;
  if (kind === 'pad') gap = 9 + ri(0, 1);
  if (z.wind && rnd() < 0.35) gap = 6;
  b += gap;
}
// 정상 깃발 발판
{
  const [lo, hi] = bounds(TOTAL - 1);
  const pc = (prev.c0 + prev.c1) / 2, mid = (lo + hi) / 2;
  const c0 = pc < mid ? Math.round(pc) + 6 : Math.round(pc) - 9;
  const gb = Math.min(Math.max(prev.b + 5, TOTAL - 4), TOTAL - 3);
  for (let c = c0; c < c0 + 4; c++) put(gb, c, '#');
  put(gb + 1, c0 + 1, 'G');
}
// 가시 굴·달 표면: 벽 가시
for (const zi of [1, 10]) for (let b2 = zi * ZROWS + 2; b2 < (zi + 1) * ZROWS - 1; b2++) {
  const [lo, hi] = bounds(b2);
  if (rnd() < 0.16 && get(b2, lo) === '.' && get(b2 - 1, lo) === '.' && get(b2 + 1, lo) === '.') put(b2, lo, '>');
  if (rnd() < 0.16 && get(b2, hi) === '.' && get(b2 - 1, hi) === '.' && get(b2 + 1, hi) === '.') put(b2, hi, '<');
}

// ---------- 지옥 ----------
const HW = 18, HROWS = 44, HL = (FW - HW) / 2, HR = HL + HW - 1;
const hell = []; for (let i = 0; i < HROWS; i++) hell.push(Array.from({ length: FW }, (_, c) => c < HL || c > HR ? '#' : '.'));
const hget = (hb, c) => { const r = HROWS - 1 - hb; return (r < 0 || r >= HROWS || c < 0 || c >= FW) ? '#' : hell[r][c]; };
const hput = (hb, c, ch) => { const r = HROWS - 1 - hb; if (r >= 0 && r < HROWS && c >= 0 && c < FW) hell[r][c] = ch; };
// 맨 위 받침 (양 끝 2칸이 뚫려 있음)
for (let c = HL + 3; c <= HR - 3; c++) hput(HROWS - 3, c, "#");
{
  let hp = { c0: HL + 6, c1: HL + 11 }, hb = 5;
  const hLedges = [];
  while (hb <= 35) {
    const last = hb + 5 > 35;
    const w = 4;
    let cands = [];
    for (let relax = 0; relax < 5 && !cands.length; relax++) for (let c0 = HL; c0 + w - 1 <= HR; c0++) {
      const c1 = c0 + w - 1, dist = Math.abs((c0 + c1) / 2 - (hp.c0 + hp.c1) / 2);
      if (dist < 4 - relax * 2 || dist > 8 + relax * 3) continue;
      if (!(c1 < hp.c0 - 1 || c0 > hp.c1 + 1)) continue;
      if (last && !(c0 >= HL + 3 && c0 <= HL + 4) && !(c1 <= HR - 3 && c1 >= HR - 4)) continue;
      let depth = hb;
      for (const L of hLedges) if (L.c1 >= c0 - 1 && L.c0 <= c1 + 1) depth = Math.min(depth, hb - L.hb);
      cands.push({ c0, c1, score: depth + rnd() * 6 });
    }
    cands.sort((a, q) => q.score - a.score);
    const C = cands[0];
    const kind = last ? 'stone' : pick(['stone', 'stone', 'ice', 'stone', 'spikeunder', 'stone']);
    for (let c = C.c0; c <= C.c1; c++) hput(hb, c, kind === 'ice' ? '=' : '#');
    if (kind === 'spikeunder') for (let c = C.c0; c <= C.c1; c++) hput(hb - 1, c, 'v');
    // 역풍
    if (!last && rnd() < 0.15) {
      const toRight = (C.c0 + C.c1) / 2 > (hp.c0 + hp.c1) / 2;
      for (const rb of [hb - 3]) for (let c = HL; c <= HR; c++) if (hget(rb, c) === '.') hput(rb, c, toRight ? 'l' : 'r');
    }
    hLedges.push({ hb, c0: C.c0, c1: C.c1 });
    hp = C; hb += 5;
  }
  // 벽 가시
  for (let hb2 = 3; hb2 < HROWS - 6; hb2++) {
    if (rnd() < 0.05 && hget(hb2, HL) === '.' && hget(hb2 + 1, HL) === '.' && hget(hb2 - 1, HL) === '.') hput(hb2, HL, '>');
    if (rnd() < 0.05 && hget(hb2, HR) === '.' && hget(hb2 + 1, HR) === '.' && hget(hb2 - 1, HR) === '.') hput(hb2, HR, '<');
  }
}

// ---------- 출력 ----------
const out = ZONES.map((z, zi) => {
  const rows = [];
  for (let bb = (zi + 1) * ZROWS - 1; bb >= zi * ZROWS; bb--) rows.push(grid[bb].join(''));
  return { name: z.name, sub: z.sub, theme: z.theme, w: z.w, rows };
});
const esc = r => r.replace(/\\/g, '\\\\');
let src = `// again 맵 — tools/genmap.js ${SEED} 로 생성 (손으로 고쳐도 됨)\n`;
src += `// . 빈칸  # 돌  = 얼음  ^ v < > 가시(뾰족한 방향)  B 점프 패드  M 움직이는 발판(가로)\n// r l 바람(오른쪽/왼쪽)  u 상승 기류  ( ) 벽 경사면  G 정상 깃발\n`;
src += `(function (root) {\n  const ZONES = [\n`;
for (const z of out) {
  src += `    { name: '${z.name}', sub: '${z.sub}', theme: ${z.theme}, w: ${z.w}, rows: [\n`;
  for (const r of z.rows) src += `      '${esc(r)}',\n`;
  src += `    ] },\n`;
}
src += `  ];\n  const HELL = { name: '지옥', sub: '맨 위 받침에 오르면 빛이 끌어올려 준다', theme: 12, w: ${HW}, rows: [\n`;
for (const r of hell) src += `      '${r.join('')}',\n`;
src += `  ] };\n  const FULL = ${FW}, SKY_ROWS = 10;\n  const api = { ZONES, HELL, FULL, SKY_ROWS };\n  if (typeof module !== 'undefined') module.exports = api; else root.AgainLevels = api;\n})(this);\n`;
{
  const target = process.env.OUT || path.join(__dirname, '..', 'levels.js');
  // 에디터로 직접 만든 맵은 보호
  if (!process.env.OUT && !process.argv.includes('--force') && fs.existsSync(target) && fs.readFileSync(target, 'utf8').includes('(custom)')) {
    console.error('levels.js 는 맵 에디터로 수정한 맵이라 덮어쓰지 않았어요. 정말 새로 만들려면 --force');
    process.exit(2);
  }
  fs.writeFileSync(target, src);
}
console.log('ledges', ledges.length);
if (process.env.LEDGES) fs.writeFileSync(process.env.LEDGES, JSON.stringify({ TOTAL, ledges: ledges.map(L => ({ b: L.b, c0: L.c0, c1: L.c1, kind: L.kind })) }));
if (process.argv.includes('--print')) {
  for (let zi = ZONES.length - 1; zi >= 0; zi--) { console.log('--', ZONES[zi].name); for (const r of out[zi].rows) console.log(r); }
  console.log('-- 지옥'); for (const r of hell) console.log(r.join(''));
}
