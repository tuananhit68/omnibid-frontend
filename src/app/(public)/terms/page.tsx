import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng | OmniBid",
  description:
    "Điều khoản sử dụng dịch vụ sàn đấu giá trực tuyến OmniBid về tài khoản, quy tắc đấu giá, sản phẩm, thanh toán và xử lý vi phạm.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4">
      <div className="space-y-2">
        <h1 className="text-h1 text-text">Điều khoản sử dụng</h1>
        <p className="text-small text-text-secondary">
          Áp dụng cho người dùng truy cập và giao dịch trên sàn đấu giá trực
          tuyến OmniBid. Cập nhật lần cuối: 2026.
        </p>
      </div>

      <Card>
        <div className="space-y-6 text-body text-text-secondary leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-h3 text-text">1. Tài khoản và xác minh email</h2>
            <p>
              Người dùng cần đăng ký tài khoản hợp lệ bằng email chính chủ hoặc
              đăng nhập thông qua Google để tham gia các hoạt động trên OmniBid.
              Bạn chịu trách nhiệm bảo mật thông tin đăng nhập và mọi hoạt động
              phát sinh dưới tài khoản của mình.
            </p>
            <p>
              Để thực hiện các thao tác quan trọng như đặt giá, đăng sản phẩm và
              tạo phiên đấu giá, tài khoản bắt buộc phải hoàn tất xác minh địa
              chỉ email bằng mã xác minh 6 chữ số.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-h3 text-text">2. Quy tắc đấu giá</h2>
            <p>
              Mỗi lượt đặt giá hợp lệ là cam kết mua sản phẩm ở mức giá đã đặt
              nếu bạn là người thắng phiên. Lượt đặt giá đã được hệ thống ghi
              nhận không thể tự ý rút lại.
            </p>
            <p>
              Người bán không được tự đặt giá cho phiên đấu giá của chính mình,
              không được hủy phiên khi đã có người tham gia đặt giá. Người thắng
              phiên có nghĩa vụ hoàn tất thanh toán đúng thời hạn quy định trên
              đơn hàng; hành vi bỏ thanh toán hoặc thao túng giá đều bị xem là
              vi phạm nghiêm trọng.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-h3 text-text">3. Mô tả sản phẩm và hình ảnh</h2>
            <p>
              Người bán cam kết cung cấp thông tin trung thực, rõ ràng về tình
              trạng, nguồn gốc và đặc điểm sản phẩm. Hình ảnh đăng tải phải là
              ảnh thực tế của sản phẩm, không chứa nội dung vi phạm pháp luật,
              bản quyền hoặc gây hiểu nhầm cho người mua.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-h3 text-text">4. Điều khoản thanh toán</h2>
            <p>
              Sau khi phiên đấu giá kết thúc có người thắng cuộc, hệ thống tự
              động tạo đơn hàng với thời hạn thanh toán cụ thể. Trong giai đoạn
              vận hành thử nghiệm (sandbox/hiện tại), quy trình thanh toán được
              mô phỏng phục vụ kiểm thử và đối soát nghiệp vụ; các điều kiện
              thanh toán thực tế sẽ được thông báo rõ trước khi áp dụng chính
              thức.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-h3 text-text">5. Tạm khóa và xử lý vi phạm</h2>
            <p>
              OmniBid có quyền ẩn sản phẩm vi phạm, hủy phiên đấu giá hoặc tạm
              khóa tài khoản mà không cần báo trước nếu phát hiện gian lận, bỏ
              thanh toán nhiều lần, cung cấp thông tin sai lệch hoặc có báo cáo
              vi phạm được quản trị viên xác nhận.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-h3 text-text">6. Giới hạn trách nhiệm</h2>
            <p>
              OmniBid đóng vai trò là nền tảng kết nối giữa người bán và người
              mua. Trong phạm vi pháp luật cho phép, OmniBid không chịu trách
              nhiệm đối với các thiệt hại gián tiếp phát sinh từ lỗi kết nối
              mạng phía người dùng, sự kiện bất khả kháng hoặc tranh chấp ngoài
              phạm vi giao dịch ghi nhận trên hệ thống.
            </p>
          </section>

          <section className="space-y-2 border-t border-border-subtle pt-4">
            <h2 className="text-h3 text-text">7. Liên hệ hỗ trợ</h2>
            <p>
              Mọi thắc mắc liên quan đến Điều khoản sử dụng, vui lòng gửi về
              email hỗ trợ:{" "}
              <a
                href="mailto:hn33860@gmail.com"
                className="font-semibold text-primary-600 hover:underline"
              >
                hn33860@gmail.com
              </a>
              . Xem thêm{" "}
              <Link
                href="/privacy"
                className="font-semibold text-primary-600 hover:underline"
              >
                Chính sách bảo mật
              </Link>
              .
            </p>
          </section>
        </div>
      </Card>
    </div>
  );
}
