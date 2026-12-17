"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  User,
  Mail,
  Lock,
  Phone,
  UserPlus,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  BadgeCheck,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { authService } from "@/services/auth.service";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,50}$/;
const PHONE_REGEX = /^[0-9+\-\s]{9,15}$/;
const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,100}$/;

export default function RegisterPage() {
  const [step, setStep] = useState<"form" | "otp">("form");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  // OTP state
  const [challengeId, setChallengeId] = useState("");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const setAuth = useAuthStore((state) => state.setAuth);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const passwordStrength = useMemo(() => {
    if (!password) return { score: 0, label: "", color: "bg-slate-200" };
    let score = 0;
    if (password.length >= 8) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9\s]/.test(password)) score++;

    if (score <= 1) return { score: 1, label: "Yếu", color: "bg-rose-500" };
    if (score === 2) return { score: 2, label: "Trung bình", color: "bg-amber-500" };
    if (score === 3) return { score: 3, label: "Khá tốt", color: "bg-sky-500" };
    return { score: 4, label: "Mạnh", color: "bg-emerald-500" };
  }, [password]);

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    const trimmedUser = username.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = fullName.trim();
    const trimmedPhone = phoneNumber.trim();

    if (!trimmedUser || !trimmedEmail || !password) {
      setErrorMsg("Vui lòng điền đầy đủ các trường bắt buộc (Tên đăng nhập, Email, Mật khẩu).");
      return;
    }

    if (!USERNAME_REGEX.test(trimmedUser)) {
      setErrorMsg("Tên đăng nhập phải từ 3 đến 50 ký tự, chỉ gồm chữ, số và ký tự ., _, - (không chứa khoảng trắng).");
      return;
    }

    if (trimmedName.length > 100) {
      setErrorMsg("Họ và tên không được vượt quá 100 ký tự.");
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg("Địa chỉ email không đúng định dạng (ví dụ: ten@gmail.com).");
      return;
    }

    if (trimmedPhone && !PHONE_REGEX.test(trimmedPhone)) {
      setErrorMsg("Số điện thoại không hợp lệ (cần từ 9 đến 15 chữ số).");
      return;
    }

    if (!STRONG_PASSWORD_REGEX.test(password)) {
      setErrorMsg("Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt (không chứa khoảng trắng).");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp. Vui lòng kiểm tra lại.");
      return;
    }

    setLoading(true);
    try {
      const data = await authService.register(
        trimmedUser,
        trimmedEmail,
        password,
        trimmedName || undefined,
        trimmedPhone || undefined
      );

      if (data.otpRequired && data.challengeId) {
        setChallengeId(data.challengeId);
        setOtpEmail(data.otpEmail || trimmedEmail);
        setCooldown(data.resendCooldownSeconds ?? 45);
        setOtpCode("");
        setInfoMsg(
          `Mã OTP 6 chữ số đã được gửi tới email ${data.otpEmail || trimmedEmail}. Vui lòng kiểm tra hộp thư để xác thực email thật và hoàn tất đăng ký.`
        );
        setStep("otp");
        return;
      }

      if (data.user && data.accessToken) {
        setAuth(data.user, data.accessToken);
        window.location.href = "/workspaces";
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(
        err.response?.data?.message ||
          "Đăng ký thất bại. Email hoặc tên đăng nhập có thể đã được sử dụng."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanOtp = otpCode.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMsg("Vui lòng nhập đủ 6 chữ số của mã OTP.");
      return;
    }

    setLoading(true);
    try {
      const data = await authService.verifyOtp(challengeId, cleanOtp);
      if (data.user && data.accessToken) {
        setAuth(data.user, data.accessToken);
        window.location.href = "/workspaces";
      } else {
        setErrorMsg("Xác thực thành công nhưng chưa nhận được phiên đăng nhập. Vui lòng đăng nhập lại.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(
        err.response?.data?.message || "Mã OTP không chính xác hoặc đã hết hạn."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!challengeId || cooldown > 0 || resending) return;
    setErrorMsg("");
    setResending(true);
    try {
      const res = await authService.resendOtp(challengeId);
      setCooldown(res.data?.resendCooldownSeconds ?? 45);
      setInfoMsg(res.message);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || "Không thể gửi lại mã OTP lúc này.");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthSplitLayout mode="register">
      {step === "otp" ? (
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-mono font-bold text-emerald-700">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Xác thực Email qua OTP</span>
            </div>
            <h1 className="text-2xl font-extrabold text-[#111827] tracking-tight">
              Nhập mã OTP 6 chữ số
            </h1>
            <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
              Để xác nhận địa chỉ email là có thật, vui lòng nhập mã OTP vừa gửi tới{" "}
              <span className="font-bold text-[#111827]">{otpEmail}</span>.
            </p>
          </div>

          {infoMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="register-otp"
                className="text-xs font-bold text-[#111827] block"
              >
                Mã xác thực OTP (6 chữ số)
              </label>
              <input
                id="register-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                placeholder="000000"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="w-full px-4 py-3.5 rounded-xl border border-[#E5E7EB] bg-[#FAFAF7] focus:bg-white text-center text-xl font-mono font-extrabold tracking-[0.45em] text-[#111827] placeholder:text-slate-300 focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/5 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading || otpCode.length !== 6}
              className="w-full py-3.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white font-bold text-sm shadow-lg shadow-slate-900/15 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xác thực OTP...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Xác thực &amp; Hoàn tất đăng ký</span>
                </>
              )}
            </button>
          </form>

          <div className="flex items-center justify-between pt-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setStep("form");
                setErrorMsg("");
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-[#6B7280] hover:text-[#111827] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Sửa thông tin</span>
            </button>

            <button
              type="button"
              disabled={cooldown > 0 || resending}
              onClick={handleResendOtp}
              className="inline-flex items-center gap-1.5 font-bold text-indigo-600 hover:text-indigo-800 disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`} />
              <span>
                {cooldown > 0 ? `Gửi lại sau ${cooldown}s` : "Gửi lại mã OTP"}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-2 mb-5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F6F5EF] border border-[#E5E7EB] text-[11px] font-mono font-bold text-[#111827]">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Khởi tạo tài khoản</span>
            </div>
            <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#111827] tracking-tight">
              Đăng ký tài khoản mới
            </h1>
            <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
              Hệ thống sẽ gửi mã OTP 6 chữ số tới email của bạn để xác thực trước khi tạo tài khoản.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2.5 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmitForm} noValidate className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="register-fullname"
                  className="text-xs font-bold text-[#111827] block"
                >
                  Họ và tên <span className="text-[#9CA3AF] font-normal">(tùy chọn)</span>
                </label>
                <div className="relative group">
                  <BadgeCheck className="w-4 h-4 text-[#6B7280] group-focus-within:text-[#111827] transition-colors absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-fullname"
                    type="text"
                    maxLength={100}
                    placeholder="Nguyễn Văn A"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#FAFAF7] focus:bg-white text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/5 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="register-username"
                  className="text-xs font-bold text-[#111827] block"
                >
                  Tên đăng nhập <span className="text-rose-500">*</span>
                </label>
                <div className="relative group">
                  <User className="w-4 h-4 text-[#6B7280] group-focus-within:text-[#111827] transition-colors absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-username"
                    type="text"
                    required
                    minLength={3}
                    maxLength={50}
                    autoComplete="username"
                    placeholder="sonluu_dev"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#FAFAF7] focus:bg-white text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/5 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="register-email"
                className="text-xs font-bold text-[#111827] block"
              >
                Email thật (nhận OTP xác thực) <span className="text-rose-500">*</span>
              </label>
              <div className="relative group">
                <Mail className="w-4 h-4 text-[#6B7280] group-focus-within:text-[#111827] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="register-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="developer@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#FAFAF7] focus:bg-white text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/5 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="register-phone"
                className="text-xs font-bold text-[#111827] block"
              >
                Số điện thoại <span className="text-[#9CA3AF] font-normal">(không bắt buộc)</span>
              </label>
              <div className="relative group">
                <Phone className="w-4 h-4 text-[#6B7280] group-focus-within:text-[#111827] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="register-phone"
                  type="tel"
                  placeholder="0912345678"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#FAFAF7] focus:bg-white text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/5 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="register-password"
                  className="text-xs font-bold text-[#111827] block"
                >
                  Mật khẩu <span className="text-rose-500">*</span>
                </label>
                {password && (
                  <span className="text-[11px] font-semibold text-[#6B7280]">
                    Độ mạnh: <span className="text-[#111827]">{passwordStrength.label}</span>
                  </span>
                )}
              </div>
              <div className="relative group">
                <Lock className="w-4 h-4 text-[#6B7280] group-focus-within:text-[#111827] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  placeholder="≥ 8 ký tự: chữ hoa, thường, số & ký tự đặc biệt"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#FAFAF7] focus:bg-white text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/5 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] hover:text-[#111827] rounded-lg transition-colors cursor-pointer"
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {password && (
                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  {[1, 2, 3, 4].map((s) => (
                    <div
                      key={s}
                      className={`h-1 rounded-full transition-all duration-300 ${
                        s <= passwordStrength.score ? passwordStrength.color : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="register-confirm-password"
                className="text-xs font-bold text-[#111827] block"
              >
                Xác nhận mật khẩu <span className="text-rose-500">*</span>
              </label>
              <div className="relative group">
                <Lock className="w-4 h-4 text-[#6B7280] group-focus-within:text-[#111827] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="register-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  placeholder="Nhập lại mật khẩu"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full pl-10 pr-11 py-2.5 rounded-xl border bg-[#FAFAF7] focus:bg-white text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:ring-4 transition-all ${
                    confirmPassword && confirmPassword !== password
                      ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/10"
                      : confirmPassword && confirmPassword === password
                      ? "border-emerald-300 focus:border-emerald-600 focus:ring-emerald-500/10"
                      : "border-[#E5E7EB] focus:border-[#111827] focus:ring-slate-900/5"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] hover:text-[#111827] rounded-lg transition-colors cursor-pointer"
                  aria-label={showConfirmPassword ? "Ẩn mật khẩu xác nhận" : "Hiện mật khẩu xác nhận"}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword && confirmPassword === password && (
                <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1 pt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mật khẩu khớp
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#111827] hover:bg-[#1F2937] active:scale-[0.99] text-white font-bold text-sm shadow-lg shadow-slate-900/15 transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer group"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang gửi mã OTP xác thực...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Tiếp tục &amp; Nhận mã OTP</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5E7EB]" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="px-3 bg-white text-[#6B7280]">Đã có tài khoản PROGA?</span>
            </div>
          </div>

          <Link
            href="/login"
            className="w-full py-2.5 px-4 rounded-xl bg-[#F6F5EF] hover:bg-[#ECEAE0] border border-[#E5E7EB] text-[#111827] font-bold text-xs transition-colors flex items-center justify-center gap-2"
          >
            <span>Đăng nhập ngay</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </>
      )}
    </AuthSplitLayout>
  );
}
