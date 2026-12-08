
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

function createIssue(code, message, field = null) {
  return {
    code,
    message,
    field
  };
}

function isValidDate(value) {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }

  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isValidAmount(value) {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0
  );
}

function roundAmount(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function calculateTotals(lines) {
  let debit = 0;
  let credit = 0;

  for (const journalLine of lines) {
    const amount = journalLine.amount;

    if (!isValidAmount(amount)) continue;

    if (journalLine.side === "debit") {
      debit += amount;
    }

    if (journalLine.side === "credit") {
      credit += amount;
    }
  }

  return {
    debit: roundAmount(debit),
    credit: roundAmount(credit),
    difference: roundAmount(debit - credit)
  };
}

export function validateJournalEntry(entry) {
  const errors = [];
  const warnings = [];

  if (!entry || typeof entry !== "object") {
    return {
      valid: false,
      errors: [
        createIssue(
          "INVALID_ENTRY",
          "بيانات القيد غير صالحة."
        )
      ],
      warnings,
      totals: {
        debit: 0,
        credit: 0,
        difference: 0
      }
    };
  }

  // =====================================
  // BASIC INFORMATION
  // =====================================

  if (!isValidDate(entry.date)) {
    errors.push(
      createIssue(
        "INVALID_DATE",
        "تاريخ القيد غير صالح.",
        "date"
      )
    );
  }

  if (
    typeof entry.description !== "string" ||
    !entry.description.trim()
  ) {
    errors.push(
      createIssue(
        "MISSING_DESCRIPTION",
        "يجب إدخال وصف للقيد.",
        "description"
      )
    );
  }

  // =====================================
  // JOURNAL LINES
  // =====================================

  if (!Array.isArray(entry.lines)) {
    errors.push(
      createIssue(
        "INVALID_LINES",
        "يجب أن تكون تفاصيل القيد قائمة صحيحة.",
        "lines"
      )
    );

    return {
      valid: false,
      errors,
      warnings,
      totals: {
        debit: 0,
        credit: 0,
        difference: 0
      }
    };
  }

  if (entry.lines.length < 2) {
    errors.push(
      createIssue(
        "INSUFFICIENT_LINES",
        "يجب أن يحتوي القيد على سطرين على الأقل.",
        "lines"
      )
    );
  }

  let validLines = 0;

  entry.lines.forEach((journalLine, index) => {
    const lineNumber = index + 1;

    if (
      !journalLine ||
      typeof journalLine !== "object"
    ) {
      errors.push(
        createIssue(
          "INVALID_LINE",
          `السطر رقم ${lineNumber} غير صالح.`,
          `lines.${index}`
        )
      );

      return;
    }

    let lineIsValid = true;

    // Account validation
    if (
      journalLine.accountId === undefined ||
      journalLine.accountId === null ||
      !String(journalLine.accountId).trim()
    ) {
      errors.push(
        createIssue(
          "MISSING_ACCOUNT",
          `يجب تحديد الحساب في السطر رقم ${lineNumber}.`,
          `lines.${index}.accountId`
        )
      );

      lineIsValid = false;
    } else {
      const account = getAccount(journalLine.accountId);

      if (!account) {
        errors.push(
          createIssue(
            "UNKNOWN_ACCOUNT",
            `الحساب في السطر رقم ${lineNumber} غير موجود.`,
            `lines.${index}.accountId`
          )
        );

        lineIsValid = false;
      } else if (!isPostingAccount(journalLine.accountId)) {
        errors.push(
          createIssue(
            "GROUP_ACCOUNT_NOT_ALLOWED",
            `الحساب في السطر رقم ${lineNumber} حساب تجميعي ولا يقبل الترحيل.`,
            `lines.${index}.accountId`
          )
        );

        lineIsValid = false;
      }
    }

    // Debit / Credit validation
    if (!VALID_SIDES.includes(journalLine.side)) {
      errors.push(
        createIssue(
          "INVALID_SIDE",
          `يجب تحديد طبيعة السطر رقم ${lineNumber}: مدين أو دائن.`,
          `lines.${index}.side`
        )
      );

      lineIsValid = false;
    }

    // Amount validation
    if (!isValidAmount(journalLine.amount)) {
      errors.push(
        createIssue(
          "INVALID_AMOUNT",
          `المبلغ في السطر رقم ${lineNumber} يجب أن يكون رقماً أكبر من صفر.`,
          `lines.${index}.amount`
        )
      );

      lineIsValid = false;
    }

    if (lineIsValid) {
      validLines++;
    }
  });

  // =====================================
  // BALANCE VALIDATION
  // =====================================

  const totals = calculateTotals(entry.lines);

  if (validLines >= 2) {
    if (totals.debit !== totals.credit) {
      errors.push(
        createIssue(
          "UNBALANCED_ENTRY",
          "القيد غير متوازن: إجمالي المدين لا يساوي إجمالي الدائن.",
          "lines"
        )
      );
    }
  }

  // =====================================
  // RESULT
  // =====================================

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    totals
  };
}

export function validateJournalLines(lines) {
  return validateJournalEntry({
    date: "2000-01-01",
    description: "فحص تفاصيل القيد",
    lines
  });
}

export function getJournalTotals(lines) {
  if (!Array.isArray(lines)) {
    return {
      debit: 0,
      credit: 0,
      difference: 0
    };
  }

  return calculateTotals(lines);
}

export function isJournalBalanced(lines) {
  const totals = getJournalTotals(lines);

  return (
    totals.debit > 0 &&
    totals.debit === totals.credit
  );
}
