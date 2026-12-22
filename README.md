# 필람 (Pillarm) — 약 복용 알림 앱

약 복용 일정을 등록하면 제때 알림을 보내고, 복용 기록과 통계를 보여 주는 모바일 앱입니다.
기획부터 앱·서버 개발, 스토어 배포까지 혼자 진행한 개인 프로젝트입니다.

[App Store](https://apps.apple.com/kr/app/id6770390217) · [Google Play](https://play.google.com/store/apps/details?id=com.seungrokj.pillarm) · [소개 페이지](https://pillarm.app)

| 항목 | 내용 |
|---|---|
| 기간 | 2026.04 ~ 현재 |
| 인원 | 1인 (기획·앱·서버·배포) |
| 플랫폼 | iOS · Android (React Native + Expo) |
| 배포 | App Store 출시 (2026.09) · Google Play 프로덕션 출시 |

---

## 주요 기능

- **복용 일정·알림** — 약 이름 자동완성(식약처 e약은요 API), 복용 시간·반복 주기·식전/식후 설정, 로컬 알림과 스누즈, 조용한 시간대
- **복용 체크·통계** — 탭 한 번으로 복용 완료, 달력 기록, 주간·월간 복용률
- **약봉투 스캔** — 조제약 봉투를 찍으면 Claude Vision이 약 이름·용량·복용 횟수를 읽어 일정 초안을 만듦 (Haiku 우선, 실패 시 Sonnet으로 재시도)
- **보호자 공유** — QR·초대 코드로 보호자를 초대하고, 보호자가 오늘 복용 현황을 확인. 복용을 놓치면 보호자에게 푸시 알림(FCM)
- **소셜 로그인** — Apple · Google · 카카오
- **오프라인 우선** — 모든 기록을 기기(SQLite)에 먼저 저장하고, 로그인 상태에서 다시 연결되면 서버와 동기화
- **그 외** — 복용 패턴 코칭(규칙 기반), 포인트·테마, 영양제 복용 가이드, 관리자 화면(통계·전체 푸시·기능 플래그)

---

## 기술 스택

| 구분 | 기술 |
|---|---|
| 앱 | React Native 0.81, Expo SDK 54, TypeScript, Zustand, React Navigation 7, NativeWind |
| 로컬 저장 | expo-sqlite, expo-secure-store (토큰) |
| 서버 | Node.js, Express, Prisma, Zod |
| DB | PostgreSQL (Supabase) |
| 인증 | JWT (access + refresh token rotation), Apple·Google·카카오 토큰 검증 |
| 외부 연동 | Claude API(약봉투 인식), Firebase Cloud Messaging, 식약처 공공 API |
| 배포·운영 | EAS Build, Railway, Sentry |
| 테스트 | Jest, React Native Testing Library, Supertest |

---

## 아키텍처

```mermaid
flowchart LR
    subgraph App["앱 (React Native + Expo)"]
        UI[화면] --> Store[Zustand]
        Store --> SQLite[(SQLite)]
        Store --> Sync[동기화 서비스]
        Noti[로컬 알림]
    end

    Sync -- REST / JWT --> API[Express 서버<br/>Railway]
    API --> DB[(PostgreSQL<br/>Supabase)]
    API --> Claude[Claude API<br/>약봉투 인식]
    API --> FCM[FCM<br/>보호자 알림]
    App -. 크래시 .-> Sentry[Sentry]
```

- 앱은 서버 없이도 동작하도록 데이터를 SQLite에 먼저 저장합니다. 로그인하면 서버와 동기화하고, 기기를 바꿔도 데이터를 복원할 수 있습니다.
- 서버는 인증, 동기화, 보호자 공유, 약봉투 인식, 놓친 복용 알림을 맡습니다.

---

## 문제 해결 사례

**1. 약이 많은 봉투에서 스캔이 계속 실패하던 문제**
약이 8개 이상 담긴 복약 안내문에서만 인식이 실패했습니다. 서버 로직을 따라가 보니 Claude API 응답이 `max_tokens`(1024) 상한에 걸려 JSON이 중간에 잘리고 있었습니다. 상한을 4096으로 올려 해결했습니다.

**2. 스캔 일일 횟수 제한이 동시 요청으로 뚫리던 문제**
"사용 횟수 조회 → 검사 → 증가" 순서라 요청이 동시에 들어오면 제한을 넘길 수 있었습니다. 원자적 upsert로 횟수를 먼저 선점하는 방식으로 바꿨습니다.

**3. 오프라인에서 남긴 기록이 서버에 올라가지 않던 문제**
재연결 후에도 반영되지 않는 원인을 pending 큐 처리 로직에서 찾아 수정했습니다. 지금은 네트워크 상태가 온라인으로 바뀌면 밀린 동기화를 다시 시도합니다.

**4. iOS 로그인 오류**
실기기에서 직접 테스트하면서 오류를 추적했고, 설정된 키 값이 서로 달랐던 것이 원인이었습니다. 값을 맞춰 해결했습니다.

**5. App Store 심사 반려 대응**
- 마이크 권한 사용 목적이 불분명하다는 사유로 반려 → 실제로 쓰지 않는 마이크 권한을 제거하고 재제출
- 심사자가 실물 약봉투가 없어 스캔 기능을 확인할 수 없다는 사유(Guideline 2.1) → 여러 경우의 테스트 이미지를 스크립트로 만들어 회신하고 심사 재개

---

## 보안

- 토큰은 SecureStore(iOS Keychain / Android Keystore)에 저장
- refresh token rotation — 사용한 refresh token은 바로 폐기
- 로그인·토큰 갱신에 rate limiting 적용
- 동기화 API에서 레코드 소유자를 검증해 다른 사용자의 데이터를 덮어쓰지 못하게 막음
- 보호자는 자신이 속한 그룹의 데이터만 조회 가능
- Supabase 전체 테이블에 RLS를 켜고 공개 API 역할의 권한을 회수 (서버만 DB에 접근)
- Sentry로 보내는 정보에서 개인정보·쿼리스트링을 제외하고 익명 ID만 전송

---

## 테스트

Jest로 앱과 서버를 함께 테스트합니다. 앱은 DB·스토어·알림 스케줄링·화면, 서버는 인증·동기화·보호자 공유·스캔 API·RLS 마이그레이션을 다룹니다.

```bash
npm test              # 앱
cd server && npm test # 서버
```

---

## 로컬 실행

```bash
npm install --legacy-peer-deps
npm start             # Expo 개발 서버 (소셜 로그인은 Expo Go가 아닌 개발 빌드 필요)

cd server
npm install
npm run db:generate
npm run dev
```

환경 변수는 `server/.env.example`을 참고하세요.

---

## 문서

- 단계별 기획서: [`PRD_PHASE1.md`](./PRD_PHASE1.md) ~ [`PRD_PHASE5.md`](./PRD_PHASE5.md)
- 도메인 모델·ERD: [`docs/domain-model.md`](./docs/domain-model.md), [`docs/erd.md`](./docs/erd.md)
- 서버 API 목록: [`server/README.md`](./server/README.md)
- 개발 이력 요약: [`PROJECT_SUMMARY.md`](./PROJECT_SUMMARY.md)
