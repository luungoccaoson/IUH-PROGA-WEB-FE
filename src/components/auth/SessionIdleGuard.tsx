"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import { authService } from "@/services/auth.service";

const IDLE_TIMEOUT_MS = 20 * 60 * 1000; // 20 phút không hoạt động -> tự đăng xuất
const CHECK_INTERVAL_MS = 15 * 1000; // Kiểm tra mỗi 15 giây (chỉ khi tab hiển thị)
const ACTIVITY_THROTTLE_MS = 5 * 1000; // Ghi localStorage tối đa 5 giây/lần
export const LAST_ACTIVITY_STORAGE_KEY = "proga_last_activity_at";

const ACTIVITY_EVENTS: Array<keyof WindowEventMap> = [
  "mousemove",
  "mousedown",
  "keydown",
  "scroll",
  "touchstart",
  "click",
  "wheel",
];

/**
 * Bảo vệ phiên làm việc trên Web:
 * 1. Tự động đăng xuất sau 20 phút không có tương tác nào trên trang.
 * 2. Kiểm tra phiên đơn theo nền tảng WEB (nếu đăng nhập trên trình duyệt Web khác,
 *    phiên Web cũ sẽ tự động bị đăng xuất; vẫn cho phép 1 Web + 1 Mobile cùng lúc).
 */
export function SessionIdleGuard() {
  const pathname = usePathname();
  const logout = useAuthStore((state) => state.logout);
  const lastWriteRef = useRef<number>(0);
  const hasLoggedOutRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (
      pathname === "/login" ||
      pathname === "/register" ||
      pathname === "/forgot-password"
    ) {
      return;
    }

    const token = localStorage.getItem("accessToken");
    if (!token) return;

    const now = Date.now();
    const existingRaw = localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
    const existingTs = existingRaw ? Number(existingRaw) : NaN;

    const triggerLogout = (reason: "session_idle_timeout" | "session_replaced") => {
      if (hasLoggedOutRef.current) return;
      hasLoggedOutRef.current = true;
      localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
      if (reason === "session_idle_timeout") {
        // Thông báo BE giải phóng phiên Web khi hết hạn 20 phút
        void authService.logout();
      }
      logout();
      window.location.href = `/login?notice=${reason}`;
    };

    if (Number.isFinite(existingTs) && now - existingTs >= IDLE_TIMEOUT_MS) {
      triggerLogout("session_idle_timeout");
      return;
    }

    if (!Number.isFinite(existingTs)) {
      localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(now));
      lastWriteRef.current = now;
    } else {
      lastWriteRef.current = existingTs;
    }

    const markActivity = () => {
      if (hasLoggedOutRef.current) return;
      const current = Date.now();
      if (current - lastWriteRef.current < ACTIVITY_THROTTLE_MS) return;
      lastWriteRef.current = current;
      localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(current));
    };

    const verifyServerSession = async () => {
      if (hasLoggedOutRef.current) return;
      if (document.visibilityState !== "visible") return;
      if (!localStorage.getItem("accessToken")) return;
      try {
        await authService.checkSessionStatus();
      } catch (err: any) {
        const status = err?.response?.status;
        const msg: string = err?.response?.data?.message || "";
        if (status === 401 && msg.includes("SESSION_REPLACED")) {
          triggerLogout("session_replaced");
        }
      }
    };

    const checkIdleAndSession = () => {
      if (hasLoggedOutRef.current) return;
      const currentToken = localStorage.getItem("accessToken");
      if (!currentToken) return;

      const storedRaw = localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
      const lastActive = storedRaw ? Number(storedRaw) : lastWriteRef.current;
      if (Number.isFinite(lastActive) && Date.now() - lastActive >= IDLE_TIMEOUT_MS) {
        triggerLogout("session_idle_timeout");
        return;
      }

      void verifyServerSession();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkIdleAndSession();
      }
    };

    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === "accessToken" && !event.newValue) {
        if (!hasLoggedOutRef.current) {
          hasLoggedOutRef.current = true;
          logout();
          window.location.href = "/login?notice=session_idle_timeout";
        }
      } else if (event.key === LAST_ACTIVITY_STORAGE_KEY && event.newValue) {
        const synced = Number(event.newValue);
        if (Number.isFinite(synced)) {
          lastWriteRef.current = synced;
        }
      }
    };

    // Kiểm tra phiên hợp lệ ngay khi mở trang
    void verifyServerSession();

    for (const evt of ACTIVITY_EVENTS) {
      window.addEventListener(evt, markActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("storage", handleStorageSync);

    const intervalId = window.setInterval(checkIdleAndSession, CHECK_INTERVAL_MS);

    return () => {
      for (const evt of ACTIVITY_EVENTS) {
        window.removeEventListener(evt, markActivity);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("storage", handleStorageSync);
      window.clearInterval(intervalId);
    };
  }, [logout, pathname]);

  return null;
}
