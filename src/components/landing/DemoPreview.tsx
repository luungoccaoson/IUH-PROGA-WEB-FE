"use client";

import React, { useState, useEffect } from "react";
import {
  Kanban,
  Bot,
  BarChart3,
  Clock,
  User,
  CheckCircle2,
  Sparkles,
  Layers,
  AlertTriangle,
  FileSpreadsheet,
} from "lucide-react";

export function DemoPreview() {
  const [activeTab, setActiveTab] = useState<"kanban" | "ai" | "report">("kanban");

  // Automatically switch tab if user clicks #kanban anchor
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === "#kanban") {
        setActiveTab("kanban");
      }
    };
    handleHashChange();
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  return (
    <section id="kanban" className="py-24 relative overflow-hidden bg-white scroll-mt-20">
      <div id="demo" className="w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-14 relative z-10 scroll-mt-24">
        {/* Section Header */}
        <div className="text-center max-w-4xl mx-auto space-y-4 mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F6F5EF] border border-[#E5E7EB] text-xs font-mono font-bold text-[#111827] shadow-2xs">
            <Sparkles className="w-4 h-4 text-[#137333]" />
            <span>Trải Nghiệm Giao Diện Thực Tế</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#111827] font-sans">
            Xem Trực Quan{" "}
            <span className="underline decoration-2 decoration-[#137333]">
              Không Gian Làm Việc PROGA
            </span>
          </h2>
          <p className="text-[#6B7280] text-base sm:text-lg font-sans">
            Chuyển đổi giữa 3 phân hệ cốt lõi: Bảng Kanban 4 cột, Trợ lý AI Phân rã &amp; Cảnh báo rủi ro, và Báo cáo tiến độ tuần xuất Excel.
          </p>
        </div>

        {/* Tab Switcher Buttons */}
        <div className="flex justify-center mb-10">
          <div className="inline-flex flex-wrap justify-center p-1.5 rounded-2xl bg-[#F6F5EF] border border-[#E5E7EB] gap-2 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab("kanban")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all font-sans cursor-pointer ${
                activeTab === "kanban"
                  ? "bg-[#111827] text-white shadow-md"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              <Kanban className="w-4 h-4" />
              Bảng Kanban 4 Cột
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("ai")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all font-sans cursor-pointer ${
                activeTab === "ai"
                  ? "bg-[#111827] text-white shadow-md"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              <Bot className="w-4 h-4" />
              AI Phân Rã &amp; Rủi Ro
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("report")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all font-sans cursor-pointer ${
                activeTab === "report"
                  ? "bg-[#137333] text-white shadow-md"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Báo Cáo Tiến Độ &amp; Excel
            </button>
          </div>
        </div>

        {/* Tab Content Display */}
        <div className="bg-[#F6F5EF] rounded-3xl p-6 md:p-8 border border-[#E5E7EB] shadow-lg">
          {/* TAB 1: KANBAN BOARD PREVIEW */}
          {activeTab === "kanban" && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
                <div>
                  <h3 className="text-xl font-bold text-[#111827] flex items-center gap-2 font-sans">
                    <Layers className="w-5 h-5 text-[#111827]" />
                    Space: Dự án Khóa luận Tốt nghiệp IUH-PROGA — Sprint 3
                  </h3>
                  <p className="text-xs text-[#6B7280] font-mono mt-1 font-semibold">
                    Đồng bộ trạng thái thời gian thực qua WebSocket • Quy trình nghiệm thu 4 cột chuẩn Agile
                  </p>
                </div>
                <span className="px-3.5 py-1.5 rounded-xl bg-[#E6F4EA] text-[#137333] text-xs font-mono font-bold">
                  Sprint đang diễn ra
                </span>
              </div>

              {/* Kanban 4 Columns Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* COLUMN 1: CẦN LÀM */}
                <div className="bg-white rounded-2xl p-4 border border-[#E5E7EB] space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between font-mono text-xs font-bold text-slate-600 pb-2 border-b border-[#E5E7EB]">
                    <span>CẦN LÀM (1)</span>
                    <span className="w-2 h-2 rounded-full bg-slate-400" />
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F6F5EF] border border-[#E5E7EB] space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                        Cao
                      </span>
                      <span className="text-[#6B7280]">Task-12</span>
                    </div>
                    <p className="text-xs font-semibold text-[#111827]">
                      Thiết lập Pipeline CI/CD GitHub Actions cho 6 Microservices
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-[#6B7280] pt-2 border-t border-[#E5E7EB]">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" /> Minh Quân
                      </span>
                      <span className="flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3" /> 2 ngày
                      </span>
                    </div>
                  </div>
                </div>

                {/* COLUMN 2: ĐANG LÀM */}
                <div className="bg-white rounded-2xl p-4 border border-[#E5E7EB] space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between font-mono text-xs font-bold text-[#D97706] pb-2 border-b border-[#E5E7EB]">
                    <span>ĐANG LÀM (1)</span>
                    <span className="w-2 h-2 rounded-full bg-[#D97706]" />
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F6F5EF] border border-[#E5E7EB] space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-[#FDEDEC] text-[#D93025] font-bold">
                        Khẩn cấp
                      </span>
                      <span className="text-[#6B7280]">Task-10</span>
                    </div>
                    <p className="text-xs font-semibold text-[#111827]">
                      Tối ưu tốc độ phản hồi Native Gemini Client &amp; Cache báo cáo
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-[#6B7280] pt-2 border-t border-[#E5E7EB]">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" /> Trần Duy
                      </span>
                      <span className="flex items-center gap-1 font-mono text-[#D97706] font-bold">
                        <Clock className="w-3 h-3" /> Hôm nay
                      </span>
                    </div>
                  </div>
                </div>

                {/* COLUMN 3: CHỜ DUYỆT */}
                <div className="bg-white rounded-2xl p-4 border border-[#E5E7EB] space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between font-mono text-xs font-bold text-sky-700 pb-2 border-b border-[#E5E7EB]">
                    <span>CHỜ DUYỆT (1)</span>
                    <span className="w-2 h-2 rounded-full bg-sky-500" />
                  </div>
                  <div className="p-3.5 rounded-xl bg-sky-50/50 border border-sky-200 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-bold">
                        Chờ nghiệm thu
                      </span>
                      <span className="text-[#6B7280]">Task-09</span>
                    </div>
                    <p className="text-xs font-semibold text-[#111827]">
                      Tự động Rollover công việc chưa hoàn thành khi đóng Sprint
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-[#6B7280] pt-2 border-t border-sky-200/70">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" /> Trần Duy
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#137333] text-white text-[10px] font-bold">
                        Duyệt ngay
                      </span>
                    </div>
                  </div>
                </div>

                {/* COLUMN 4: HOÀN THÀNH */}
                <div className="bg-white rounded-2xl p-4 border border-[#E5E7EB] space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between font-mono text-xs font-bold text-[#137333] pb-2 border-b border-[#E5E7EB]">
                    <span>HOÀN THÀNH (1)</span>
                    <span className="w-2 h-2 rounded-full bg-[#137333]" />
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-[#E6F4EA] text-[#137333] font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Đã nghiệm thu
                      </span>
                      <span className="text-[#6B7280]">Task-08</span>
                    </div>
                    <p className="text-xs font-semibold text-[#111827]">
                      Xây dựng luồng Quên mật khẩu OTP &amp; Đổi mật khẩu bảo mật
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-[#6B7280] pt-2 border-t border-emerald-200/70">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" /> Cao Sơn
                      </span>
                      <span className="text-[#137333] font-bold font-mono">100%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AI REQUIREMENT & RISK PREVIEW */}
          {activeTab === "ai" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in duration-300">
              <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] space-y-4 shadow-2xs">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                  <div className="flex items-center gap-2">
                    <Bot className="w-5 h-5 text-[#111827]" />
                    <h4 className="font-bold text-sm text-[#111827]">
                      Requirement Agent — Quy trình 3 bước
                    </h4>
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#F6F5EF] text-[#111827]">
                    Canvas Preview
                  </span>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#F6F5EF] border border-[#E5E7EB]">
                    <p className="font-bold text-[#111827]">Bước 1: Nạp tài liệu đặc tả &amp; Khảo sát nhanh</p>
                    <p className="text-[#6B7280] mt-1">
                      Đọc file Word/PDF, sinh các phương án lựa chọn về mô hình Agile, số thành viên và chu kỳ Sprint.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F6F5EF] border border-[#E5E7EB]">
                    <p className="font-bold text-[#111827]">Bước 2: Bản kế hoạch Demo đa Sprint</p>
                    <p className="text-[#6B7280] mt-1">
                      Trình bày lộ trình từng Sprint kèm danh sách công việc chính để Quản lý chỉnh sửa trực tiếp trước khi chốt.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="font-bold text-[#137333]">Bước 3: Tạo bảng WBS &amp; Đẩy 1 chạm vào Space</p>
                    <p className="text-emerald-900 mt-1">
                      Sinh đủ Task với độ ưu tiên, ngày công ước tính và cảnh báo rủi ro, sẵn sàng khởi tạo Space ngay lập tức.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] space-y-4 shadow-2xs">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-[#D97706]" />
                    <h4 className="font-bold text-sm text-[#111827]">
                      Schedule Risk Warning Agent
                    </h4>
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    Sprint đang chạy
                  </span>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-800">Phát hiện trễ hạn trên Sprint hiện tại</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                        Ưu tiên xử lý
                      </span>
                    </div>
                    <p className="text-slate-700">
                      Loại trừ hoàn toàn Sprint tương lai chưa bắt đầu, chỉ cảnh báo đúng các công việc đang ảnh hưởng tiến độ thực tế.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-200 space-y-1">
                    <span className="font-bold text-sky-900 block">Giải pháp điều phối 1 chạm</span>
                    <p className="text-slate-700">
                      Gợi ý san sẻ công việc sang thành viên cùng chuyên môn đang ít tải, hoặc kích hoạt bắt đầu và gia hạn dứt điểm chỉ với 1 lần bấm.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INFORMATION SYNTHESIZER REPORT & EXCEL PREVIEW */}
          {activeTab === "report" && (
            <div className="space-y-5 animate-in fade-in duration-300">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-[#E5E7EB]">
                  <p className="text-[11px] font-bold text-[#6B7280] uppercase">Tiến độ hoàn thành</p>
                  <p className="text-2xl font-extrabold text-[#111827] mt-1">78%</p>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-[#137333] w-[78%] rounded-full" />
                  </div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-[#E5E7EB]">
                  <p className="text-[11px] font-bold text-[#6B7280] uppercase">Chờ nghiệm thu</p>
                  <p className="text-2xl font-extrabold text-sky-700 mt-1">3 việc</p>
                  <p className="text-[11px] text-[#6B7280] mt-1">Sẵn sàng duyệt hoàn thành</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-[#E5E7EB]">
                  <p className="text-[11px] font-bold text-[#6B7280] uppercase">Vướng mắc kỹ thuật</p>
                  <p className="text-2xl font-extrabold text-amber-600 mt-1">2 điểm</p>
                  <p className="text-[11px] text-[#6B7280] mt-1">Trích xuất từ thảo luận &amp; log</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-[#E5E7EB]">
                  <p className="text-[11px] font-bold text-[#6B7280] uppercase">Xuất báo cáo</p>
                  <p className="text-sm font-bold text-[#137333] mt-2 flex items-center gap-1.5">
                    <FileSpreadsheet className="w-4 h-4" /> Excel 3 trang tính
                  </p>
                  <p className="text-[11px] text-[#6B7280] mt-1">Tổng quan • Nhân sự • Rủi ro</p>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-[#111827]">
                    Báo cáo chi tiết theo từng thành viên &amp; Tối ưu chi phí Token
                  </h4>
                  <p className="text-xs text-[#6B7280]">
                    Hiển thị tức thì số liệu thực tế (0 token), chỉ kích hoạt Gemini AI khi Quản lý bấm tổng hợp và tự lưu đệm đồng bộ giữa tab Báo cáo và Trợ lý AI.
                  </p>
                </div>
                <span className="px-3.5 py-1.5 rounded-xl bg-[#111827] text-white text-xs font-bold shrink-0">
                  Mở sẵn trong mọi Space
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
