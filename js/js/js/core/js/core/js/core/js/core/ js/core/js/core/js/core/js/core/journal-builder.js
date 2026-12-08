
/* =========================================
   MIZAN NOVA
   JOURNAL BUILDER
   ========================================= */

import {
  getAccountingRule,
  RULE_MODES
} from "./accounting-rules.js";

import {
  getAccount
} from "./accounts-catalog.js";

import {
  validateJournalLines
} from "./journal-validator.js";

function createId() {
  return "MN-" +
    Date.now().toString(36).toUpperCase() +
    "-" +
    Math.random().toString(36).slice(2, 8).toUpperCase();
}

function normalizeAmount(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return Math.round(amount * 100) / 100;
}

function resolveLineAccount(line, data) {
  if (line.accountId) {
    return line.accountId;
  }

  if (line.accountRole) {
    return data[line.accountRole] || null;
  }

  return null;
}

function resolveLineAmount(line, data) {
  if (line.amount === "amount") {
    return normalizeAmount(data.amount);
  }

  if (line.amount === "taxAmount") {
    return normalizeAmount(data.taxAmount);
  }

  if (line.amount === "totalAmount") {
    return normalizeAmount(data.totalAmount);
  }

  if (typeof line.amount === "number") {
    return normalizeAmount(line.amount);
  }

  return null;
}

function validateRequiredFields(rule, data) {
  const missing = [];

  for (const field of rule.requires || []) {
    if (
      data[field] === undefined ||
      data[field] === null ||
      data[field] === ""
    ) {
      missing.push(field);
    }
  }

  return missing;
}

function validateRuleAccounts(rule, data) {
  const errors = [];

  for (const line of rule.lines || []) {
    const accountId = resolveLineAccount(line, data);

    if (!accountId) {
      errors.push({
        code: "ACCOUNT_REQUIRED",
        field: line.accountRole || "accountId",
        message: "يجب تحديد الحساب المطلوب للعملية."
      });

      continue;
    }

    const account = getAccount(accountId);

    if (!account) {
      errors.push({
        code: "ACCOUNT_NOT_FOUND",
        accountId,
        message: "الحساب المحدد غير موجود في دليل الحسابات."
      });
    }
  }

  return errors;
}

function buildLines(rule, data) {
  return (rule.lines || []).map((line, index) => {
    const accountId = resolveLineAccount(line, data);
    const amount = resolveLineAmount(line, data);
    const account = getAccount(accountId);

    return {
      lineId: `${index + 1}`,
      accountId: String(accountId),
      accountCode: account ? account.code : null,
      accountName: account ? account.name : null,
      side: line.side,
      amount,
      description: data.description || ""
    };
  });
}

export function buildJournalEntry(operationId, data = {}) {
  const rule = getAccountingRule(operationId);

  if (!rule) {
    return {
      success: false,
      code: "RULE_NOT_FOUND",
      message: "لا توجد معالجة محاسبية معرفة لهذه العملية.",
      errors: []
    };
  }

  if (rule.mode !== RULE_MODES.TEMPLATE &&
      rule.mode !== RULE_MODES.DYNAMIC) {
    return {
      success: false,
      code: "SPECIAL_PROCESSING_REQUIRED",
      message: "هذه العملية تحتاج إلى معالجة محاسبية خاصة لم تُنفذ بعد.",
      mode: rule.mode,
      requirements: rule.requires || [],
      errors: []
    };
  }

  const missingFields = validateRequiredFields(rule, data);

  if (missingFields.length > 0) {
    return {
      success: false,
      code: "MISSING_FIELDS",
      message: "يرجى استكمال البيانات المطلوبة للعملية.",
      missingFields,
      errors: []
    };
  }

  const accountErrors = validateRuleAccounts(rule, data);

  if (accountErrors.length > 0) {
    return {
      success: false,
      code: "INVALID_ACCOUNTS",
      message: "تعذر تحديد الحسابات اللازمة لإنشاء القيد.",
      errors: accountErrors
    };
  }

  const lines = buildLines(rule, data);

  const invalidAmounts = lines.some(
    line => line.amount === null
  );

  if (invalidAmounts) {
    return {
      success: false,
      code: "INVALID_AMOUNT",
      message: "توجد مبالغ غير صحيحة أو مفقودة.",
      errors: []
    };
  }

  const validation = validateJournalLines(lines);

  if (!validation.valid) {
    return {
      success: false,
      code: "JOURNAL_VALIDATION_FAILED",
      message: validation.message,
      errors: validation.errors,
      totals: validation.totals
    };
  }

  const entry = {
    id: createId(),
    operationId,
    date: data.date || new Date().toISOString().slice(0, 10),
    description: data.description || rule.description,
    currency: data.currency || "SDG",
    status: "draft",
    entryType: "normal",
    lines,
    totals: validation.totals,
    createdAt: new Date().toISOString()
  };

  return {
    success: true,
    code: "JOURNAL_CREATED",
    message: "تم إنشاء القيد بنجاح، وهو جاهز للمراجعة.",
    entry
  };
}
