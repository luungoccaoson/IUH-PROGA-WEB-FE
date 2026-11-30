"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  Printer,
  ChevronRight,
  TrendingUp,
  User as UserIcon,
  Layers,
  ArrowRight,
  ShieldCheck,
  HelpCircle,
  FolderGit2,
  ListTodo,
  AlertCircle,
  FileText,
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

interface SpaceReportTabProps {
  space: Space;
  tasks: Task[];
  sprints: Sprint[];
  members: User[];
  onSelectTask?: (task: Task) => void;
}

export function SpaceReportTab({
  space,
  tasks = [],
  sprints = [],
  members = [],
  onSelectTask,
}: SpaceReportTabProps) {
  const [selectedSprintId, setSelectedSprintId] = useState<number | "ALL">("ALL");
  const [reportData, setReportData] = useState<SynthesizedReportResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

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

  // Deterministic local computation as baseline or fallback
  const localSummary = useMemo(() => {
    const total = filteredTasks.length;
    const completed = filteredTasks.filter((t) => t.status === "DONE").length;
    const inReview = filteredTasks.filter((t) => t.status === "IN_REVIEW").length;
    const inProgress = filteredTasks.filter((t) => t.status === "IN_PROGRESS").length;
    const todo = filteredTasks.filter((t) => t.status === "TODO").length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, inReview, inProgress, todo, rate };
  }, [filteredTasks]);

  // Fetch report from Information Synthesizer Agent
  const fetchReport = async () => {
    setLoading(true);
    try {
      const sprintParam = selectedSprintId === "ALL" ? undefined : selectedSprintId;
      const res = await aiService.synthesizeWeeklyReport(space.id, sprintParam);
      if (res) {
        setReportData(res);
      }
    } catch (err: any) {
      console.warn("Could not fetch remote synthesized report, using deterministic state:", err);
      // Not a blocking error, fallback data will be used seamlessly
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [space.id, selectedSprintId]);

  // Format completed tasks: merge remote synthesized items with local tasks for maximum freshness
  const completedList: CompletedTaskItem[] = useMemo(() => {
    if (reportData?.completedTasks && reportData.completedTasks.length > 0) {
      return reportData.completedTasks;
    }
    // Fallback directly from local space tasks
    return filteredTasks
      .filter((t) => t.status === "DONE")
      .map((t) => ({
        taskId: t.id,
        taskTitle: t.title,
        assigneeName: t.assignee?.fullName || t.assignee?.email || "Chưa phân công",
        completedAt: t.dueDate || t.createdAt,
        sprintName: sprints.find((s) => s.id === t.sprintId)?.name || "Kỳ phát triển hiện tại",
      }));
  }, [reportData, filteredTasks, sprints]);

  // Format technical impediments: merge remote synthesis with high-risk/overdue items
  const impedimentsList: TechnicalImpedimentItem[] = useMemo(() => {
    if (reportData?.technicalImpediments && reportData.technicalImpediments.length > 0) {
      return reportData.technicalImpediments;
    }
    // Fallback: detect tasks in progress/review that are urgent/high or have risk notes
    const highRiskTasks = filteredTasks.filter(
      (t) =>
        t.status !== "DONE" &&
        (t.priority === "URGENT" || t.priority === "HIGH" || !!t.riskWarning)
    );

    return highRiskTasks.slice(0, 5).map((t) => ({
      taskId: t.id,
      taskTitle: t.title,
      assigneeName: t.assignee?.fullName || t.assignee?.email || "Chưa phân công",
      issueSummary:
        t.riskWarning ||
        "Công việc có mức độ ưu tiên cao đang trong tiến trình cần được hỗ trợ tháo gỡ điểm nghẽn kỹ thuật.",
      severity: t.priority === "URGENT" ? "CRITICAL" : "HIGH",
      suggestedAction: "Ưu tiên rà soát kiến trúc mã nguồn và bổ sung nhân sự hỗ trợ tháo gỡ điểm nghẽn.",
    }));
  }, [reportData, filteredTasks]);

  // Format workload plans: members matrix
  const workloadPlans: MemberWorkloadPlanItem[] = useMemo(() => {
    if (reportData?.memberWorkloadPlans && reportData.memberWorkloadPlans.length > 0) {
      return reportData.memberWorkloadPlans;
    }
    // Fallback: build workload from local members & tasks
    return members.map((m) => {
      const memberTasks = filteredTasks.filter(
        (t) => t.assignee?.id === m.id || t.ownerId === m.id
      );
      const activeTasks = memberTasks.filter((t) => t.status !== "DONE");
      const nextTasks = memberTasks
        .filter((t) => t.status === "TODO" || t.status === "IN_PROGRESS")
        .slice(0, 3)
        .map((t) => t.title);

      let status: "UNDERLOAD" | "BALANCED" | "HIGH" | "OVERLOAD" = "BALANCED";
      if (activeTasks.length > 5) status = "OVERLOAD";
      else if (activeTasks.length >= 3) status = "HIGH";
      else if (activeTasks.length === 0) status = "UNDERLOAD";

      return {
        userId: m.id,
        memberName: m.fullName || m.username || m.email,
        role: m.jobTitle || (m.isAdmin ? "Quản lý Space" : "Thành viên phát triển"),
        activeTasksCount: activeTasks.length,
        nextPlannedTasks: nextTasks.length > 0 ? nextTasks : ["Sẵn sàng tiếp nhận công việc mới"],
        workloadStatus: status,
        keyNotes:
          status === "OVERLOAD"
            ? "Đang phụ trách nhiều đầu việc đồng thời, khuyến nghị cân đối bớt tải."
            : status === "HIGH"
            ? "Tải công việc ở mức cao, cần tập trung hoàn thành dứt điểm."
            : "Tiến độ ổn định, sẵn sàng bám sát kế hoạch tiếp theo.",
      };
    });
  }, [reportData, members, filteredTasks]);

  // Display metrics
  const totalCount = reportData?.totalTasks ?? localSummary.total;
  const completedCount = reportData?.completedCount ?? localSummary.completed;
  const inReviewCount = reportData?.inReviewCount ?? localSummary.inReview;
  const inProgressCount = reportData?.inProgressCount ?? localSummary.inProgress;
  const todoCount = reportData?.todoCount ?? localSummary.todo;
  const completionRate = reportData?.completionRatePercent ?? localSummary.rate;

  // Handle Copy Executive Summary
  const handleCopySummary = () => {
    const textToCopy = `[IUH-PROGA] BÁO CÁO TIẾN ĐỘ & VƯỚNG MẮC KỸ THUẬT - ${space.name.toUpperCase()}
Thời gian lập: ${new Date().toLocaleDateString("vi-VN")}
Tiến độ hoàn thành: ${completionRate}% (${completedCount}/${totalCount} công việc hoàn tất)
Chờ duyệt hoàn thành: ${inReviewCount} việc
Đang thực hiện: ${inProgressCount} việc
Cần làm tồn đọng: ${todoCount} việc

TÓM TẮT ĐIỀU HÀNH:
${reportData?.executiveSummary || "Dự án đang trong tiến trình bám sát kế hoạch. Các thành viên phối hợp giải quyết dứt điểm các vướng mắc kỹ thuật."}

VƯỚNG MẮC KỸ THUẬT:
${
  impedimentsList.length > 0
    ? impedimentsList.map((i, idx) => `${idx + 1}. [${i.severity}] ${i.taskTitle}: ${i.issueSummary}`).join("\n")
    : "Không có vướng mắc nghiêm trọng."
}

ĐỀ XUẤT HÀNH ĐỘNG TRỌNG TÂM:
${reportData?.recommendedFocus || "Quản lý dự án ưu tiên duyệt các công việc chờ nghiệm thu và phân bổ lại tải cho các thành viên có khối lượng cao."}`;

    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    toast.success("Đã sao chép tóm tắt điều hành vào bộ nhớ tạm");
    setTimeout(() => setCopied(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* HEADER CONTROLS */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Báo cáo Tiến độ & Vướng mắc Kỹ thuật
                <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Information Synthesizer Agent
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Thu thập và tổng hợp tự động từ nhật ký thay đổi trạng thái và trao đổi thảo luận trong thẻ công việc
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
                setSelectedSprintId(e.target.value === "ALL" ? "ALL" : Number(e.target.value))
              }
              className="bg-transparent font-medium text-slate-700 focus:outline-none cursor-pointer text-xs"
            >
              <option value="ALL">Tất cả Sprint ({spaceTasks.length} việc)</option>
              {sprints.map((s) => {
                const count = spaceTasks.filter((t) => t.sprintId === s.id).length;
                return (
                  <option key={s.id} value={s.id}>
                    {s.name} ({count} việc)
                  </option>
                );
              })}
            </select>
          </div>

          {/* Re-Synthesize Button */}
          <button
            onClick={fetchReport}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            title="Kích hoạt Tác tử AI đọc lại toàn bộ nhật ký và bình luận mới nhất"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Đang tổng hợp..." : "AI tổng hợp lại"}
          </button>

          {/* Copy Summary Button */}
          <button
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-medium transition-colors cursor-pointer shadow-2xs"
            title="Sao chép bản tóm tắt nhanh gửi cho Quản lý"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
            {copied ? "Đã chép" : "Chép tóm tắt"}
          </button>

          {/* Print Button */}
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-medium transition-colors cursor-pointer shadow-2xs"
            title="In hoặc xuất PDF báo cáo"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            In báo cáo
          </button>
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
            <span className="text-xs text-slate-500">cần Quản lý nghiệm thu</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            {inReviewCount > 0
              ? "Có công việc đã nộp đang chờ PM phê duyệt"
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
            Tồn đọng chưa bắt đầu: <span className="font-semibold text-slate-700">{todoCount} việc</span>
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
                impedimentsList.length > 0 ? "text-rose-600" : "text-emerald-600"
              }`}
            >
              {impedimentsList.length}
            </span>
            <span className="text-xs text-slate-500">điểm nghẽn ghi nhận</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            {impedimentsList.length > 0
              ? "Cần xem xét và hỗ trợ kỹ thuật ngay"
              : "Tiến độ kỹ thuật đang thông suốt"}
          </p>
        </div>
      </div>

      {/* MULTI-SEGMENT STATUS PROGRESS BAR */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
          <span>Phân bố trạng thái công việc</span>
          <span className="text-slate-500 font-mono">Tổng cộng: {totalCount} việc</span>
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
            <span className="text-slate-600 font-medium">Hoàn thành ({completedCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
            <span className="text-slate-600 font-medium">Chờ duyệt ({inReviewCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="text-slate-600 font-medium">Đang làm ({inProgressCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
            <span className="text-slate-600 font-medium">Cần làm ({todoCount})</span>
          </div>
        </div>
      </div>

      {/* EXECUTIVE SUMMARY CALLOUT */}
      <div className="bg-linear-to-r from-indigo-50/70 via-white to-sky-50/70 p-5 rounded-2xl border border-indigo-100 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-indigo-600 text-white shrink-0 mt-0.5">
            <FileText className="w-4 h-4" />
          </div>
          <div className="space-y-1.5 flex-1">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              Tóm tắt Điều hành Tiến độ
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              {reportData?.executiveSummary ||
                `Không gian làm việc '${space.name}' đang có tỷ lệ hoàn tất đạt ${completionRate}%. Hiện có ${inReviewCount} việc sẵn sàng để Quản lý dự án nghiệm thu và ${inProgressCount} việc đang trong tiến trình xử lý. Toàn bộ các thảo luận và nhật ký hoạt động đều được tác tử Information Synthesizer liên tục giám sát.`}
            </p>

            {reportData?.recommendedFocus && (
              <div className="mt-3 pt-3 border-t border-indigo-100/80 flex items-center gap-2 text-xs font-medium text-indigo-900">
                <span className="font-bold text-indigo-700">Khuyến nghị trọng tâm:</span>
                <span>{reportData.recommendedFocus}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3 CORE SECTIONS FROM RESEARCH PAPER */}

      {/* SECTION 1: CÁC CÔNG VIỆC ĐÃ HOÀN THÀNH */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">1. Các công việc đã hoàn thành</h3>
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
                const code = formatTaskCode(item.taskId, taskNumberMap);
                return (
                  <div
                    key={idx}
                    onClick={() => {
                      const found = tasks.find((t) => t.id === item.taskId);
                      if (found && onSelectTask) onSelectTask(found);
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
                        {item.taskTitle}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <UserIcon className="w-3 h-3 text-slate-400" />
                        <span className="truncate">{item.assigneeName || "Thành viên"}</span>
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
                Trích xuất trực tiếp từ các cuộc trao đổi thảo luận và nhật ký hoạt động cần tháo gỡ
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
                Không phát hiện vướng mắc kỹ thuật nghiêm trọng nào trong các thảo luận và nhật ký gần đây. Tiến độ đang thông suốt.
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              {impedimentsList.map((imp, idx) => {
                const code = formatTaskCode(imp.taskId, taskNumberMap);
                const isCritical = imp.severity === "CRITICAL" || imp.severity === "HIGH";

                return (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border transition-all ${
                      isCritical
                        ? "border-rose-200 bg-rose-50/30"
                        : "border-amber-200 bg-amber-50/30"
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200/50">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                            isCritical
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {imp.severity === "CRITICAL"
                            ? "Khẩn cấp"
                            : imp.severity === "HIGH"
                            ? "Mức độ cao"
                            : "Trung bình"}
                        </span>
                        {imp.taskId && (
                          <button
                            onClick={() => {
                            const found = tasks.find((t) => t.id === imp.taskId);
                            if (found && onSelectTask) onSelectTask(found);
                          }}
                            className="text-xs font-mono font-bold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            {code}: {imp.taskTitle}
                          </button>
                        )}
                      </div>

                      {imp.assigneeName && (
                        <div className="text-xs text-slate-600 flex items-center gap-1.5">
                          <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                          <span>Phụ trách: <strong className="text-slate-800">{imp.assigneeName}</strong></span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs text-slate-800 font-medium leading-relaxed">
                        <strong className="text-slate-900">Vướng mắc: </strong>
                        {imp.issueSummary}
                      </div>

                      {imp.suggestedAction && (
                        <div className="text-xs text-indigo-900 bg-white/80 p-2.5 rounded-lg border border-indigo-100 flex items-start gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                          <span>
                            <strong>Gợi ý giải quyết: </strong>
                            {imp.suggestedAction}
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
                3. Phân bổ khối lượng & Kế hoạch tiếp theo của từng thành viên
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
                <th className="px-5 py-3">Ghi chú điều phối</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {workloadPlans.map((member, idx) => {
                let badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
                let badgeText = "Cân bằng";

                if (member.workloadStatus === "OVERLOAD") {
                  badgeClass = "bg-rose-50 text-rose-700 border-rose-200";
                  badgeText = "Quá tải";
                } else if (member.workloadStatus === "HIGH") {
                  badgeClass = "bg-amber-50 text-amber-700 border-amber-200";
                  badgeText = "Tải cao";
                } else if (member.workloadStatus === "UNDERLOAD") {
                  badgeClass = "bg-sky-50 text-sky-700 border-sky-200";
                  badgeText = "Chưa đầy tải";
                }

                return (
                  <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                    {/* Member Info */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
                          {member.memberName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">{member.memberName}</div>
                          {member.role && (
                            <div className="text-[11px] text-slate-500">{member.role}</div>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Active Tasks Count */}
                    <td className="px-4 py-3.5 text-center font-bold text-slate-900">
                      {member.activeTasksCount}
                    </td>

                    {/* Workload Status */}
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badgeClass}`}
                      >
                        {badgeText}
                      </span>
                    </td>

                    {/* Next Planned Tasks */}
                    <td className="px-5 py-3.5">
                      <div className="space-y-1">
                        {member.nextPlannedTasks && member.nextPlannedTasks.length > 0 ? (
                          member.nextPlannedTasks.map((tTitle, tIdx) => (
                            <div
                              key={tIdx}
                              className="text-xs text-slate-700 flex items-center gap-1.5 truncate max-w-xs"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                              <span className="truncate">{tTitle}</span>
                            </div>
                          ))
                        ) : (
                          <span className="text-slate-400 italic">Sẵn sàng nhận việc mới</span>
                        )}
                      </div>
                    </td>

                    {/* Key Notes */}
                    <td className="px-5 py-3.5 text-slate-600 text-[11px] max-w-xs">
                      {member.keyNotes || "Tiến độ ổn định, bám sát kế hoạch Sprint."}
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
