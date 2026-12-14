"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  Menu,
  X,
  LayoutDashboard,
  Bot,
  BarChart3,
  Zap,
} from "lucide-react";

import { useAuthStore } from "@/stores/useAuthStore";

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated, loadAuthFromStorage } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    loadAuthFromStorage();
    setMounted(true);
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E5E7EB] py-3 shadow-sm"
          : "bg-white/70 backdrop-blur-sm py-4 border-b border-transparent"
      }`}
    >
      <div className="w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-14 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-[#111827] flex items-center justify-center shadow-sm">
            <Sparkles className="w-5 h-5 text-white group-hover:rotate-12 transition-transform duration-300" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-xl tracking-wider text-[#111827] font-sans leading-none">
              PROGA
            </span>
            <span className="text-[10px] uppercase tracking-widest text-[#6B7280] font-mono font-bold mt-0.5">
              AI Project Platform
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links — 100% working anchors matching real sections */}
        <nav className="hidden md:flex items-center gap-8 bg-[#F6F5EF] px-7 py-2.5 rounded-full border border-[#E5E7EB] shadow-2xs">
          <a
            href="#ai-agents"
            className="text-sm font-semibold text-[#111827] hover:text-[#137333] transition-colors flex items-center gap-1.5"
          >
            <Bot className="w-4 h-4 text-[#111827]" />
            Bộ ba AI Agents
          </a>
          <a
            href="#features"
            className="text-sm font-semibold text-[#111827] hover:text-[#137333] transition-colors flex items-center gap-1.5"
          >
            <Zap className="w-4 h-4 text-[#137333]" />
            Tính năng
          </a>
          <a
            href="#kanban"
            className="text-sm font-semibold text-[#111827] hover:text-[#137333] transition-colors flex items-center gap-1.5"
          >
            <LayoutDashboard className="w-4 h-4 text-[#137333]" />
            Bảng Kanban
          </a>
          <a
            href="#demo"
            className="text-sm font-semibold text-[#111827] hover:text-[#137333] transition-colors flex items-center gap-1.5"
          >
            <BarChart3 className="w-4 h-4 text-[#111827]" />
            Xem trước hệ thống
          </a>
        </nav>

        {/* Action Buttons */}
        <div className="hidden md:flex items-center gap-3">
          {mounted && isAuthenticated && user ? (
            <div className="flex items-center gap-3 bg-[#F6F5EF] pl-3 pr-2 py-1.5 rounded-full border border-[#E5E7EB] shadow-2xs">
              <div className="w-8 h-8 rounded-full bg-[#111827] text-white font-bold font-mono text-xs flex items-center justify-center">
                {user.username.substring(0, 2).toUpperCase()}
              </div>
              <div className="flex flex-col text-left pr-1">
                <span className="text-xs font-bold text-[#111827] font-sans leading-tight">
                  {user.fullName || user.username}
                </span>
                <span className="text-[10px] text-[#6B7280] font-mono leading-tight">
                  {user.email}
                </span>
              </div>
              <Link
                href="/workspaces"
                className="group inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold text-white bg-[#111827] hover:bg-[#1F2937] shadow-sm transition-all duration-200"
              >
                <span>Vào Workspace</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-bold text-[#111827] hover:bg-[#F6F5EF] px-4 py-2 rounded-xl transition-colors"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#111827] hover:bg-[#1F2937] shadow-md transition-all duration-200"
              >
                <span>Bắt đầu ngay</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-lg bg-[#F6F5EF] border border-[#E5E7EB] text-[#111827]"
          aria-label="Mở menu"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#FFFFFF] border-b border-[#E5E7EB] px-6 py-6 mt-2 space-y-4 animate-in fade-in slide-in-from-top-4">
          <a
            href="#ai-agents"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-[#111827] font-semibold py-2"
          >
            Bộ ba AI Agents
          </a>
          <a
            href="#features"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-[#111827] font-semibold py-2"
          >
            Tính năng hệ thống
          </a>
          <a
            href="#kanban"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-[#111827] font-semibold py-2"
          >
            Bảng Kanban &amp; Sprint
          </a>
          <a
            href="#demo"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-[#111827] font-semibold py-2"
          >
            Xem trước hệ thống
          </a>
          <div className="pt-4 border-t border-[#E5E7EB] flex flex-col gap-3">
            {mounted && isAuthenticated && user ? (
              <Link
                href="/workspaces"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center block py-2.5 rounded-xl bg-[#111827] text-white font-bold text-sm shadow-md"
              >
                Vào Workspace Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-xl border border-[#E5E7EB] text-[#111827] font-bold text-sm"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-xl bg-[#111827] text-white font-bold text-sm shadow-md"
                >
                  Đăng ký tài khoản
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
