
/*
 * MIZAN NOVA
 * File: js/core/closing-engine.js
 * Purpose: Accounting period closing entries.
 */

import {
  getPostingAccounts,
  getAccount
} from "./accounts-catalog.js";

import {
  validateJournalEntry
} from "./journal-validator.js";

import {
  getPostedLedgerSource
} from "./ledger-engine.js";

import {
  getAccountingPeriods,
  getAccountingPeriodById
} from "./period-manager.js";

/* =================================
   UTILITIES
================================= */

function createId() {
  return (
    "CLOSE-" +
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 8)
  );
}

function round(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getEntryId(entry) {
  return entry?.id || entry?.entryId || null;
}

function getLineEntryId(line) {
  return line?.entryId || line?.EntryID || null;
}

function getAccountId(line) {
  return line?.accountId || line?.AccountID || null;
}

function getSide(line) {
  const side = String(
    line?.side || line?.type || line?.nature || ""
  ).toLowerCase();

  if (["debit", "مدين", "dr"].includes(side)) return "debit";
  if (["credit", "دائن", "cr"].includes(side)) return "credit";

  return null;
}

function getAmount(line) {
  const amount = Number(line?.amount);

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("توجد قيمة مالية غير صحيحة.");
  }

  return amount;
}

function getDate(entry) {
  return entry?.date || entry?.entryDate || "";
}

function getAccountCategory(account) {
  const type = String(account?.type || "").toLowerCase();

  if (["revenue", "income", "revenues", "إيرادات", "الإيرادات"].includes(type)) {
    return "revenue";
  }

  if (["expense", "expenses", "مصروفات", "المصروفات"].includes(type)) {
    return "expense";
  }

  if (["equity", "owner_equity", "حقوق الملكية", "رأس المال"].includes(type)) {
    return "equity";
  }

  return null;
}

function getNormalSide(category) {
  return category === "revenue" ? "credit" : "debit";
}

/* =================================
   PERIOD VALIDATION
================================= */

function validateClosingPeriod(periodId) {
  if (!periodId) {
    throw new Error("يجب تحديد الفترة المحاسبية.");
  }

  const period = getAccountingPeriodById(periodId);

  if (!period) {
    throw new Error("الفترة المحاسبية غير موجودة.");
  }

  if (period.status !== "open") {
    throw new Error("الفترة المحاسبية مغلقة بالفعل.");
  }

  return period;
}

/* =================================
   COLLECT PERIOD BALANCES
================================= */

export async function getClosingBalances(periodId) {
  const period = getAccountingPeriodById(periodId);

  if (!period) {
    throw new Error("الفترة المحاسبية غير موجودة.");
  }

  const { entries, lines } = await getPostedLedgerSource();

  const periodEntries = entries.filter(entry => {
    const date = getDate(entry);

    return (
      date >= period.startDate &&
      date <= period.endDate
    );
  });

  const periodEntryIds = new Set(
    periodEntries.map(getEntryId)
  );

  const periodLines = lines.filter(line =>
    periodEntryIds.has(getLineEntryId(line))
  );

  const balances = new Map();

  for (const line of periodLines) {
    const accountId = getAccountId(line);
    const account = getAccount(accountId);

    if (!account) {
      throw new Error(
        `الحساب ${accountId} غير موجود.`
      );
    }

    const category = getAccountCategory(account);

    if (!category) continue;

    const side = getSide(line);

    if (!side) {
      throw new Error("طبيعة أحد أسطر القيد غير صحيحة.");
    }

    const amount = getAmount(line);

    if (!balances.has(accountId)) {
      balances.set(accountId, {
        accountId,
        accountCode: account.code,
        accountName: account.name,
        category,
        debit: 0,
        credit: 0
      });
    }

    const balance = balances.get(accountId);

    if (side === "debit") {
      balance.debit += amount;
    } else {
      balance.credit += amount;
    }
  }

  return [...balances.values()].map(item => ({
    ...item,
    debit: round(item.debit),
    credit: round(item.credit),
    net: round(item.debit - item.credit)
  }));
}

/* =================================
   PREVIEW CLOSING RESULT
================================= */

export async function previewPeriodClosing(periodId) {
  const period = validateClosingPeriod(periodId);

  const balances = await getClosingBalances(periodId);

  const revenues = balances.filter(
    item => item.category === "revenue"
  );

  const expenses = balances.filter(
    item => item.category === "expense"
  );

  const totalRevenue = round(
    revenues.reduce(
      (sum, item) => sum + item.credit - item.debit,
      0
    )
  );

  const totalExpenses = round(
    expenses.reduce(
      (sum, item) => sum + item.debit - item.credit,
      0
    )
  );

  const netIncome = round(
    totalRevenue - totalExpenses
  );

  return {
    periodId: period.id,
    periodName: period.name,
    startDate: period.startDate,
    endDate: period.endDate,
    revenues,
    expenses,
    totalRevenue,
    totalExpenses,
    netIncome,
    result: netIncome >= 0 ? "profit" : "loss"
  };
}

/* =================================
   CREATE CLOSING ENTRY
================================= */

export async function createClosingEntry(
  periodId,
  retainedEarningsAccountId
) {
  const preview = await previewPeriodClosing(periodId);

  if (!retainedEarningsAccountId) {
    throw new Error("يجب تحديد حساب نتيجة النشاط.");
  }

  const retainedAccount = getAccount(
    retainedEarningsAccountId
  );

  if (!retainedAccount) {
    throw new Error("حساب نتيجة النشاط غير موجود.");
  }

  const lines = [];

  for (const account of preview.revenues) {
    const balance = round(account.credit - account.debit);

    if (balance <= 0) continue;

    lines.push({
      accountId: account.accountId,
      side: "debit",
      amount: balance,
      description: "إقفال حساب الإيرادات"
    });
  }

  for (const account of preview.expenses) {
    const balance = round(account.debit - account.credit);

    if (balance <= 0) continue;

    lines.push({
      accountId: account.accountId,
      side: "credit",
      amount: balance,
      description: "إقفال حساب المصروفات"
    });
  }

  if (preview.netIncome > 0) {
    lines.push({
      accountId: retainedEarningsAccountId,
      side: "credit",
      amount: preview.netIncome,
      description: "ترحيل صافي الربح"
    });
  } else if (preview.netIncome < 0) {
    lines.push({
      accountId: retainedEarningsAccountId,
      side: "debit",
      amount: Math.abs(preview.netIncome),
      description: "ترحيل صافي الخسارة"
    });
  }

  if (lines.length < 2) {
    throw new Error("لا توجد أرصدة كافية لإنشاء قيد الإقفال.");
  }

  const entry = {
    id: createId(),
    date: preview.endDate,
    description: `قيد إقفال الفترة ${preview.periodName}`,
    entryType: "closing",
    periodId,
    status: "draft",
    createdAt: new Date().toISOString(),
    lines
  };

  const validation = validateJournalEntry(entry);

  if (!validation.valid) {
    throw new Error(
      validation.message || "قيد الإقفال غير متوازن."
    );
  }

  return {
    ...entry,
    closingSummary: {
      totalRevenue: preview.totalRevenue,
      totalExpenses: preview.totalExpenses,
      netIncome: preview.netIncome
    }
  };
}

/* =================================
   CHECK CLOSING STATUS
================================= */

export function getClosingEligibility(periodId) {
  const period = getAccountingPeriodById(periodId);

  if (!period) {
    return {
      allowed: false,
      reason: "الفترة المحاسبية غير موجودة."
    };
  }

  if (period.status !== "open") {
    return {
      allowed: false,
      reason: "الفترة المحاسبية مغلقة."
    };
  }

  return {
    allowed: true,
    reason: "الفترة مفتوحة ويمكن إعداد قيد الإقفال."
  };
}

/* =================================
   PERIOD LIST
================================= */

export function getPeriodsAvailableForClosing() {
  return getAccountingPeriods().filter(
    period => period.status === "open"
  );
}
