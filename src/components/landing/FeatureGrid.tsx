"use client";

import React from "react";
import {
  Kanban,
  Bell,
  Repeat,
  History,
  ShieldCheck,
  Zap,
  Layers,
} from "lucide-react";

const FEATURES = [
  {
    icon: Kanban,
    color: "text-[#111827]",
    bg: "bg-white border-[#E5E7EB]",
    title: "Bảng Kanban 4 Trạng Thái & Nghiệm Thu",
    description:
      "Quản lý trực quan với 4 cột Cần làm, Đang làm, Chờ duyệt và Hoàn thành. Kiểm soát chặt chẽ luồng nộp duyệt của thành viên và phê duyệt của Quản lý Space.",
  },
  {
    icon: Layers,
    color: "text-[#137333]",
    bg: "bg-[#E6F4EA] border-[#E6F4EA]",
    title: "Phân Quyền Workspace & Space Chặt Chẽ",
    description:
      "Tổ chức khoa học từ Workspace đến từng Space dự án với 3 vai trò rõ ràng: Quản lý Space, Trợ lý điều phối và Thành viên thực thi.",
  },
  {
    icon: Repeat,
    color: "text-[#137333]",
    bg: "bg-[#E6F4EA] border-[#E6F4EA]",
    title: "Quản Lý Sprint & Tự Động Rollover",
    description:
      "Đóng mở Sprint linh hoạt theo lộ trình thời gian. Tự động chuyển tiếp các công việc chưa hoàn thành sang Sprint kế tiếp mà không mất dấu vết tiến độ.",
  },
  {
    icon: Bell,
    color: "text-[#111827]",
    bg: "bg-white border-[#E5E7EB]",
    title: "Thông Báo Thời Gian Thực & Email Thông Minh",
    description:
      "Đồng bộ tức thì qua WebSocket và chỉ gửi Email ở những mốc quan trọng như Chờ duyệt, Duyệt hoàn thành và Thảo luận công việc, không gây spam.",
  },
  {
    icon: History,
    color: "text-[#D97706]",
    bg: "bg-[#FEF3C7] border-[#FEF3C7]",
    title: "Thảo Luận Thẻ Việc & Nhật Ký Minh Bạch",
    description:
      "Mọi bình luận trao đổi và lịch sử thay đổi trạng thái đều được lưu vết chi tiết, đồng thời làm nguồn dữ liệu cho tác tử tổng hợp báo cáo tuần.",
  },
  {
    icon: ShieldCheck,
    color: "text-[#D93025]",
    bg: "bg-[#FDEDEC] border-[#FDEDEC]",
    title: "Kiến Trúc Microservices, JWT & Xác Thực OTP",
    description:
      "Vận hành trên Spring Cloud Gateway, Eureka, PostgreSQL, Redis với xác thực JWT, đổi mật khẩu an toàn và khôi phục mật khẩu qua mã OTP email.",
  },
];

export function FeatureGrid() {
  return (
    <section id="features" className="py-24 relative bg-[#F6F5EF]">
      <div className="w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-14">
        {/* Section Header */}
        <div className="text-center max-w-4xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E5E7EB] text-xs font-mono font-bold text-[#111827] shadow-2xs">
            <Zap className="w-4 h-4 text-[#137333]" />
            <span>Nền Tảng Quản Lý Hiện Đại</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#111827] font-sans">
            Tính Năng Thực Chiến Cho{" "}
            <span className="underline decoration-2 decoration-[#137333]">
              Đội Ngũ Agile
            </span>
          </h2>
          <p className="text-[#6B7280] text-base sm:text-lg font-sans">
            Mọi công cụ từ lập kế hoạch Sprint, kéo thả Kanban, theo dõi rủi ro đến xuất báo cáo Excel đều tích hợp liền mạch trên một nền tảng duy nhất.
          </p>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feature, idx) => {
            const IconComponent = feature.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl p-7 border border-[#E5E7EB] flex flex-col justify-between group hover:border-[#111827] transition-all shadow-2xs"
              >
                <div>
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center mb-5 ${feature.bg}`}
                  >
                    <IconComponent
                      className={`w-6 h-6 ${feature.color} group-hover:scale-110 transition-transform`}
                    />
                  </div>
                  <h3 className="text-lg font-bold text-[#111827] mb-2 group-hover:text-[#137333] transition-colors font-sans">
                    {feature.title}
                  </h3>
                  <p className="text-[#4B5563] text-sm leading-relaxed font-sans">
                    {feature.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
