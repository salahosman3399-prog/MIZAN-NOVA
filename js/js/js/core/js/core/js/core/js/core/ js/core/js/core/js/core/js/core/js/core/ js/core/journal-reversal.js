
/* =========================================
   MIZAN NOVA
   JOURNAL REVERSAL ENGINE
   ========================================= */

import {
  validateJournalLines
} from "./journal-validator.js";

function createId() {
  return "MN-REV-" +
    Date.now().toString(36).toUpperCase() +
    "-" +
    Math.random().toString(36).slice(2, 8).toUpperCase();
}

function normalizeDate(value) {
  if (!value) {
    return new Date().toISOString().slice(0, 10);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString().slice(0, 10);
}

function reverseLines(lines) {
  return lines.map((line, index) => ({
    lineId: String(index + 1),
    accountId: line.accountId,
    accountCode: line.accountCode,
    accountName: line.accountName,
    side: line.side === "debit" ? "credit" : "debit",
    amount: Number(line.amount),
    description: `عكس: ${line.description || ""}`
  }));
}

export function validateReversalRequest(entry, reason) {
  const errors = [];

  if (!entry || typeof entry !== "object") {
    errors.push({
      code: "INVALID_ORIGINAL_ENTRY",
      message: "القيد الأصلي غير موجود أو غير صالح."
    });
  } else {
    if (entry.status !== "posted") {
      errors.push({
        code: "ENTRY_NOT_POSTED",
        message: "لا يمكن عكس قيد لم يتم ترحيله."
      });
    }

    if (entry.entryType === "reversal") {
      errors.push({
        code: "REVERSAL_OF_REVERSAL_NOT_ALLOWED",
        message: "لا يمكن عكس قيد عكسي مباشرة."
      });
    }

    if (entry.reversalEntryId) {
      errors.push({
        code: "ALREADY_REVERSED",
        message: "تم عكس هذا القيد سابقاً."
      });
    }

    if (!Array.isArray(entry.lines) || entry.lines.length < 2) {
      errors.push({
        code: "INVALID_ORIGINAL_LINES",
        message: "أسطر القيد الأصلي غير صالحة."
      });
    }
  }

  if (typeof reason !== "string" || !reason.trim()) {
    errors.push({
      code: "REVERSAL_REASON_REQUIRED",
      message: "يجب كتابة سبب عكس القيد."
    });
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export function buildReversalEntry(
  originalEntry,
  reason,
  reversalDate
) {
  const requestValidation = validateReversalRequest(
    originalEntry,
    reason
  );

  if (!requestValidation.valid) {
    return {
      success: false,
      code: "REVERSAL_REQUEST_INVALID",
      message: "تعذر إنشاء القيد العكسي.",
      errors: requestValidation.errors
    };
  }

  const date = normalizeDate(reversalDate);

  if (!date) {
    return {
      success: false,
      code: "INVALID_REVERSAL_DATE",
      message: "تاريخ العكس غير صالح.",
      errors: []
    };
  }

  const lines = reverseLines(originalEntry.lines);

  const validation = validateJournalLines(lines);

  if (!validation.valid) {
    return {
      success: false,
      code: "REVERSAL_VALIDATION_FAILED",
      message: "القيد العكسي لم يجتز التحقق المحاسبي.",
      errors: validation.errors,
      totals: validation.totals
    };
  }

  const reversalId = createId();

  const reversalEntry = {
    id: reversalId,
    operationId: "journal_reversal",
    date,
    description: `قيد عكسي للقيد ${originalEntry.id}`,
    currency: originalEntry.currency || "SDG",
    status: "draft",
    entryType: "reversal",
    originalEntryId: originalEntry.id,
    reversalReason: reason.trim(),
    lines,
    totals: validation.totals,
    createdAt: new Date().toISOString()
  };

  return {
    success: true,
    code: "REVERSAL_CREATED",
    message: "تم إنشاء القيد العكسي كمسودة، وهو جاهز للمراجعة.",
    originalEntryId: originalEntry.id,
    reversalEntry
  };
}

export function linkReversalEntries(
  originalEntry,
  reversalEntry
) {
  if (!originalEntry || !reversalEntry) {
    return {
      success: false,
      code: "INVALID_ENTRIES",
      message: "بيانات القيود غير مكتملة."
    };
  }

  if (reversalEntry.entryType !== "reversal") {
    return {
      success: false,
      code: "NOT_A_REVERSAL",
      message: "القيد الثاني ليس قيداً عكسياً."
    };
  }

  if (reversalEntry.originalEntryId !== originalEntry.id) {
    return {
      success: false,
      code: "ENTRY_LINK_MISMATCH",
      message: "القيد العكسي لا يرتبط بهذا القيد الأصلي."
    };
  }

  if (originalEntry.reversalEntryId) {
    return {
      success: false,
      code: "ALREADY_LINKED",
      message: "القيد الأصلي مرتبط بقيد عكسي بالفعل."
    };
  }

  return {
    success: true,
    code: "REVERSAL_LINK_READY",
    originalEntryUpdate: {
      ...originalEntry,
      reversalEntryId: reversalEntry.id,
      reversalDate: reversalEntry.date,
      reversalReason: reversalEntry.reversalReason
    },
    reversalEntry
  };
}
