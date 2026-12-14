import React, { useState, useEffect } from "react";
import { Bot } from "lucide-react";
import { aiService, TaskDecompositionResponse, DecomposedTaskItem, AiThreadResponse, AiChatMessageResponse } from "@/services/ai.service";
import { taskService } from "@/services/task.service";
import { sprintService } from "@/services/sprint.service";
import { workspaceService } from "@/services/workspace.service";
import { Space, Sprint, User } from "@/types";
import { userService } from "@/services/user.service";
import { useAuthStore } from "@/stores/useAuthStore";
import { AiHeaderBanner, TargetMode } from "./AiHeaderBanner";
import { AiDecomposedResults } from "./AiDecomposedResults";
import { AiChatSidebarSessions, ChatSessionItem } from "./AiChatSidebarSessions";
import { AiChatWindow } from "./AiChatWindow";

interface AiDecompositionContainerProps {
  workspaceId: number;
  spaces: Space[];
}

export function AiDecompositionContainer({
  workspaceId,
  spaces,
}: AiDecompositionContainerProps) {
  const [targetMode, setTargetMode] = useState<TargetMode>("NEW_SPACE");
  const [selectedSpaceId, setSelectedSpaceId] = useState<number | null>(
    spaces.length > 0 ? spaces[0].id : null
  );
  const [newSpaceName, setNewSpaceName] = useState("");
  const [createdSpaceId, setCreatedSpaceId] = useState<number | null>(null);

  const [requirementText, setRequirementText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TaskDecompositionResponse | null>(null);

  // ChatGPT-style Chat Sessions & Messages State
  const [sessions, setSessions] = useState<ChatSessionItem[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AiChatMessageResponse[]>([]);
  const [isImported, setIsImported] = useState(false);
  const [membersList, setMembersList] = useState<string[]>([]);
  const [workspaceMembers, setWorkspaceMembers] = useState<any[]>([]);
  const [workspaceUsers, setWorkspaceUsers] = useState<User[]>([]);
  const [spaceUsers, setSpaceUsers] = useState<User[]>([]);

  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 42); // 3 sprint * 14 days = 42 days
    return d.toISOString().split("T")[0];
  });
  const [sprintCount, setSprintCount] = useState<number>(3);
  const [daysPerSprint, setDaysPerSprint] = useState<number>(14);
  const [sprintCustomDays, setSprintCustomDays] = useState<Record<string, number>>({});
  const [selectedMemberRoles, setSelectedMemberRoles] = useState<any[]>([]);

  const addDays = (baseDate: string, days: number): string => {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + days);
    return d.toISOString().split("T")[0];
  };

  const normalizePriority = (priority?: string): "LOW" | "MEDIUM" | "HIGH" | "URGENT" => {
    if (!priority) return "MEDIUM";
    const p = priority.toUpperCase().trim();
    if (p === "URGENT" || p.includes("KHẨN")) return "URGENT";
    if (p === "HIGH" || p.includes("CAO")) return "HIGH";
    if (p === "LOW" || p.includes("THẤP")) return "LOW";
    return "MEDIUM";
  };

  const cleanTaskTitle = (title?: string): string => {
    if (!title || !title.trim()) return "Công việc mới";
    return title.replace(/^Task-\d+\s*:\s*/i, "").trim() || "Công việc mới";
  };

  const toIsoDateTime = (dateStr?: string, timeStr: string = "08:00:00"): string => {
    if (!dateStr) return `${new Date().toISOString().split("T")[0]}T${timeStr}`;
    const datePart = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
    return `${datePart}T${timeStr}`;
  };

  // Import State
  const [importing, setImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);
  const [restoredSessionBanner, setRestoredSessionBanner] = useState(false);

  const STORAGE_KEY = `proga_ai_session_${workspaceId}`;

  // Restore session & results from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.messages && parsed.messages.length > 0) {
          setMessages(parsed.messages);
        }
        if (parsed.result) {
          setResult(parsed.result);
        }
        if (parsed.activeThreadId) {
          setActiveThreadId(parsed.activeThreadId);
        }
        if (parsed.newSpaceName) {
          setNewSpaceName(parsed.newSpaceName);
        }
        setRestoredSessionBanner(true);
      }
    } catch (e) {
      console.warn("Could not restore AI session from localStorage:", e);
    }
  }, [workspaceId]);

  // Persist session to localStorage on change
  useEffect(() => {
    try {
      if (messages.length > 0 || result) {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            messages,
            result,
            activeThreadId,
            newSpaceName,
          })
        );
      }
    } catch (e) {
      console.warn("Could not save AI session to localStorage:", e);
    }
  }, [messages, result, activeThreadId, newSpaceName, workspaceId]);

  // Load workspace members and their full User details (jobTitle, email, etc.) from Backend
  useEffect(() => {
    async function fetchWorkspaceUsers() {
      try {
        const wsMembers = await workspaceService.getWorkspaceMembers(workspaceId);
        setWorkspaceMembers(wsMembers);

        const userIds: number[] = Array.from(
          new Set(
            wsMembers
              .map((m: any) => m.userId || m.id?.userId || (typeof m.user === "object" ? m.user?.id : null))
              .filter((id): id is number => typeof id === "number" && id > 0)
          )
        );

        if (userIds.length > 0) {
          const userDetails = await Promise.all(
            userIds.map((id) => userService.getUserById(id).catch(() => null))
          );
          const validUsers = userDetails.filter((u): u is User => u !== null);
          setWorkspaceUsers(validUsers);
          const names = validUsers.map((u) => u.fullName || u.email?.split("@")[0] || u.username);
          setMembersList(names);
        } else {
          setWorkspaceUsers([]);
          setMembersList([]);
        }
      } catch (err) {
        console.warn("Could not load workspace users:", err);
      }
    }
    fetchWorkspaceUsers();
  }, [workspaceId]);

  // Load space users when selectedSpaceId or targetMode changes
  useEffect(() => {
    async function fetchSpaceUsers() {
      if (targetMode === "EXISTING_SPACE" && selectedSpaceId) {
        try {
          const sMembers = await workspaceService.getSpaceMembers(selectedSpaceId);
          const spaceUserIds: number[] = Array.from(
            new Set(
              sMembers
                .map((m: any) => m.userId || m.id?.userId || (typeof m.user === "object" ? m.user?.id : null))
                .filter((id): id is number => typeof id === "number" && id > 0)
            )
          );

          if (spaceUserIds.length > 0) {
            const resolvedUsers = await Promise.all(
              spaceUserIds.map(async (id) => {
                const found = workspaceUsers.find((wu) => wu.id === id);
                if (found) return found;
                return await userService.getUserById(id).catch(() => null);
              })
            );
            setSpaceUsers(resolvedUsers.filter((u): u is User => u !== null));
          } else {
            setSpaceUsers([]);
          }
        } catch (err) {
          console.warn("Could not load space members:", err);
          setSpaceUsers([]);
        }
      } else {
        // In NEW_SPACE mode: the creator (current logged in user) is in the space by default!
        const currentUser = useAuthStore.getState().user;
        if (currentUser) {
          const matchUser = workspaceUsers.find((wu) => wu.id === currentUser.id) || currentUser;
          setSpaceUsers([matchUser]);
        } else {
          setSpaceUsers([]);
        }
      }
    }
    fetchSpaceUsers();
  }, [selectedSpaceId, targetMode, workspaceUsers]);

  // Load Chat Thread Sessions from Backend for selected Space
  const loadSpaceThreads = async () => {
    if (!selectedSpaceId) return;
    try {
      const threads = await aiService.getThreadsBySpace(selectedSpaceId);
      const requirementThreads = threads.filter((t) => t.agentType === "REQUIREMENT");

      const sessionItems: ChatSessionItem[] = [];

      for (const th of requirementThreads) {
        const threadMsgs = await aiService.getThreadMessages(th.id);
        const userMsg = threadMsgs.find((m) => m.senderType === "USER");
        const assistantMsgWithPayload = [...threadMsgs].reverse().find(
          (m) => m.senderType === "ASSISTANT" && m.jsonPayload && m.jsonPayload.trim().startsWith("[")
        );

        let taskCount = 0;
        if (assistantMsgWithPayload?.jsonPayload) {
          try {
            const tasks = JSON.parse(assistantMsgWithPayload.jsonPayload);
            taskCount = tasks.length;
          } catch (e) { }
        }

        const rawTitle = userMsg ? userMsg.messageContent.replace("Phân rã yêu cầu bài toán:\n", "") : `Phiên chat #${th.id}`;
        sessionItems.push({
          thread: th,
          title: rawTitle.length > 35 ? rawTitle.substring(0, 35) + "..." : rawTitle,
          taskCount,
          isImported: false,
        });
      }

      setSessions(sessionItems);
    } catch (err) {
      console.warn("Could not load space threads:", err);
    }
  };

  useEffect(() => {
    loadSpaceThreads();
  }, [selectedSpaceId]);

  // Load thread session details by thread ID
  const loadThreadSessionDetails = async (threadId: number) => {
    try {
      setActiveThreadId(threadId);
      setIsImported(false);
      setImportSuccess(false);
      const threadMsgs = await aiService.getThreadMessages(threadId);
      setMessages(threadMsgs);

      const assistantMsg = [...threadMsgs].reverse().find(
        (m) => m.senderType === "ASSISTANT" && m.jsonPayload && m.jsonPayload.trim().startsWith("[")
      );

      if (assistantMsg?.jsonPayload) {
        const parsedTasks = JSON.parse(assistantMsg.jsonPayload) as DecomposedTaskItem[];
        setResult({
          threadId: threadId,
          summary: assistantMsg.messageContent,
          sourceReference: "Kho tri thức RAG (Phục hồi từ phiên chat)",
          tasks: parsedTasks,
        });
      } else {
        setResult(null);
      }
    } catch (err) {
      console.error("Error loading thread details:", err);
    }
  };

  const handleDecompose = async (textToSubmit?: string) => {
    const text = textToSubmit || requirementText;
    if (!text.trim()) return;

    // Detect if user is uploading a new document
    const isDocUpload = text.includes("[NẠP TÀI LIỆU KẾ HOẠCH FILE") || text.includes("chunks)]:");
    let threadIdToSend = activeThreadId;

    if (isDocUpload) {
      // Start fresh AI session for newly uploaded document
      threadIdToSend = null;
      setActiveThreadId(null);
      setResult(null);
    }

    const contextSpaceId = selectedSpaceId || (spaces.length > 0 ? spaces[0].id : 1);

    // Optimistic UI: Append user message bubble immediately into chat feed!
    const userMsgOptimistic: AiChatMessageResponse = {
      id: Date.now(),
      threadId: threadIdToSend || 0,
      senderType: "USER",
      messageContent: text.trim(),
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsgOptimistic]);

    try {
      setLoading(true);
      setError("");
      setImportSuccess(false);

      let finalPromptText = text.trim();

      // Inject user-defined project duration constraint
      const sDate = new Date(startDate);
      const eDate = new Date(endDate);
      const diffDays = Math.max(7, Math.ceil((eDate.getTime() - sDate.getTime()) / (1000 * 60 * 60 * 24)));
      const timelineConstraint = `[CẤU HÌNH THỜI GIAN DỰ ÁN CỐ ĐỊNH: Bắt đầu từ ngày ${startDate} đến ngày ${endDate} (Tổng ${diffDays} ngày).
QUY TẮC PHÂN BỔ SPRINT VÀ QUY TRÌNH PHẦN MỀM BẮT BUỘC:
1. MẶC ĐỊNH 1 SPRINT LÀ 1 TUẦN (7 ngày). Chỉ những Sprint có độ phức tạp cao hoặc rủi ro lớn mới được kéo dài 2 tuần (14 ngày).
2. TỔNG THỜI GIAN CÁC SPRINT PHẢI NẰM GỌN TRONG TỔNG ${diffDays} NGÀY. TUYỆT ĐỐI KHÔNG ĐƯỢC TỰ ĐỘNG TĂNG THÊM THỜI GIAN DỰ ÁN HAY THAY ĐỔI NGÀY KẾ THÚC (${endDate})! Nếu người dùng yêu cầu thêm Sprint, hãy phân bổ và cân đối lại các Sprint trong tổng ${diffDays} ngày này.
3. ĐỌC KỸ TÀI LIỆU NẠP VÀO: Bám sát chính xác thông tin đề tài và số lượng nhân sự thực hiện (ví dụ trong tài liệu có 2 người làm thì phân bổ đúng cho 2 người).
4. QUY TRÌNH PHẦN MỀM CHUẨN: BẮT BUỘC phải có giai đoạn / Sprint dành riêng cho KIỂM THỬ HỆ THỐNG (Testing, QA, UAT, Tích hợp)! Không được bỏ qua giai đoạn kiểm thử!]`;

      if (targetMode === "NEW_SPACE" || !selectedSpaceId) {
        finalPromptText = `${timelineConstraint}\n${finalPromptText}`;
      }

      // IF EXISTING SPACE MODE: Build smart project status report context for AI
      if (targetMode === "EXISTING_SPACE" && selectedSpaceId) {
        try {
          const existingTasks = await workspaceService.getTasksBySpace(selectedSpaceId);
          const existingSprints = await sprintService.getSprintsBySpace(selectedSpaceId);
          const selectedSpaceObj = spaces.find((s) => s.id === selectedSpaceId);

          const taskSummary =
            existingTasks.length > 0
              ? existingTasks.slice(-10).map((t) => `- ${t.title} [Status: ${t.status}]`).join("\n")
              : "Chưa có task nào.";

          const sprintSummary =
            existingSprints.length > 0
              ? existingSprints
                .map((s) => {
                  const sStart = s.startDate ? s.startDate.substring(0, 10) : "Chưa đặt";
                  const sEnd = s.endDate ? s.endDate.substring(0, 10) : "Chưa đặt";
                  return `- ${s.name} [Trạng thái: ${s.status}, Thời gian: ${sStart} đến ${sEnd}]`;
                })
                .join("\n")
              : "Chưa có sprint nào.";

          finalPromptText = `[BÁO CÁO PHÂN TÍCH HIỆN TRẠNG DỰ ÁN DÀNH CHO AI AGENT]
- Dự án đang thực hiện: ${selectedSpaceObj?.name || "Space"}
- Danh sách Sprint hiện tại của Space:
${sprintSummary}
- Các Task đang thực hiện / đã tạo gần đây:
${taskSummary}

[QUY TẮC RÀNG BUỘC KHI THÊM / CHIA NHỎ TASK CHO SPRINT CÓ SẴN]:
1. Nếu người dùng yêu cầu chia nhỏ hoặc thêm task vào một Sprint cụ thể (ví dụ: 'Sprint 7'):
   - Kiểm tra trạng thái của Sprint đó trong danh sách trên:
     + NẾU SPRINT ĐÃ HOÀN THÀNH ('CLOSED' / ĐÃ ĐÓNG): TUYỆT ĐỐI KHÔNG ĐƯỢC THÊM TASK VÀO SPRINT NÀY! Bắt buộc thông báo cho người dùng biết Sprint này đã đóng và đề xuất chuyển task vào Sprint ĐANG DIỄN RA (ACTIVE) hoặc tạo Sprint MỚI (FUTURE).
     + NẾU SPRINT LÀ 'ACTIVE' (ĐANG DIỄN RA) HOẶC 'FUTURE' (SẮP TỚI): BẮT BUỘC chỉ gán trường "sprint" đúng tên của Sprint đó (ví dụ "Sprint 7"), TUYỆT ĐỐI KHÔNG TỰ Ý TẠO SPRINT MỚI hay đổi tên Sprint! Tập trung chia nhỏ và thêm task trực tiếp cho chính Sprint đó.
2. QUY TẮC PHÂN TÁCH GIAI ĐOẠN NGHIỆP VỤ THỰC TẾ (REALISTIC AGILE SCOPE):
   - ĐÂY LÀ SPRINT PHÁT TRIỂN TÍNH NĂNG CHUYÊN BIỆT (Feature Sprint), KHÔNG PHẢI TOÀN BỘ QUY TRÌNH DỰ ÁN (SDLC)!
   - BẮT BUỘC chỉ bóc tách các Task phát triển nghiệp vụ trực tiếp cho chủ đề của Sprint đó (ví dụ: Service API nghiệp vụ, Giao diện Frontend, tích hợp API).
   - TUYỆT ĐỐI KHÔNG gom cả quy trình (từ thiết kế Schema CSDL nền tảng, kiến trúc đến kiểm thử hệ thống tổng thể E2E hay đóng gói CI/CD/Docker) vào trong Sprint tính năng này! Schema CSDL nền tảng đã làm ở Sprint đầu; Kiểm thử hệ thống tổng thể và Triển khai CI/CD đã có Sprint riêng (như Sprint 8).
3. Không được tự ý tạo Sprint mới khi người dùng chưa đồng ý.

[YÊU CẦU BÓC TÁCH VÀ MỞ RỘNG CÁC HẠNG MỤC CÔNG VIỆC TIẾP THEO]
Nhiệm vụ của AI Agent: Phân tích hiện trạng dự án trên và tiếp tục bóc tách danh sách các Task mở rộng tiếp theo cho bài toán sau:
${text.trim()}`;
        } catch (ctxErr) {
          console.warn("Could not load existing space context for AI, proceeding with text only:", ctxErr);
        }
      }

      const data = await aiService.decomposeRequirements(
        contextSpaceId,
        finalPromptText,
        threadIdToSend,
        null,
        targetMode === "EXISTING_SPACE"
      );
      setResult(data.tasks && data.tasks.length > 0 ? data : null);
      setActiveThreadId(data.threadId);

      // Auto-suggest space name if user hasn't typed one
      if (data.suggestedSpaceName && !newSpaceName.trim()) {
        setNewSpaceName(data.suggestedSpaceName);
      }

      // Append Assistant Response bubble with JSON payload
      const assistantMsgObj: AiChatMessageResponse = {
        id: Date.now() + 1,
        threadId: data.threadId,
        senderType: "ASSISTANT",
        messageContent:
          data.summary?.trim() ||
          "Hệ thống AI đã xử lý yêu cầu nhưng chưa nhận được nội dung tóm tắt. Bạn vui lòng thử gửi lại.",
        jsonPayload: JSON.stringify(data.tasks || []),
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsgObj]);
      loadSpaceThreads(); // Refresh sidebar sessions
    } catch (err: any) {
      console.error("Error decomposing requirements:", err);
      const errDetail =
        err?.code === "ECONNABORTED"
          ? "Yêu cầu phân rã AI quá thời gian phản hồi (timeout). Vui lòng thử lại."
          : err?.response?.data?.message ||
            "Không thể kết nối đến AI-Service. Vui lòng kiểm tra trạng thái dịch vụ và thử lại.";
      setError(errDetail);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 2,
          threadId: threadIdToSend || 0,
          senderType: "ASSISTANT",
          messageContent: `⚠️ ${errDetail}`,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Handle auto-importing tasks (Existing Space or Brand New Space)
  const handleImportTasks = async () => {
    if (!result || !result.tasks || result.tasks.length === 0) return;

    try {
      setImporting(true);
      setImportSuccess(false);

      let finalSpaceId = selectedSpaceId;
      let finalSpaceName = spaces.find((s) => s.id === selectedSpaceId)?.name || "Space";

      if (targetMode === "NEW_SPACE") {
        const spaceNameToUse = newSpaceName.trim() || result.suggestedSpaceName || "Dự Án Mới AI";

        const uniqueSprintNames = Array.from(
          new Set(result.tasks.map((t) => t.sprint || "Sprint 1"))
        ).sort();

        let totalDurationDays = 0;
        uniqueSprintNames.forEach((name) => {
          totalDurationDays += sprintCustomDays[name] || 7;
        });
        totalDurationDays = Math.max(1, totalDurationDays);

        const spaceStartIso = `${startDate}T08:00:00`;
        const spaceEndIso = `${addDays(startDate, totalDurationDays - 1)}T18:00:00`;

        // 1. Create a brand new Space in Workspace with explicit start & end dates
        const newSpace = await workspaceService.createSpace({
          workspaceId,
          name: spaceNameToUse,
          startDate: spaceStartIso,
          endDate: spaceEndIso,
        });
        finalSpaceId = newSpace.id;
        finalSpaceName = newSpace.name;
        setCreatedSpaceId(newSpace.id);
        setSelectedSpaceId(newSpace.id);

        // Dispatch real-time event for sidebar update (no page reload!)
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("space-created"));
        }

        // 2. Extract dynamic unique Sprint names and assign sequential dates based on custom days
        const dynamicSprintMap: Record<string, Sprint> = {};
        const sprintDatesMap: Record<string, { start: string; end: string; duration: number }> = {};

        let offsetDays = 0;
        for (let i = 0; i < uniqueSprintNames.length; i++) {
          const rawName = uniqueSprintNames[i];
          const cleanSprintTitle = rawName
            .replace(/\s*\([^)]*(?:ngày|tuần|days?|weeks?|\d+w)\s*\)/gi, "")
            .replace(/\s*\[\s*Thời lượng:[^\]]*\]/gi, "")
            .replace(/\s{2,}/g, " ")
            .trim();
          const durationDays = sprintCustomDays[rawName] || 7;
          const sprintStart = addDays(startDate, offsetDays);
          const sprintEnd = addDays(sprintStart, durationDays - 1);
          offsetDays += durationDays;

          const createdSprint = await sprintService.createSprint({
            spaceId: newSpace.id,
            name: cleanSprintTitle.includes(":") ? cleanSprintTitle : `${cleanSprintTitle}: Phân Rã AI`,
            goal: `Mục tiêu phát triển cho ${cleanSprintTitle}`,
            status: i === 0 ? "ACTIVE" : "FUTURE",
            startDate: `${sprintStart}T08:00:00`,
            endDate: `${sprintEnd}T18:00:00`,
          });
          dynamicSprintMap[rawName] = createdSprint;
          sprintDatesMap[rawName] = { start: sprintStart, end: sprintEnd, duration: durationDays };
        }

        // 3. Populate tasks into their matching AI Created Sprints with calculated due dates
        for (const item of result.tasks) {
          const rawSprint = item.sprint || uniqueSprintNames[0];
          const targetSprint = dynamicSprintMap[rawSprint] || dynamicSprintMap[uniqueSprintNames[0]];
          const sprintInfo = sprintDatesMap[rawSprint] || { start: startDate, duration: 7 };

          const taskEstDays = item.estimatedDays || 2;
          const taskDueDate = addDays(sprintInfo.start, Math.min(taskEstDays, Math.max(1, sprintInfo.duration - 1)));
          const taskStartIso = toIsoDateTime(sprintInfo.start, "08:00:00");
          const taskDueIso = toIsoDateTime(taskDueDate, "18:00:00");

          const richDescription = `[AI Decomposed - Role: ${item.assignedRole || "Developer"}] (Ước tính: ${item.estimatedDays || 2} ngày làm việc${item.bufferDays ? ` + ${item.bufferDays} ngày dự phòng` : ""})
${item.suggestedMemberName ? `👤 Phân công cho: ${item.suggestedMemberName}\n` : ""}${item.description || ""}${item.riskWarning ? `\n⚠️ Cảnh báo rủi ro: ${item.riskWarning}` : ""}`;

          await taskService.createTask({
            spaceId: newSpace.id,
            sprintId: targetSprint ? targetSprint.id : undefined,
            title: cleanTaskTitle(item.title),
            description: richDescription,
            priority: normalizePriority(item.priority),
            status: "TODO",
            startDate: taskStartIso,
            dueDate: taskDueIso,
          });
        }
      } else {
        // EXISTING SPACE MODE: Smart Sprint Matching & Incremental Task Import
        if (!selectedSpaceId) {
          alert("Vui lòng chọn 1 Space có sẵn.");
          return;
        }

        const existingSprints = await sprintService.getSprintsBySpace(selectedSpaceId);
        const activeSprint = existingSprints.find((s) => s.status === "ACTIVE");
        const futureSprints = existingSprints.filter((s) => s.status === "FUTURE");

        // Helper to find matching existing sprint by exact name, sprint number (e.g. "Sprint 7"), or prefix
        const findExistingSprint = (rawSprintName: string): Sprint | undefined => {
          const cleanRaw = rawSprintName.trim().toLowerCase();
          const cleanPrefix = cleanRaw.split(":")[0].trim();

          // 1. Exact or prefix match
          let found = existingSprints.find((sp) => {
            const spClean = sp.name.trim().toLowerCase();
            const spPrefix = spClean.split(":")[0].trim();
            return spClean === cleanRaw || spPrefix === cleanPrefix;
          });
          if (found) return found;

          // 2. Sprint number match (e.g., "Sprint 7" matches "Sprint 7: Tích hợp thanh toán")
          const rawNumMatch = rawSprintName.match(/Sprint\s*(\d+)/i);
          if (rawNumMatch) {
            const sprintNum = rawNumMatch[1];
            found = existingSprints.find((sp) => {
              const spNumMatch = sp.name.match(/Sprint\s*(\d+)/i);
              return spNumMatch && spNumMatch[1] === sprintNum;
            });
            if (found) return found;
          }
          return undefined;
        };

        // Cache for dynamically created sprints to avoid creating duplicates in this run
        const createdSprintsCache: Record<string, Sprint> = {};

        // Find latest end date among existing sprints to schedule new future sprints sequentially
        let latestExistingEndDate = startDate;
        existingSprints.forEach((sp) => {
          if (sp.endDate) {
            const ed = sp.endDate.substring(0, 10);
            if (ed > latestExistingEndDate) {
              latestExistingEndDate = ed;
            }
          }
        });

        // For each decomposed task, put into matching existing Sprint or create new Sprint if needed
        for (const item of result.tasks) {
          const rawSprintName = (item.sprint || "Sprint 1")
            .replace(/\s*\([^)]*(?:ngày|tuần|days?|weeks?|\d+w)\s*\)/gi, "")
            .replace(/\s*\[\s*Thời lượng:[^\]]*\]/gi, "")
            .replace(/\s{2,}/g, " ")
            .trim();
          const cleanName = rawSprintName.includes(":") ? rawSprintName.split(":")[0].trim() : rawSprintName;
          const durationDays = sprintCustomDays[rawSprintName] || 7;

          let targetSprint: Sprint | undefined = findExistingSprint(rawSprintName) || createdSprintsCache[cleanName];

          // Check if sprint is CLOSED (hoàn thành)
          if (targetSprint && targetSprint.status === "CLOSED") {
            // Không được thêm task vào sprint đã đóng! Đẩy sang sprint đang diễn ra hoặc sprint tương lai gần nhất
            console.warn(`Sprint ${targetSprint.name} đã đóng, tự động chuyển task '${item.title}' sang Sprint đang diễn ra.`);
            targetSprint = activeSprint || (futureSprints.length > 0 ? futureSprints[0] : undefined);
          }

          // If no matching sprint exists in DB and hasn't been created yet in this batch:
          if (!targetSprint) {
            try {
              const newSprintStart = addDays(latestExistingEndDate, 1);
              const newSprintEnd = addDays(newSprintStart, durationDays - 1);
              latestExistingEndDate = newSprintEnd;

              targetSprint = await sprintService.createSprint({
                spaceId: selectedSpaceId,
                name: cleanName,
                goal: `Sprint ${cleanName} mở rộng phát triển từ phân tích AI Agent`,
                startDate: `${newSprintStart}T08:00:00`,
                endDate: `${newSprintEnd}T18:00:00`,
                status: "FUTURE",
              });
              createdSprintsCache[cleanName] = targetSprint;
            } catch (spErr) {
              console.warn("Could not create dynamic sprint for existing space:", spErr);
            }
          }

          // Compute task dates bounded strictly within targetSprint's actual date range
          const spStartStr = targetSprint?.startDate ? targetSprint.startDate.substring(0, 10) : startDate;
          const spEndStr = targetSprint?.endDate ? targetSprint.endDate.substring(0, 10) : addDays(spStartStr, durationDays - 1);

          const taskEstDays = item.estimatedDays || 2;
          let calculatedDue = addDays(spStartStr, Math.max(1, taskEstDays));
          if (calculatedDue > spEndStr) {
            calculatedDue = spEndStr;
          }
          const taskStartIso = toIsoDateTime(spStartStr, "08:00:00");
          const taskDueIso = toIsoDateTime(calculatedDue, "18:00:00");

          const richDescription = `[AI Decomposed - Role: ${item.assignedRole || "Developer"}] (Ước tính: ${item.estimatedDays || 2} ngày làm việc${item.bufferDays ? ` + ${item.bufferDays} ngày dự phòng` : ""})
${item.suggestedMemberName ? `👤 Phân công cho: ${item.suggestedMemberName}\n` : ""}${item.description || ""}${item.riskWarning ? `\n⚠️ Cảnh báo rủi ro: ${item.riskWarning}` : ""}`;

          await taskService.createTask({
            spaceId: selectedSpaceId,
            sprintId: targetSprint ? targetSprint.id : undefined,
            title: cleanTaskTitle(item.title),
            description: richDescription,
            priority: normalizePriority(item.priority),
            status: "TODO",
            startDate: taskStartIso,
            dueDate: taskDueIso,
          });
        }
      }

      // DYNAMIC KNOWLEDGE HARVESTING (Tập tri thức động phục vụ tái sử dụng vi sai)
      try {
        if (finalSpaceId && result.tasks && result.tasks.length > 0) {
          const combinedReqText = messages.map((m) => `${m.senderType}: ${m.messageContent}`).join("\n");
          await aiService.harvestKnowledge({
            spaceId: finalSpaceId,
            spaceName: finalSpaceName,
            requirementText: combinedReqText,
            domain: result.suggestedSpaceName || finalSpaceName,
            tasksJson: JSON.stringify(result.tasks),
            summary: result.summary,
            sourceReference: result.sourceReference,
            sourceUrl: result.sourceUrl,
          });
          console.log("[Dynamic-RAG] Đã thu hoạch tri thức phân rã cho Space:", finalSpaceName);
        }
      } catch (harvestErr) {
        console.warn("[Dynamic-RAG] Non-blocking harvest error:", harvestErr);
      }

      setImportSuccess(true);
      setIsImported(true);
      setTargetMode("EXISTING_SPACE");
      setNewSpaceName(""); // Xóa trạng thái của tab "Tạo dự án mới" để tab đó sạch sẽ cho lần khởi tạo sau
      if (selectedSpaceId) {
        loadSpaceThreads(); // Tải lại danh sách phiên chat thuộc về Space vừa tạo ở tab "Chọn dự án space có sẵn"
      }
    } catch (err: any) {
      console.error("Error importing tasks:", err);
      alert("Không thể tự động nạp Task vào Space. Vui lòng thử lại.");
    } finally {
      setImporting(false);
    }
  };

  // Update tasks in state (CRUD / Move / Edit)
  const handleUpdateTasks = (updatedTasks: DecomposedTaskItem[]) => {
    if (!result) return;
    setResult({ ...result, tasks: updatedTasks });
    if (!importSuccess) {
      setIsImported(false);
    }
  };

  // Handle New Session
  const handleNewSession = () => {
    setActiveThreadId(null);
    setResult(null);
    setMessages([]);
    setRequirementText("");
    setNewSpaceName("");
    setIsImported(false);
    setImportSuccess(false);
    setRestoredSessionBanner(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) { }
  };

  const selectedSpace = spaces.find((s) => s.id === selectedSpaceId);

  return (
    <div className="space-y-6">
      {/* Restored Session Notification Banner */}
      {/* {restoredSessionBanner && (messages.length > 0 || result) && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between text-xs text-blue-900 animate-in fade-in duration-300">
          <span className="font-semibold flex items-center gap-2">
            <span>💾 Đã tự động khôi phục phiên đàm thoại & Bảng Task WBS từ bộ nhớ tạm.</span>
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={handleNewSession}
              className="text-blue-800 hover:text-blue-950 font-bold underline cursor-pointer"
            >
              Tạo phiên mới
            </button>
            <button
              onClick={() => setRestoredSessionBanner(false)}
              className="text-blue-500 hover:text-blue-700 font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )} */}

      {/* 1. Header Banner & Target Mode Selection */}
      <AiHeaderBanner
        spaces={spaces}
        targetMode={targetMode}
        setTargetMode={setTargetMode}
        selectedSpaceId={selectedSpaceId}
        onSelectSpace={setSelectedSpaceId}
        newSpaceName={newSpaceName}
        setNewSpaceName={setNewSpaceName}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        onSelectSamplePrompt={(text) => {
          setRequirementText(text);
          handleDecompose(text);
        }}
        onNewChatSession={handleNewSession}
      />

      {/* 2. Interactive Text Chat Window */}
      <div className="w-full space-y-6">
        <AiChatWindow
          messages={messages}
          onSendMessage={(text: string) => handleDecompose(text)}
          loading={loading}
          onScrollToWbs={() => {
            document.getElementById("wbs-result-table")?.scrollIntoView({ behavior: "smooth" });
          }}
          configuredStartDate={startDate}
          configuredEndDate={endDate}
        />
      </div>

      {/* 3. SEPARATE TASK BREAKDOWN CANVAS SECTION */}
      {result && (
        <div id="wbs-result-table" className="pt-4 border-t border-[#E5E7EB] space-y-4 animate-in fade-in duration-300">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
              <span>📋 Bảng Kết Quả Phân Rã WBS Tasks Theo Sprint</span>
            </h3>
            <span className="text-xs text-[#6B7280]">
              Tự động cập nhật từ đàm thoại Chat AI (Kéo thả / Gán người làm / Nạp vào Space)
            </span>
          </div>

          <AiDecomposedResults
            result={result}
            targetMode={targetMode}
            selectedSpace={selectedSpace}
            newSpaceName={newSpaceName}
            workspaceId={workspaceId}
            selectedSpaceId={selectedSpaceId}
            createdSpaceId={createdSpaceId}
            onImportTasks={handleImportTasks}
            importing={importing}
            importSuccess={importSuccess}
            isImported={isImported}
            members={membersList}
            workspaceUsers={workspaceUsers}
            spaceUsers={spaceUsers}
            onUpdateSpaceUsers={setSpaceUsers}
            onUpdateTasks={handleUpdateTasks}
            startDate={startDate}
            endDate={endDate}
            sprintCustomDays={sprintCustomDays}
            onUpdateSprintDays={(sprint, days) => setSprintCustomDays((prev) => ({ ...prev, [sprint]: days }))}
            messages={messages}
          />
        </div>
      )}
    </div>
  );
}
