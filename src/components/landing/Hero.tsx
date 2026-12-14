"use client";

import React from "react";
import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Layers,
  Zap,
  Play,
  ShieldCheck,
  Cpu,
} from "lucide-react";

export function Hero() {
  return (
    <section className="relative pt-28 pb-20 md:pt-36 md:pb-28 overflow-hidden bg-white">
      <div className="w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-14 relative z-10">
        <div className="text-center max-w-5xl mx-auto space-y-6">
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F6F5EF] border border-[#E5E7EB] text-xs font-mono font-bold text-[#111827] shadow-2xs">
            <Sparkles className="w-4 h-4 text-[#137333]" />
            <span>IUH-PROGA — Nền tảng Quản lý Dự án Phần mềm tích hợp AI</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#137333]" />
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-extrabold tracking-tight leading-[1.12] text-[#111827] font-sans">
            Quản Lý Dự Án Thông Minh Với{" "}
            <span className="text-[#111827] underline decoration-2 underline-offset-8 decoration-[#137333]">
              Bộ Ba AI Agents
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-xl text-[#4B5563] max-w-4xl mx-auto leading-relaxed font-sans">
            PROGA tự động phân rã tài liệu đặc tả thành danh sách Task WBS theo Sprint, cảnh báo sớm rủi ro tiến độ trên bảng Kanban 4 cột và tổng hợp báo cáo tuần trực quan xuất Excel tức thì.
          </p>

          {/* Action CTAs */}
          <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/workspaces"
              className="w-full sm:w-auto px-8 py-4 rounded-xl text-base font-bold text-white bg-[#111827] hover:bg-[#1F2937] shadow-lg hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-3"
            >
              <span>Vào Workspace Ngay</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
            <a
              href="#kanban"
              className="w-full sm:w-auto px-7 py-4 rounded-xl text-base font-semibold text-[#111827] bg-[#F6F5EF] hover:bg-[#EAE8DE] border border-[#E5E7EB] transition-all flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-[#137333] text-[#137333]" />
              <span>Xem Giao Diện Trực Quan</span>
            </a>
          </div>

          {/* Feature Highlights Pills */}
          <div className="pt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-[#6B7280] font-mono font-semibold">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#137333]" />
              <span>Phân quyền Quản lý • Trợ lý • Thành viên</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#D97706]" />
              <span>Đồng bộ Kanban &amp; Thông báo thời gian thực</span>
            </div>
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#111827]" />
              <span>Requirement • Risk Warning • Information Synthesizer</span>
            </div>
          </div>
        </div>

        {/* Hero Interactive Visual Mockup — Full Width Balanced */}
        <div className="mt-14 relative w-full max-w-6xl mx-auto">
          <div className="p-1.5 rounded-3xl bg-[#E5E7EB]/80 shadow-xl">
            <div className="bg-white rounded-[22px] overflow-hidden border border-[#E5E7EB]">
              {/* Window Header Bar */}
              <div className="bg-[#F6F5EF] px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#D93025]" />
                  <div className="w-3 h-3 rounded-full bg-[#D97706]" />
                  <div className="w-3 h-3 rounded-full bg-[#137333]" />
                  <span className="ml-3 text-xs font-mono text-[#6B7280] font-semibold">
                    proga://workspace/kltn-iuh/ai-requirement-agent
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F4EA] text-[#137333] text-xs font-mono font-bold">
                  <span className="w-2 h-2 rounded-full bg-[#137333] animate-pulse" />
                  3 Tác tử AI trực tuyến
                </span>
              </div>

              {/* Window Body */}
              <div className="p-6 md:p-8 bg-white space-y-6">
                {/* User Input Mockup */}
                <div className="flex items-start gap-4 max-w-4xl">
                  <div className="w-9 h-9 rounded-xl bg-[#F6F5EF] border border-[#E5E7EB] flex items-center justify-center shrink-0">
                    <span className="font-bold text-xs font-mono text-[#111827]">PM</span>
                  </div>
                  <div className="bg-[#F6F5EF] p-4 rounded-2xl border border-[#E5E7EB] text-sm text-[#111827]">
                    <p className="font-mono text-xs text-[#6B7280] mb-1 font-bold">
                      Nạp tài liệu đặc tả dự án (.docx / .pdf):
                    </p>
                    <p className="text-[#111827] font-sans font-medium">
                      &quot;Phân rã hệ thống Quản lý Dự án Agile Microservices gồm xác thực JWT, bảng Kanban 4 cột, Rollover Sprint và báo cáo tiến độ tuần.&quot;
                    </p>
                  </div>
                </div>

                {/* AI Agent Response */}
                <div className="flex items-start gap-4 w-full ml-auto justify-end">
                  <div className="space-y-4 w-full max-w-5xl">
                    <div className="flex justify-end">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F6F5EF] border border-[#E5E7EB] text-xs text-[#111827] font-mono font-bold">
                        <Bot className="w-3.5 h-3.5 text-[#137333]" />
                        <span>Requirement Agent • Đã phân rã kế hoạch WBS vào Canvas Preview</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                      <div className="p-4 rounded-2xl bg-[#F6F5EF] border border-[#E5E7EB] space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#111827]">
                            Sprint 1 • 7 ngày
                          </span>
                          <span className="text-[10px] font-mono font-bold text-[#D93025]">
                            Ưu tiên Cao
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[#111827]">
                          Auth Service, JWT &amp; Quên mật khẩu OTP
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-[#6B7280] font-mono pt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" /> 2 ngày
                          </span>
                          <span className="flex items-center gap-1 text-[#137333] font-bold">
                            <CheckCircle2 className="w-3 h-3" /> Đã nghiệm thu
                          </span>
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-[#F6F5EF] border border-[#E5E7EB] space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#111827]">
                            Sprint 2 • 7 ngày
                          </span>
                          <span className="text-[10px] font-mono font-bold text-[#D97706]">
                            Đang diễn ra
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[#111827]">
                          Bảng Kanban 4 cột &amp; Tự động Rollover Sprint
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-[#6B7280] font-mono pt-1">
                          <span className="flex items-center gap-1">
                            <Layers className="w-3 h-3" /> Fullstack
                          </span>
                          <span className="text-sky-700 font-bold">Chờ duyệt</span>
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-[#F6F5EF] border border-[#E5E7EB] space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#111827]">
                            Sprint 3 • 7 ngày
                          </span>
                          <span className="text-[10px] font-mono font-bold text-[#137333]">
                            Báo cáo AI
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[#111827]">
                          Tổng hợp báo cáo tiến độ tuần &amp; Xuất Excel
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-[#6B7280] font-mono pt-1">
                          <span className="flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-[#137333]" /> Gemini AI
                          </span>
                          <span className="text-[#111827] font-bold">3 trang tính</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
