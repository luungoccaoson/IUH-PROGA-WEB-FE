"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { authService } from "@/services/auth.service";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { validateStrongPassword } from "@/utils/passwordValidation";
import { PasswordStrengthMeter } from "@/components/auth/PasswordStrengthMeter";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg("Vui lòng nhập địa chỉ email hợp lệ đã đăng ký.");
      return;
    }

    setLoading(true);
    try {
      const msg = await authService.forgotPassword(trimmedEmail);
      setInfoMsg(msg);
      setStep(2);
      setCooldown(45);
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.message ||
          "Không thể gửi mã OTP. Vui lòng kiểm tra lại email đã đăng ký."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMsg("Mã OTP phải gồm đúng 6 chữ số được gửi trong email.");
      return;
    }
    const strongPwError = validateStrongPassword(newPassword, "Mật khẩu mới");
    if (strongPwError) {
      setErrorMsg(strongPwError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword(email.trim().toLowerCase(), cleanOtp, newPassword);
      router.push("/login?notice=password_reset");
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.message ||
          "Không thể đặt lại mật khẩu. Vui lòng kiểm tra lại mã OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout mode="login">
      <div className="space-y-2 mb-6">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F6F5EF] border border-[#E5E7EB] text-[11px] font-mono font-bold text-[#111827]">
          <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
          <span>Khôi phục mật khẩu qua OTP</span>
        </div>
        <h1 className="text-2xl font-extrabold text-[#111827] tracking-tight">
          {step === 1 ? "Quên mật khẩu?" : "Nhập mã OTP & Mật khẩu mới"}
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
          {step === 1
            ? "Nhập email tài khoản của bạn. Hệ thống sẽ gửi mã OTP 6 chữ số có hiệu lực 5 phút."
            : `Mã OTP 6 chữ số đã được gửi tới ${email.trim()}. Vui lòng kiểm tra hộp thư đến hoặc thư rác.`}
        </p>
      </div>

      {infoMsg && (
        <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{infoMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {step === 1 ? (
        <form onSubmit={handleSendOtp} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="forgot-email"
              className="text-xs font-bold text-[#111827] block"
            >
              Email đã đăng ký
            </label>
            <div className="relative group">
              <Mail className="w-4 h-4 text-[#6B7280] group-focus-within:text-[#111827] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="forgot-email"
                type="email"
                required
                placeholder="developer@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAF7] focus:bg-white text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/5 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white font-bold text-sm shadow-lg shadow-slate-900/15 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang gửi mã OTP...</span>
              </>
            ) : (
              <>
                <span>Gửi mã OTP xác thực</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} noValidate className="space-y-3.5">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label
                htmlFor="reset-otp"
                className="text-xs font-bold text-[#111827] block"
              >
                Mã OTP (6 chữ số)
              </label>
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={() => handleSendOtp()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                {cooldown > 0 ? `Gửi lại sau ${cooldown}s` : "Gửi lại OTP"}
              </button>
            </div>
            <input
              id="reset-otp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              placeholder="Nhập 6 chữ số OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAF7] focus:bg-white text-center font-mono text-lg font-bold tracking-[0.4em] text-[#111827] placeholder:text-slate-400 placeholder:tracking-normal placeholder:text-sm focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/5 transition-all"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="reset-new-password"
              className="text-xs font-bold text-[#111827] block"
            >
              Mật khẩu mới
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="reset-new-password"
                type={showNewPassword ? "text" : "password"}
                required
                placeholder="≥8 ký tự, Hoa, thường, số, ký tự đặc biệt"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#FAFAF7] focus:bg-white text-sm text-[#111827] focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/5 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <PasswordStrengthMeter password={newPassword} compact />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="reset-confirm-password"
              className="text-xs font-bold text-[#111827] block"
            >
              Xác nhận mật khẩu mới
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="reset-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                required
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#FAFAF7] focus:bg-white text-sm text-[#111827] focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/5 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white font-bold text-sm shadow-lg shadow-slate-900/15 transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xác nhận...</span>
              </>
            ) : (
              <span>Xác nhận đặt lại mật khẩu</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep(1);
              setErrorMsg("");
              setInfoMsg("");
            }}
            className="w-full py-2 text-xs font-semibold text-[#6B7280] hover:text-[#111827] transition-colors cursor-pointer"
          >
            Dùng email khác
          </button>
        </form>
      )}

      <div className="mt-6 pt-5 border-t border-[#E5E7EB] text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111827] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại đăng nhập</span>
        </Link>
      </div>
    </AuthSplitLayout>
  );
}
