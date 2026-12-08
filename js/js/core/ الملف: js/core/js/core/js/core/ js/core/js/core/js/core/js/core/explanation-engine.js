
import { getAccount } from "./accounts-catalog.js";
import { getOperation } from "./operations-catalog.js";

/**
 * MIZAN NOVA
 * Explanation Engine
 * مسؤول عن شرح القيود المحاسبية بلغة عربية مبسطة.
 */

function formatAmount(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "مبلغ غير محدد";
  }

  return new Intl.NumberFormat("ar", {
    maximumFractionDigits: 2
  }).format(amount) + " SDG";
}

function getLineAccountName(line) {
  if (line.accountName) {
    return line.accountName;
  }

  if (line.accountId) {
    const account = getAccount(line.accountId);

    if (account) {
      return account.name || account.accountName || "حساب غير معروف";
    }
  }

  return "حساب غير محدد";
}

function getLineSide(line) {
  const side = String(line.side || line.type || "").toLowerCase();

  if (
    side === "debit" ||
    side === "dr" ||
    side === "مدين"
  ) {
    return "مدين";
  }

  if (
    side === "credit" ||
    side === "cr" ||
    side === "دائن"
  ) {
    return "دائن";
  }

  return "غير محدد";
}

function getEntryOperationName(entry) {
  if (entry.operationName) {
    return entry.operationName;
  }

  if (entry.operationId) {
    const operation = getOperation(
      entry.groupId,
      entry.operationId
    );

    if (operation) {
      return operation.name || operation.label || "";
    }
  }

  return "";
}

/**
 * شرح سطر واحد من القيد.
 */
export function explainJournalLine(line = {}) {
  const accountName = getLineAccountName(line);
  const side = getLineSide(line);
  const amount = formatAmount(line.amount);

  let explanation = "";

  if (line.description) {
    explanation = String(line.description);
  } else if (side === "مدين") {
    explanation = "أُثبت هذا الحساب في الجانب المدين بالقيمة الموضحة.";
  } else if (side === "دائن") {
    explanation = "أُثبت هذا الحساب في الجانب الدائن بالقيمة الموضحة.";
  } else {
    explanation = "لا تتوفر معلومات كافية لتحديد طبيعة هذا السطر.";
  }

  return {
    accountName,
    side,
    amount,
    rawAmount: Number(line.amount),
    explanation
  };
}

/**
 * حساب إجمالي المدين والدائن والتحقق من التوازن.
 */
function calculateEntryBalance(lines = []) {
  let debit = 0;
  let credit = 0;

  for (const line of lines) {
    const amount = Number(line.amount);

    if (!Number.isFinite(amount)) {
      continue;
    }

    const side = getLineSide(line);

    if (side === "مدين") {
      debit += amount;
    } else if (side === "دائن") {
      credit += amount;
    }
  }

  const difference = Math.abs(debit - credit);

  return {
    debit,
    credit,
    difference,
    isBalanced:
      lines.length >= 2 &&
      difference < 0.000001
  };
}

/**
 * إنشاء ملخص مبسط للقيد.
 */
export function getJournalExplanationSummary(entry = {}) {
  const lines = Array.isArray(entry.lines)
    ? entry.lines
    : [];

  const balance = calculateEntryBalance(lines);

  const operationName = getEntryOperationName(entry);

  let summary = "قيد محاسبي";

  if (operationName) {
    summary = "قيد ناتج عن عملية: " + operationName;
  } else if (entry.description) {
    summary = String(entry.description);
  }

  return {
    title: "شرح القيد المحاسبي",
    summary,
    date: entry.date || entry.entryDate || "غير محدد",
    description: entry.description || "",
    lineCount: lines.length,
    totalDebit: formatAmount(balance.debit),
    totalCredit: formatAmount(balance.credit),
    difference: formatAmount(balance.difference),
    isBalanced: balance.isBalanced,
    balanceMessage: balance.isBalanced
      ? "القيد متوازن حسابياً."
      : "القيد غير متوازن، أو لا تتوفر بيانات كافية للتحقق منه."
  };
}

/**
 * شرح القيد كاملاً.
 */
export function explainJournalEntry(entry = {}) {
  const lines = Array.isArray(entry.lines)
    ? entry.lines
    : [];

  const summary = getJournalExplanationSummary(entry);

  const explainedLines = lines.map((line, index) => ({
    number: index + 1,
    ...explainJournalLine(line)
  }));

  return {
    ...summary,
    lines: explainedLines,
    note:
      "هذا شرح مبسط للبيانات المسجلة في القيد، " +
      "ولا يُعد بديلاً عن مراجعة المعالجة المحاسبية."
  };
}
