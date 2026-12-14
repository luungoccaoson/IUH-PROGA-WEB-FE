"use client";

import React, { useState } from "react";
import { AgentChatModal } from "./AgentChatModal";
import { FileCode2, AlertTriangle, BarChart3, Cpu, Check } from "lucide-react";

const AGENTS = [
  {
    id: "REQUIREMENT",
    name: "Requirement Agent",
    role: "Phân Tích & Phân Rã Yêu Cầu Thành Task WBS",
    badge: "Tác tử #1",
    borderColor: "hover:border-[#111827]",
    badgeColor: "text-[#111827] border-[#E5E7EB] bg-white",
    icon: FileCode2,
    description:
      "Tiếp nhận tài liệu đặc tả PDF, Word hoặc mô tả bài toán, dẫn dắt khảo sát phương pháp Agile, đề xuất kế hoạch Sprint mẫu và sinh bảng công việc WBS trên Canvas Preview.",
    capabilities: [
      "Đọc trực tiếp file đặc tả PDF / Word (DOCX)",
      "Hội thoại làm rõ phạm vi, nhân sự và chu kỳ Sprint",
      "Chỉnh sửa kéo thả trực tiếp trên Canvas Preview trước khi lưu",
      "Tái sử dụng tri thức chuẩn từ 12 bộ dữ liệu mẫu RAG",
    ],
  },
  {
    id: "PM",
    name: "Schedule Risk Warning Agent",
    role: "Cảnh Báo Rủi Ro Tiến Độ & Điều Phối Nhân Sự",
    badge: "Tác tử #2",
    borderColor: "hover:border-[#111827]",
    badgeColor: "text-[#D97706] border-amber-200 bg-amber-50",
    icon: AlertTriangle,
    description:
      "Theo dõi sát Sprint đang diễn ra, phát hiện sớm công việc quá hạn, việc chưa phân công hoặc thành viên quá tải, đồng thời đề xuất phương án xử lý 1 chạm cho Quản lý.",
    capabilities: [
      "Tập trung chính xác vào Sprint đang chạy, không báo động giả",
      "Phát hiện thành viên quá tải và gợi ý san sẻ đúng chuyên môn",
      "Áp dụng giải pháp điều phối & gia hạn ngay trong 1 lần bấm",
      "Hỗ trợ kiểm tra điều kiện bàn giao trước khi nghiệm thu",
    ],
  },
  {
    id: "INFORMATION_SYNTHESIZER",
    name: "Information Synthesizer Agent",
    role: "Tổng Hợp Báo Cáo Tiến Độ Tuần & Xuất Excel",
    badge: "Tác tử #3",
    borderColor: "hover:border-[#111827]",
    badgeColor: "text-[#137333] border-[#E6F4EA] bg-[#E6F4EA]",
    icon: BarChart3,
    description:
      "Thu thập toàn bộ thảo luận trong thẻ công việc và nhật ký thay đổi trạng thái để tổng hợp báo cáo trực quan gồm 3 phần: việc hoàn thành, vướng mắc kỹ thuật và mức độ hoàn thành của từng thành viên.",
    capabilities: [
      "Tối ưu token tuyệt đối với cơ chế bộ nhớ đệm theo từng Sprint",
      "Trích xuất vướng mắc kỹ thuật thực tế từ thảo luận & nhật ký",
      "Bảng đánh giá mức độ hoàn thành trực quan cho từng thành viên",
      "Xuất báo cáo Excel 3 trang tính đầy đủ để lưu trữ và báo cáo",
    ],
  },
];

export function AgentShowcase() {
  const [activeModalAgent, setActiveModalAgent] = useState<any | null>(null);
  return (
    <section id="ai-agents" className="py-24 relative overflow-hidden bg-white">
      <div className="w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-14 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-4xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F6F5EF] border border-[#E5E7EB] text-xs font-mono font-bold text-[#111827]">
            <Cpu className="w-4 h-4 text-[#137333]" />
            <span>Kiến Trúc Đa Tác Tử AI</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#111827] font-sans">
            Sức Mạnh Từ{" "}
            <span className="underline decoration-2 decoration-[#137333]">
              Bộ Ba AI Agents
            </span>
          </h2>
          <p className="text-[#6B7280] text-base sm:text-lg font-sans">
            Ba tác tử AI chuyên biệt đồng hành xuyên suốt vòng đời dự án: từ lúc lập kế hoạch, giám sát tiến độ Sprint cho đến tổng hợp báo cáo nghiệm thu.
          </p>
        </div>

        {/* Agents Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {AGENTS.map((agent) => {
            const IconComponent = agent.icon;
            return (
              <div
                key={agent.id}
                onClick={() => setActiveModalAgent(agent)}
                className={`bg-[#F6F5EF] rounded-2xl p-8 border border-[#E5E7EB] flex flex-col justify-between ${agent.borderColor} group transition-all duration-300 shadow-sm cursor-pointer hover:shadow-md hover:-translate-y-0.5`}
              >
                <div>
                  {/* Top Badge & Icon */}
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-white border border-[#E5E7EB] flex items-center justify-center shadow-2xs">
                      <IconComponent className="w-6 h-6 text-[#111827] group-hover:scale-110 transition-transform" />
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-mono font-bold border ${agent.badgeColor}`}
                    >
                      {agent.badge}
                    </span>
                  </div>

                  {/* Title & Role */}
                  <h3 className="text-xl font-bold text-[#111827] group-hover:text-[#137333] transition-colors font-sans">
                    {agent.name}
                  </h3>
                  <p className="text-xs font-mono font-bold text-[#6B7280] mt-1 mb-4">
                    {agent.role}
                  </p>
                  <p className="text-[#4B5563] text-sm leading-relaxed mb-6 font-sans">
                    {agent.description}
                  </p>

                  {/* Capabilities List */}
                  <div className="space-y-2.5 pt-4 border-t border-[#E5E7EB]">
                    <p className="text-xs font-mono font-bold uppercase text-[#6B7280] tracking-wider">
                      Khả Năng Nổi Bật:
                    </p>
                    {agent.capabilities.map((cap, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 text-xs text-[#111827] font-sans font-medium"
                      >
                        <div className="w-4 h-4 rounded-full bg-[#E6F4EA] flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-2.5 h-2.5 text-[#137333]" />
                        </div>
                        <span>{cap}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {activeModalAgent && (
        <AgentChatModal
          agent={activeModalAgent}
          onClose={() => setActiveModalAgent(null)}
        />
      )}
    </section>
  );
}
