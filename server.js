// again 로컬 서버: node server.js (포트 8310)
// 맵 에디터(editor.html)와 저장 API는 이 컴퓨터(localhost)에서 접속할 때만 열린다
const http = require('http');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8310;
const ROOT = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const PRIVATE = new Set(['/editor.html', '/editor.js', '/editor-worker.js', '/tools/solvecore.js']);
const CHARS = new Set('.#=^v<>BMrlu()G~*+@');

const isLocal = req => {
  const a = req.socket.remoteAddress || '';
  return a === '127.0.0.1' || a === '::1' || a === '::ffff:127.0.0.1';
};

function levelsSource(L) {
  const q = s => JSON.stringify(String(s));
  let src = `// again 맵 — 맵 에디터로 수정함 (custom) ${new Date().toISOString()}\n`;
  src += `// 이 파일이 (custom)이면 tools/genmap.js / repair.js 가 덮어쓰지 않는다 (--force 로만)\n`;
  src += `// . 빈칸  # 돌  = 얼음  ^ v < > 가시(뾰족한 방향)  B 점프 패드  M 움직이는 발판(가로)\n// r l 바람(오른쪽/왼쪽)  u 상승 기류  ( ) 벽 경사면  G 정상 깃발\n`;
  src += `(function (root) {\n  const ZONES = [\n`;
  for (const z of L.ZONES) {
    src += `    { name: ${q(z.name)}, sub: ${q(z.sub)}, theme: ${+z.theme}, w: ${+z.w}, rows: [\n`;
    for (const r of z.rows) src += `      ${q(r)},\n`;
    src += `    ] },\n`;
  }
  const H = L.HELL;
  src += `  ];\n  const HELL = { name: ${q(H.name)}, sub: ${q(H.sub)}, theme: ${+H.theme}, w: ${+H.w}, rows: [\n`;
  for (const r of H.rows) src += `      ${q(r)},\n`;
  src += `  ] };\n  const FULL = ${+L.FULL}, SKY_ROWS = ${+L.SKY_ROWS};\n  const api = { ZONES, HELL, FULL, SKY_ROWS };\n  if (typeof module !== 'undefined') module.exports = api; else root.AgainLevels = api;\n})(this);\n`;
  return src;
}

function validate(L) {
  if (!L || !Array.isArray(L.ZONES) || !L.ZONES.length || !L.HELL || !L.FULL) return '맵 형식이 이상해요';
  const all = [...L.ZONES.map((z, i) => [z, '구역 ' + (i + 1)]), [L.HELL, '지옥']];
  for (const [z, nm] of all) {
    if (!Array.isArray(z.rows) || !z.rows.length) return nm + ': 줄이 없어요';
    for (const r of z.rows) {
      if (typeof r !== 'string' || r.length !== L.FULL) return nm + ': 줄 길이가 달라요';
      for (const ch of r) if (!CHARS.has(ch)) return nm + ': 모르는 글자 ' + ch;
    }
  }
  const goals = L.ZONES.reduce((n, z) => n + z.rows.join('').split('G').length - 1, 0);
  if (goals !== 1) return '정상 깃발(G)은 정확히 1개여야 해요 (지금 ' + goals + '개)';
  return null;
}

function stamp() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function api(req, res, p) {
  const send = (code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(obj)); };
  if (p === '/api/ping') return send(200, { ok: true, editor: 1 });
  if (p === '/api/levels' && req.method === 'POST') {
    let body = '';
    req.on('data', d => { body += d; if (body.length > 5e6) req.destroy(); });
    req.on('end', () => {
      let L; try { L = JSON.parse(body); } catch (e) { return send(400, { ok: false, error: 'JSON 오류' }); }
      const err = validate(L); if (err) return send(400, { ok: false, error: err });
      const bdir = path.join(ROOT, 'backups'); fs.mkdirSync(bdir, { recursive: true });
      const cur = path.join(ROOT, 'levels.js'), bname = 'levels-' + stamp() + '.js';
      if (fs.existsSync(cur)) fs.copyFileSync(cur, path.join(bdir, bname));
      fs.writeFileSync(cur, levelsSource(L));
      send(200, { ok: true, backup: 'backups/' + bname });
    });
    return;
  }
  if (p === '/api/backups') {
    const bdir = path.join(ROOT, 'backups');
    const list = fs.existsSync(bdir) ? fs.readdirSync(bdir).filter(f => f.endsWith('.js')).sort().reverse() : [];
    return send(200, { ok: true, list });
  }
  send(404, { ok: false });
}

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const local = isLocal(req);
  if (p.startsWith('/api/') || PRIVATE.has(p) || p.startsWith('/backups/')) {
    if (!local) { res.statusCode = 404; return res.end('not found'); }
    if (p.startsWith('/api/')) return api(req, res, p);
  }
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) { res.statusCode = 404; return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end('not found'); }
    res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.end(data);
  });
}).listen(PORT, () => console.log('again http://localhost:' + PORT + '  (맵 에디터: http://localhost:' + PORT + '/editor.html)'));
