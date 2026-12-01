"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ArrowLeft, ShieldCheck, Zap } from "lucide-react";

interface AuthSplitLayoutProps {
  mode: "login" | "register";
  children: React.ReactNode;
}

export function AuthSplitLayout({ mode, children }: AuthSplitLayoutProps) {
  const isLogin = mode === "login";

  return (
    <div className="min-h-screen w-full relative flex flex-col justify-between bg-[#FAFAF7] text-[#111827] selection:bg-[#111827] selection:text-white p-5 sm:p-8 lg:p-10 overflow-hidden">
      {/* Subtle Dot Background Pattern & Soft Ambient Glows */}
      <div
        className="absolute inset-0 pointer-events-none opacity-45"
        style={{
          backgroundImage: "radial-gradient(#CBD5E1 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <div className="absolute -top-16 right-0 w-96 h-96 rounded-full bg-emerald-100/50 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-16 left-0 w-96 h-96 rounded-full bg-indigo-100/40 blur-3xl pointer-events-none" />

      {/* Top Navigation Bar with PROGA Logo */}
      <header className="relative z-10 w-full max-w-6xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-[#111827] flex items-center justify-center shadow-sm group-hover:bg-[#1F2937] transition-colors">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-extrabold text-xl tracking-wider text-[#111827]">
              PROGA
            </span>
          </Link>

          {/* <Link
            href="/"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 hover:bg-white border border-[#E5E7EB] text-xs font-semibold text-[#4B5563] hover:text-[#111827] transition-all shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Trang chủ</span>
          </Link> */}
        </div>

        <div className="text-xs text-[#6B7280] flex items-center gap-2">
          <span className="hidden sm:inline">
            {isLogin ? "Chưa có tài khoản?" : "Đã có tài khoản?"}
          </span>
          <Link
            href={isLogin ? "/register" : "/login"}
            className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#F6F5EF] border border-[#E5E7EB] text-[#111827] font-bold transition-all shadow-2xs"
          >
            {isLogin ? "Đăng ký ngay" : "Đăng nhập"}
          </Link>
        </div>
      </header>

      {/* Centered Auth Form Card */}
      <main className="relative z-10 w-full max-w-[440px] mx-auto my-8">
        <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-[#E5E7EB] shadow-xl shadow-slate-900/[0.06] p-7 sm:p-9">
          {children}
        </div>

        {/* Quick Trust Highlights */}
        <div className="mt-5 flex items-center justify-center gap-5 text-[11px] text-[#6B7280] font-mono">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Xác thực JWT</span>
          </div>
          <span className="text-slate-300">•</span>
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            <span>Đồng bộ thời gian thực</span>
          </div>
        </div>
      </main>

      {/* Bottom Subtle Footer */}
      <footer className="relative z-10 text-center text-[11px] text-[#6B7280]">
        © 2026 IUH-PROGA • Hệ thống Quản lý Dự án Phần mềm tích hợp AI
      </footer>
    </div>
  );
}
