import { apiClient } from "@/lib/axios";
import { ApiResponse } from "@/types";

export interface DecomposedTaskItem {
  sprint: string;
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  estimatedDays: number;
  bufferDays?: number;
  assignedRole?: string;
  suggestedMemberName?: string;
  riskWarning?: string;
}

export interface RagCitationItem {
  anchorCategory?: string;
  title: string;
  sourceUrl?: string;
  snippet?: string;
  priorityLevel?: string;
}

export interface TaskDecompositionResponse {
  threadId: number;
  suggestedSpaceName?: string;
  summary: string;
  sourceReference?: string;
  sourceUrl?: string;
  sourceUrls?: string[];
  citations?: RagCitationItem[];
  tasks: DecomposedTaskItem[];
}

export interface AiThreadResponse {
  id: number;
  openaiThreadId?: string;
  spaceId: number;
  agentType: "REQUIREMENT" | "PM_PROGRESS" | "TECH_ADVISOR";
  createdAt: string;
}

export interface AiChatMessageResponse {
  id: number;
  threadId: number;
  senderType: "USER" | "ASSISTANT";
  messageContent: string;
  jsonPayload?: string;
  createdAt: string;
}

export interface KnowledgeHarvestRequest {
  spaceId: number;
  spaceName: string;
  requirementText: string;
  domain?: string;
  tasksJson: string;
  summary?: string;
  sourceReference?: string;
  sourceUrl?: string;
}

export interface AiKnowledgeSampleItem {
  id: number;
  spaceId: number;
  spaceName: string;
  domain?: string;
  requirementSummary?: string;
  taskCount?: number;
  sourceReference?: string;
  createdAt?: string;
}


export interface CompletedTaskItem {
  taskId?: number;
  taskCode?: string;
  title?: string;
  taskTitle?: string;
  assigneeName?: string;
  completedDate?: string;
  completedAt?: string;
  sprintName?: string;
  note?: string;
}

export interface TechnicalImpedimentItem {
  taskId?: number;
  taskCode?: string;
  taskTitle?: string;
  assigneeName?: string;
  issueDescription?: string;
  issueSummary?: string;
  severity: string;
  source?: string;
  sourceContext?: string;
  suggestedFix?: string;
  suggestedAction?: string;
}

export interface MemberWorkloadPlanItem {
  memberId?: number;
  userId?: number;
  memberName: string;
  jobTitle?: string;
  role?: string;
  doneCount?: number;
  inProgressCount?: number;
  activeTasksCount?: number;
  currentTask?: string;
  nextPlannedTask?: string;
  nextPlannedTasks?: string[];
  workloadStatus: string;
  keyNotes?: string;
}

export interface SynthesizedReportResponse {
  spaceId: number;
  spaceName?: string;
  spaceTitle?: string;
  sprintId?: number;
  sprintName?: string;
  generatedAt: string;
  summary?: string;
  executiveSummary?: string;
  completedTasks: CompletedTaskItem[];
  technicalImpediments: TechnicalImpedimentItem[];
  memberPlans?: MemberWorkloadPlanItem[];
  memberWorkloadPlans?: MemberWorkloadPlanItem[];
  totalTasks: number;
  doneTasks?: number;
  completedCount?: number;
  inProgressTasks?: number;
  inProgressCount?: number;
  inReviewTasks?: number;
  inReviewCount?: number;
  todoTasks?: number;
  todoCount?: number;
  overdueTasks?: number;
  completionRate?: number;
  completionRatePercent?: number;
  pmRecommendations?: string[];
  identifiedRisksSummary?: string;
  recommendedFocus?: string;
  markdownReport?: string;
}

const inFlightReportRequests = new Map<string, Promise<SynthesizedReportResponse>>();

export const aiService = {
  // Knowledge Harvesting: Lưu trữ mẫu phân rã không gian làm việc thành công vào tập tri thức động
  harvestKnowledge: async (payload: KnowledgeHarvestRequest): Promise<void> => {
    await apiClient.post<ApiResponse<void>>("/ai/knowledge/harvest", payload);
  },

  // Knowledge Harvesting: Lấy danh sách các mẫu tri thức đã thu hoạch
  getHarvestedSamples: async (): Promise<AiKnowledgeSampleItem[]> => {
    const response = await apiClient.get<ApiResponse<AiKnowledgeSampleItem[]>>("/ai/knowledge/samples");
    return response.data.data;
  },

  // Upload & parse PDF/Docx document into PgVector Store
  uploadAndParseDocument: async (file: File): Promise<{ fileName: string; fileSize: number; extractedText: string; chunkCount: number }> => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post<ApiResponse<{ fileName: string; fileSize: number; extractedText: string; chunkCount: number }>>(
      "/ai/parse-document",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        timeout: 60000,
      }
    );
    return response.data.data;
  },

  // Requirement Agent: Phân rã bài toán tự động với RAG Tri thức & Đàm thoại 2 Lượt
  decomposeRequirements: async (
    spaceId: number,
    requirementText: string,
    threadId?: number | null,
    currentTasksJson?: string | null,
    existingSpaceMode?: boolean
  ): Promise<TaskDecompositionResponse> => {
    const response = await apiClient.post<ApiResponse<TaskDecompositionResponse>>(
      "/ai/agents/decompose",
      {
        spaceId,
        threadId: threadId || undefined,
        requirementText,
        currentTasksJson: currentTasksJson || undefined,
        existingSpaceMode: existingSpaceMode ?? false,
      },
      { timeout: 120000 } // Extended 2-minute timeout for AI LLM reasoning
    );
    return response.data.data;
  },

  // Fetch threads by spaceId
  getThreadsBySpace: async (spaceId: number): Promise<AiThreadResponse[]> => {
    const response = await apiClient.get<ApiResponse<AiThreadResponse[]>>(`/ai/threads/space/${spaceId}`);
    return response.data.data;
  },

  // Fetch thread messages by threadId
  getThreadMessages: async (threadId: number): Promise<AiChatMessageResponse[]> => {
    const response = await apiClient.get<ApiResponse<AiChatMessageResponse[]>>(`/ai/messages/thread/${threadId}`);
    return response.data.data;
  },

  // PM Agent: Báo cáo tiến độ & Dự báo rủi ro trễ deadline
  getPmSummary: async (spaceId: number): Promise<AiChatMessageResponse> => {
    const response = await apiClient.post<ApiResponse<AiChatMessageResponse>>(
      `/ai/agents/pm-summary/${spaceId}`,
      null,
      { timeout: 120000 }
    );
    return response.data.data;
  },

  // Tech Lead Agent: Tư vấn giải pháp kỹ thuật & Fix bug
  getTechAdvice: async (taskId: number, problemDescription: string): Promise<AiChatMessageResponse> => {
    const response = await apiClient.post<ApiResponse<AiChatMessageResponse>>(
      "/ai/agents/tech-advisor",
      null,
      {
        params: { taskId, problemDescription },
        timeout: 120000,
      }
    );
    return response.data.data;
  },

  // Information Synthesizer Agent: Tổng hợp báo cáo tiến độ tuần (chống gọi trùng lặp đồng thời)
  synthesizeWeeklyReport: async (
    spaceId: number,
    sprintId?: number
  ): Promise<SynthesizedReportResponse> => {
    const requestKey = `${spaceId}_${sprintId ?? "ALL"}`;
    const existing = inFlightReportRequests.get(requestKey);
    if (existing) {
      return existing;
    }

    const params: Record<string, any> = {};
    if (sprintId) {
      params.sprintId = sprintId;
    }

    const promise = apiClient
      .get<ApiResponse<SynthesizedReportResponse>>(
        `/ai/agents/synthesize-report/${spaceId}`,
        { params, timeout: 120000 }
      )
      .then((response) => response.data.data)
      .finally(() => {
        inFlightReportRequests.delete(requestKey);
      });

    inFlightReportRequests.set(requestKey, promise);
    return promise;
  },

};