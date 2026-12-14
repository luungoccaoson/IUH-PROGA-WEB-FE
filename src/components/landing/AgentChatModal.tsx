"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Send,
  Bot,
  Sparkles,
  LineChart,
  FileCode2,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  TrendingUp,
  UserCheck,
  BellRing,
} from "lucide-react";

interface AgentChatModalProps {
  agent: {
    id: string;
    name: string;
    role: string;
    badge: string;
    description: string;
    capabilities: string[];
    badgeColor?: string;
  } | null;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  sender: "USER" | "AGENT";
  text: string;
  timestamp: string;
  tags?: string[];
}

export function AgentChatModal({ agent, onClose }: AgentChatModalProps) {
  if (!agent) return null;

  const isRisk = agent.id === "PM";
  const isReq = agent.id === "REQUIREMENT";
  const isSynth = agent.id === "INFORMATION_SYNTHESIZER";

  const [inputText, setInputText] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (isRisk) {
      return [
        {
          id: "init",
          sender: "AGENT",
          text: `Xin chào! Tôi là **Schedule Risk Warning Agent** của PROGA.

Tôi chuyên trách:
- Phát hiện sớm công việc quá hạn, chưa phân công và điểm nghẽn trong Sprint đang diễn ra
- Cảnh báo thành viên quá tải dựa trên khối lượng thực tế và chuyên môn
- Đề xuất phương án điều phối nhân sự hoặc gia hạn để Quản lý áp dụng chỉ với 1 chạm

Bạn có thể bấm vào các kịch bản gợi ý bên dưới hoặc nhập câu hỏi cụ thể để trải nghiệm!`,
          timestamp: "Vừa xong",
        },
      ];
    } else if (isReq) {
      return [
        {
          id: "init",
          sender: "AGENT",
          text: `Xin chào! Tôi là **Requirement Agent** của PROGA. Tôi hỗ trợ đọc tài liệu đặc tả PDF hoặc Word, khảo sát quy mô đội ngũ theo Agile Scrum, lập kế hoạch Sprint mẫu và sinh bảng công việc WBS trên Canvas Preview.`,
          timestamp: "Vừa xong",
        },
      ];
    } else {
      return [
        {
          id: "init",
          sender: "AGENT",
          text: `Xin chào! Tôi là **Information Synthesizer Agent** của PROGA. Tôi tự động tổng hợp dữ liệu tiến độ, vướng mắc kỹ thuật từ thảo luận và đánh giá mức độ hoàn thành của từng thành viên, đồng thời hỗ trợ xuất báo cáo Excel 3 trang tính.`,
          timestamp: "Vừa xong",
        },
      ];
    }
  });

  const [loading, setLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const quickPrompts = isRisk
    ? [
        {
          label: "Cảnh báo điểm nghẽn Kanban",
          prompt: "Cảnh báo các điểm nghẽn và rủi ro trễ hạn trong Sprint đang diễn ra.",
          reply: `### CẢNH BÁO ĐIỂM NGHẼN TRONG SPRINT HIỆN TẠI

1. **Tồn đọng tại cột Chờ duyệt:**
   - Hiện có **3 công việc** đang chờ kiểm thử và nghiệm thu quá 24 giờ.
   - Thẻ lâu nhất: \`Task-11: Cấu hình Docker Compose cho 6 Microservices\`.

2. **Đề xuất hành động 1 chạm cho Quản lý:**
   - Ưu tiên nghiệm thu \`Task-11\` để mở khóa các đầu việc phụ thuộc.
   - Nếu cần bổ sung, chọn **"Yêu cầu sửa"** kèm ghi chú để thành viên cập nhật lại ngay.`,
        },
        {
          label: "Phân bổ lại công việc quá tải",
          prompt: "Đề xuất cân bằng tải và điều phối lại công việc cho thành viên.",
          reply: `### ĐỀ XUẤT CÂN BẰNG TẢI & ĐIỀU PHỐI NHÂN SỰ

1. **Thành viên đang quá tải:**
   - **Vũ Minh Trí**: Đang đảm nhận đồng thời 4 công việc ưu tiên cao trong Sprint hiện tại.
2. **Thành viên có công suất khả dụng:**
   - **Lưu Ngọc Cao Sơn**: Đã hoàn thành toàn bộ đầu việc được giao trong Sprint này.

**Khuyến nghị điều phối:**
- Chuyển giao \`Task-10: Tích hợp thông báo Email OTP\` sang **Lưu Ngọc Cao Sơn** để giữ đúng tiến độ Sprint.`,
        },
        {
          label: "Kiểm tra việc chưa phân công",
          prompt: "Rà soát các công việc chưa có người phụ trách trong Sprint đang chạy.",
          reply: `### RÀ SOÁT CÔNG VIỆC CHƯA PHÂN CÔNG

- Phát hiện **1 công việc** thuộc Sprint đang chạy chưa có người phụ trách: \`Task-14: Kiểm thử luồng đặt lại mật khẩu OTP\`.
- Đề xuất: Giao cho thành viên thuộc nhóm Kiểm thử đang rảnh để kịp nghiệm thu trước ngày đóng Sprint.`,
        },
      ]
    : isSynth
      ? [
          {
            label: "Tổng hợp báo cáo tiến độ tuần",
            prompt: "Tổng hợp báo cáo tiến độ Sprint hiện tại theo cấu trúc 3 phần.",
            reply: `### BÁO CÁO TIẾN ĐỘ TUẦN — KHÔNG GIAN IUH-PROGA

- **1. Công việc đã hoàn thành:** 14/19 công việc (73.7%), trong đó 100% đã được Quản lý nghiệm thu.
- **2. Vướng mắc kỹ thuật:** Trích xuất từ thảo luận tại \`Task-11\` về cấu hình biến môi trường SMTP trên máy chủ Azure.
- **3. Mức độ hoàn thành thành viên:** 4/5 thành viên đạt tiến độ tốt, 1 thành viên có 1 đầu việc cần đẩy nhanh.`,
          },
          {
            label: "Xuất báo cáo Excel 3 trang tính",
            prompt: "Cho biết cấu trúc file Excel khi xuất báo cáo tiến độ.",
            reply: `### CẤU TRÚC FILE BÁO CÁO EXCEL 3 TRANG TÍNH

1. **Tổng quan:** Chỉ số tiến độ dự án, phân loại ưu tiên và danh sách vướng mắc kèm giải pháp.
2. **Mức độ hoàn thành thành viên:** Số việc đã xong, đang làm, chờ duyệt, trễ hạn và tỷ lệ hoàn thành của từng người.
3. **Danh sách công việc chi tiết:** Đầy đủ mã việc, Sprint, người phụ trách, trạng thái, hạn chót và đánh giá tiến độ.`,
          },
        ]
      : agent.capabilities.map((c) => ({
          label: c,
          prompt: `Hãy giải thích chi tiết và đưa ra ví dụ về: "${c}".`,
          reply: `### CHI TIẾT TÍNH NĂNG: ${c}\n\nĐây là một trong những năng lực cốt lõi của **${agent.name}** được tích hợp trực tiếp trong không gian làm việc IUH-PROGA.`,
        }));

  const handleSendPrompt = (text: string, customReply?: string) => {
    if (!text.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: String(Date.now()),
      sender: "USER",
      text: text.trim(),
      timestamp: "Vừa xong",
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setLoading(true);

    setTimeout(() => {
      let replyText = customReply;
      if (!replyText) {
        if (isRisk) {
          replyText = `### PHẢN HỒI TỪ SCHEDULE RISK WARNING AGENT

Đã ghi nhận câu hỏi: *"${text}"*

Dựa trên dữ liệu Sprint đang diễn ra:
- **Tình trạng tổng thể:** Hệ thống đang giám sát sát các công việc sắp đến hạn và cột Chờ duyệt.
- **Khuyến nghị:** Ưu tiên nghiệm thu sớm các thẻ đã hoàn thành để giải phóng điểm nghẽn và giữ nhịp Sprint ổn định.`;
        } else if (isSynth) {
          replyText = `### PHẢN HỒI TỪ INFORMATION SYNTHESIZER AGENT

Đã ghi nhận yêu cầu: *"${text}"*

Bạn có thể mở tab **Tổng hợp báo cáo** bên trong Không gian làm việc để xem báo cáo 3 phần trực quan và xuất file Excel 3 trang tính ngay lập tức.`;
        } else {
          replyText = `Phản hồi từ **${agent.name}**: Yêu cầu *"${text}"* đã được ghi nhận và sẵn sàng phân rã thành kế hoạch Sprint và danh sách công việc WBS trên Canvas Preview.`;
        }
      }

      const agentMsg: ChatMessage = {
        id: String(Date.now() + 1),
        sender: "AGENT",
        text: replyText,
        timestamp: "Vừa xong",
      };
      setMessages((prev) => [...prev, agentMsg]);
      setLoading(false);
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-3xl h-[88vh] max-h-[780px] shadow-2xl border border-slate-200 flex flex-col overflow-hidden font-sans">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-700/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shadow-xs">
              {isRisk ? (
                <AlertTriangle className="w-5 h-5 text-amber-400" />
              ) : isReq ? (
                <FileCode2 className="w-5 h-5 text-blue-400" />
              ) : (
                <LineChart className="w-5 h-5 text-emerald-400" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white tracking-tight">{agent.name}</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  {agent.badge}
                </span>
                <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  Live Demo
                </span>
              </div>
              <p className="text-xs text-slate-300/90 font-medium mt-0.5">{agent.role}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Đóng cửa sổ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Action Suggestion Bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-2.5 overflow-x-auto flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono font-bold uppercase text-slate-500 shrink-0 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-indigo-500" />
            Tính năng thử nhanh:
          </span>
          <div className="flex items-center gap-1.5 flex-nowrap">
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendPrompt(qp.prompt, qp.reply)}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 hover:border-emerald-300 text-xs font-semibold whitespace-nowrap transition-all shadow-2xs cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
              >
                {qp.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chat Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/40">
          {messages.map((msg) => {
            const isUser = msg.sender === "USER";
            return (
              <div
                key={msg.id}
                className={`flex gap-3 text-xs leading-relaxed ${isUser ? "justify-end" : "justify-start"}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                    <Bot className="w-4.5 h-4.5" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-4 shadow-2xs space-y-2 select-text ${
                    isUser
                      ? "bg-slate-900 text-white rounded-tr-xs"
                      : "bg-white text-slate-800 border border-slate-200 rounded-tl-xs"
                  }`}
                >
                  <div className="whitespace-pre-wrap font-sans text-xs leading-relaxed">
                    {msg.text.split("\n").map((line, lIdx) => {
                      const trimmed = line.trim();
                      if (trimmed.startsWith("### ")) {
                        return (
                          <h4 key={lIdx} className="font-extrabold text-slate-900 text-xs pt-1 pb-0.5">
                            {trimmed.replace("### ", "")}
                          </h4>
                        );
                      }
                      if (trimmed.startsWith("- **") || trimmed.startsWith("• **")) {
                        return (
                          <p key={lIdx} className="pl-2 border-l-2 border-emerald-500 py-0.5 my-1 bg-emerald-50/50 rounded-r text-slate-900 font-medium">
                            {trimmed.replace(/^[-•]\s*/, "")}
                          </p>
                        );
                      }
                      return <p key={lIdx}>{line}</p>;
                    })}
                  </div>
                  <span className={`block text-[10px] font-mono ${isUser ? "text-slate-400 text-right" : "text-slate-400"}`}>
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500 italic">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>{agent.name} đang phân tích dữ liệu dự án...</span>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 bg-white border-t border-slate-200 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendPrompt(inputText);
            }}
            className="flex items-center gap-2 bg-slate-50 rounded-2xl border border-slate-200 p-1.5 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`Nhập câu hỏi hoặc yêu cầu cho ${agent.name}...`}
              className="flex-1 px-3 py-1.5 text-xs bg-transparent focus:outline-hidden text-slate-800 placeholder-slate-400 font-sans"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || loading}
              className="px-4 py-2 bg-slate-900 hover:bg-emerald-600 disabled:opacity-40 disabled:hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Gửi</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
