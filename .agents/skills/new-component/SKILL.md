---
name: new-component
description: Tạo hoặc sửa một component UI dùng chung của Omnibid theo DESIGN_SYSTEM.md và rule components-ui. Cách gọi /new-component OrderProgress.
---
# /new-component <Tên>
<<<<<<< HEAD
1. Tìm component tương tự trong `src/components/ui`, `src/features/*/components`; có thì mở rộng variant.
2. Đọc `.agents/skills/omnibid-fe-v4/references/design/DESIGN_SYSTEM.md` §6–§8 và rule `components-ui`, `styling-tokens`, `accessibility`.
3. Tạo `src/components/ui/<Tên>.tsx`: props có kiểu, variant/size union, đủ state, a11y; export ở `src/components/ui/index.ts`.
4. Thêm mọi variant/state vào `src/app/dev/ui/page.tsx`.
5. `npm run lint`, `npm run typecheck`; commit `feat(ui): add <Tên>`.
=======

1. Tìm `<Tên>` trong `design/components.md` và các spec dùng nó (`grep` trong `design/specs`). Tìm trong `src/components` xem đã có component tương tự chưa – nếu có thì đề xuất mở rộng thay vì tạo mới.
2. Đề xuất API của component: props, variant, size, state, ví dụ sử dụng. **Chờ đồng ý.**
3. Viết `src/components/ui/<Tên>.tsx` theo `.agents/rules/components-ui.md` và `.agents/rules/styling-tokens.md`:
   - phần tử HTML đúng ngữ nghĩa, `forwardRef`, nhận thuộc tính gốc;
   - đủ `hover`, `focus-visible`, `active`, `disabled`, `loading` (nếu có);
   - yêu cầu accessibility riêng của loại component đó.
4. Thêm vào `src/app/dev/ui/page.tsx`: mỗi variant × size × state một mẫu.
5. Chạy `npm run lint` và `npm run typecheck`.
6. Commit `feat(ui): add <Tên> component` (không push). Báo lại props cuối cùng và chỗ nào lệch với Figma (nếu có) kèm lý do.

>>>>>>> origin/main
