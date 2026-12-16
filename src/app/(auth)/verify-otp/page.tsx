"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  Mail,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Clock,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { authService } from "@/services/auth.service";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { PendingOtpSession } from "@/types";

const PENDING_OTP_KEY = "proga_pending_otp";

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function VerifyOtpContent() {
  const searchParams = useSearchParams();
  const setAuth = useAuthStore((state) => state.setAuth);
  const otpInputRef = useRef<HTMLInputElement>(null);

  const queryMode = searchParams.get("mode") === "register" ? "register" : "login";
  const queryChallengeId = searchParams.get("challengeId") || "";

  const [session, setSession] = useState<PendingOtpSession | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [remainingSeconds, setRemainingSeconds] = useState(300);
  const [cooldown, setCooldown] = useState(45);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PENDING_OTP_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PendingOtpSession;
        if (parsed?.challengeId && (!queryChallengeId || parsed.challengeId === queryChallengeId)) {
          setSession(parsed);
          const now = Date.now();
          setRemainingSeconds(Math.max(0, Math.ceil((parsed.expiresAt - now) / 1000)));
          setCooldown(Math.max(0, Math.ceil((parsed.cooldownUntil - now) / 1000)));
          setHydrated(true);
          return;
        }
      }
    } catch {
      // Ignore storage parse failure
    }

    if (queryChallengeId) {
      const now = Date.now();
      setSession({
        challengeId: queryChallengeId,
        purpose: queryMode === "register" ? "REGISTER" : "LOGIN",
        otpEmail: "email đã đăng ký của bạn",
        accountLabel: "",
        expiresAt: now + 300 * 1000,
        cooldownUntil: now + 45 * 1000,
      });
      setRemainingSeconds(300);
      setCooldown(45);
    }
    setHydrated(true);
  }, [queryChallengeId, queryMode]);

  useEffect(() => {
    if (hydrated && session) {
      otpInputRef.current?.focus();
    }
  }, [hydrated, session]);

  useEffect(() => {
    if (!session) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setRemainingSeconds(Math.max(0, Math.ceil((session.expiresAt - now) / 1000)));
      setCooldown(Math.max(0, Math.ceil((session.cooldownUntil - now) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [session]);

  const isRegister = (session?.purpose || (queryMode === "register" ? "REGISTER" : "LOGIN")) === "REGISTER";
  const backPath = isRegister ? "/register" : "/login";

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    if (!session?.challengeId) {
      setErrorMsg("Phiên xác thực OTP không tồn tại. Vui lòng quay lại để thực hiện lại.");
      return;
    }

    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMsg("Mã OTP phải gồm đúng 6 chữ số.");
      otpInputRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const data = await authService.verifyOtp(session.challengeId, cleanOtp);
      if (data.user && data.accessToken) {
        sessionStorage.removeItem(PENDING_OTP_KEY);
        setAuth(data.user, data.accessToken);
        window.location.href = "/workspaces";
        return;
      }
      setErrorMsg("Xác thực thành công nhưng không nhận được phiên đăng nhập. Vui lòng thử lại.");
    } catch (err: any) {
      console.error(err);
      setErrorMsg(
        err.response?.data?.message ||
          "Mã OTP không chính xác hoặc đã hết hạn. Vui lòng kiểm tra lại."
      );
      otpInputRef.current?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!session?.challengeId || cooldown > 0 || resending) return;

    setErrorMsg("");
    setInfoMsg("");
    setResending(true);

    try {
      const { data, message } = await authService.resendOtp(session.challengeId);
      const now = Date.now();
      const updatedSession: PendingOtpSession = {
        ...session,
        otpEmail: data.otpEmail || session.otpEmail,
        expiresAt: now + (data.expiresInSeconds ?? 300) * 1000,
        cooldownUntil: now + (data.resendCooldownSeconds ?? 45) * 1000,
      };
      sessionStorage.setItem(PENDING_OTP_KEY, JSON.stringify(updatedSession));
      setSession(updatedSession);
      setRemainingSeconds(data.expiresInSeconds ?? 300);
      setCooldown(data.resendCooldownSeconds ?? 45);
      setOtp("");
      setInfoMsg(message);
      otpInputRef.current?.focus();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(
        err.response?.data?.message ||
          "Không thể gửi lại mã OTP lúc này. Vui lòng thử lại."
      );
    } finally {
      setResending(false);
    }
  };

  if (!hydrated) {
    return null;
  }

  return (
    <AuthSplitLayout mode={isRegister ? "register" : "login"}>
      {/* Header */}
      <div className="space-y-2 mb-6">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F6F5EF] border border-[#E5E7EB] text-[11px] font-mono font-bold text-[#111827]">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>{isRegister ? "Xác thực OTP Đăng ký" : "Xác thực OTP Đăng nhập"}</span>
        </div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#111827] tracking-tight">
          Nhập mã xác thực OTP
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
          {session ? (
            <>
              Mã OTP 6 chữ số đã được gửi tới Gmail{" "}
              <span className="font-bold text-[#111827]">{session.otpEmail}</span>.
              {session.accountLabel && session.accountLabel !== session.otpEmail && (
                <>
                  {" "}
                  Tài khoản đang xác thực:{" "}
                  <span className="font-semibold text-[#111827]">{session.accountLabel}</span>.
                </>
              )}
            </>
          ) : (
            "Phiên xác thực OTP không tồn tại hoặc đã hết hạn. Vui lòng quay lại bước trước."
          )}
        </p>
      </div>

      {/* Status / Info Alert */}
      {infoMsg && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{infoMsg}</span>
        </div>
      )}

      {/* Error Alert */}
      {errorMsg && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!session ? (
        <Link
          href={backPath}
          className="w-full py-3.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white font-bold text-sm shadow-lg shadow-slate-900/15 transition-all flex items-center justify-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isRegister ? "Quay lại trang đăng ký" : "Quay lại trang đăng nhập"}</span>
        </Link>
      ) : (
        <form onSubmit={handleVerify} method="POST" noValidate className="space-y-4">
          {/* Email & Timer Strip */}
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F6F5EF] border border-[#E5E7EB] text-xs">
            <div className="flex items-center gap-2 text-[#4B5563] min-w-0">
              <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate font-semibold text-[#111827]">{session.otpEmail}</span>
            </div>
            <div
              className={`inline-flex items-center gap-1 font-mono font-bold shrink-0 ${
                remainingSeconds <= 30 ? "text-rose-600" : "text-[#111827]"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{remainingSeconds > 0 ? formatCountdown(remainingSeconds) : "Hết hạn"}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="otp-code-input"
                className="text-xs font-bold text-[#111827] block"
              >
                Mã OTP (6 chữ số)
              </label>
              <button
                type="button"
                disabled={cooldown > 0 || resending || loading}
                onClick={handleResend}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline disabled:text-slate-400 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`} />
                <span>
                  {resending
                    ? "Đang gửi lại..."
                    : cooldown > 0
                    ? `Gửi lại sau ${cooldown}s`
                    : "Gửi lại mã OTP"}
                </span>
              </button>
            </div>

            <p id="otp-format-hint" className="text-[11px] text-[#6B7280]">
              Kiểm tra hộp thư đến hoặc thư rác của Gmail và nhập 6 chữ số xác thực.
            </p>

            <input
              ref={otpInputRef}
              id="otp-code-input"
              name="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="done"
              pattern="\d{6}"
              maxLength={6}
              required
              aria-describedby="otp-format-hint"
              aria-invalid={Boolean(errorMsg)}
              placeholder="000000"
              value={otp}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 6);
                setOtp(digitsOnly);
                if (errorMsg) setErrorMsg("");
              }}
              className="w-full min-h-[54px] px-4 py-3 rounded-xl border border-[#D1D5DB] bg-[#FAFAF7] focus:bg-white text-center font-mono text-2xl font-extrabold tracking-[0.45em] text-[#111827] placeholder:text-slate-300 placeholder:tracking-[0.45em] focus:outline-none focus:border-[#111827] focus:ring-4 focus:ring-slate-900/10 transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading || remainingSeconds <= 0}
            className="w-full min-h-[48px] py-3.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] active:scale-[0.99] text-white font-bold text-sm shadow-lg shadow-slate-900/15 transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer group"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xác thực OTP...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>{isRegister ? "Xác thực & Hoàn tất đăng ký" : "Xác thực & Đăng nhập"}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </button>
        </form>
      )}

      {/* Back Link */}
      <div className="mt-6 pt-5 border-t border-[#E5E7EB] text-center">
        <Link
          href={backPath}
          onClick={() => sessionStorage.removeItem(PENDING_OTP_KEY)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111827] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isRegister ? "Quay lại chỉnh sửa đăng ký" : "Quay lại đăng nhập"}</span>
        </Link>
      </div>
    </AuthSplitLayout>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={null}>
      <VerifyOtpContent />
    </Suspense>
  );
}
