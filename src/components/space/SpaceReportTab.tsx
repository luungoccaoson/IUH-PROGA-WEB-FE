"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  Printer,
  TrendingUp,
  User as UserIcon,
  Layers,
  ShieldCheck,
  FileText,
  Database,
} from "lucide-react";
import { Space, Task, Sprint, User } from "@/types";
import {
  aiService,
  SynthesizedReportResponse,
  CompletedTaskItem,
  TechnicalImpedimentItem,
  MemberWorkloadPlanItem,
} from "@/services/ai.service";
import { toast } from "@/components/shared/ToastProvider";
import { computeTaskNumberMap, formatTaskCode } from "@/utils/taskNumber";
import { exportSpaceReportToExcel } from "@/utils/exportReportExcel";

interface SpaceReportTabProps {
  space: Space;
  tasks: Task[];
  sprints: Sprint[];
  members: User[];
  onSelectTask?: (task: Task) => void;
}

interface CachedAiReport {
  data: SynthesizedReportResponse;
  cachedAt: number;
  dataSignature: string;
}

const REPORT_CACHE_EVENT = "proga:ai-report-updated";
const COOLDOWN_MS = 15_000; // Chống bấm đúp liên tiếp gây lãng phí token

function getCacheKey(spaceId: number, sprintId: number | "ALL"): string {
  return `proga_ai_report_v1_${spaceId}_${sprintId}`;
}

function readCachedReport(key: string): CachedAiReport | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedAiReport;
    if (parsed && parsed.data) {
      return parsed;
    }
  } catch (err) {
    console.warn("Could not read cached AI report:", err);
  }
  return null;
}

function writeCachedReport(key: string, entry: CachedAiReport): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(entry));
    window.dispatchEvent(
      new CustomEvent(REPORT_CACHE_EVENT, { detail: { key, entry } })
    );
  } catch (err) {
    console.warn("Could not persist AI report cache:", err);
  }
}

export function SpaceReportTab({
  space,
  tasks = [],
  sprints = [],
  members = [],
  onSelectTask,
}: SpaceReportTabProps) {
  const [selectedSprintId, setSelectedSprintId] = useState<number | "ALL">("ALL");
  const [cachedEntry, setCachedEntry] = useState<CachedAiReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const cacheKey = useMemo(
    () => getCacheKey(space.id, selectedSprintId),
    [space.id, selectedSprintId]
  );

  // Compute Task-XX numbers based on space sequence
  const taskNumberMap = useMemo(() => {
    return computeTaskNumberMap(tasks, sprints);
  }, [tasks, sprints]);

  // Active tasks calculation based on props
  const spaceTasks = useMemo(() => {
    return tasks.filter((t) => !t.isDeleted);
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (selectedSprintId === "ALL") return spaceTasks;
    return spaceTasks.filter((t) => t.sprintId === selectedSprintId);
  }, [spaceTasks, selectedSprintId]);

  // Lightweight fingerprint of current tasks to detect whether data changed since last AI run
  const currentDataSignature = useMemo(() => {
    return filteredTasks
      .map(
        (t) =>
          `${t.id}:${t.status}:${t.priority}:${t.assignee?.id ?? t.ownerId ?? 0}:${t.dueDate ?? ""}:${t.riskWarning ?? ""}`
      )
      .sort()
      .join("|");
  }, [filteredTasks]);

  // Load ONLY from localStorage cache when switching Space/Sprint (0 AI tokens!)
  useEffect(() => {
    setCachedEntry(readCachedReport(cacheKey));

    const handleSync = (event: Event) => {
      const customEvent = event as CustomEvent<{
        key: string;
        entry: CachedAiReport;
      }>;
      if (customEvent.detail?.key === cacheKey) {
        setCachedEntry(customEvent.detail.entry);
      }
    };

    window.addEventListener(REPORT_CACHE_EVENT, handleSync);
    return () => {
      window.removeEventListener(REPORT_CACHE_EVENT, handleSync);
    };
  }, [cacheKey]);

  const reportData = cachedEntry?.data ?? null;
  const hasDataChangedSinceAi =
    !!cachedEntry && cachedEntry.dataSignature !== currentDataSignature;

  // Deterministic local computation as instant 0-token baseline
  const localSummary = useMemo(() => {
    const total = filteredTasks.length;
    const completed = filteredTasks.filter((t) => t.status === "DONE").length;
    const inReview = filteredTasks.filter((t) => t.status === "IN_REVIEW").length;
    const inProgress = filteredTasks.filter((t) => t.status === "IN_PROGRESS").length;
    const todo = filteredTasks.filter((t) => t.status === "TODO").length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, inReview, inProgress, todo, rate };
  }, [filteredTasks]);

  // Manual-only trigger: calls Information Synthesizer Agent ONLY when user clicks the button
  const handleSynthesizeWithAi = async () => {
    if (loading) return;

    // Anti-spam guard if user just ran AI seconds ago with unchanged data
    if (
      cachedEntry &&
      !hasDataChangedSinceAi &&
      Date.now() - cachedEntry.cachedAt < COOLDOWN_MS
    ) {
      toast.info(
        "Báo cáo AI vừa được tổng hợp xong và dữ liệu chưa thay đổi."
      );
      return;
    }

    setLoading(true);
    try {
      const sprintParam =
        selectedSprintId === "ALL" ? undefined : selectedSprintId;
      const res = await aiService.synthesizeWeeklyReport(space.id, sprintParam);
      if (res) {
        const entry: CachedAiReport = {
          data: res,
          cachedAt: Date.now(),
          dataSignature: currentDataSignature,
        };
        setCachedEntry(entry);
        writeCachedReport(cacheKey, entry);
        toast.success("Đã tổng hợp báo cáo tiến độ bằng AI thành công");
      }
    } catch (err: any) {
      console.warn(
        "Could not fetch remote synthesized report, keeping local state:",
        err
      );
      toast.error(
        "Không thể kết nối dịch vụ AI lúc này. Đang hiển thị số liệu trực tiếp."
      );
    } finally {
      setLoading(false);
    }
  };

  // Resolve task by numeric ID or Task-XX code for clickable navigation
  const findTaskFromItem = (
    taskId?: number,
    taskCode?: string,
    title?: string
  ): Task | undefined => {
    if (taskId) {
      const byId = tasks.find((t) => t.id === taskId);
      if (byId) return byId;
    }
    if (taskCode) {
      const match = taskCode.match(/(\d+)/);
      if (match) {
        const num = Number(match[1]);
        const byId = tasks.find((t) => t.id === num);
        if (byId) return byId;
        for (const [id, seq] of taskNumberMap.entries()) {
          if (seq === num) {
            return tasks.find((t) => t.id === id);
          }
        }
      }
    }
    if (title) {
      return tasks.find((t) => t.title === title);
    }
    return undefined;
  };

  // Display metrics: always keep numbers live from local tasks unless AI snapshot exists and data hasn't changed
  const totalCount =
    reportData && !hasDataChangedSinceAi
      ? reportData.totalTasks ?? localSummary.total
      : localSummary.total;
  const completedCount =
    reportData && !hasDataChangedSinceAi
      ? reportData.doneTasks ?? reportData.completedCount ?? localSummary.completed
      : localSummary.completed;
  const inReviewCount =
    reportData && !hasDataChangedSinceAi
      ? reportData.inReviewTasks ?? reportData.inReviewCount ?? localSummary.inReview
      : localSummary.inReview;
  const inProgressCount =
    reportData && !hasDataChangedSinceAi
      ? reportData.inProgressTasks ??
        reportData.inProgressCount ??
        localSummary.inProgress
      : localSummary.inProgress;
  const todoCount =
    reportData && !hasDataChangedSinceAi
      ? reportData.todoTasks ?? reportData.todoCount ?? localSummary.todo
      : localSummary.todo;
  const completionRate =
    reportData && !hasDataChangedSinceAi
      ? reportData.completionRate ??
        reportData.completionRatePercent ??
        localSummary.rate
      : localSummary.rate;

  // Helper: luôn phân giải đúng tên thành viên thật từ danh sách members theo ownerId (tránh hiện "Chưa phân công" hoặc "Thành viên #ID")
  const memberById = useMemo(() => {
    const map = new Map<number, User>();
    members.forEach((m) => map.set(m.id, m));
    return map;
  }, [members]);

  const resolveTaskAssigneeName = (task?: Task | null, fallbackName?: string): string => {
    const ownerId = task?.ownerId ?? task?.assignee?.id;
    if (ownerId && memberById.has(ownerId)) {
      const m = memberById.get(ownerId)!;
      return m.fullName || m.displayName || m.username || m.email;
    }
    if (task?.assignee?.fullName) return task.assignee.fullName;
    if (task?.ownerName) return task.ownerName;
    if (
      fallbackName &&
      !fallbackName.startsWith("Thành viên #") &&
      fallbackName !== "Chưa phân công"
    ) {
      return fallbackName;
    }
    return "Chưa phân công";
  };

  // Section 1: Completed Tasks
  const completedList: CompletedTaskItem[] = useMemo(() => {
    if (
      reportData?.completedTasks &&
      reportData.completedTasks.length > 0 &&
      !hasDataChangedSinceAi
    ) {
      return reportData.completedTasks.map((item) => {
        const matched = findTaskFromItem(
          item.taskId,
          item.taskCode,
          item.title || item.taskTitle
        );
        return {
          ...item,
          taskId: matched?.id ?? item.taskId,
          assigneeName: resolveTaskAssigneeName(matched, item.assigneeName),
          sprintName:
            item.sprintName ||
            (matched?.sprintId
              ? sprints.find((s) => s.id === matched.sprintId)?.name
              : undefined),
        };
      });
    }
    return filteredTasks
      .filter((t) => t.status === "DONE")
      .map((t) => ({
        taskId: t.id,
        taskCode: formatTaskCode(t.id, taskNumberMap),
        title: t.title,
        assigneeName: resolveTaskAssigneeName(t),
        completedDate: t.dueDate || t.createdAt,
        sprintName:
          sprints.find((s) => s.id === t.sprintId)?.name ||
          "Kỳ phát triển hiện tại",
      }));
  }, [reportData, hasDataChangedSinceAi, filteredTasks, sprints, taskNumberMap, memberById]);

  // Section 2: Technical Impediments (Phân tích cụ thể từng trường hợp thực tế, không lặp câu chung chung)
  const impedimentsList: TechnicalImpedimentItem[] = useMemo(() => {
    if (
      reportData?.technicalImpediments &&
      reportData.technicalImpediments.length > 0
    ) {
      return reportData.technicalImpediments.map((imp) => {
        const matched = findTaskFromItem(imp.taskId, imp.taskCode, imp.taskTitle);
        return {
          ...imp,
          taskId: matched?.id ?? imp.taskId,
          assigneeName: resolveTaskAssigneeName(matched, imp.assigneeName),
        };
      });
    }

    const now = new Date();
    const twoDaysLater = new Date();
    twoDaysLater.setDate(twoDaysLater.getDate() + 2);
    twoDaysLater.setHours(23, 59, 59, 999);

    const futureSprintIds = new Set(
      sprints.filter((s) => s.status === "FUTURE").map((s) => s.id)
    );
    const activeSprintIds = new Set(
      sprints.filter((s) => s.status === "ACTIVE").map((s) => s.id)
    );
    const sprintNameById = new Map(sprints.map((s) => [s.id, s.name]));

    const items: TechnicalImpedimentItem[] = [];
    const seenIds = new Set<number>();

    const eligibleTasks = filteredTasks.filter((t) => {
      if (t.status === "DONE") return false;
      if (t.sprintId && futureSprintIds.has(t.sprintId)) return false;
      return true;
    });

    // 1. Công việc ĐÃ QUÁ HẠN (trừ việc đã nộp chờ duyệt)
    for (const t of eligibleTasks) {
      if (seenIds.has(t.id) || t.status === "IN_REVIEW" || !t.dueDate) continue;
      const due = new Date(t.dueDate);
      due.setHours(23, 59, 59, 999);
      if (now > due) {
        const daysLate = Math.max(
          1,
          Math.ceil((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))
        );
        const dueStr = new Date(t.dueDate).toLocaleDateString("vi-VN");
        const assignee = resolveTaskAssigneeName(t);
        const statusLabel = t.status === "TODO" ? "Cần làm (chưa bắt đầu)" : "Đang làm";
        items.push({
          taskId: t.id,
          taskCode: formatTaskCode(t.id, taskNumberMap),
          taskTitle: t.title,
          assigneeName: assignee,
          issueDescription: `Đã trễ hạn ${daysLate} ngày so với mốc ${dueStr}, hiện vẫn ở trạng thái ${statusLabel}.`,
          severity: daysLate >= 3 || t.priority === "URGENT" ? "KHẨN CẤP" : "CAO",
          source: "Phân tích hạn chót thực tế",
          suggestedFix:
            t.status === "TODO"
              ? `Đôn đốc ${assignee} bắt đầu xử lý ngay hoặc phân công lại và điều chỉnh hạn chót phù hợp.`
              : `Trao đổi trực tiếp với ${assignee} để tháo gỡ vướng mắc đang làm dở và gia hạn mốc hoàn thành.`,
        });
        seenIds.add(t.id);
      }
    }

    // 2. Công việc có cảnh báo rủi ro kỹ thuật cụ thể (riskWarning)
    for (const t of eligibleTasks) {
      if (seenIds.has(t.id) || !t.riskWarning || !t.riskWarning.trim()) continue;
      const assignee = resolveTaskAssigneeName(t);
      items.push({
        taskId: t.id,
        taskCode: formatTaskCode(t.id, taskNumberMap),
        taskTitle: t.title,
        assigneeName: assignee,
        issueDescription: t.riskWarning.trim(),
        severity: t.priority === "URGENT" ? "KHẨN CẤP" : t.priority === "HIGH" ? "CAO" : "TRUNG BÌNH",
        source: "Cảnh báo rủi ro trên thẻ công việc",
        suggestedFix: `Kiểm tra phương án kỹ thuật cùng ${assignee} và chuẩn bị kịch bản kiểm thử sớm cho hạng mục này.`,
      });
      seenIds.add(t.id);
    }

    // 3. Công việc SẮP ĐẾN HẠN trong 2 ngày tới nhưng vẫn ở TODO
    for (const t of eligibleTasks) {
      if (seenIds.has(t.id) || t.status !== "TODO" || !t.dueDate) continue;
      const due = new Date(t.dueDate);
      if (due >= now && due <= twoDaysLater) {
        const dueStr = due.toLocaleDateString("vi-VN");
        const assignee = resolveTaskAssigneeName(t);
        items.push({
          taskId: t.id,
          taskCode: formatTaskCode(t.id, taskNumberMap),
          taskTitle: t.title,
          assigneeName: assignee,
          issueDescription: `Hạn chót cận kề (${dueStr}) nhưng công việc vẫn chưa được bắt đầu triển khai.`,
          severity: "CAO",
          source: "Cảnh báo cận hạn chót",
          suggestedFix: `Nhắc ${assignee} chuyển sang Đang làm ngay hôm nay hoặc chia nhỏ đầu việc nếu đang quá tải.`,
        });
        seenIds.add(t.id);
      }
    }

    // 4. Công việc trong Sprint ĐANG CHẠY nhưng chưa có người phụ trách
    for (const t of eligibleTasks) {
      if (seenIds.has(t.id)) continue;
      const isUnassigned = !t.ownerId && !t.assignee?.id;
      const isInActive = activeSprintIds.size > 0 && t.sprintId != null && activeSprintIds.has(t.sprintId);
      if (isUnassigned && isInActive) {
        const spName = sprintNameById.get(t.sprintId!) || "Sprint hiện tại";
        items.push({
          taskId: t.id,
          taskCode: formatTaskCode(t.id, taskNumberMap),
          taskTitle: t.title,
          assigneeName: "Chưa phân công",
          issueDescription: `Công việc thuộc ${spName} đang diễn ra nhưng chưa có thành viên phụ trách.`,
          severity: "TRUNG BÌNH",
          source: "Rà soát phân công Sprint đang chạy",
          suggestedFix: "Phân công ngay cho thành viên còn trống tải phù hợp chuyên môn để không ảnh hưởng tiến độ Sprint.",
        });
        seenIds.add(t.id);
      }
    }

    return items.slice(0, 6);
  }, [reportData, filteredTasks, sprints, taskNumberMap, memberById]);

  // Section 3: Member Workload Plans
  const workloadPlans: MemberWorkloadPlanItem[] = useMemo(() => {
    const remotePlans =
      reportData?.memberPlans || reportData?.memberWorkloadPlans;
    if (remotePlans && remotePlans.length > 0 && !hasDataChangedSinceAi) {
      return remotePlans.map((plan) => {
        const uid = plan.memberId ?? plan.userId;
        const matchedMember = uid ? memberById.get(uid) : undefined;
        return {
          ...plan,
          memberName: matchedMember
            ? matchedMember.fullName ||
              matchedMember.displayName ||
              matchedMember.username ||
              matchedMember.email
            : plan.memberName,
          jobTitle: matchedMember?.jobTitle || plan.jobTitle || plan.role,
        };
      });
    }
    return members.map((m) => {
      const memberTasks = filteredTasks.filter(
        (t) => t.assignee?.id === m.id || t.ownerId === m.id
      );
      const doneTasks = memberTasks.filter((t) => t.status === "DONE");
      const activeTasks = memberTasks.filter((t) => t.status !== "DONE");
      const currentTask = memberTasks.find((t) => t.status === "IN_PROGRESS");
      const nextTasks = memberTasks
        .filter((t) => t.status === "TODO" || t.status === "IN_PROGRESS")
        .slice(0, 3)
        .map((t) => t.title);

      let status = "ỔN ĐỊNH";
      if (activeTasks.length > 5) status = "QUÁ TẢI";
      else if (activeTasks.length >= 3) status = "CAO";
      else if (activeTasks.length === 0) status = "SẴN SÀNG NHẬN VIỆC";

      return {
        memberId: m.id,
        memberName: m.fullName || m.displayName || m.username || m.email,
        jobTitle: m.jobTitle || (m.isAdmin ? "Quản lý Space" : "Thành viên"),
        doneCount: doneTasks.length,
        inProgressCount: activeTasks.length,
        activeTasksCount: activeTasks.length,
        currentTask: currentTask?.title,
        nextPlannedTask: nextTasks[0],
        nextPlannedTasks:
          nextTasks.length > 0
            ? nextTasks
            : ["Sẵn sàng tiếp nhận công việc mới"],
        workloadStatus: status,
        keyNotes:
          status === "QUÁ TẢI"
            ? "Đang phụ trách nhiều đầu việc đồng thời, khuyến nghị cân đối bớt tải."
            : status === "CAO"
            ? "Khối lượng ở mức cao, cần tập trung hoàn thành dứt điểm."
            : "Tiến độ ổn định, bám sát kế hoạch tiếp theo.",
      };
    });
  }, [reportData, hasDataChangedSinceAi, members, filteredTasks, memberById]);

  const executiveSummaryText =
    reportData?.summary ||
    reportData?.executiveSummary ||
    `Không gian '${space.name}' hiện đạt tỷ lệ hoàn thành ${completionRate}% (${completedCount}/${totalCount} công việc). Có ${inReviewCount} việc chờ nghiệm thu và ${inProgressCount} việc đang thực hiện. Bấm nút "Tổng hợp bằng AI" để tác tử đọc toàn bộ bình luận và nhật ký chuyên sâu.`;

  const pmRecommendations: string[] = useMemo(() => {
    if (
      reportData?.pmRecommendations &&
      reportData.pmRecommendations.length > 0
    ) {
      return reportData.pmRecommendations;
    }
    if (reportData?.recommendedFocus) {
      return [reportData.recommendedFocus];
    }
    return [];
  }, [reportData]);

  const cachedTimeLabel = useMemo(() => {
    if (!cachedEntry) return null;
    if (cachedEntry.data.generatedAt) return cachedEntry.data.generatedAt;
    return new Date(cachedEntry.cachedAt).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }, [cachedEntry]);

  // Handle Copy Executive Summary
  const handleCopySummary = () => {
    const textToCopy = `[IUH-PROGA] BÁO CÁO TIẾN ĐỘ & VƯỚNG MẮC KỸ THUẬT - ${space.name.toUpperCase()}
Thời gian lập: ${cachedTimeLabel || new Date().toLocaleDateString("vi-VN")}
Tiến độ hoàn thành: ${completionRate}% (${completedCount}/${totalCount} công việc hoàn tất)
Chờ duyệt hoàn thành: ${inReviewCount} việc
Đang thực hiện: ${inProgressCount} việc
Cần làm tồn đọng: ${todoCount} việc

TÓM TẮT ĐIỀU HÀNH:
${executiveSummaryText}

VƯỚNG MẮC KỸ THUẬT:
${
  impedimentsList.length > 0
    ? impedimentsList
        .map(
          (i, idx) =>
            `${idx + 1}. [${i.severity}] ${i.taskTitle || i.taskCode || "Công việc"}: ${i.issueDescription || i.issueSummary}`
        )
        .join("\n")
    : "Không có vướng mắc nghiêm trọng."
}

ĐỀ XUẤT HÀNH ĐỘNG TRỌNG TÂM:
${
  pmRecommendations.length > 0
    ? pmRecommendations.map((r, idx) => `${idx + 1}. ${r}`).join("\n")
    : "Quản lý dự án ưu tiên duyệt các công việc chờ nghiệm thu và phân bổ lại tải cho các thành viên có khối lượng cao."
}`;

    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    toast.success("Đã sao chép tóm tắt điều hành vào bộ nhớ tạm");
    setTimeout(() => setCopied(false), 2500);
  };

  const handleExportExcel = () => {
    const sprintLabel =
      selectedSprintId === "ALL"
        ? `Tất cả Sprint (${filteredTasks.length} việc)`
        : sprints.find((s) => s.id === selectedSprintId)?.name || `Sprint #${selectedSprintId}`;

    exportSpaceReportToExcel({
      space,
      sprintLabel,
      tasks: filteredTasks,
      sprints,
      members,
      taskNumberMap,
      summaryText: executiveSummaryText,
      recommendations: pmRecommendations,
      impediments: impedimentsList,
      isAiSynthesized: Boolean(reportData),
      generatedAtLabel:
        cachedTimeLabel ||
        new Date().toLocaleString("vi-VN", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
    });
    toast.success("Đã xuất báo cáo Excel chi tiết (3 trang tính) thành công");
  };

  const normalizeSeverity = (severity?: string) => {
    const s = (severity || "").toUpperCase();
    if (s.includes("KHẨN") || s === "CRITICAL") {
      return {
        label: "Khẩn cấp",
        isCritical: true,
        badgeClass: "bg-rose-100 text-rose-800",
      };
    }
    if (s.includes("CAO") || s === "HIGH") {
      return {
        label: "Mức độ cao",
        isCritical: true,
        badgeClass: "bg-rose-100 text-rose-800",
      };
    }
    return {
      label: "Trung bình",
      isCritical: false,
      badgeClass: "bg-amber-100 text-amber-800",
    };
  };

  const normalizeWorkloadStatus = (status?: string) => {
    const s = (status || "").toUpperCase();
    if (s.includes("QUÁ TẢI") || s === "OVERLOAD") {
      return {
        text: "Quá tải",
        className: "bg-rose-50 text-rose-700 border-rose-200",
      };
    }
    if (s === "CAO" || s === "HIGH") {
      return {
        text: "Tải cao",
        className: "bg-amber-50 text-amber-700 border-amber-200",
      };
    }
    if (s.includes("SẴN SÀNG") || s === "UNDERLOAD") {
      return {
        text: "Sẵn sàng nhận việc",
        className: "bg-sky-50 text-sky-700 border-sky-200",
      };
    }
    return {
      text: "Ổn định",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  };

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* HEADER CONTROLS */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight flex flex-wrap items-center gap-2">
                  Báo cáo Tiến độ &amp; Vướng mắc Kỹ thuật
                  <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                    Information Synthesizer Agent
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Số liệu hiển thị tức thì không tốn token — chỉ kích hoạt AI đọc bình luận &amp; nhật ký khi bạn bấm tổng hợp
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Sprint Filter */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={selectedSprintId}
                onChange={(e) =>
                  setSelectedSprintId(
                    e.target.value === "ALL" ? "ALL" : Number(e.target.value)
                  )
                }
                className="bg-transparent font-medium text-slate-700 focus:outline-none cursor-pointer text-xs"
              >
                <option value="ALL">
                  Tất cả Sprint ({spaceTasks.length} việc)
                </option>
                {sprints.map((s) => {
                  const count = spaceTasks.filter(
                    (t) => t.sprintId === s.id
                  ).length;
                  return (
                    <option key={s.id} value={s.id}>
                      {s.name} ({count} việc)
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Manual AI Trigger Button */}
            <button
              onClick={handleSynthesizeWithAi}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Kích hoạt AI đọc toàn bộ bình luận và nhật ký hoạt động mới nhất"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
              {loading
                ? "Đang tổng hợp bằng AI..."
                : reportData
                ? "AI tổng hợp lại"
                : "Tổng hợp bằng AI"}
            </button>

            {/* Copy Summary Button */}
            <button
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-medium transition-colors cursor-pointer shadow-2xs"
              title="Sao chép bản tóm tắt nhanh gửi cho Quản lý"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-500" />
              )}
              {copied ? "Đã chép" : "Chép tóm tắt"}
            </button>

            {/* Export Excel Report Button (keeps exact same button slot & style) */}
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-medium transition-colors cursor-pointer shadow-2xs"
              title="Xuất file Excel gồm Tổng quan, Chi tiết công việc từng thành viên và Vướng mắc kỹ thuật"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              Xuất Excel
            </button>
          </div>
        </div>

        {/* Token-Saving Cache Status Strip */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          {reportData ? (
            <div className="flex flex-wrap items-center gap-2 text-slate-600">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                <Sparkles className="w-3 h-3" />
                Đã lưu bản tổng hợp AI lúc {cachedTimeLabel}
              </span>
              {hasDataChangedSinceAi ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                  Có thay đổi công việc mới — bạn có thể bấm &quot;AI tổng hợp lại&quot; khi cần
                </span>
              ) : (
                <span className="text-emerald-700 font-medium">
                  Dùng lại bản đệm, không tiêu tốn thêm token
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-500">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                <Database className="w-3 h-3" />
                Số liệu trực tiếp • 0 token
              </span>
              <span>
                Bấm <strong>Tổng hợp bằng AI</strong> khi bạn muốn phân tích sâu bình luận &amp; nhật ký hoạt động
              </span>
            </div>
          )}
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Completion Rate */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Tiến độ hoàn thành
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {completionRate}%
            </span>
            <span className="text-xs text-slate-500">
              ({completedCount}/{totalCount} việc)
            </span>
          </div>
          <div className="mt-3 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>

        {/* Card 2: Chờ duyệt hoàn thành */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Chờ duyệt hoàn thành
            </span>
            <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {inReviewCount}
            </span>
            <span className="text-xs text-slate-500">
              cần Quản lý nghiệm thu
            </span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            {inReviewCount > 0
              ? "Có công việc đã nộp đang chờ phê duyệt"
              : "Không có công việc nào ứ đọng chờ duyệt"}
          </p>
        </div>

        {/* Card 3: Đang thực hiện */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Đang thực hiện
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {inProgressCount}
            </span>
            <span className="text-xs text-slate-500">việc đang xử lý</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Tồn đọng chưa bắt đầu:{" "}
            <span className="font-semibold text-slate-700">
              {todoCount} việc
            </span>
          </p>
        </div>

        {/* Card 4: Vướng mắc kỹ thuật */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Vướng mắc kỹ thuật
            </span>
            <div
              className={`p-2 rounded-xl ${
                impedimentsList.length > 0
                  ? "bg-rose-50 text-rose-600"
                  : "bg-emerald-50 text-emerald-600"
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span
              className={`text-3xl font-extrabold tracking-tight ${
                impedimentsList.length > 0
                  ? "text-rose-600"
                  : "text-emerald-600"
              }`}
            >
              {impedimentsList.length}
            </span>
            <span className="text-xs text-slate-500">điểm nghẽn ghi nhận</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            {impedimentsList.length > 0
              ? "Cần xem xét và hỗ trợ kỹ thuật sớm"
              : "Tiến độ kỹ thuật đang thông suốt"}
          </p>
        </div>
      </div>

      {/* MULTI-SEGMENT STATUS PROGRESS BAR */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
          <span>Phân bố trạng thái công việc</span>
          <span className="text-slate-500 font-mono">
            Tổng cộng: {totalCount} việc
          </span>
        </div>

        <div className="w-full h-3.5 bg-slate-100 rounded-full flex overflow-hidden p-0.5 gap-0.5">
          {totalCount > 0 ? (
            <>
              {completedCount > 0 && (
                <div
                  className="bg-emerald-500 rounded-full h-full transition-all"
                  style={{ width: `${(completedCount / totalCount) * 100}%` }}
                  title={`Hoàn thành: ${completedCount} việc`}
                />
              )}
              {inReviewCount > 0 && (
                <div
                  className="bg-sky-500 rounded-full h-full transition-all"
                  style={{ width: `${(inReviewCount / totalCount) * 100}%` }}
                  title={`Chờ duyệt: ${inReviewCount} việc`}
                />
              )}
              {inProgressCount > 0 && (
                <div
                  className="bg-amber-400 rounded-full h-full transition-all"
                  style={{ width: `${(inProgressCount / totalCount) * 100}%` }}
                  title={`Đang làm: ${inProgressCount} việc`}
                />
              )}
              {todoCount > 0 && (
                <div
                  className="bg-slate-300 rounded-full h-full transition-all"
                  style={{ width: `${(todoCount / totalCount) * 100}%` }}
                  title={`Cần làm: ${todoCount} việc`}
                />
              )}
            </>
          ) : (
            <div className="w-full bg-slate-200 rounded-full h-full" />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="text-slate-600 font-medium">
              Hoàn thành ({completedCount})
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
            <span className="text-slate-600 font-medium">
              Chờ duyệt ({inReviewCount})
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="text-slate-600 font-medium">
              Đang làm ({inProgressCount})
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
            <span className="text-slate-600 font-medium">
              Cần làm ({todoCount})
            </span>
          </div>
        </div>
      </div>

      {/* EXECUTIVE SUMMARY & AI RECOMMENDATIONS */}
      <div className="bg-linear-to-r from-indigo-50/70 via-white to-sky-50/70 p-5 rounded-2xl border border-indigo-100 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-indigo-600 text-white shrink-0 mt-0.5">
            <FileText className="w-4 h-4" />
          </div>
          <div className="space-y-2 flex-1">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              Tóm tắt Điều hành Tiến độ
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              {executiveSummaryText}
            </p>

            {pmRecommendations.length > 0 && (
              <div className="mt-3 pt-3 border-t border-indigo-100/80 space-y-1.5">
                <div className="text-xs font-bold text-indigo-800">
                  Khuyến nghị hành động trọng tâm cho Quản lý dự án:
                </div>
                <ul className="space-y-1">
                  {pmRecommendations.map((rec, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-indigo-950 flex items-start gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 1: CÁC CÔNG VIỆC ĐÃ HOÀN THÀNH */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                1. Các công việc đã hoàn thành
              </h3>
              <p className="text-[11px] text-slate-500">
                Danh sách các đầu việc đã được nghiệm thu và xác nhận hoàn tất
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {completedList.length} việc
          </span>
        </div>

        <div className="p-4">
          {completedList.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Chưa có công việc nào được chốt hoàn thành trong kỳ này.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {completedList.map((item, idx) => {
                const matchedTask = findTaskFromItem(
                  item.taskId,
                  item.taskCode,
                  item.title || item.taskTitle
                );
                const code = matchedTask
                  ? formatTaskCode(matchedTask.id, taskNumberMap)
                  : item.taskCode || formatTaskCode(item.taskId, taskNumberMap);
                const displayTitle = item.title || item.taskTitle || "Công việc";

                return (
                  <div
                    key={idx}
                    onClick={() => {
                      if (matchedTask && onSelectTask) onSelectTask(matchedTask);
                    }}
                    className="p-3.5 rounded-xl border border-slate-200/80 hover:border-emerald-300 hover:bg-emerald-50/20 transition-all cursor-pointer group flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                          {code}
                        </span>
                        {item.sprintName && (
                          <span className="text-[10px] text-slate-500 truncate">
                            {item.sprintName}
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-1">
                        {displayTitle}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <UserIcon className="w-3 h-3 text-slate-400" />
                        <span className="truncate">
                          {item.assigneeName || "Thành viên"}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                        <Check className="w-3 h-3" /> Đã nghiệm thu
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: VƯỚNG MẮC KỸ THUẬT ĐANG TỒN ĐỌNG */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                2. Những vướng mắc kỹ thuật đang tồn đọng
              </h3>
              <p className="text-[11px] text-slate-500">
                Trích xuất từ các cuộc trao đổi thảo luận, nhật ký hoạt động và cảnh báo rủi ro
              </p>
            </div>
          </div>
          <span
            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
              impedimentsList.length > 0
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
          >
            {impedimentsList.length} điểm nghẽn
          </span>
        </div>

        <div className="p-4">
          {impedimentsList.length === 0 ? (
            <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-100 flex items-center gap-3 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Không phát hiện vướng mắc kỹ thuật nghiêm trọng nào. Tiến độ đang thông suốt.
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              {impedimentsList.map((imp, idx) => {
                const matchedTask = findTaskFromItem(
                  imp.taskId,
                  imp.taskCode,
                  imp.taskTitle
                );
                const code = matchedTask
                  ? formatTaskCode(matchedTask.id, taskNumberMap)
                  : imp.taskCode || formatTaskCode(imp.taskId, taskNumberMap);
                const sev = normalizeSeverity(imp.severity);
                const description =
                  imp.issueDescription || imp.issueSummary || "";
                const fix = imp.suggestedFix || imp.suggestedAction;
                const source = imp.source || imp.sourceContext;

                return (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border transition-all ${
                      sev.isCritical
                        ? "border-rose-200 bg-rose-50/30"
                        : "border-amber-200 bg-amber-50/30"
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200/50">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${sev.badgeClass}`}
                        >
                          {sev.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (matchedTask && onSelectTask)
                              onSelectTask(matchedTask);
                          }}
                          className="text-xs font-mono font-bold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer text-left"
                        >
                          {code}: {imp.taskTitle || matchedTask?.title || "Công việc liên quan"}
                        </button>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-slate-600">
                        {source && (
                          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                            {source}
                          </span>
                        )}
                        {imp.assigneeName && (
                          <div className="flex items-center gap-1.5">
                            <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              Phụ trách:{" "}
                              <strong className="text-slate-800">
                                {imp.assigneeName}
                              </strong>
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs text-slate-800 font-medium leading-relaxed">
                        <strong className="text-slate-900">Vướng mắc: </strong>
                        {description}
                      </div>

                      {fix && (
                        <div className="text-xs text-indigo-900 bg-white/80 p-2.5 rounded-lg border border-indigo-100 flex items-start gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                          <span>
                            <strong>Gợi ý giải quyết: </strong>
                            {fix}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 3: PHÂN BỔ KHỐI LƯỢNG & KẾ HOẠCH TIẾP THEO TỪNG THÀNH VIÊN */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-sky-50 text-sky-600">
              <UserIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                3. Phân bổ khối lượng &amp; Kế hoạch tiếp theo của từng thành viên
              </h3>
              <p className="text-[11px] text-slate-500">
                Ma trận kiểm soát tải làm việc và định hướng đầu việc tiếp theo của nhân sự
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
            {workloadPlans.length} nhân sự
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Thành viên</th>
                <th className="px-4 py-3 text-center">Việc đang làm</th>
                <th className="px-4 py-3 text-center">Trạng thái tải</th>
                <th className="px-5 py-3">Kế hoạch tiếp theo</th>
                <th className="px-5 py-3">Mức độ hoàn thành</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {workloadPlans.map((member, idx) => {
                const badge = normalizeWorkloadStatus(member.workloadStatus);
                const activeCount =
                  member.inProgressCount ?? member.activeTasksCount ?? 0;
                const roleLabel = member.jobTitle || member.role;
                const plannedItems =
                  member.nextPlannedTasks && member.nextPlannedTasks.length > 0
                    ? member.nextPlannedTasks
                    : [member.currentTask, member.nextPlannedTask].filter(
                        Boolean
                      ) as string[];

                // Tính trực tiếp số liệu hoàn thành thực tế của thành viên để PM rà soát nhanh
                const uid = member.memberId ?? member.userId;
                const mTasks = uid
                  ? filteredTasks.filter((t) => (t.ownerId ?? t.assignee?.id) === uid)
                  : [];
                const mTotal = mTasks.length > 0 ? mTasks.length : (member.doneCount ?? 0) + activeCount;
                const mDone = mTasks.length > 0 ? mTasks.filter((t) => t.status === "DONE").length : (member.doneCount ?? 0);
                const mReview = mTasks.filter((t) => t.status === "IN_REVIEW").length;
                const nowDate = new Date();
                const mOverdue = mTasks.filter((t) => {
                  if (t.status === "DONE" || t.status === "IN_REVIEW" || !t.dueDate) return false;
                  const d = new Date(t.dueDate);
                  d.setHours(23, 59, 59, 999);
                  return nowDate > d;
                }).length;
                const mRate = mTotal > 0 ? Math.round((mDone / mTotal) * 100) : 0;

                let evalLabel = "Đang tiến hành";
                let evalClass = "bg-sky-50 text-sky-700 border-sky-200";
                let barColor = "bg-sky-500";

                if (mTotal === 0) {
                  evalLabel = "Chưa nhận việc";
                  evalClass = "bg-slate-100 text-slate-600 border-slate-200";
                  barColor = "bg-slate-300";
                } else if (mOverdue > 0) {
                  evalLabel = `Cần chú ý (${mOverdue} trễ hạn)`;
                  evalClass = "bg-rose-50 text-rose-700 border-rose-200";
                  barColor = "bg-rose-500";
                } else if (mDone === mTotal) {
                  evalLabel = "Hoàn thành tốt";
                  evalClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
                  barColor = "bg-emerald-500";
                } else if (mRate >= 70) {
                  evalLabel = "Đạt tiến độ";
                  evalClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
                  barColor = "bg-emerald-500";
                } else if (mReview > 0) {
                  evalLabel = `Chờ duyệt (${mReview})`;
                  evalClass = "bg-indigo-50 text-indigo-700 border-indigo-200";
                  barColor = "bg-indigo-500";
                }

                return (
                  <tr
                    key={idx}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
                          {member.memberName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">
                            {member.memberName}
                          </div>
                          {roleLabel && (
                            <div className="text-[11px] text-slate-500">
                              {roleLabel}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-center font-bold text-slate-900">
                      {activeCount}
                    </td>

                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}
                      >
                        {badge.text}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="space-y-1">
                        {plannedItems.length > 0 ? (
                          plannedItems.map((tTitle, tIdx) => (
                            <div
                              key={tIdx}
                              className="text-xs text-slate-700 flex items-center gap-1.5 truncate max-w-xs"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                              <span className="truncate">{tTitle}</span>
                            </div>
                          ))
                        ) : (
                          <span className="text-slate-400 italic">
                            Sẵn sàng nhận việc mới
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-3.5 min-w-[200px]">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-800 font-mono">
                            {mDone}/{mTotal} việc ({mRate}%)
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${evalClass}`}
                          >
                            {evalLabel}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                            style={{ width: `${mRate}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
