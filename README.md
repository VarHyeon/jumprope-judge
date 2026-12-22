# 줄넘기 대회 심판

심판용 기록 입력 웹앱 (GitHub Pages + Firebase).

- `index.html` 화면
- `fb.js` Firebase 연결 설정
- `firestore.rules` Firestore 보안 규칙 (Firebase 콘솔 → Firestore → 규칙에 붙여넣기)
- `seed.json` 기본 참여부·메달 기준 (참여부 관리 화면에서 불러오기)

PIN은 Firestore `secrets/pins` 문서의 `judge`, `admin` 필드에 저장합니다 (문자열).
