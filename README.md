# 전자제품 매입 서비스 MVP

한국 정발, 자급제, 미개봉 전자제품을 매입하는 웹 서비스입니다.

## 지원 기기

- **iPhone 17 시리즈** (17 / 17 Plus / 17 Pro / 17 Pro Max)
- **PlayStation 5** (최신 모델)
- **Nintendo Switch** (최신 세대, OLED 또는 최신 리비전)

## 필수 조건

- ✅ **한국 정발** (한국 정식 발매 제품)
- ✅ **자급제** (SIM-free, 통신사 계약 없음)
- ✅ **미개봉** (공장 밀봉, 개봉 이력 없음)

## 기술 스택

### Backend

- NestJS + TypeScript
- MongoDB + Mongoose
- RESTful API

### Frontend

- React + TypeScript
- Vite
- React Router

### Package Manager

- pnpm

## 프로젝트 구조

```
ProjectByu/
├── backend/          # NestJS 백엔드
│   ├── src/
│   │   ├── model-prices/    # 모델 가격 관리
│   │   ├── buy-requests/    # 매입 신청 관리
│   │   └── main.ts
│   └── package.json
├── frontend/         # React 프론트엔드
│   ├── src/
│   │   ├── pages/          # 페이지 컴포넌트
│   │   ├── api/            # API 클라이언트
│   │   └── types/          # TypeScript 타입
│   └── package.json
└── README.md
```

## 설치 및 실행

### 사전 요구사항

- Node.js 18+
- MongoDB (로컬 또는 원격)
- pnpm (또는 npm)

### Backend 설정

```bash
cd backend
pnpm install

# MongoDB 연결 설정 (선택사항)
# .env 파일 생성 또는 환경 변수 설정
# MONGODB_URI=mongodb://localhost:27017/electronics-buy

pnpm start:dev
```

Backend는 기본적으로 `http://localhost:3000`에서 실행됩니다.

### Frontend 설정

```bash
cd frontend
pnpm install
pnpm dev
```

Frontend는 기본적으로 `http://localhost:5173`에서 실행됩니다.

## 주요 기능

### 공개 UI (Public UI)

- 사용자가 매입 신청을 제출할 수 있는 폼
- 지원 기기 목록 및 가격 확인
- 한국 정발/자급제/미개봉 조건 안내

### 관리자 UI (Admin UI)

- 매입 신청 관리 (승인/거절/완료 처리)
- 모델 가격 관리 (생성/수정/삭제)
- 신청 상태별 필터링

## API 엔드포인트

### Model Prices

- `GET /model-prices` - 모든 가격 조회 (activeOnly 쿼리 파라미터 지원)
- `GET /model-prices/:id` - 특정 가격 조회
- `POST /model-prices` - 새 가격 생성
- `PATCH /model-prices/:id` - 가격 수정
- `DELETE /model-prices/:id` - 가격 삭제

### Buy Requests

- `GET /buy-requests` - 모든 신청 조회 (status 쿼리 파라미터 지원)
- `GET /buy-requests/:id` - 특정 신청 조회
- `POST /buy-requests` - 새 신청 생성
- `PATCH /buy-requests/:id` - 신청 상태 업데이트
- `DELETE /buy-requests/:id` - 신청 삭제

## 데이터 모델

### ModelPrice

- `category`: "iphone" | "ps5" | "switch"
- `modelCode`: 내부 모델 코드
- `modelName`: 사용자용 모델 이름
- `storageGb`: 저장 용량 (선택)
- `color`: 색상 (선택)
- `buyPrice`: 매입가 (KRW)
- `isActive`: 활성화 여부

### BuyRequest

- `customerName`, `customerPhone`, `customerEmail`: 고객 정보
- `modelPriceId`: 참조하는 ModelPrice ID
- `status`: "pending" | "approved" | "rejected" | "completed"
- `notes`: 고객 메모
- `adminNotes`: 관리자 메모

## 개발 참고사항

- Backend와 Frontend는 별도로 실행됩니다
- CORS는 개발 환경에서 `http://localhost:5173`으로 설정되어 있습니다
- 프로덕션 환경에서는 환경 변수를 적절히 설정하세요
