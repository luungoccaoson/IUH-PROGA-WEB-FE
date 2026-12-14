"use client";

import React, { useMemo, useState } from "react";
import {
  FileText,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Clock,
  TrendingUp,
  Copy,
  Check,
  X,
  Target,
  ShieldAlert,
} from "lucide-react";
import { Sprint, Task } from "@/types";

interface PmExecutiveReportViewProps {
  reportText: string;
  spaceName: string;
  tasks?: Task[];
  sprints?: Sprint[];
  onClose: () => void;
}

interface ParsedMetrics {
  total: number;
  done: number;
  donePercent: number;
  inReview: number;
  inReviewPercent: number;
  inProgress: number;
  inProgressPercent: number;
  todo: number;
  todoPercent: number;
  overdue: number;
  futureExcluded: number;
  activeSprintName: string;
}

interface RiskItemView {
  taskCode?: string;
  title?: string;
  detail: string;
}

interface BottleneckItemView {
  area?: string;
  detail: string;
}

interface ActionItemView {
  title: string;
  detail: string;
}

interface PriorityRowView {
  taskCode: string;
  title: string;
  status: string;
  priority: string;
  action: string;
}

interface ParsedReport {
  metrics: ParsedMetrics;
  summaryNote: string;
  criticalRisks: RiskItemView[];
  bottlenecks: BottleneckItemView[];
  actionPlan: ActionItemView[];
  priorityTable: PriorityRowView[];
}

function cleanText(raw: unknown): string {
  if (raw == null) return "";
  return String(raw)
    .replace(/```[a-z]*\n?/gi, "")
    .replace(/[`*#]/g, "")
    .replace(/\bIN_PROGRESS\b/gi, "Đang thực hiện")
    .replace(/\bIN_REVIEW\b/gi, "Chờ duyệt")
    .replace(/\bREVIEW\b/gi, "Chờ duyệt")
    .replace(/\bTODO\b/gi, "Cần làm")
    .replace(/\bDONE\b/gi, "Đã hoàn thành")
    .replace(/\bURGENT\b/gi, "Khẩn cấp")
    .replace(/\bHIGH\b/gi, "Cao")
    .replace(/\bMEDIUM\b/gi, "Trung bình")
    .replace(/\bLOW\b/gi, "Thấp")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function translateStatusVi(status: string): string {
  const s = cleanText(status).toUpperCase();
  if (s.includes("DONE") || s.includes("HOÀN THÀNH") || s.includes("ĐÃ XONG")) return "Đã hoàn thành";
  if (s.includes("REVIEW") || s.includes("CHỜ DUYỆT")) return "Chờ duyệt";
  if (s.includes("PROGRESS") || s.includes("ĐANG THỰC HIỆN") || s.includes("ĐANG LÀM")) return "Đang thực hiện";
  return "Cần làm";
}

function translatePriorityVi(priority: string): string {
  const p = cleanText(priority).toUpperCase();
  if (p.includes("URGENT") || p.includes("KHẨN")) return "Khẩn cấp";
  if (p.includes("HIGH") || p.includes("CAO")) return "Cao";
  if (p.includes("LOW") || p.includes("THẤP")) return "Thấp";
  return "Trung bình";
}

function buildPercentages(total: number, done: number, inReview: number, inProgress: number, todo: number) {
  if (total <= 0) {
    return { donePercent: 0, inReviewPercent: 0, inProgressPercent: 0, todoPercent: 0 };
  }
  const donePercent = Math.round((done / total) * 100);
  const inReviewPercent = Math.round((inReview / total) * 100);
  const inProgressPercent = Math.round((inProgress / total) * 100);
  const todoPercent = Math.max(0, 100 - donePercent - inReviewPercent - inProgressPercent);
  return { donePercent, inReviewPercent, inProgressPercent, todoPercent };
}

export function PmExecutiveReportView({
  reportText,
  spaceName,
  tasks,
  sprints,
  onClose,
}: PmExecutiveReportViewProps) {
  const [copied, setCopied] = useState(false);

  // Live metrics computed directly from Space tasks (100% accurate, never hardcoded 0/30)
  const liveMetrics = useMemo<ParsedMetrics | null>(() => {
    if (!tasks) return null;
    const validTasks = tasks.filter((t) => !t.isDeleted);
    const total = validTasks.length;
    const done = validTasks.filter((t) => t.status === "DONE").length;
    const inReview = validTasks.filter((t) => t.status === "IN_REVIEW").length;
    const inProgress = validTasks.filter((t) => t.status === "IN_PROGRESS").length;
    const todo = Math.max(0, total - done - inReview - inProgress);

    const futureSprintIds = new Set(
      (sprints || []).filter((s) => s.status === "FUTURE").map((s) => s.id),
    );
    const activeSprint = (sprints || []).find((s) => s.status === "ACTIVE");
    const futureExcluded = validTasks.filter(
      (t) => t.sprintId != null && futureSprintIds.has(t.sprintId),
    ).length;

    const nowMs = Date.now();
    const overdue = validTasks.filter((t) => {
      if (t.status === "DONE") return false;
      if (t.sprintId != null && futureSprintIds.has(t.sprintId)) return false;
      return Boolean(t.dueDate && new Date(t.dueDate).getTime() < nowMs);
    }).length;

    const pct = buildPercentages(total, done, inReview, inProgress, todo);
    return {
      total,
      done,
      inReview,
      inProgress,
      todo,
      overdue,
      futureExcluded,
      activeSprintName: activeSprint?.name || "",
      ...pct,
    };
  }, [tasks, sprints]);

  const parsed = useMemo<ParsedReport>(() => {
    // 1. Try structured JSON first (new fast backend + local fallback format)
    try {
      const trimmed = reportText.trim();
      const jsonCandidate = trimmed.startsWith("{")
        ? trimmed
        : trimmed.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
      if (jsonCandidate.startsWith("{")) {
        const obj = JSON.parse(jsonCandidate);
        const mObj = obj.metrics || {};
        const fallbackTotal = Number(mObj.total) || 0;
        const fallbackDone = Number(mObj.done) || 0;
        const fallbackInReview = Number(mObj.inReview) || 0;
        const fallbackInProgress = Number(mObj.inProgress) || 0;
        const fallbackTodo =
          mObj.todo != null
            ? Number(mObj.todo)
            : Math.max(0, fallbackTotal - fallbackDone - fallbackInReview - fallbackInProgress);
        const pct = buildPercentages(
          fallbackTotal,
          fallbackDone,
          fallbackInReview,
          fallbackInProgress,
          fallbackTodo,
        );

        const metrics: ParsedMetrics = liveMetrics || {
          total: fallbackTotal,
          done: fallbackDone,
          inReview: fallbackInReview,
          inProgress: fallbackInProgress,
          todo: fallbackTodo,
          overdue: Number(mObj.overdue) || 0,
          futureExcluded: Number(mObj.futureExcluded) || 0,
          activeSprintName: cleanText(mObj.activeSprintName || ""),
          ...pct,
        };

        const criticalRisks: RiskItemView[] = Array.isArray(obj.criticalRisks)
          ? obj.criticalRisks
              .map((r: any) =>
                typeof r === "string"
                  ? { detail: cleanText(r) }
                  : {
                      taskCode: cleanText(r.taskCode || ""),
                      title: cleanText(r.title || ""),
                      detail: cleanText(r.detail || r.description || ""),
                    },
              )
              .filter((r: RiskItemView) => r.detail || r.title)
          : [];

        const bottlenecks: BottleneckItemView[] = Array.isArray(obj.bottlenecks)
          ? obj.bottlenecks
              .map((b: any) =>
                typeof b === "string"
                  ? { detail: cleanText(b) }
                  : {
                      area: cleanText(b.area || b.title || ""),
                      detail: cleanText(b.detail || b.description || ""),
                    },
              )
              .filter((b: BottleneckItemView) => b.detail || b.area)
          : [];

        const actionPlan: ActionItemView[] = Array.isArray(obj.actionPlan)
          ? obj.actionPlan
              .map((a: any) => {
                if (typeof a === "string") {
                  const cleaned = cleanText(a);
                  const parts = cleaned.split(":");
                  return parts.length > 1
                    ? { title: parts[0].trim(), detail: parts.slice(1).join(":").trim() }
                    : { title: cleaned, detail: "" };
                }
                const title = cleanText(a.title || "");
                const detail = cleanText(a.detail || a.description || "");
                return {
                  title: title || detail,
                  detail: detail && detail !== title ? detail : "",
                };
              })
              .filter((a: ActionItemView) => a.title)
          : [];

        const priorityTable: PriorityRowView[] = Array.isArray(obj.priorityTable)
          ? obj.priorityTable
              .map((row: any) => ({
                taskCode: cleanText(row.taskCode || row.taskId || ""),
                title: cleanText(row.title || ""),
                status: translateStatusVi(row.status || ""),
                priority: translatePriorityVi(row.priority || ""),
                action: cleanText(row.action || ""),
              }))
              .filter((r: PriorityRowView) => r.title || r.taskCode)
          : [];

        return {
          metrics,
          summaryNote: cleanText(obj.summaryNote || ""),
          criticalRisks,
          bottlenecks,
          actionPlan,
          priorityTable,
        };
      }
    } catch {
      // Fall through to legacy markdown parser
    }

    // 2. Fallback parser for any legacy markdown string
    const fallbackMetrics: ParsedMetrics = liveMetrics || {
      total: 0,
      done: 0,
      donePercent: 0,
      inReview: 0,
      inReviewPercent: 0,
      inProgress: 0,
      inProgressPercent: 0,
      todo: 0,
      todoPercent: 0,
      overdue: 0,
      futureExcluded: 0,
      activeSprintName: "",
    };

    const lines = reportText.split("\n");
    const criticalRisks: RiskItemView[] = [];
    const bottlenecks: BottleneckItemView[] = [];
    const actionPlan: ActionItemView[] = [];
    const priorityTable: PriorityRowView[] = [];
    let summaryNote = "";
    let currentSection = "";

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      if (trimmed.startsWith(">") && trimmed.toLowerCase().includes("đánh giá chung")) {
        summaryNote = cleanText(trimmed.replace(/^>\s*/, "").replace(/đánh giá chung:/i, ""));
        return;
      }
      if (trimmed.startsWith("### 1.")) {
        currentSection = "METRICS";
      } else if (trimmed.startsWith("### 2.") || trimmed.toLowerCase().includes("rủi ro")) {
        currentSection = "RISK";
      } else if (trimmed.startsWith("### 3.") || trimmed.toLowerCase().includes("hành động")) {
        currentSection = "ACTION";
      } else if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        if (trimmed.includes("---")) return;
        if (trimmed.toLowerCase().includes("công việc") || trimmed.toLowerCase().includes("task id")) return;
        const cells = trimmed
          .split("|")
          .map((c) => cleanText(c))
          .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
        if (cells.length >= 4) {
          priorityTable.push({
            taskCode: cells.length >= 5 ? cells[0] : "",
            title: cells.length >= 5 ? cells[1] : cells[0],
            status: translateStatusVi(cells.length >= 5 ? cells[2] : cells[1]),
            priority: translatePriorityVi(cells.length >= 5 ? cells[3] : cells[2]),
            action: cells.length >= 5 ? cells[4] : cells[3],
          });
        }
      } else if (trimmed.startsWith("-") || trimmed.startsWith("*") || trimmed.startsWith("•") || /^\d+\./.test(trimmed)) {
        const cleaned = cleanText(trimmed.replace(/^[-*•\d\.]+\s*/, ""));
        if (!cleaned) return;
        if (currentSection === "RISK") {
          if (cleaned.toLowerCase().includes("điểm nghẽn") || cleaned.toLowerCase().includes("tồn đọng") || cleaned.toLowerCase().includes("chờ duyệt")) {
            bottlenecks.push({ detail: cleaned });
          } else {
            criticalRisks.push({ detail: cleaned });
          }
        } else if (currentSection === "ACTION") {
          const parts = cleaned.split(":");
          actionPlan.push(
            parts.length > 1
              ? { title: parts[0].trim(), detail: parts.slice(1).join(":").trim() }
              : { title: cleaned, detail: "" },
          );
        }
      }
    });

    return {
      metrics: fallbackMetrics,
      summaryNote,
      criticalRisks,
      bottlenecks,
      actionPlan,
      priorityTable,
    };
  }, [reportText, liveMetrics]);

  const { metrics, summaryNote, criticalRisks, bottlenecks, actionPlan, priorityTable } = parsed;

  const currentDate = new Date().toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const handleCopy = () => {
    const plainReport = [
      `BÁO CÁO PHÂN TÍCH TIẾN ĐỘ & ĐÁNH GIÁ RỦI RO — ${spaceName}`,
      `Ngày lập: ${currentDate}`,
      `Tổng số công việc: ${metrics.total} | Đã hoàn thành: ${metrics.done} (${metrics.donePercent}%) | Đang chờ duyệt: ${metrics.inReview} (${metrics.inReviewPercent}%) | Đang thực hiện: ${metrics.inProgress} (${metrics.inProgressPercent}%) | Cần làm: ${metrics.todo} (${metrics.todoPercent}%)`,
      summaryNote ? `\nĐánh giá chung: ${summaryNote}` : "",
      criticalRisks.length > 0
        ? `\nRủi ro mức độ cao:\n${criticalRisks.map((r) => `- ${r.taskCode ? `[${r.taskCode}] ` : ""}${r.title ? `${r.title}: ` : ""}${r.detail}`).join("\n")}`
        : "",
      bottlenecks.length > 0
        ? `\nĐiểm nghẽn hiện tại:\n${bottlenecks.map((b) => `- ${b.area ? `${b.area}: ` : ""}${b.detail}`).join("\n")}`
        : "",
      actionPlan.length > 0
        ? `\nKế hoạch hành động đề xuất:\n${actionPlan.map((a, i) => `${i + 1}. ${a.title}${a.detail ? ` — ${a.detail}` : ""}`).join("\n")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    navigator.clipboard.writeText(plainReport);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden text-slate-800 font-sans text-xs animate-in fade-in duration-200">
      {/* 1. DOCUMENT HEADER */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0 shadow-2xs">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-white tracking-tight uppercase">
                Báo Cáo Phân Tích Tiến Độ &amp; Đánh Giá Rủi Ro
              </h3>
              <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded-full font-bold">
                Schedule Risk Warning Agent
              </span>
            </div>
            <p className="text-[11px] text-slate-300 font-medium mt-0.5">
              Dự án: <strong className="text-white font-bold">{spaceName}</strong>
              {metrics.activeSprintName ? ` • Sprint đang chạy: ${metrics.activeSprintName}` : ""}
              {` • Ngày lập: ${currentDate}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition-all cursor-pointer"
            title="Sao chép nội dung báo cáo"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Đã sao chép" : "Sao chép"}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Đóng báo cáo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-5">
        {/* 2. EXECUTIVE KPI METRICS CARDS */}
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-1 border-b border-slate-100">
            <span className="font-bold text-xs text-slate-900 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              1. Thống Kê Tổng Quan Tiến Độ Dự Án
            </span>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
              <span>
                Tổng số: <strong className="text-slate-900">{metrics.total} công việc</strong>
              </span>
              {metrics.futureExcluded > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px]">
                  Đã lọc {metrics.futureExcluded} việc Sprint sắp tới khỏi rủi ro
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {/* Đã hoàn thành */}
            <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3 space-y-1">
              <span className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Đã hoàn thành
              </span>
              <div className="flex items-baseline justify-between pt-0.5">
                <span className="text-lg font-black text-emerald-950 font-mono">
                  {metrics.done}
                </span>
                <span className="text-xs font-bold text-emerald-700 font-mono bg-emerald-100/80 px-1.5 py-0.5 rounded-md">
                  {metrics.donePercent}%
                </span>
              </div>
            </div>

            {/* Đang chờ duyệt */}
            <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3 space-y-1">
              <span className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                Đang chờ duyệt
              </span>
              <div className="flex items-baseline justify-between pt-0.5">
                <span className="text-lg font-black text-amber-950 font-mono">
                  {metrics.inReview}
                </span>
                <span className="text-xs font-bold text-amber-700 font-mono bg-amber-100/80 px-1.5 py-0.5 rounded-md">
                  {metrics.inReviewPercent}%
                </span>
              </div>
            </div>

            {/* Đang thực hiện */}
            <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-3 space-y-1">
              <span className="text-[11px] font-bold text-blue-800 flex items-center gap-1">
                <Target className="w-3.5 h-3.5 text-blue-600" />
                Đang thực hiện
              </span>
              <div className="flex items-baseline justify-between pt-0.5">
                <span className="text-lg font-black text-blue-950 font-mono">
                  {metrics.inProgress}
                </span>
                <span className="text-xs font-bold text-blue-700 font-mono bg-blue-100/80 px-1.5 py-0.5 rounded-md">
                  {metrics.inProgressPercent}%
                </span>
              </div>
            </div>

            {/* Cần làm */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                Cần làm
              </span>
              <div className="flex items-baseline justify-between pt-0.5">
                <span className="text-lg font-black text-slate-900 font-mono">
                  {metrics.todo}
                </span>
                <span className="text-xs font-bold text-slate-600 font-mono bg-slate-200/70 px-1.5 py-0.5 rounded-md">
                  {metrics.todoPercent}%
                </span>
              </div>
            </div>
          </div>

          {/* MULTI-SEGMENT PROGRESS BAR */}
          <div className="space-y-1 pt-1">
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
              <div
                style={{ width: `${metrics.donePercent}%` }}
                className="bg-emerald-500 transition-all duration-500"
                title={`Đã hoàn thành: ${metrics.donePercent}%`}
              />
              <div
                style={{ width: `${metrics.inReviewPercent}%` }}
                className="bg-amber-400 transition-all duration-500"
                title={`Đang chờ duyệt: ${metrics.inReviewPercent}%`}
              />
              <div
                style={{ width: `${metrics.inProgressPercent}%` }}
                className="bg-blue-500 transition-all duration-500"
                title={`Đang thực hiện: ${metrics.inProgressPercent}%`}
              />
              <div
                style={{ width: `${metrics.todoPercent}%` }}
                className="bg-slate-300 transition-all duration-500"
                title={`Cần làm: ${metrics.todoPercent}%`}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-0.5">
              <span>
                Tiến độ tổng thể: <strong className="text-slate-800">{metrics.donePercent}% hoàn tất</strong>
              </span>
              <span>
                Khối lượng còn lại: <strong className="text-slate-800">{Math.max(0, 100 - metrics.donePercent)}%</strong>
              </span>
            </div>
          </div>

          {summaryNote && (
            <div className="p-3 rounded-xl bg-slate-50 border-l-4 border-indigo-600 text-xs text-slate-700 leading-relaxed font-sans">
              <strong className="text-slate-900 font-bold">Đánh giá chung: </strong>
              {summaryNote}
            </div>
          )}
        </div>

        {/* 3. RISKS & BOTTLENECK ANALYSIS */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between pb-1 border-b border-slate-100">
            <span className="font-bold text-xs text-slate-900 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              2. Phân Tích Rủi Ro &amp; Điểm Nghẽn Tiến Độ
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Risk Box */}
            <div className="bg-red-50/50 border border-red-200/80 rounded-xl p-3.5 space-y-2.5">
              <span className="text-[11px] font-bold text-red-900 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                Rủi ro mức độ cao
              </span>
              {criticalRisks.length > 0 ? (
                <ul className="space-y-2 text-xs text-red-950/90 leading-relaxed">
                  {criticalRisks.slice(0, 3).map((item, idx) => (
                    <li
                      key={idx}
                      className="bg-white/80 border border-red-100 rounded-lg p-2.5 space-y-1"
                    >
                      {(item.taskCode || item.title) && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {item.taskCode && (
                            <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-800 font-mono text-[10px] font-bold">
                              {item.taskCode}
                            </span>
                          )}
                          {item.title && (
                            <span className="font-bold text-slate-900 text-xs">
                              {item.title}
                            </span>
                          )}
                        </div>
                      )}
                      {item.detail && (
                        <p className="text-[11px] text-slate-700 leading-relaxed">
                          {item.detail}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-emerald-700 font-medium bg-white/80 border border-emerald-100 rounded-lg p-2.5">
                  Không ghi nhận rủi ro nghiêm trọng trong Sprint hiện tại.
                </p>
              )}
            </div>

            {/* Bottlenecks Box */}
            <div className="bg-amber-50/50 border border-amber-200/80 rounded-xl p-3.5 space-y-2.5">
              <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-600" />
                Điểm nghẽn hiện tại
              </span>
              {bottlenecks.length > 0 ? (
                <ul className="space-y-2 text-xs text-amber-950/90 leading-relaxed">
                  {bottlenecks.slice(0, 3).map((item, idx) => (
                    <li
                      key={idx}
                      className="bg-white/80 border border-amber-100 rounded-lg p-2.5 space-y-0.5"
                    >
                      {item.area && (
                        <p className="font-bold text-amber-950 text-xs">
                          {item.area}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-700 leading-relaxed">
                        {item.detail}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-emerald-700 font-medium bg-white/80 border border-emerald-100 rounded-lg p-2.5">
                  Các cột Đang thực hiện và Chờ duyệt đang lưu thông ổn định.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 4. ACTION PLAN */}
        {actionPlan.length > 0 && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
              <span className="font-bold text-xs text-slate-900 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-600" />
                3. Kế Hoạch Hành Động Đề Xuất Cho Quản Lý
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {actionPlan.slice(0, 4).map((action, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white transition-colors space-y-1"
                >
                  <div className="flex items-start gap-2 font-bold text-xs text-slate-900">
                    <span className="w-5 h-5 rounded-md bg-indigo-100 text-indigo-700 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 border border-indigo-200 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-snug">{action.title}</span>
                  </div>
                  {action.detail && (
                    <p className="text-[11px] text-slate-600 leading-relaxed pl-7">
                      {action.detail}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. STRUCTURED PRIORITY TABLE */}
        {priorityTable.length > 0 && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
              <span className="font-bold text-xs text-slate-900 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-slate-600" />
                4. Bảng Thứ Tự Ưu Tiên Xử Lý Tiếp Theo
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {priorityTable.length} hạng mục trọng tâm
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-x-auto shadow-2xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold font-mono text-[11px]">
                    <th className="p-2.5 whitespace-nowrap">Mã việc</th>
                    <th className="p-2.5">Tên công việc</th>
                    <th className="p-2.5 whitespace-nowrap">Trạng thái</th>
                    <th className="p-2.5 whitespace-nowrap">Ưu tiên</th>
                    <th className="p-2.5">Hành động đề xuất</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {priorityTable.map((row, rIdx) => {
                    const isUrgent = row.priority === "Khẩn cấp";
                    const isHigh = row.priority === "Cao";
                    const isReview = row.status === "Chờ duyệt";
                    const isInProgress = row.status === "Đang thực hiện";
                    const isDone = row.status === "Đã hoàn thành";

                    return (
                      <tr key={rIdx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-2.5 font-mono font-bold text-indigo-700 whitespace-nowrap">
                          {row.taskCode || `#${rIdx + 1}`}
                        </td>
                        <td className="p-2.5 font-medium text-slate-900">
                          {row.title}
                        </td>
                        <td className="p-2.5 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              isDone
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : isReview
                                  ? "bg-amber-50 text-amber-800 border-amber-200"
                                  : isInProgress
                                    ? "bg-blue-50 text-blue-700 border-blue-200"
                                    : "bg-slate-100 text-slate-700 border-slate-200"
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="p-2.5 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              isUrgent
                                ? "bg-red-50 text-red-700 border-red-200"
                                : isHigh
                                  ? "bg-orange-50 text-orange-700 border-orange-200"
                                  : "bg-slate-100 text-slate-700 border-slate-200"
                            }`}
                          >
                            {row.priority}
                          </span>
                        </td>
                        <td className="p-2.5 font-medium text-slate-700">
                          {row.action}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
