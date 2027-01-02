const ADMIN_INTRO_PENDING_KEY = "omnibid_admin_intro_pending";

/**
 * Đánh dấu chờ hiển thị màn hình Intro Admin (chỉ gọi trong luồng đăng nhập thành công
 * khi user.role === "ADMIN").
 */
export function markAdminIntroPending(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ADMIN_INTRO_PENDING_KEY, "1");
  } catch {
    // Bỏ qua lỗi quota / private browsing
  }
}

/**
 * Tiêu thụ cờ Intro đúng 1 lần duy nhất.
 * Nếu đang pending → xóa cờ ngay và trả `true`; mọi lần reload (F5) hay chuyển trang sau đó trả `false`.
 */
export function consumeAdminIntroPending(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const val = window.sessionStorage.getItem(ADMIN_INTRO_PENDING_KEY);
    if (val === "1") {
      window.sessionStorage.removeItem(ADMIN_INTRO_PENDING_KEY);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Xóa toàn bộ cờ Intro khi đăng xuất để lần đăng nhập tiếp theo được hiển thị lại đúng 1 lần.
 */
export function clearAdminIntroFlags(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(ADMIN_INTRO_PENDING_KEY);
  } catch {
    // ignore
  }
}
