# Aureum Casino (2nd Project)

3D 프라이빗 라운지 기반 멀티플레이어 온라인 카지노 프로젝트입니다.

## 기술 스택

* **Backend:** Spring Legacy MVC + MyBatis + Apache Tomcat 9
* **Database:** MySQL 8.0
* **Realtime Server:** Node.js + Socket.io (멀티플레이어 동기화, 3D 손 모션 중계)
* **Frontend:** Vue.js + Three.js

## 레포지토리 구조

```text
2nd\\\_Project(Casino)/
├── db/                 # MySQL 스키마(01\\\_schema.sql) 및 초기 시드 데이터(02\\\_seed.sql)
├── backend/            # Spring Legacy MVC + MyBatis REST API 서버 (포트 8081)
├── realtime-server/    # Node.js + Socket.io 실시간 통신 서버 (포트 3000)
└── frontend/           # Vue.js + Three.js 3D 클라이언트 (포트 5173)
```

## 팀원 초기 세팅 가이드

1. **DB:** MySQL Workbench에서 `db/01\\\_schema.sql` 실행 후 `db/02\\\_seed.sql` 실행
2. **Backend:** Eclipse에서 `File -> Import -> Maven -> Existing Maven Projects`로 `backend/` 불러오기
3. **Realtime Server:** `cd realtime-server` → `npm install` → `.env.example`을 `.env`로 복사 후 `npm run dev`
4. **Frontend:** `cd frontend` → `npm install` → `.env.example`을 `.env`로 복사 후 `npm run dev`

