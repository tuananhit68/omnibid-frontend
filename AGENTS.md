# AGENTS.md — Omnibid Frontend (v4)

Bạn là agent viết frontend cho **Omnibid – sàn đấu giá trực tuyến** (Next.js). Frontend được **thiết kế lại theo API của backend v4** (coi như đã hoàn thành). **Chỉ giữ màu của Figma**; ảnh Figma cũ và wireframe trong tài liệu Thiết kế là tạm, không dùng làm căn cứ. Làm được **không cần backend đang chạy** nhờ hợp đồng dữ liệu chốt sẵn và chế độ mock.

## 1. Nguồn sự thật (ưu tiên từ trên xuống)
| Câu hỏi | Nguồn (`references/` = `.agents/skills/omnibid-fe-v4/references/`) |
|---|---|
| Endpoint, tham số, mã lỗi, envelope | `references/backend/API_SPEC_v4.md` |
| Dữ liệu trả về của từng endpoint (tên trường, kiểu) | `references/backend/RESPONSE_DTO_v4.md` — chốt chung với backend |
| Nghiệp vụ, quyền, trạng thái | `references/backend/BUSINESS_RULES_v4.md` |
| Danh sách màn, route, khối, hành vi theo vai trò | `references/SCREENS_v4.md` → `references/screens/*.md` |
| Cách gọi API, thời gian, xác thực, WebSocket | `references/API_CLIENT_FE.md` |
| Chạy không cần backend | `references/MOCK_MODE.md` |
| **Màu** (khóa) | `design/tokens/tokens.css` (bản dùng: `src/styles/tokens.css`) |
| Chữ, bề mặt, khung trang, component, nhãn trạng thái | `references/design/DESIGN_SYSTEM.md` |

Không bịa endpoint, trường, dữ liệu. Dữ liệu giả chỉ trong `src/mocks/` theo hợp đồng. Lệch giữa backend thật và hợp đồng → ghi "Lệch hợp đồng" vào `docs/v4/PROGRESS.md`.

## 2. Stack
Next.js 16 (App Router) + TypeScript strict + Tailwind CSS v4 (`@theme`) · TanStack Query · axios (`src/lib/api`) · react-hook-form + zod · `@stomp/stompjs` với WebSocket thuần `/ws` (không SockJS) · dayjs `utc`/`timezone` · `lucide-react` (chỉ icon danh mục, theo tài liệu v4). Không thêm thư viện khác khi chưa được đồng ý.

## 3. Lệnh
```bash
npm run dev        # http://localhost:3000; NEXT_PUBLIC_API_MODE=mock (không cần backend) hoặc live (backend ở NEXT_PUBLIC_API_URL)
npm run lint
npm run typecheck
npm run build      # phải pass trước khi báo xong một phase
powershell -ExecutionPolicy Bypass -File .agents\skills\omnibid-fe-v4\scripts\verify-fe-v4.ps1
```

## 4. Cấu trúc
```text
design/tokens/           # màu Figma — CHỈ ĐỌC
src/app/(public)/        # /, /auctions, /auctions/[id]
src/app/(auth)/          # /login, /register
src/app/(account)/       # /me/** và /orders/[id] — AccountLayout, chỉ USER
src/app/admin/           # /admin/** — AdminLayout, chỉ ADMIN
src/components/ui/       # component thuần giao diện
src/components/layout/   # PublicLayout, AccountLayout, AdminLayout, AuthLayout
src/features/<domain>/   # auth, account, auction, bid, product, order, notification, report, admin/*
src/lib/api/ (client, contract.ts)  src/lib/auth/  src/lib/ws/  src/lib/errors.ts  src/lib/format.ts
src/mocks/               # chế độ mock: adapter, db, seed, handlers, scheduler, ws-bus
src/types/enums.ts       # enum v4 + nhãn + tông
```

<<<<<<< HEAD
## 5. Quy tắc cứng
1. Chỉ class sinh từ token; không hex/rgb, không giá trị arbitrary; không `uppercase`/`tracking-wide*`/eyebrow; không viền màu một bên; font Be Vietnam Pro.
2. Icon từ `src/components/icons` (và `lucide-react` cho danh mục); không emoji.
3. `src/components/ui` không gọi API, không import `src/features`.
4. Mọi lời gọi API qua `src/lib/api`; envelope v4 `{success,data}` / `{success:false,error:{code,message,details}}`.
5. Enum, nhãn, màu badge chỉ lấy từ `src/types/enums.ts`; không hiển thị giá trị enum thô.
6. Không render số giá sàn trừ khi API trả cho chủ phiên/Admin.
7. Không tự tính kết quả nghiệp vụ để chặn; backend quyết định, frontend xử lý mã lỗi.
8. Không tự đổi trạng thái khi đồng hồ/hạn về 0; chờ WebSocket hoặc refetch.
9. Mỗi lần bấm Thanh toán một `Idempotency-Key` mới.
10. Không lưu mật khẩu, không log token, không commit `.env*`.
11. Không sửa `design/`, `.agents/` (trừ cập nhật kit khi được yêu cầu) và **không sửa repo backend**. `RESPONSE_DTO_v4.md` chỉ đổi khi người dùng đồng ý (sửa cả bản ở backend).
12. Mã mock chỉ được import từ `src/lib/api`, `src/lib/ws`, `src/app/dev`.

## 6. Cách làm việc
- Bắt đầu: `/omnibid-fe-v4` (điều phối phase 0–8). Từng màn: `/build-screen <id>`, rà: `/review-screen <id>`, component: `/new-component <Tên>`.
- Thiết kế mỗi màn từ dữ liệu DTO; màn đã có được làm lại, không cần giữ bố cục cũ.
- Một lần một phase/màn; lập kế hoạch trước khi code; xong thì dừng để review.
- Ghi tiến độ, giả định, "Cần backend" vào `docs/v4/PROGRESS.md`.
=======
## 5. Quy tắc cứng (vi phạm là phải sửa)

1. Không mã màu hex/rgb, không giá trị arbitrary kiểu `text-[13px]`, `p-[18px]`, `bg-[#...]` trong component. Chỉ dùng class sinh từ token.
2. Không dùng emoji làm icon. Icon lấy từ `src/components/icons` (SVG Figma).
   2a. Font Be Vietnam Pro, không dùng Inter. Không dùng `uppercase`, `tracking-wide/wider/widest`, không đặt nhãn chữ nhỏ phía trên tiêu đề. Không dùng viền màu một bên (`border-l-4`, `border-t-4`… có màu) để nhấn card, hàng, hộp thông báo.
3. Component trong `src/components/ui` không gọi API, không import từ `src/features`.
4. Mọi lời gọi API đi qua `src/lib/api`. Envelope `{ success, errorCode, message, data, timestamp }`. Endpoint, DTO, mã lỗi theo `design/backend-contract.md` – file này thắng mục API trong spec. Endpoint backend chưa có: dùng mock hoặc ẩn theo bảng B, không bịa.
5. Mọi enum, nhãn trạng thái và màu badge lấy từ `src/types/enums.ts`. Không viết lại nhãn trong trang.
6. Không hiển thị con số **giá sàn** (`reservePrice`) ở bất kỳ trang nào của người mua, kể cả trong DOM ẩn. Chỉ chủ phiên (S17) và admin được thấy.
7. Không tự tính kết quả nghiệp vụ để chặn người dùng (giá tối thiểu, quyền, hạn thanh toán, trạng thái). Frontend chỉ gợi ý, khoá nút để dẫn hướng; backend quyết định và frontend xử lý mã lỗi trả về.
8. Không tự đổi trạng thái khi đồng hồ về 0. Chờ WebSocket hoặc refetch.
9. Mỗi thao tác thanh toán sinh `Idempotency-Key` mới; chỉ dùng lại key khi retry cùng một lần bấm.
10. Không lưu mật khẩu, không log token, không commit `.env*`. Không push – xem mục 7.
11. Không sửa file trong `design/` và `.agents/` trừ khi được yêu cầu rõ ràng.

## 6. Cách làm việc

- **Một lần một việc**: 1 màn hình hoặc 1 nhóm component. Xong thì dừng để review.
- **Lên kế hoạch trước khi code**: liệt kê file sẽ tạo/sửa, component tái dùng, API gọi, mã lỗi cần xử lý. Chờ đồng ý.
- **Trước khi làm màn hình Sxx**: đọc `design/README.md`, `design/style-overrides.md`, `design/gaps.md`, `design/layouts.md`, `design/components.md`, rồi `design/specs/Sxx-*.md`. Màu lấy đúng token; số đo trong spec là điểm xuất phát, được chỉnh cho gọn và đều.
- **Thiếu thông tin** (API chưa rõ, Figma không vẽ trạng thái): hỏi lại, hoặc làm theo mặc định trong `design/gaps.md` và ghi rõ đã giả định gì.
- **Tái dùng trước khi tạo mới**: tìm trong `src/components/ui` và `src/features/*/components` trước. Không tạo bản sao gần giống.
- Dùng workflow `/build-screen`, `/review-screen`, `/new-component` trong `.agents/workflows/`.
>>>>>>> origin/main

## 7. Git
Agent tạo nhánh và commit trên máy; người dùng review, push, mở PR, merge.
- Nhánh gốc `develop`; nhánh làm việc `feature/fe-v4` (một nhánh cho toàn bộ đợt đồng bộ, commit nhỏ theo màn).
- Bắt đầu: `git status` sạch; có thay đổi lạ → dừng, hỏi (không stash/xóa).
- Commit sau mỗi bước đã pass `lint` + `typecheck`; Conventional Commits tiếng Anh; `git add` từng tệp/thư mục.
- **Cấm:** `git push`, `--force`, `merge`, `rebase`, `reset --hard`, `clean -fd`, xóa nhánh, `--amend` commit cũ, đổi `git config`.

<<<<<<< HEAD
## 8. Định nghĩa "xong" một màn
- [ ] Đủ khối/trường/nút theo `screens/*.md`; chỉ màu token; theo DESIGN_SYSTEM.
- [ ] Chỉ endpoint v4, đúng tham số; mọi mã lỗi có câu tiếng Việt.
- [ ] Loading (skeleton), empty, error ("Thử lại"), success.
- [ ] Ẩn/hiện đúng vai trò và trạng thái.
- [ ] 375/768/1280 không cuộn ngang; bàn phím, focus, label, `aria-*`.
- [ ] Chạy đúng ở chế độ mock (và live khi có backend).
- [ ] `lint`, `typecheck`, `build` pass; `/review-screen` đạt.
=======
Agent **tự tạo nhánh và commit trên máy**; người dùng review, push, mở PR và merge. Agent không bao giờ đẩy code lên remote.

- Nhánh gốc: `develop`. Mỗi màn hình một nhánh: `feature/S05-auction-detail`; nền móng: `feature/phase-0-foundation`; sửa lỗi: `fix/<mô-tả-ngắn>`.
- Bắt đầu việc: `git status` phải sạch – nếu có thay đổi chưa commit thì **dừng và hỏi**, không stash/xoá. Rồi `git switch develop && git pull --ff-only && git switch -c <nhánh>`. Nhánh đã có thì `git switch <nhánh>`, không tạo lại.
- Commit sau mỗi bước code xong **và** đã pass `lint` + `typecheck` (vd: types+api+hooks · component · trang). Conventional Commits tiếng Anh: `feat(bid): add bid panel for S05`, `fix(order): handle PAYMENT_RATE_LIMITED`. Commit nhỏ, đúng phạm vi màn hình.
- `git add` từng file/thư mục đã sửa, không `git add -A` mù. Không commit `.env*`, file build, file trong `design/` và `.agents/` (trừ khi được yêu cầu).
- **Cấm**: `git push` (mọi dạng), `--force`, `merge`, `rebase`, `reset --hard`, `clean -fd`, xoá nhánh, sửa commit đã có (`--amend` trên commit cũ), đổi `git config`, đụng repo backend.
- Kết thúc: in `git log --oneline develop..HEAD` và `git diff --stat develop...HEAD`, đề xuất tiêu đề + mô tả PR (màn hình, ảnh chụp cần đính kèm, checklist `/review-screen`, giả định, mục B/G đang dùng mock).

## 8. Định nghĩa "xong" cho một màn hình

- [ ] Màu khớp Figma (chỉ token); có đủ khối, trường, nút theo spec, đúng thứ tự và nhóm thông tin.
- [ ] Font Be Vietnam Pro; không có chữ hoa nhỏ, không có viền màu một bên.
- [ ] Ở 375px và 768px không cuộn ngang, theo `design/layouts.md` mục 5.
- [ ] Có đủ trạng thái loading (skeleton đúng kích thước), empty, error (có "Thử lại"), success.
- [ ] Xử lý mọi mã lỗi liệt kê trong spec bằng câu tiếng Việt từ `lib/errors.ts`.
- [ ] Đi hết trang bằng bàn phím, focus ring nhìn thấy, nút icon có `aria-label`, form có label và lỗi dưới ô.
- [ ] Nút ẩn/hiện đúng vai trò (Guest, User, chủ phiên, người mua, Admin) và trạng thái.
- [ ] `npm run lint`, `npm run typecheck`, `npm run build` đều pass.
- [ ] Báo lại: file đã đổi, giả định đã dùng, phần còn thiếu.
>>>>>>> origin/main

## 9. Ngôn ngữ
Giao diện, thông báo: tiếng Việt có dấu. Biến, hàm, tệp, commit: tiếng Anh.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
