"use client";

import React from "react";
import { Check, Circle } from "lucide-react";
import { evaluatePasswordStrength } from "@/utils/passwordValidation";

interface PasswordStrengthMeterProps {
  password: string;
  compact?: boolean;
}

export function PasswordStrengthMeter({
  password,
  compact = false,
}: PasswordStrengthMeterProps) {
  if (!password) return null;

  const strength = evaluatePasswordStrength(password);

  const rules = [
    { key: "len", met: strength.checks.minLength, label: "Ít nhất 8 ký tự" },
    { key: "upper", met: strength.checks.hasUpper, label: "Chữ hoa (A-Z)" },
    { key: "lower", met: strength.checks.hasLower, label: "Chữ thường (a-z)" },
    { key: "num", met: strength.checks.hasNumber, label: "Chữ số (0-9)" },
    { key: "special", met: strength.checks.hasSpecial, label: "Ký tự đặc biệt (!@#$...)" },
    { key: "space", met: strength.checks.noSpaces, label: "Không chứa khoảng trắng" },
  ];

  return (
    <div className={compact ? "space-y-1.5 pt-1.5" : "space-y-2 pt-1.5"}>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#6B7280] font-medium">Độ mạnh mật khẩu:</span>
        <span
          className={`font-bold ${
            strength.score <= 1
              ? "text-rose-600"
              : strength.score === 2
              ? "text-amber-600"
              : strength.score === 3
              ? "text-sky-600"
              : "text-emerald-600"
          }`}
        >
          {strength.label}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={`h-1.5 rounded-full transition-all duration-200 ${
              step <= strength.score ? strength.color : "bg-slate-200"
            }`}
          />
        ))}
      </div>

      <ul className="grid grid-cols-2 gap-x-2 gap-y-1 pt-0.5">
        {rules.map((rule) => (
          <li
            key={rule.key}
            className={`flex items-center gap-1.5 text-[11px] font-medium ${
              rule.met ? "text-emerald-700" : "text-[#6B7280]"
            }`}
          >
            {rule.met ? (
              <Check className="w-3 h-3 text-emerald-600 shrink-0" />
            ) : (
              <Circle className="w-2.5 h-2.5 text-slate-300 shrink-0" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
