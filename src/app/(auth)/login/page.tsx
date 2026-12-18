"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  LogIn,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { authService } from "@/services/auth.service";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";

function LoginFormContent() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [noticeMsg, setNoticeMsg] = useState("");
  const [noticeType, setNoticeType] = useState<"success" | "warning">("success");
  const setAuth = useAuthStore((state) => state.setAuth);

  useEffect(() => {
    const notice = searchParams.get("notice");
    if (notice === "password_changed") {
      setNoticeType("success");
      setNoticeMsg("Đổi mật khẩu (đã xác thực OTP) thành công! Vui lòng đăng nhập lại bằng mật khẩu mới.");
    } else if (notice === "password_reset") {
      setNoticeType("success");
      setNoticeMsg("Đặt lại mật khẩu qua OTP thành công! Bạn có thể đăng nhập ngay bây giờ.");
    } else if (notice === "session_idle_timeout") {
      setNoticeType("warning");
      setNoticeMsg("Phiên làm việc đã tự động đăng xuất sau 20 phút không hoạt động. Vui lòng đăng nhập lại.");
    } else if (notice === "session_replaced") {
      setNoticeType("warning");
      setNoticeMsg("Tài khoản đã được đăng nhập trên một trình duyệt Web khác. Phiên làm việc trước đó đã tự động kết thúc.");
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg("Vui lòng nhập email hoặc tên đăng nhập.");
      return;
    }
    if (!password) {
      setErrorMsg("Vui lòng nhập mật khẩu.");
      return;
    }

    setLoading(true);
    try {
      const data = await authService.login(trimmedEmail, password);
      if (data.user && data.accessToken) {
        setAuth(data.user, data.accessToken);
        window.location.href = "/workspaces";
      } else {
        setErrorMsg("Không nhận được phiên đăng nhập từ máy chủ. Vui lòng thử lại.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(
        err.response?.data?.message ||
          "Đăng nhập thất bại. Vui lòng kiểm tra lại tài khoản hoặc mật khẩu."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout mode="login">
      {/* Form Header */}
      <div className="space-y-2 mb-7">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F6F5EF] border border-[#E5E7EB] text-[11px] font-mono font-bold text-[#111827]">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          <span>Đăng nhập Workspace</span>
        </div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#111827] tracking-tight">
          Chào mừng trở lại
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
          Nhập thông tin tài khoản để tiếp tục quản lý tiến độ và làm việc cùng AI Agents.
        </p>
      </div>

      {/* Notice Banner (password change/reset or 10-min idle timeout) */}
      {noticeMsg && (
        <div
          className={`mb-5 p-3.5 rounded-2xl border text-xs font-medium flex items-start gap-2.5 ${
            noticeType === "warning"
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          {noticeType === "warning" ? (
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <span>{noticeMsg}</span>
        </div>
      )}

      {/* Error Alert */}
      {errorMsg && (
        <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2.5 animate-in fade-in duration-150">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="text-xs font-bold text-[#111827] block"
          >
            Email hoặc tên đăng nhập
          </label>
          <div className="relative group">
            <Mail className="w-4 h-4 text-[#6B7280] group-focus-within:text-[#111827] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="login-email"
              type="text"
              required
              autoComplete="username"
              placeholder="developer@proga.vn hoặc sonluu_pm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAF7] focus:bg-white text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/5 transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="text-xs font-bold text-[#111827] block"
            >
              Mật khẩu
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
            >
              Quên mật khẩu?
            </Link>
          </div>
          <div className="relative group">
            <Lock className="w-4 h-4 text-[#6B7280] group-focus-within:text-[#111827] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder="Nhập mật khẩu của bạn"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-11 py-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAF7] focus:bg-white text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/5 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] hover:text-[#111827] rounded-lg transition-colors cursor-pointer"
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] active:scale-[0.99] text-white font-bold text-sm shadow-lg shadow-slate-900/15 transition-all flex items-center justify-center gap-2 mt-6 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer group"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang xác thực...</span>
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập vào hệ thống</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </>
          )}
        </button>
      </form>

      {/* Divider */}
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-[#E5E7EB]" />
        </div>
        <div className="relative flex justify-center text-[11px]">
          <span className="px-3 bg-white text-[#6B7280]">
            Người dùng mới tại PROGA?
          </span>
        </div>
      </div>

      {/* Bottom Link */}
      <Link
        href="/register"
        className="w-full py-2.5 px-4 rounded-xl bg-[#F6F5EF] hover:bg-[#ECEAE0] border border-[#E5E7EB] text-[#111827] font-bold text-xs transition-colors flex items-center justify-center gap-2"
      >
        <span>Tạo tài khoản mới miễn phí</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </AuthSplitLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginFormContent />
    </Suspense>
  );
}
