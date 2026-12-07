
/* =========================================
   MIZAN NOVA
   JOURNAL ENGINE
   ========================================= */

import { getOperation } from "./operations-catalog.js";
import { getAccountByCode } from "./accounts-catalog.js";
import { getAccountingRule } from "./accounting-rules.js";

function createId() {
  return "JE-" + Date.now() + "-" +
    Math.random().toString(36).slice(2, 8);
}

function normalizeAmount(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("يجب إدخال مبلغ صحيح أكبر من صفر");
  }

  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function normalizeDate(value) {
  const date = new Date(value);

  if (!value || Number.isNaN(date.getTime())) {
    throw new Error("تاريخ القيد غير صحيح");
  }

  return date.toISOString().slice(0, 10);
}

function normalizeLine(line, index) {
  if (!line || typeof line !== "object") {
    throw new Error(`بيانات السطر رقم ${index + 1} غير صحيحة`);
  }

  const accountCode = String(line.accountCode || "");
  const account = getAccountByCode(accountCode);

  if (!account) {
    throw new Error(`الحساب ${accountCode} غير موجود`);
  }

  if (line.side !== "debit" && line.side !== "credit") {
    throw new Error(`طبيعة السطر رقم ${index + 1} غير صحيحة`);
  }

  const amount = normalizeAmount(line.amount);

  return {
    id: createId(),
    accountCode: account.code,
    accountName: account.name,
    side: line.side,
    debit: line.side === "debit" ? amount : 0,
    credit: line.side === "credit" ? amount : 0,
    description: String(line.description || "")
  };
}

export function calculateJournalTotals(lines) {
  const debit = lines.reduce(
    (sum, line) => sum + Number(line.debit || 0),
    0
  );

  const credit = lines.reduce(
    (sum, line) => sum + Number(line.credit || 0),
    0
  );

  return {
    debit: Math.round(debit * 100) / 100,
    credit: Math.round(credit * 100) / 100,
    difference: Math.round((debit - credit) * 100) / 100
  };
}

export function validateJournal(lines) {
  if (!Array.isArray(lines) || lines.length < 2) {
    return {
      valid: false,
      error: "يجب أن يحتوي القيد على سطرين على الأقل"
    };
  }

  let totals;

  try {
    totals = calculateJournalTotals(lines);
  } catch {
    return {
      valid: false,
      error: "تعذر حساب إجماليات القيد"
    };
  }

  const hasDebit = lines.some(line => Number(line.debit) > 0);
  const hasCredit = lines.some(line => Number(line.credit) > 0);

  if (!hasDebit || !hasCredit) {
    return {
      valid: false,
      error: "يجب أن يحتوي القيد على مدين ودائن"
    };
  }

  for (const line of lines) {
    const debit = Number(line.debit || 0);
    const credit = Number(line.credit || 0);

    if (
      !Number.isFinite(debit) ||
      !Number.isFinite(credit) ||
      debit < 0 ||
      credit < 0 ||
      (debit > 0 && credit > 0) ||
      (debit === 0 && credit === 0)
    ) {
      return {
        valid: false,
        error: "يوجد سطر بقيم محاسبية غير صحيحة"
      };
    }
  }

  if (totals.debit !== totals.credit) {
    return {
      valid: false,
      error: "القيد غير متوازن: المدين لا يساوي الدائن",
      totals
    };
  }

  return {
    valid: true,
    error: null,
    totals
  };
}

export function createManualJournal(data) {
  if (!data || typeof data !== "object") {
    throw new Error("بيانات القيد غير مكتملة");
  }

  if (!Array.isArray(data.lines)) {
    throw new Error("يجب إدخال أطراف القيد");
  }

  const lines = data.lines.map(normalizeLine);
  const validation = validateJournal(lines);

  if (!validation.valid) {
    throw new Error(validation.error);
  }

  return {
    id: createId(),
    entryType: "normal",
    operationId: data.operationId || null,
    description: String(data.description || "قيد محاسبي"),
    date: normalizeDate(data.date),
    lines,
    totalDebit: validation.totals.debit,
    totalCredit: validation.totals.credit,
    status: "draft",
    createdAt: new Date().toISOString(),
    postedAt: null
  };
}

export function createAutomaticJournal(data) {
  if (!data || typeof data !== "object") {
    throw new Error("بيانات العملية غير مكتملة");
  }

  const operation = getOperation(
    data.groupId,
    data.operationId
  );

  if (!operation) {
    throw new Error("العملية المحددة غير موجودة");
  }

  const rule = getAccountingRule(data.operationId);

  if (!rule || !Array.isArray(rule.lines) || rule.lines.length === 0) {
    throw new Error(
      "هذه العملية تحتاج معالجة خاصة أو إدخال أطراف القيد يدوياً"
    );
  }

  const total = normalizeAmount(data.amount);

  const lines = rule.lines.map(ruleLine => {
    let amount;

    if (ruleLine.amount === "total") {
      amount = total;
    } else if (ruleLine.amount === "cost") {
      amount = normalizeAmount(data.cost);
    } else {
      throw new Error("نوع المبلغ في القاعدة غير مدعوم");
    }

    return normalizeLine({
      accountCode: ruleLine.account,
      side: ruleLine.side,
      amount
    }, 0);
  });

  const validation = validateJournal(lines);

  if (!validation.valid) {
    throw new Error(validation.error);
  }

  return {
    id: createId(),
    entryType: "normal",
    operationId: data.operationId,
    operationName: operation.name,
    description: String(data.description || operation.name),
    date: normalizeDate(data.date),
    lines,
    totalDebit: validation.totals.debit,
    totalCredit: validation.totals.credit,
    status: "draft",
    createdAt: new Date().toISOString(),
    postedAt: null
  };
}

export function createReversalJournal(originalEntry, reason, reversalDate) {
  if (!originalEntry || !Array.isArray(originalEntry.lines)) {
    throw new Error("القيد الأصلي غير صالح");
  }

  if (originalEntry.status !== "posted") {
    throw new Error("لا يمكن عكس قيد لم يتم ترحيله");
  }

  if (originalEntry.reversalEntryId) {
    throw new Error("تم عكس هذا القيد مسبقاً");
  }

  if (!String(reason || "").trim()) {
    throw new Error("يجب إدخال سبب عكس القيد");
  }

  const lines = originalEntry.lines.map(line => {
    const debit = Number(line.debit || 0);
    const credit = Number(line.credit || 0);

    return normalizeLine({
      accountCode: line.accountCode,
      side: debit > 0 ? "credit" : "debit",
      amount: debit > 0 ? debit : credit,
      description: "عكس: " + (line.description || "")
    }, 0);
  });

  const validation = validateJournal(lines);

  if (!validation.valid) {
    throw new Error("تعذر إنشاء القيد العكسي: " + validation.error);
  }

  return {
    id: createId(),
    entryType: "reversal",
    originalEntryId: originalEntry.id,
    operationId: originalEntry.operationId || null,
    description: "قيد عكسي للقيد " + originalEntry.id,
    reversalReason: String(reason).trim(),
    date: normalizeDate(reversalDate),
    lines,
    totalDebit: validation.totals.debit,
    totalCredit: validation.totals.credit,
    status: "draft",
    createdAt: new Date().toISOString(),
    postedAt: null
  };
}
