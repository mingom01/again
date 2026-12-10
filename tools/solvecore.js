// 도달 가능성 검사(BFS) — node(tools/solve.js)와 맵 에디터(웹 워커)가 같이 쓴다
(function (root) {
  const S = typeof module !== 'undefined' ? require('../sim.js') : root.AgainSim;
  const T = S.T;
  // isGoal(P) 이 참인 곳에 서면 성공. opts: { fine, stats, onProgress(n, bestY), maxStates }
  function solve(w, start, isGoal, opts = {}) {
    const clone = P => ({ ...P });
    const setPlats = t => { for (const p of w.plats) p.x = S.platPos(p, t); };
    function simUntilRest(P, t0, maxT = 7) {
      let t = t0; const ev = [];
      for (let i = 0; i < maxT / S.C.DT; i++) {
        S.step(w, P, t, ev); t += S.C.DT; ev.length = 0;
        if (P.won) return { P, t, won: true };
        if (S.atRest(P)) return { P, t };
      }
      return null;
    }
    const key = (P, t) => {
      const g = P.ground && P.ground.k === 'P' ? 'p' + w.plats.indexOf(P.ground.p) + ':' + Math.round(((t * 4) % 40)) : '';
      return Math.round(P.x / 6) + ',' + Math.round(P.y) + g;
    };
    const seen = new Set([key(start, 0)]);
    const q = [{ P: start, t: 0, depth: 0, path: [] }];
    let best = start.y, bestP = start, won = null, n = 0;
    const spots = [{ x: start.x, y: start.y }];
    const angles = []; for (let a = 15; a <= 165; a += opts.fine ? 2 : 5) angles.push(a);
    const powers = opts.fine ? [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1] : [0.25, 0.4, 0.55, 0.7, 0.8, 0.9, 1];
    const fallSt = {};
    while (q.length && !won) {
      if (opts.maxStates && n >= opts.maxStates) break;
      const s = q.shift(); n++;
      if (opts.onProgress && n % 20 === 0) opts.onProgress(n, best);
      const acts = [];
      for (const a of angles) for (const pw of powers) acts.push({ a, pw });
      if (s.P.ground && s.P.ground.k === 'P') for (let wt = 0.5; wt <= 4; wt += 0.5) acts.push({ wait: wt });
      for (const act of acts) {
        const P = clone(s.P); let t = s.t;
        setPlats(t);
        if (act.wait) {
          const ev = [];
          for (let i = 0; i < act.wait / S.C.DT; i++) { S.step(w, P, t, ev); t += S.C.DT; }
          if (!S.atRest(P)) continue;
        } else {
          const r = act.a * Math.PI / 180, len = act.pw * S.C.MAXPULL;
          S.launch(P, -Math.cos(r) * len, Math.sin(r) * len);
        }
        const res = simUntilRest(P, t);
        if (!res) continue;
        if (res.won || isGoal(res.P)) { won = { depth: s.depth + 1, path: [...s.path, act], P: res.P }; break; }
        if (res.P.y < best) { best = res.P.y; bestP = res.P; }
        if (opts.stats) {
          const z0 = w.zoneOfRow[Math.floor(s.P.y / T)], d = Math.round((res.P.y - s.P.y) / T);
          const f = fallSt[z0] || (fallSt[z0] = { n: 0, big: 0, max: 0 }); f.n++; if (d >= 10) f.big++; f.max = Math.max(f.max, d);
        }
        const k = key(res.P, res.t);
        if (seen.has(k)) continue;
        seen.add(k);
        spots.push({ x: res.P.x, y: res.P.y });
        q.push({ P: res.P, t: res.t, depth: s.depth + 1, path: [...s.path, act] });
      }
    }
    return { won, best, bestP, n, fallSt, spots };
  }
  const api = { solve };
  if (typeof module !== 'undefined') module.exports = api; else root.AgainSolve = api;
})(this);
