
/*
 * MIZAN NOVA
 * File: js/core/adjustment-engine.js
 * Purpose: Create and validate accounting adjustment entries.
 */

import {
  getAccount,
  isPostingAccount
} from "./accounts-catalog.js";

import {
  validateJournalEntry
} from "./journal-validator.js";

/* =================================
   CONSTANTS
================================= */

const ADJUSTMENT_TYPES = {
  ACCRUED_EXPENSE: "accrued_expense",
  PREPAID_EXPENSE: "prepaid_expense",
  ACCRUED_REVENUE: "accrued_revenue",
  UNEARNED_REVENUE: "unearned_revenue",
  DEPRECIATION: "depreciation",
  INVENTORY_ADJUSTMENT: "inventory_adjustment",
  MANUAL: "manual"
};

const VALID_TYPES = Object.values(ADJUSTMENT_TYPES);

/* =================================
   UTILITIES
================================= */

function createId() {
  return (
    "ADJ-" +
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 8)
  );
}

function isValidDate(date) {
  if (typeof date !== "string") return false;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(date + "T00:00:00.000Z");

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}

function normalizeSide(side) {
  const value = String(side || "").toLowerCase();

  if (["debit", "مدين", "dr"].includes(value)) {
    return "debit";
  }

  if (["credit", "دائن", "cr"].includes(value)) {
    return "credit";
  }

  return null;
}

function normalizeLine(line, index) {
  if (!line || typeof line !== "object") {
    throw new Error("يوجد سطر تسوية غير صحيح.");
  }

  const accountId = line.accountId;
  const account = getAccount(accountId);

  if (!account) {
    throw new Error(
      `الحساب المحدد في السطر ${index + 1} غير موجود.`
    );
  }

  if (!isPostingAccount(accountId)) {
    throw new Error(
      `الحساب ${account.name} غير قابل للترحيل المباشر.`
    );
  }

  const side = normalizeSide(line.side);

  if (!side) {
    throw new Error(
      `يجب تحديد طبيعة السطر ${index + 1}: مدين أو دائن.`
    );
  }

  const amount = Number(line.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(
      `مبلغ السطر ${index + 1} يجب أن يكون أكبر من صفر.`
    );
  }

  return {
    accountId,
    accountCode: account.code,
    accountName: account.name,
    side,
    amount,
    description: String(line.description || "").trim()
  };
}

/* =================================
   ADJUSTMENT TYPE INFORMATION
================================= */

export function getAdjustmentTypes() {
  return [
    {
      id: ADJUSTMENT_TYPES.ACCRUED_EXPENSE,
      name: "مصروف مستحق",
      description: "إثبات مصروف يخص الفترة ولم يتم دفعه بعد."
    },
    {
      id: ADJUSTMENT_TYPES.PREPAID_EXPENSE,
      name: "مصروف مقدم",
      description: "إثبات الجزء المستهلك من المصروف المدفوع مقدماً."
    },
    {
      id: ADJUSTMENT_TYPES.ACCRUED_REVENUE,
      name: "إيراد مستحق",
      description: "إثبات إيراد تحقق ولم يتم تحصيله بعد."
    },
    {
      id: ADJUSTMENT_TYPES.UNEARNED_REVENUE,
      name: "إيراد مقدم",
      description: "إثبات الجزء المكتسب من الإيراد المقبوض مقدماً."
    },
    {
      id: ADJUSTMENT_TYPES.DEPRECIATION,
      name: "الإهلاك",
      description: "إثبات مصروف الإهلاك ومجمع الإهلاك."
    },
    {
      id: ADJUSTMENT_TYPES.INVENTORY_ADJUSTMENT,
      name: "تسوية المخزون",
      description: "إثبات فروقات المخزون وفق طبيعة الحالة."
    },
    {
      id: ADJUSTMENT_TYPES.MANUAL,
      name: "تسوية يدوية",
      description: "إنشاء قيد تسوية بأسطر يحددها المستخدم."
    }
  ];
}

/* =================================
   CREATE ADJUSTMENT ENTRY
================================= */

export function createAdjustmentEntry(input) {
  if (!input || typeof input !== "object") {
    throw new Error("بيانات التسوية غير صحيحة.");
  }

  if (!isValidDate(input.date)) {
    throw new Error("تاريخ التسوية غير صحيح.");
  }

  if (
    !input.type ||
    !VALID_TYPES.includes(input.type)
  ) {
    throw new Error("نوع التسوية المحاسبية غير معروف.");
  }

  if (
    typeof input.description !== "string" ||
    !input.description.trim()
  ) {
    throw new Error("يجب إدخال وصف للتسوية.");
  }

  if (!Array.isArray(input.lines) || input.lines.length < 2) {
    throw new Error("يجب أن تحتوي التسوية على سطرين على الأقل.");
  }

  const lines = input.lines.map(normalizeLine);

  const entry = {
    id: createId(),
    date: input.date,
    description: input.description.trim(),
    reference: input.reference || "",
    entryType: "adjustment",
    adjustmentType: input.type,
    status: "draft",
    createdAt: new Date().toISOString(),
    lines
  };

  const validation = validateJournalEntry(entry);

  if (!validation.valid) {
    throw new Error(
      validation.message || "فشل التحقق من قيد التسوية."
    );
  }

  return {
    ...entry,
    totals: {
      debit: lines
        .filter(line => line.side === "debit")
        .reduce((sum, line) => sum + line.amount, 0),

      credit: lines
        .filter(line => line.side === "credit")
        .reduce((sum, line) => sum + line.amount, 0)
    }
  };
}

/* =================================
   VALIDATE ADJUSTMENT
================================= */

export function validateAdjustmentEntry(entry) {
  if (!entry || entry.entryType !== "adjustment") {
    return {
      valid: false,
      message: "القيد المحدد ليس قيد تسوية محاسبية."
    };
  }

  if (!VALID_TYPES.includes(entry.adjustmentType)) {
    return {
      valid: false,
      message: "نوع التسوية غير معروف."
    };
  }

  return validateJournalEntry(entry);
}

/* =================================
   ADJUSTMENT SUMMARY
================================= */

export function getAdjustmentSummary(entry) {
  if (!entry || entry.entryType !== "adjustment") {
    throw new Error("القيد المحدد ليس قيد تسوية.");
  }

  const lines = Array.isArray(entry.lines)
    ? entry.lines
    : [];

  const debit = lines
    .filter(line => normalizeSide(line.side) === "debit")
    .reduce((sum, line) => sum + Number(line.amount || 0), 0);

  const credit = lines
    .filter(line => normalizeSide(line.side) === "credit")
    .reduce((sum, line) => sum + Number(line.amount || 0), 0);

  return {
    entryId: entry.id,
    date: entry.date,
    type: entry.adjustmentType,
    description: entry.description,
    lineCount: lines.length,
    debit,
    credit,
    balanced: Math.abs(debit - credit) < 0.01,
    status: entry.status
  };
}

/* =================================
   CONSTANTS EXPORT
================================= */

export { ADJUSTMENT_TYPES };
