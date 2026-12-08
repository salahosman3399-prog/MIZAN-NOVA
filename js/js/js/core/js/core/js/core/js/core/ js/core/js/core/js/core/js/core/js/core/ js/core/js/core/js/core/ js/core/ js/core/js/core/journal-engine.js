
/* =========================================
   MIZAN NOVA
   JOURNAL ENGINE
   ========================================= */

import {
  getOperation
} from "./operations-catalog.js";

import {
  getAccount,
  isPostingAccount
} from "./accounts-catalog.js";

import {
  getAccountingRule
} from "./accounting-rules.js";

import {
  validateJournalEntry
} from "./journal-validator.js";

// =====================================
// HELPERS
// =====================================

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 9)}`;
}

function roundAmount(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function makeError(code, message, details = null) {
  return {
    code,
    message,
    details
  };
}

function isPositiveAmount(value) {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0
  );
}

function getSelectedAccountId(sourceLine, inputLine) {
  return (
    inputLine.accountId ??
    sourceLine.accountId ??
    null
  );
}

function getSelectedAmount(sourceLine, inputLine, input) {
  if (
    inputLine.amount !== undefined &&
    inputLine.amount !== null
  ) {
    return inputLine.amount;
  }

  const amountKey = sourceLine.amountKey || "amount";

  if (
    input[amountKey] !== undefined &&
    input[amountKey] !== null
  ) {
    return input[amountKey];
  }

  return null;
}

function getInputLines(input) {
  return Array.isArray(input.lines)
    ? input.lines
    : [];
}

// =====================================
// ACCOUNT CHECK
// =====================================

function validateSelectedAccount(
  accountId,
  sourceLine
) {
  const account = getAccount(accountId);

  if (!account) {
    return makeError(
      "UNKNOWN_ACCOUNT",
      "الحساب المحدد غير موجود."
    );
  }

  if (!isPostingAccount(accountId)) {
    return makeError(
      "GROUP_ACCOUNT_NOT_ALLOWED",
      "لا يمكن استخدام الحساب التجميعي في القيد."
    );
  }

  if (
    sourceLine.accountType &&
    account.type !== sourceLine.accountType
  ) {
    return makeError(
      "ACCOUNT_TYPE_MISMATCH",
      "نوع الحساب المحدد لا يتوافق مع طبيعة هذا السطر."
    );
  }

  return null;
}

// =====================================
// NORMAL RULE ENGINE
// =====================================

function buildRuleLines(rule, input) {
  const suppliedLines = getInputLines(input);
  const result = [];

  if (!Array.isArray(rule.lines)) {
    return {
      success: false,
      error: makeError(
        "INVALID_RULE",
        "تعريف القاعدة المحاسبية غير صالح."
      )
    };
  }

  if (suppliedLines.length > 0) {
    if (suppliedLines.length !== rule.lines.length) {
      return {
        success: false,
        error: makeError(
          "LINE_COUNT_MISMATCH",
          "عدد الأسطر المدخلة لا يتوافق مع قاعدة العملية."
        )
      };
    }
  }

  for (let index = 0; index < rule.lines.length; index++) {
    const sourceLine = rule.lines[index];
    const inputLine = suppliedLines[index] || {};

    const accountId = getSelectedAccountId(
      sourceLine,
      inputLine
    );

    if (!accountId) {
      return {
        success: false,
        error: makeError(
          "ACCOUNT_SELECTION_REQUIRED",
          `يجب اختيار الحساب للسطر رقم ${index + 1}.`
        )
      };
    }

    const accountError = validateSelectedAccount(
      accountId,
      sourceLine
    );

    if (accountError) {
      return {
        success: false,
        error: accountError
      };
    }

    const amount = getSelectedAmount(
      sourceLine,
      inputLine,
      input
    );

    if (!isPositiveAmount(amount)) {
      return {
        success: false,
        error: makeError(
          "INVALID_AMOUNT",
          `المبلغ في السطر رقم ${index + 1} غير صالح.`
        )
      };
    }

    result.push({
      accountId: String(accountId),
      accountName: getAccount(accountId).name,
      side: sourceLine.side,
      amount: roundAmount(amount),
      description:
        inputLine.description ||
        sourceLine.label ||
        ""
    });
  }

  return {
    success: true,
    lines: result
  };
}

// =====================================
// COMPOUND JOURNAL ENGINE
// =====================================

function buildCompoundLines(input) {
  if (!Array.isArray(input.lines) || input.lines.length < 2) {
    return {
      success: false,
      error: makeError(
        "INVALID_COMPOUND_LINES",
        "القيد المركب يحتاج إلى سطرين على الأقل."
      )
    };
  }

  const result = [];

  for (let index = 0; index < input.lines.length; index++) {
    const item = input.lines[index];

    if (!item || typeof item !== "object") {
      return {
        success: false,
        error: makeError(
          "INVALID_LINE",
          `السطر رقم ${index + 1} غير صالح.`
        )
      };
    }

    if (!item.accountId) {
      return {
        success: false,
        error: makeError(
          "ACCOUNT_SELECTION_REQUIRED",
          `اختر الحساب للسطر رقم ${index + 1}.`
        )
      };
    }

    const accountError = validateSelectedAccount(
      item.accountId,
      {}
    );

    if (accountError) {
      return {
        success: false,
        error: accountError
      };
    }

    if (!["debit", "credit"].includes(item.side)) {
      return {
        success: false,
        error: makeError(
          "INVALID_SIDE",
          `حدد مدين أو دائن للسطر رقم ${index + 1}.`
        )
      };
    }

    if (!isPositiveAmount(item.amount)) {
      return {
        success: false,
        error: makeError(
          "INVALID_AMOUNT",
          `المبلغ في السطر رقم ${index + 1} غير صالح.`
        )
      };
    }

    const account = getAccount(item.accountId);

    result.push({
      accountId: String(item.accountId),
      accountName: account.name,
      side: item.side,
      amount: roundAmount(item.amount),
      description: item.description || ""
    });
  }

  return {
    success: true,
    lines: result
  };
}

// =====================================
// JOURNAL TOTALS
// =====================================

function calculateJournalTotals(lines) {
  let debit = 0;
  let credit = 0;

  for (const item of lines) {
    if (item.side === "debit") {
      debit += item.amount;
    } else if (item.side === "credit") {
      credit += item.amount;
    }
  }

  debit = roundAmount(debit);
  credit = roundAmount(credit);

  return {
    debit,
    credit,
    difference: roundAmount(debit - credit)
  };
}

// =====================================
// CREATE JOURNAL ENTRY
// =====================================

export function createJournalEntry(input) {
  if (!input || typeof input !== "object") {
    return {
      success: false,
      error: makeError(
        "INVALID_INPUT",
        "بيانات العملية غير صالحة."
      )
    };
  }

  if (
    typeof input.date !== "string" ||
    !input.date.trim()
  ) {
    return {
      success: false,
      error: makeError(
        "MISSING_DATE",
        "يجب إدخال تاريخ العملية."
      )
    };
  }

  if (
    typeof input.description !== "string" ||
    !input.description.trim()
  ) {
    return {
      success: false,
      error: makeError(
        "MISSING_DESCRIPTION",
        "يجب إدخال وصف العملية."
      )
    };
  }

  let builtLines;

  // ===================================
  // COMPOUND JOURNAL
  // ===================================

  if (input.mode === "compound") {
    builtLines = buildCompoundLines(input);
  }

  // ===================================
  // OPERATION-BASED JOURNAL
  // ===================================

  else {
    if (!input.groupId || !input.operationId) {
      return {
        success: false,
        error: makeError(
          "MISSING_OPERATION",
          "يجب تحديد مجموعة العملية والعملية."
        )
      };
    }

    const operation = getOperation(
      input.groupId,
      input.operationId
    );

    if (!operation) {
      return {
        success: false,
        error: makeError(
          "UNKNOWN_OPERATION",
          "العملية المحددة غير موجودة في دليل العمليات."
        )
      };
    }

    const accountingRule = getAccountingRule(
      input.operationId
    );

    if (!accountingRule) {
      return {
        success: false,
        error: makeError(
          "MISSING_ACCOUNTING_RULE",
          "لا توجد قاعدة محاسبية لهذه العملية."
        )
      };
    }

    if (accountingRule.lines.length === 0) {
      return {
        success: false,
        error: makeError(
          "SPECIAL_PROCESS_REQUIRED",
          "هذه العملية تحتاج إلى معالجة خاصة ولا ينشئها المحرك العام."
        )
      };
    }

    builtLines = buildRuleLines(
      accountingRule,
      input
    );
  }

  if (!builtLines.success) {
    return {
      success: false,
      error: builtLines.error
    };
  }

  const journalEntry = {
    id: createId("JE"),
    date: input.date,
    description: input.description.trim(),
    operationId: input.operationId || null,
    groupId: input.groupId || null,
    mode: input.mode === "compound"
      ? "compound"
      : "operation",
    currency: input.currency || "SDG",
    status: "draft",
    createdAt: new Date().toISOString(),
    lines: builtLines.lines
  };

  // ===================================
  // VALIDATION
  // ===================================

  const validation = validateJournalEntry(
    journalEntry
  );

  if (!validation.valid) {
    return {
      success: false,
      error: makeError(
        "JOURNAL_VALIDATION_FAILED",
        "فشل التحقق من القيد المحاسبي.",
        validation.errors
      ),
      validation
    };
  }

  journalEntry.totals = calculateJournalTotals(
    journalEntry.lines
  );

  return {
    success: true,
    journalEntry,
    validation
  };
}

// =====================================
// REVERSE JOURNAL ENTRY
// =====================================

export function createReversalEntry(
  originalEntry,
  reason,
  reversalDate
) {
  if (
    !originalEntry ||
    !Array.isArray(originalEntry.lines)
  ) {
    return {
      success: false,
      error: makeError(
        "INVALID_ORIGINAL_ENTRY",
        "القيد الأصلي غير صالح."
      )
    };
  }

  if (originalEntry.status !== "posted") {
    return {
      success: false,
      error: makeError(
        "ENTRY_NOT_POSTED",
        "لا يمكن عكس قيد لم يتم ترحيله."
      )
    };
  }

  if (originalEntry.reversalEntryId) {
    return {
      success: false,
      error: makeError(
        "ALREADY_REVERSED",
        "تم عكس هذا القيد مسبقاً."
      )
    };
  }

  if (
    typeof reason !== "string" ||
    !reason.trim()
  ) {
    return {
      success: false,
      error: makeError(
        "MISSING_REVERSAL_REASON",
        "يجب توضيح سبب عكس القيد."
      )
    };
  }

  if (
    typeof reversalDate !== "string" ||
    !reversalDate.trim()
  ) {
    return {
      success: false,
      error: makeError(
        "MISSING_REVERSAL_DATE",
        "يجب تحديد تاريخ القيد العكسي."
      )
    };
  }

  const reversalLines = originalEntry.lines.map(item => ({
    accountId: item.accountId,
    accountName: item.accountName,
    side: item.side === "debit"
      ? "credit"
      : "debit",
    amount: item.amount,
    description: `عكس: ${item.description || ""}`
  }));

  const reversalEntry = {
    id: createId("REV"),
    date: reversalDate,
    description: `قيد عكسي للقيد ${originalEntry.id}`,
    operationId: null,
    groupId: null,
    mode: "reversal",
    currency: originalEntry.currency || "SDG",
    status: "draft",
    entryType: "reversal",
    originalEntryId: originalEntry.id,
    reversalReason: reason.trim(),
    createdAt: new Date().toISOString(),
    lines: reversalLines
  };

  const validation = validateJournalEntry(
    reversalEntry
  );

  if (!validation.valid) {
    return {
      success: false,
      error: makeError(
        "REVERSAL_VALIDATION_FAILED",
        "فشل التحقق من القيد العكسي.",
        validation.errors
      ),
      validation
    };
  }

  reversalEntry.totals = calculateJournalTotals(
    reversalLines
  );

  return {
    success: true,
    journalEntry: reversalEntry,
    validation
  };
}
