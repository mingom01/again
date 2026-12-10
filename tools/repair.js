// 맵 자동 보정: node tools/repair.js [seed]
// 생성 → 검증(solve) → 막힌 곳 바로 위 발판을 순하게(TAME) → 반복. 성공하면 tools/tame.json 저장 + levels.js 생성
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path');
const seed = process.argv[2] || 7;
if (!process.argv.includes('--force') && fs.readFileSync(path.join(__dirname, '..', 'levels.js'), 'utf8').includes('(custom)')) { console.error('levels.js 는 맵 에디터로 수정한 맵이라 건드리지 않아요. 정말 새로 만들려면 --force'); process.exit(2); }
const tmp = path.join(require('os').tmpdir(), 'again_repair');
fs.mkdirSync(tmp, { recursive: true });
const LV = path.join(tmp, 'lv.js'), LED = path.join(tmp, 'led.json');
const tame = fs.existsSync(path.join(__dirname, 'tame.json')) ? require('./tame.json') : [];
let lastBest = null, same = 0;
for (let it = 0; it < 30; it++) {
  execSync(`node "${__dirname}/genmap.js" ${seed}`, { env: { ...process.env, OUT: LV, LEDGES: LED, TAME: tame.join(',') } });
  delete require.cache[LV];
  const out = execSync(`node "${__dirname}/solve.js"`, { env: { ...process.env, LV }, maxBuffer: 1 << 26 }).toString();
  const won = /WON: (\d+)/.exec(out), best = +/best row (\d+)/.exec(out)[1];
  console.log('iter', it, 'tame', tame.join(','), won ? 'WON ' + won[1] : 'stuck row ' + best);
  if (won) {
    fs.writeFileSync(path.join(__dirname, 'tame.json'), JSON.stringify(tame));
    execSync(`node "${__dirname}/genmap.js" ${seed} --force`, { env: { ...process.env, TAME: tame.join(',') } });
    console.log('OK seed', seed);
    process.exit(0);
  }
  if (best === lastBest) same++; else same = 0;
  lastBest = best;
  const { TOTAL, ledges } = JSON.parse(fs.readFileSync(LED, 'utf8'));
  const rowOf = L => 10 + (TOTAL - 1 - L.b);
  const above = ledges.filter(L => rowOf(L) < best && !tame.includes(L.b)).sort((a, q) => rowOf(q) - rowOf(a));
  const add = above.slice(0, 2 + same * 2);
  if (!add.length) break;
  for (const L of add) tame.push(L.b);
}
console.log('FAILED seed', seed);
process.exit(1);
