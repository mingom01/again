// 맵 도달 가능성 검사: node tools/solve.js [--hell]
const S = require('../sim.js');
const L = require(process.env.LV || '../levels.js');
const T = S.T;

const { solve: solveCore } = require('./solvecore.js');
const solve = (w, start, isGoal, opts = {}) => solveCore(w, start, isGoal, { ...opts, fine: !!process.env.FINE });

if (process.argv.includes('--hell')) {
  const w0 = S.buildWorld(L); const [L0, R0] = w0.inner[w0.floorRow]; let fails = 0;
  const seenR = new Set();
  for (let px = L0 * T; px <= (R0 + 1) * T - S.C.PS; px += 4) {
    const range = S.holeRange(w0, Math.floor(px / T), Math.floor((px + S.C.PS - 0.01) / T));
    if (seenR.has(range + '')) continue; seenR.add(range + '');
    const where = range.join('-');
    const w = S.buildWorld(L);
    const [l, r] = w.inner[w.floorRow];

    const hellPlat = S.hellPlatRow(w);
    for (let row = w.floorRow; row <= w.floorRow + 2; row++) for (let c = range[0] + (range[0] === l ? 1 : 0); c <= range[1] - (range[1] === r ? 1 : 0); c++) w.grid[row * w.cols + c] = 0;
    for (let c = range[0]; c <= range[1]; c++) if (c >= w.inner[hellPlat][0] && c <= w.inner[hellPlat][1]) w.grid[hellPlat * w.cols + c] = 0;
    const P = S.newPlayer(w);
    P.y = w.hell.y1 - S.C.PS; P.x = (Math.floor((l + r) / 2)) * T + 2;
    const res = solve(w, P, P2 => P2.grounded && P2.y + S.C.PS <= hellPlat * T + 0.5); // 맨 위 받침 도달 = 자동 상승
    if (!res.won) fails++;
    console.log('hell escape col', where, res.won ? 'OK in ' + res.won.depth + ' jumps' : 'FAIL best row ' + Math.floor(res.best / T), 'states', res.n);
  }
  console.log('FAILS', fails);
} else {
  const w = S.buildWorld(L);
  const res = solve(w, S.newPlayer(w), () => false, { stats: true });
  for (const z in res.fallSt) { const f = res.fallSt[z]; const Z = z < 0 ? w.hell : w.zones[z]; console.log(Z.name.padEnd(8), 'launches', f.n, ' fall>=10m', (100 * f.big / f.n).toFixed(0) + '%', ' maxFall', f.max + 'm'); }
  console.log('states', res.n, 'best row', Math.floor(res.best / T), 'zone', w.zones[w.zoneOfRow[Math.floor(res.best / T)]].name);
  console.log('WON:', res.won && res.won.depth);
  if (res.won) require('fs').writeFileSync(__dirname + '/path.json', JSON.stringify(res.won.path));
}
