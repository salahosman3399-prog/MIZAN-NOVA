
/* =========================================
   MIZAN NOVA
   JOURNAL VALIDATOR
   ========================================= */

import {
  getAccount,
  isPostingAccount
} from "./accounts-catalog.js";

const VALID_SIDES = Object.freeze([
  "debit",
  "credit"
]);

function toAmountInMinorUnits(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return Math.round(amount * 100);
}

export function calculateJournalTotals(lines = []) {
  let debit = 0;
  let credit = 0;

  for (const line of lines) {
    const amount = toAmountInMinorUnits(line.amount);

    if (amount === null) continue;

    if (line.side === "debit") {
      debit += amount;
    } else if (line.side === "credit") {
      credit += amount;
    }
  }

  return {
    debit: debit / 100,
    credit: credit / 100,
    difference: Math.abs(debit - credit) / 100,
    balanced: debit === credit
  };
}

export function isJournalBalanced(lines = []) {
  if (!Array.isArray(lines) || lines.length < 2) {
    return false;
  }

  const totals = calculateJournalTotals(lines);

  return totals.balanced &&
    totals.debit > 0 &&
    totals.credit > 0;
}

export function validateJournalLines(lines) {
  const errors = [];

  if (!Array.isArray(lines)) {
    return {
      valid: false,
      code: "INVALID_LINES",
      message: "بيانات أسطر القيد غير صحيحة.",
      errors,
      totals: null
    };
  }

  if (lines.length < 2) {
    errors.push({
      code: "INSUFFICIENT_LINES",
      message: "يجب أن يحتوي القيد على سطرين على الأقل."
    });
  }

  let debit = 0;
  let credit = 0;

  lines.forEach((line, index) => {
    const lineNumber = index + 1;

    if (!line || typeof line !== "object") {
      errors.push({
        code: "INVALID_LINE",
        line: lineNumber,
        message: "بيانات هذا السطر غير صحيحة."
      });

      return;
    }

    // Validate account
    const accountId = String(line.accountId ?? "");
    const account = getAccount(accountId);

    if (!account) {
      errors.push({
        code: "ACCOUNT_NOT_FOUND",
        line: lineNumber,
        message: `الحساب في السطر ${lineNumber} غير موجود.`
      });
    } else if (!isPostingAccount(accountId)) {
      errors.push({
        code: "GROUP_ACCOUNT",
        line: lineNumber,
        message: `لا يمكن الترحيل إلى حساب تجميعي في السطر ${lineNumber}.`
      });
    }

    // Validate debit / credit side
    if (!VALID_SIDES.includes(line.side)) {
      errors.push({
        code: "INVALID_SIDE",
        line: lineNumber,
        message: `يجب تحديد مدين أو دائن في السطر ${lineNumber}.`
      });
    }

    // Validate amount
    const amount = toAmountInMinorUnits(line.amount);

    if (amount === null) {
      errors.push({
        code: "INVALID_AMOUNT",
        line: lineNumber,
        message: `المبلغ في السطر ${lineNumber} يجب أن يكون أكبر من صفر.`
      });

      return;
    }

    if (line.side === "debit") {
      debit += amount;
    } else if (line.side === "credit") {
      credit += amount;
    }
  });

  const totals = {
    debit: debit / 100,
    credit: credit / 100,
    difference: Math.abs(debit - credit) / 100,
    balanced: debit === credit
  };

  if (debit === 0) {
    errors.push({
      code: "NO_DEBIT",
      message: "القيد لا يحتوي على مبالغ مدينة."
    });
  }

  if (credit === 0) {
    errors.push({
      code: "NO_CREDIT",
      message: "القيد لا يحتوي على مبالغ دائنة."
    });
  }

  if (debit !== credit) {
    errors.push({
      code: "UNBALANCED_JOURNAL",
      message: "إجمالي المدين لا يساوي إجمالي الدائن."
    });
  }

  return {
    valid: errors.length === 0,
    code: errors.length === 0
      ? "JOURNAL_VALID"
      : "JOURNAL_INVALID",
    message: errors.length === 0
      ? "القيد متوازن وصالح من حيث الحسابات والمبالغ."
      : "القيد يحتاج إلى تصحيح قبل المتابعة.",
    errors,
    totals
  };
}
