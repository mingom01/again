# again

말랑한 흰 네모를 반대쪽으로 당겼다 놓아 탑을 오르는 등반 게임. 지하에서 우주까지 12구역, 떨어지면 떨어진 만큼 내려가고, 두 번 연속 크게 떨어지면 바닥이 무너져 지옥으로 간다.

## 실행

```
node server.js
```

브라우저에서 http://localhost:8310 (Windows는 `실행.bat`).

## 맵 에디터

`에디터.bat` 또는 http://localhost:8310/editor.html — 이 컴퓨터(localhost)에서만 열린다.
칠하기, 그 자리에서 테스트, 자동 도달 검사, 게임에 저장(저장 시 `backups/`에 예전 맵 보관).

## 도구

- `node tools/solve.js` — 탑 끝까지 갈 수 있는지 검사
- `node tools/solve.js --hell` — 지옥 어디에 떨어져도 탈출 가능한지 검사
- `node tools/repair.js 7` — 맵 자동 생성 + 검증 (에디터로 만든 맵은 `--force` 없이는 안 덮어씀)
