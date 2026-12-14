"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, GitBranch, Code2, Globe } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-[#E5E7EB] bg-[#F6F5EF] pt-16 pb-12 relative overflow-hidden">
      <div className="w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-14 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-[#E5E7EB]">
          {/* Brand Col */}
          <div className="space-y-4 md:col-span-1">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#111827] flex items-center justify-center shadow-sm">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-extrabold text-xl tracking-wider text-[#111827] font-sans">
                PROGA
              </span>
            </Link>
            <p className="text-[#6B7280] text-xs leading-relaxed font-sans font-medium">
              Hệ sinh thái Quản lý Dự án Phần mềm tích hợp Bộ ba AI Agents, Bảng Kanban thời gian thực và Tổng hợp báo cáo Excel chuyên sâu.
            </p>
            <div className="flex items-center gap-3 pt-2 text-[#6B7280]">
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center hover:text-[#111827] transition-all shadow-2xs"
              >
                <GitBranch className="w-4 h-4" />
              </a>
              <a
                href="#ai-agents"
                className="w-8 h-8 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center hover:text-[#137333] transition-all shadow-2xs"
              >
                <Code2 className="w-4 h-4" />
              </a>
              <a
                href="#features"
                className="w-8 h-8 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center hover:text-[#111827] transition-all shadow-2xs"
              >
                <Globe className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="space-y-3">
            <p className="text-xs font-mono font-bold uppercase text-[#111827] tracking-wider">
              Điều Hướng Nhanh
            </p>
            <ul className="space-y-2 text-xs text-[#6B7280] font-sans font-semibold">
              <li>
                <Link href="/workspaces" className="hover:text-[#111827] transition-colors">
                  Danh sách Workspace
                </Link>
              </li>
              <li>
                <a href="#ai-agents" className="hover:text-[#111827] transition-colors">
                  Bộ ba AI Agents
                </a>
              </li>
              <li>
                <a href="#kanban" className="hover:text-[#137333] transition-colors">
                  Bảng Kanban &amp; Xem trước
                </a>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#137333] transition-colors">
                  Đăng nhập / Đăng ký
                </Link>
              </li>
            </ul>
          </div>

          {/* Tech Stack Links */}
          <div className="space-y-3">
            <p className="text-xs font-mono font-bold uppercase text-[#111827] tracking-wider">
              Công Nghệ Nền Tảng
            </p>
            <ul className="space-y-2 text-xs text-[#6B7280] font-sans font-semibold">
              <li className="flex items-center gap-1.5 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-[#111827]" />
                Next.js 16 &amp; Tailwind CSS v4
              </li>
              <li className="flex items-center gap-1.5 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-[#137333]" />
                Spring Cloud Microservices (Java 21)
              </li>
              <li className="flex items-center gap-1.5 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                PostgreSQL 16 &amp; Redis Cache
              </li>
              <li className="flex items-center gap-1.5 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
                Google Gemini AI &amp; STOMP WebSocket
              </li>
            </ul>
          </div>

          {/* Project Metadata */}
          <div className="space-y-3">
            <p className="text-xs font-mono font-bold uppercase text-[#111827] tracking-wider">
              Khóa Luận Tốt Nghiệp
            </p>
            <p className="text-xs text-[#6B7280] leading-relaxed font-sans font-medium">
              Trường Đại học Công nghiệp TP.HCM (IUH) — Khoa Công nghệ Thông tin.
            </p>
            <div className="p-3 rounded-xl bg-white border border-[#E5E7EB] text-[11px] font-mono text-[#111827] shadow-2xs">
              <span className="font-bold">Dự án:</span> IUH-PROGA Ecosystem
              <br />
              <span className="text-[#137333] font-bold">Triển khai:</span> Vercel &amp; Azure Cloud
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B7280] font-mono font-semibold">
          <p>© {new Date().getFullYear()} IUH-PROGA Ecosystem. All rights reserved.</p>
          <p>Khoa Công nghệ Thông tin — Đại học Công nghiệp TP.HCM</p>
        </div>
      </div>
    </footer>
  );
}
