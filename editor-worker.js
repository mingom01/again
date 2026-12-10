// 맵 에디터 검사용 워커: 주어진 맵에서 출발점부터 어디까지 올라갈 수 있는지 BFS
importScripts('sim.js', 'tools/solvecore.js');
const S = self.AgainSim, SV = self.AgainSolve, T = S.T, PS = S.C.PS;

onmessage = e => {
  const { L, c, r, kind, maxStates } = e.data;
  let w;
  try { w = S.buildWorld(L); } catch (err) { postMessage({ type: 'error', msg: String(err.message || err) }); return; }
  // 출발점: 클릭한 칸에서 떨어뜨려 착지시킨다
  const P = S.newPlayer(w);
  if (kind !== 'full') {
    P.x = c * T + (T - PS) / 2; P.y = (r + 1) * T - PS; P.grounded = false; P.launchY = P.y; P.peakY = P.y;
    let t = 0; const ev = [];
    for (let i = 0; i < 6 / S.C.DT && !S.atRest(P); i++) { S.step(w, P, t, ev); t += S.C.DT; ev.length = 0; }
    if (!S.atRest(P)) { postMessage({ type: 'error', msg: '거기서는 설 수 있는 곳에 떨어지지 않아요' }); return; }
  }
  const row = y => Math.floor((y + PS - 1) / T);
  const z0 = w.zoneOfRow[row(P.y)];
  let isGoal, goalText;
  if (kind === 'full') { isGoal = () => false; goalText = '정상 깃발'; }
  else if (z0 === -1) { const hp = S.hellPlatRow(w); isGoal = Q => Q.y + PS <= hp * T + 0.5; goalText = '지옥 맨 위 받침'; }
  else if (z0 >= w.zones.length - 1) { isGoal = () => false; goalText = '정상 깃발'; }
  else { const top = w.zones[z0].y0; isGoal = Q => Q.y + PS <= top + 0.5; goalText = w.zones[z0 + 1].name; }
  const res = SV.solve(w, { ...P }, isGoal, {
    maxStates: maxStates || 4000,
    onProgress: (n, best) => postMessage({ type: 'progress', n, bestRow: row(best) }),
  });
  postMessage({
    type: 'done', won: !!res.won, depth: res.won && res.won.depth, n: res.n, goalText, limit: res.n >= (maxStates || 4000),
    start: { c: Math.floor((P.x + PS / 2) / T), r: row(P.y) },
    best: { c: Math.floor((res.bestP.x + PS / 2) / T), r: row(res.bestP.y) },
    end: res.won ? { c: Math.floor((res.won.P.x + PS / 2) / T), r: row(res.won.P.y) } : null,
    spots: res.spots.map(s => [Math.floor((s.x + PS / 2) / T), row(s.y)]),
  });
};
