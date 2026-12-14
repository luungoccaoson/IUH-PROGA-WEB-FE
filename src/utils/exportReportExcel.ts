import { Space, Task, Sprint, User } from "@/types";
import {
  TechnicalImpedimentItem,
} from "@/services/ai.service";
import { formatTaskCode } from "@/utils/taskNumber";

interface ExportExcelParams {
  space: Space;
  sprintLabel: string;
  tasks: Task[];
  sprints: Sprint[];
  members: User[];
  taskNumberMap: Map<number, number>;
  summaryText: string;
  recommendations: string[];
  impediments: TechnicalImpedimentItem[];
  isAiSynthesized: boolean;
  generatedAtLabel: string;
}

function escapeXml(value: unknown): string {
  const str = value == null ? "" : String(value);
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function cell(
  value: unknown,
  styleId: string = "Default",
  type: "String" | "Number" = "String",
  mergeAcross?: number
): string {
  const mergeAttr = mergeAcross && mergeAcross > 0 ? ` ss:MergeAcross="${mergeAcross}"` : "";
  return `<Cell ss:StyleID="${styleId}"${mergeAttr}><Data ss:Type="${type}">${escapeXml(value)}</Data></Cell>`;
}

function row(cells: string[], height?: number): string {
  const h = height ? ` ss:Height="${height}"` : "";
  return `<Row${h}>${cells.join("")}</Row>`;
}

function formatDateVn(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.substring(0, 10);
  return d.toLocaleDateString("vi-VN");
}

function formatStatusVn(status: Task["status"]): string {
  switch (status) {
    case "DONE":
      return "Đã hoàn thành";
    case "IN_REVIEW":
      return "Chờ duyệt";
    case "IN_PROGRESS":
      return "Đang làm";
    default:
      return "Cần làm";
  }
}

function formatPriorityVn(priority: Task["priority"]): string {
  switch (priority) {
    case "URGENT":
      return "Khẩn cấp";
    case "HIGH":
      return "Cao";
    case "LOW":
      return "Thấp";
    default:
      return "Trung bình";
  }
}

function evaluateTaskProgress(task: Task, now: Date): { label: string; style: string } {
  if (task.status === "DONE") {
    return { label: "Đạt (Đã nghiệm thu)", style: "StatusOk" };
  }
  if (task.status === "IN_REVIEW") {
    return { label: "Chờ PM nghiệm thu", style: "StatusInfo" };
  }
  if (task.dueDate) {
    const due = new Date(task.dueDate);
    due.setHours(23, 59, 59, 999);
    if (now > due) {
      const daysLate = Math.max(
        1,
        Math.ceil((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))
      );
      return { label: `Chưa đạt (Trễ ${daysLate} ngày)`, style: "StatusDanger" };
    }
  }
  if (task.status === "IN_PROGRESS") {
    return { label: "Đúng tiến độ", style: "StatusWarn" };
  }
  return { label: "Chưa bắt đầu", style: "CellCenter" };
}

function evaluateMemberPerformance(
  total: number,
  done: number,
  overdue: number,
  inReview: number
): { label: string; style: string } {
  if (total === 0) return { label: "Chưa nhận việc", style: "CellCenter" };
  const rate = Math.round(((done + inReview * 0.5) / total) * 100);
  if (overdue >= 2) return { label: "Cảnh báo (Nhiều việc trễ hạn)", style: "StatusDanger" };
  if (overdue === 1) return { label: "Cần hỗ trợ (Có việc trễ hạn)", style: "StatusWarn" };
  if (done === total) return { label: "Xuất sắc (Hoàn thành 100%)", style: "StatusOk" };
  if (rate >= 70) return { label: "Đạt tốt", style: "StatusOk" };
  return { label: "Đang bám sát tiến độ", style: "StatusInfo" };
}

export function exportSpaceReportToExcel({
  space,
  sprintLabel,
  tasks,
  sprints,
  members,
  taskNumberMap,
  summaryText,
  recommendations,
  impediments,
  isAiSynthesized,
  generatedAtLabel,
}: ExportExcelParams): void {
  const now = new Date();
  const sprintMap = new Map<number, string>();
  sprints.forEach((s) => sprintMap.set(s.id, s.name));

  const memberMap = new Map<number, User>();
  members.forEach((m) => memberMap.set(m.id, m));

  const getMemberName = (t: Task): string => {
    const ownerId = t.ownerId ?? t.assignee?.id;
    if (ownerId && memberMap.has(ownerId)) {
      const m = memberMap.get(ownerId)!;
      return m.fullName || m.displayName || m.username || m.email;
    }
    return t.assignee?.fullName || t.ownerName || t.assignee?.email || "Chưa phân công";
  };

  // KPI metrics
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "DONE").length;
  const inReview = tasks.filter((t) => t.status === "IN_REVIEW").length;
  const inProgress = tasks.filter((t) => t.status === "IN_PROGRESS").length;
  const todo = tasks.filter((t) => t.status === "TODO").length;
  const overdue = tasks.filter((t) => {
    if (t.status === "DONE" || t.status === "IN_REVIEW" || !t.dueDate) return false;
    const due = new Date(t.dueDate);
    due.setHours(23, 59, 59, 999);
    return now > due;
  }).length;
  const rate = total > 0 ? Math.round((done / total) * 100) : 0;

  const overallHealth =
    overdue >= 2
      ? "Cảnh báo rủi ro (Có nhiều công việc trễ hạn)"
      : overdue === 1
      ? "Cần lưu ý (Có 1 công việc trễ hạn)"
      : rate >= 70
      ? "Đạt tiến độ tốt"
      : "Đang triển khai ổn định";

  // ==================== SHEET 1: TỔNG QUAN TIẾN ĐỘ ====================
  const sheet1Rows: string[] = [
    row([cell(`BÁO CÁO TIẾN ĐỘ DỰ ÁN — ${space.name.toUpperCase()}`, "Title", "String", 4)], 28),
    row([cell(`Phạm vi: ${sprintLabel}  |  Thời gian xuất: ${generatedAtLabel}  |  Nguồn: ${isAiSynthesized ? "AI Information Synthesizer" : "Số liệu trực tiếp"}`, "Subtitle", "String", 4)], 20),
    row([]),
    row([
      cell("CHỈ SỐ TIẾN ĐỘ", "Header"),
      cell("SỐ LƯỢNG", "Header"),
      cell("TỶ LỆ (%)", "Header"),
      cell("GHI CHÚ ĐÁNH GIÁ", "Header", "String", 1),
    ], 22),
    row([cell("Tổng số công việc", "CellBold"), cell(total, "NumBold", "Number"), cell("100%", "CellCenter"), cell(overallHealth, "CellWrap", "String", 1)]),
    row([cell("Đã hoàn thành (Đã nghiệm thu)", "Default"), cell(done, "StatusOk", "Number"), cell(`${rate}%`, "StatusOk"), cell("Công việc đã được Quản lý duyệt hoàn tất", "Default", "String", 1)]),
    row([cell("Chờ duyệt hoàn thành", "Default"), cell(inReview, "StatusInfo", "Number"), cell(`${total > 0 ? Math.round((inReview / total) * 100) : 0}%`, "CellCenter"), cell("Đang chờ Quản lý / Trợ lý nghiệm thu", "Default", "String", 1)]),
    row([cell("Đang thực hiện", "Default"), cell(inProgress, "StatusWarn", "Number"), cell(`${total > 0 ? Math.round((inProgress / total) * 100) : 0}%`, "CellCenter"), cell("Đang trong tiến trình phát triển", "Default", "String", 1)]),
    row([cell("Cần làm tồn đọng", "Default"), cell(todo, "CellCenter", "Number"), cell(`${total > 0 ? Math.round((todo / total) * 100) : 0}%`, "CellCenter"), cell("Chưa bắt đầu thực hiện", "Default", "String", 1)]),
    row([cell("Công việc trễ hạn", "Default"), cell(overdue, overdue > 0 ? "StatusDanger" : "StatusOk", "Number"), cell(`${total > 0 ? Math.round((overdue / total) * 100) : 0}%`, "CellCenter"), cell(overdue > 0 ? "Cần ưu tiên xử lý / gia hạn ngay" : "Không có công việc trễ hạn", "Default", "String", 1)]),
    row([]),
    row([cell("TÓM TẮT ĐIỀU HÀNH", "Header", "String", 4)], 22),
    row([cell(summaryText, "CellWrap", "String", 4)], 48),
  ];

  if (recommendations.length > 0) {
    sheet1Rows.push(row([]));
    sheet1Rows.push(row([cell("KHUYẾN NGHỊ HÀNH ĐỘNG TRỌNG TÂM CHO QUẢN LÝ DỰ ÁN", "Header", "String", 4)], 22));
    recommendations.forEach((rec, i) => {
      sheet1Rows.push(row([cell(`${i + 1}. ${rec}`, "CellWrap", "String", 4)], 24));
    });
  }

  // ==================== SHEET 2: CHI TIẾT THEO TỪNG THÀNH VIÊN ====================
  const sheet2Rows: string[] = [
    row([cell(`BẢNG ĐÁNH GIÁ & DANH SÁCH CÔNG VIỆC THEO TỪNG THÀNH VIÊN — ${space.name.toUpperCase()}`, "Title", "String", 9)], 28),
    row([cell(`Phạm vi: ${sprintLabel}  |  Xuất lúc: ${generatedAtLabel}`, "Subtitle", "String", 9)], 20),
    row([]),
    row([cell("A. TỔNG HỢP TIẾN ĐỘ & MỨC HOÀN THÀNH TỪNG THÀNH VIÊN", "SectionHeader", "String", 9)], 22),
    row([
      cell("STT", "Header"),
      cell("Thành viên", "Header"),
      cell("Vai trò", "Header"),
      cell("Tổng việc", "Header"),
      cell("Đã xong", "Header"),
      cell("Chờ duyệt", "Header"),
      cell("Đang làm", "Header"),
      cell("Trễ hạn", "Header"),
      cell("Tỷ lệ xong", "Header"),
      cell("Đánh giá mức hoàn thành", "Header"),
    ], 22),
  ];

  members.forEach((m, idx) => {
    const mTasks = tasks.filter((t) => (t.ownerId ?? t.assignee?.id) === m.id);
    const mDone = mTasks.filter((t) => t.status === "DONE").length;
    const mReview = mTasks.filter((t) => t.status === "IN_REVIEW").length;
    const mProg = mTasks.filter((t) => t.status === "IN_PROGRESS").length;
    const mOver = mTasks.filter((t) => {
      if (t.status === "DONE" || t.status === "IN_REVIEW" || !t.dueDate) return false;
      const due = new Date(t.dueDate);
      due.setHours(23, 59, 59, 999);
      return now > due;
    }).length;
    const mRate = mTasks.length > 0 ? Math.round((mDone / mTasks.length) * 100) : 0;
    const perf = evaluateMemberPerformance(mTasks.length, mDone, mOver, mReview);
    const displayName = m.fullName || m.displayName || m.username || m.email;
    const roleLabel = m.jobTitle || (m.isAdmin ? "Quản lý Space" : "Thành viên");

    sheet2Rows.push(
      row([
        cell(idx + 1, "CellCenter", "Number"),
        cell(displayName, "CellBold"),
        cell(roleLabel, "Default"),
        cell(mTasks.length, "CellCenter", "Number"),
        cell(mDone, "StatusOk", "Number"),
        cell(mReview, "CellCenter", "Number"),
        cell(mProg, "CellCenter", "Number"),
        cell(mOver, mOver > 0 ? "StatusDanger" : "CellCenter", "Number"),
        cell(`${mRate}%`, "CellCenter"),
        cell(perf.label, perf.style),
      ])
    );
  });

  // Unassigned summary row if any
  const unassignedTasks = tasks.filter((t) => !(t.ownerId ?? t.assignee?.id));
  if (unassignedTasks.length > 0) {
    sheet2Rows.push(
      row([
        cell("—", "CellCenter"),
        cell("Chưa phân công", "StatusWarn"),
        cell("—", "CellCenter"),
        cell(unassignedTasks.length, "CellCenter", "Number"),
        cell(unassignedTasks.filter((t) => t.status === "DONE").length, "CellCenter", "Number"),
        cell(unassignedTasks.filter((t) => t.status === "IN_REVIEW").length, "CellCenter", "Number"),
        cell(unassignedTasks.filter((t) => t.status === "IN_PROGRESS").length, "CellCenter", "Number"),
        cell(0, "CellCenter", "Number"),
        cell("—", "CellCenter"),
        cell("Cần phân công người phụ trách", "StatusWarn"),
      ])
    );
  }

  sheet2Rows.push(row([]));
  sheet2Rows.push(row([cell("B. DANH SÁCH CÔNG VIỆC CHI TIẾT CỦA TỪNG THÀNH VIÊN & THỜI GIAN THỰC HIỆN", "SectionHeader", "String", 9)], 22));
  sheet2Rows.push(
    row([
      cell("Thành viên", "Header"),
      cell("Mã Task", "Header"),
      cell("Tên công việc", "Header"),
      cell("Sprint", "Header"),
      cell("Ưu tiên", "Header"),
      cell("Ngày bắt đầu", "Header"),
      cell("Hạn chót", "Header"),
      cell("Ước lượng (ngày)", "Header"),
      cell("Trạng thái", "Header"),
      cell("Đánh giá tiến độ", "Header"),
    ], 22)
  );

  // Sort tasks grouped by Member Name then Sprint/ID
  const sortedTasks = [...tasks].sort((a, b) => {
    const nameCmp = getMemberName(a).localeCompare(getMemberName(b), "vi");
    if (nameCmp !== 0) return nameCmp;
    return (a.sprintId || 9999) - (b.sprintId || 9999) || a.id - b.id;
  });

  sortedTasks.forEach((t) => {
    const code = formatTaskCode(t.id, taskNumberMap);
    const spName = t.sprintId ? sprintMap.get(t.sprintId) || t.sprintName || `Sprint #${t.sprintId}` : "Backlog";
    const evalRes = evaluateTaskProgress(t, now);
    sheet2Rows.push(
      row([
        cell(getMemberName(t), "CellBold"),
        cell(code, "CellCenter"),
        cell(t.title, "CellWrap"),
        cell(spName, "Default"),
        cell(formatPriorityVn(t.priority), "CellCenter"),
        cell(formatDateVn(t.startDate || t.createdAt), "CellCenter"),
        cell(formatDateVn(t.dueDate), "CellCenter"),
        cell(t.estimatedDays ?? 1, "CellCenter", "Number"),
        cell(formatStatusVn(t.status), "CellCenter"),
        cell(evalRes.label, evalRes.style),
      ], 22)
    );
  });

  // ==================== SHEET 3: VƯỚNG MẮC KỸ THUẬT ====================
  const sheet3Rows: string[] = [
    row([cell(`DANH SÁCH VƯỚNG MẮC KỸ THUẬT & ĐIỂM NGHẼN — ${space.name.toUpperCase()}`, "Title", "String", 5)], 28),
    row([]),
    row([
      cell("STT", "Header"),
      cell("Mức độ", "Header"),
      cell("Mã & Tên công việc", "Header"),
      cell("Nguồn trích xuất", "Header"),
      cell("Mô tả vướng mắc", "Header"),
      cell("Gợi ý xử lý", "Header"),
    ], 22),
  ];

  if (impediments.length === 0) {
    sheet3Rows.push(
      row([cell("Không phát hiện vướng mắc kỹ thuật nghiêm trọng trong kỳ báo cáo này.", "StatusOk", "String", 5)], 24)
    );
  } else {
    impediments.forEach((imp, idx) => {
      const code = imp.taskCode || formatTaskCode(imp.taskId, taskNumberMap);
      const sevUpper = (imp.severity || "").toUpperCase();
      const sevStyle =
        sevUpper.includes("KHẨN") || sevUpper === "CRITICAL" || sevUpper.includes("CAO") || sevUpper === "HIGH"
          ? "StatusDanger"
          : "StatusWarn";
      sheet3Rows.push(
        row([
          cell(idx + 1, "CellCenter", "Number"),
          cell(imp.severity || "Trung bình", sevStyle),
          cell(`${code}: ${imp.taskTitle || ""}`, "CellWrap"),
          cell(imp.source || imp.sourceContext || "Thảo luận / Nhật ký", "Default"),
          cell(imp.issueDescription || imp.issueSummary || "", "CellWrap"),
          cell(imp.suggestedFix || imp.suggestedAction || "", "CellWrap"),
        ], 34)
      );
    });
  }

  const workbookXml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#1F2937"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
      </Borders>
    </Style>
    <Style ss:ID="Title">
      <Alignment ss:Vertical="Center" ss:Horizontal="Left"/>
      <Font ss:FontName="Calibri" ss:Size="14" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="Subtitle">
      <Alignment ss:Vertical="Center" ss:Horizontal="Left"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Italic="1" ss:Color="#475569"/>
      <Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="SectionHeader">
      <Alignment ss:Vertical="Center" ss:Horizontal="Left"/>
      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#1E3A8A"/>
      <Interior ss:Color="#DBEAFE" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="Header">
      <Alignment ss:Vertical="Center" ss:Horizontal="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#334155" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#1E293B"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#475569"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#475569"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#1E293B"/>
      </Borders>
    </Style>
    <Style ss:ID="CellBold">
      <Alignment ss:Vertical="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#111827"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
      </Borders>
    </Style>
    <Style ss:ID="NumBold">
      <Alignment ss:Vertical="Center" ss:Horizontal="Center"/>
      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#111827"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
      </Borders>
    </Style>
    <Style ss:ID="CellCenter">
      <Alignment ss:Vertical="Center" ss:Horizontal="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#374151"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
      </Borders>
    </Style>
    <Style ss:ID="CellWrap">
      <Alignment ss:Vertical="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#1F2937"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
      </Borders>
    </Style>
    <Style ss:ID="StatusOk">
      <Alignment ss:Vertical="Center" ss:Horizontal="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#065F46"/>
      <Interior ss:Color="#D1FAE5" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#A7F3D0"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#A7F3D0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#A7F3D0"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#A7F3D0"/>
      </Borders>
    </Style>
    <Style ss:ID="StatusInfo">
      <Alignment ss:Vertical="Center" ss:Horizontal="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#075985"/>
      <Interior ss:Color="#E0F2FE" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BAE6FD"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BAE6FD"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BAE6FD"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BAE6FD"/>
      </Borders>
    </Style>
    <Style ss:ID="StatusWarn">
      <Alignment ss:Vertical="Center" ss:Horizontal="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#92400E"/>
      <Interior ss:Color="#FEF3C7" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FDE68A"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FDE68A"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FDE68A"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FDE68A"/>
      </Borders>
    </Style>
    <Style ss:ID="StatusDanger">
      <Alignment ss:Vertical="Center" ss:Horizontal="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#991B1B"/>
      <Interior ss:Color="#FEE2E2" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FECACA"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FECACA"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FECACA"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FECACA"/>
      </Borders>
    </Style>
  </Styles>
  <Worksheet ss:Name="1_Tong_Quan">
    <Table>
      <Column ss:Width="200"/>
      <Column ss:Width="90"/>
      <Column ss:Width="90"/>
      <Column ss:Width="220"/>
      <Column ss:Width="180"/>
      ${sheet1Rows.join("\n      ")}
    </Table>
  </Worksheet>
  <Worksheet ss:Name="2_Chi_Tiet_Thanh_Vien">
    <Table>
      <Column ss:Width="160"/>
      <Column ss:Width="75"/>
      <Column ss:Width="280"/>
      <Column ss:Width="180"/>
      <Column ss:Width="95"/>
      <Column ss:Width="95"/>
      <Column ss:Width="95"/>
      <Column ss:Width="95"/>
      <Column ss:Width="110"/>
      <Column ss:Width="185"/>
      ${sheet2Rows.join("\n      ")}
    </Table>
  </Worksheet>
  <Worksheet ss:Name="3_Vuong_Mac_Ky_Thuat">
    <Table>
      <Column ss:Width="45"/>
      <Column ss:Width="95"/>
      <Column ss:Width="220"/>
      <Column ss:Width="150"/>
      <Column ss:Width="260"/>
      <Column ss:Width="260"/>
      ${sheet3Rows.join("\n      ")}
    </Table>
  </Worksheet>
</Workbook>`;

  const blob = new Blob(["\uFEFF" + workbookXml], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName = space.name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .substring(0, 40);
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `BaoCao_${safeName || "Space"}_${dateStamp}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
