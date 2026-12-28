import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Chính sách bảo mật | OmniBid",
  description:
    "Chính sách thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu cá nhân của người dùng trên sàn đấu giá trực tuyến OmniBid.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4">
      <div className="space-y-2">
        <h1 className="text-h1 text-text">Chính sách bảo mật</h1>
        <p className="text-small text-text-secondary">
          Chính sách bảo vệ dữ liệu cá nhân của người dùng khi sử dụng nền tảng
          OmniBid. Cập nhật lần cuối: 2026.
        </p>
      </div>

      <Card>
        <div className="space-y-6 text-body text-text-secondary leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-h3 text-text">1. Dữ liệu chúng tôi thu thập</h2>
            <p>
              Khi bạn tạo tài khoản hoặc sử dụng OmniBid, chúng tôi thu thập các
              thông tin cần thiết bao gồm: họ tên, địa chỉ email, số điện thoại
              (tùy chọn hoặc khi cập nhật giao hàng), địa chỉ nhận hàng và ảnh
              đại diện.
            </p>
            <p>
              Nếu bạn chọn đăng nhập bằng Google Sign-In, OmniBid chỉ tiếp nhận
              các dữ liệu hồ sơ cơ bản mà Google cung cấp gồm địa chỉ{" "}
              <span className="font-medium text-text">email</span>, họ tên hiển
              thị và ảnh đại diện.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-h3 text-text">2. Mục đích sử dụng dữ liệu</h2>
            <p>Dữ liệu cá nhân chỉ được sử dụng cho các mục đích sau:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Xác thực danh tính, xác minh email, khôi phục mật khẩu và bảo
                mật phiên đăng nhập.
              </li>
              <li>
                Vận hành phiên đấu giá, ghi nhận lượt đặt giá, xử lý đơn hàng và
                hỗ trợ giao nhận giữa người mua và người bán.
              </li>
              <li>
                Gửi thông báo liên quan đến trạng thái phiên đấu giá, kết quả
                đấu giá, đơn hàng và phản hồi báo cáo vi phạm.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-h3 text-text">
              3. Lưu trữ hình ảnh và bảo mật phiên đăng nhập
            </h2>
            <p>
              Ảnh đại diện và hình ảnh sản phẩm bạn tải lên được lưu trữ trên hạ
              tầng lưu trữ đám mây Cloudinary nhằm đảm bảo tốc độ hiển thị và ổn
              định hệ thống.
            </p>
            <p>
              Phiên đăng nhập dài hạn được quản lý an toàn thông qua HttpOnly
              cookie kết hợp cơ chế xoay vòng mã làm mới (refresh token
              rotation). Bạn có thể chủ động đăng xuất thiết bị hiện tại hoặc
              đăng xuất khỏi mọi thiết bị bất cứ lúc nào trong trang hồ sơ cá
              nhân.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-h3 text-text">
              4. Cam kết không bán dữ liệu cho bên thứ ba
            </h2>
            <p>
              OmniBid tuyệt đối không bán, cho thuê hoặc trao đổi dữ liệu cá
              nhân của người dùng cho bất kỳ bên thứ ba nào vì mục đích thương
              mại hay quảng cáo. Dữ liệu chỉ được chia sẻ ở mức tối thiểu cần
              thiết cho giao dịch đơn hàng giữa người mua và người bán hoặc khi
              có yêu cầu hợp pháp từ cơ quan có thẩm quyền.
            </p>
          </section>

          <section className="space-y-2 border-t border-border-subtle pt-4">
            <h2 className="text-h3 text-text">
              5. Quyền của người dùng và yêu cầu xóa dữ liệu
            </h2>
            <p>
              Bạn có quyền xem, chỉnh sửa thông tin cá nhân trực tiếp trong tài
              khoản hoặc gửi yêu cầu hỗ trợ, xuất/xóa dữ liệu cá nhân qua email:{" "}
              <a
                href="mailto:hn33860@gmail.com"
                className="font-semibold text-primary-600 hover:underline"
              >
                hn33860@gmail.com
              </a>
              . Xem thêm{" "}
              <Link
                href="/terms"
                className="font-semibold text-primary-600 hover:underline"
              >
                Điều khoản sử dụng
              </Link>
              .
            </p>
          </section>
        </div>
      </Card>
    </div>
  );
}
