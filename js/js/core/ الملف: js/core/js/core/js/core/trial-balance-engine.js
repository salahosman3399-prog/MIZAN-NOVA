
/*
 * MIZAN NOVA
 * File: js/core/trial-balance-engine.js
 * Purpose: Trial balance calculations.
 */

import {
  dbGetAll
} from "../db.js";

import {
  getAccount,
  getPostingAccounts
} from "./accounts-catalog.js";

/* =================================
   INTERNAL UTILITIES
================================= */

function getEntryId(entry) {
  return entry?.id || entry?.entryId || entry?.EntryID || null;
}

function getLineEntryId(line) {
  return line?.entryId || line?.EntryID || line?.entryID || null;
}

function getLineAccountId(line) {
  return line?.accountId || line?.AccountID || null;
}

function getLineSide(line) {
  const side = String(
    line?.side || line?.type || line?.nature || ""
  ).toLowerCase();

  if (["debit", "مدين", "dr"].includes(side)) {
    return "debit";
  }

  if (["credit", "دائن", "cr"].includes(side)) {
    return "credit";
  }

  return null;
}

function getLineAmount(line) {
  const amount = Number(line?.amount);

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("توجد قيمة مالية غير صحيحة في أحد القيود.");
  }

  return amount;
}

function roundAmount(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isValidDateString(date) {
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

function getEntryDate(entry) {
  return entry?.date || entry?.entryDate || "";
}

function getAccountInfo(accountId) {
  const account = getAccount(accountId);

  if (!account) {
    throw new Error(
      `الحساب ${accountId} غير موجود في دليل الحسابات.`
    );
  }

  return account;
}

/* =================================
   LOAD POSTED DATA
================================= */

export async function getTrialBalanceSource(options = {}) {
  const [entries, lines] = await Promise.all([
    dbGetAll("journalEntries"),
    dbGetAll("journalLines")
  ]);

  const postedEntries = (entries || [])
    .filter(entry => {
      if (entry.status !== "posted") return false;

      const date = getEntryDate(entry);

      if (options.asOfDate && date > options.asOfDate) {
        return false;
      }

      if (options.startDate && date < options.startDate) {
        return false;
      }

      if (options.endDate && date > options.endDate) {
        return false;
      }

      return true;
    });

  const postedIds = new Set(
    postedEntries.map(getEntryId)
  );

  const postedLines = (lines || []).filter(line =>
    postedIds.has(getLineEntryId(line))
  );

  return {
    entries: postedEntries,
    lines: postedLines
  };
}

/* =================================
   BUILD TRIAL BALANCE
================================= */

/*
 * openingBalances:
 * Optional object keyed by account ID.
 *
 * Positive value = opening debit balance.
 * Negative value = opening credit balance.
 *
 * These values are supplied by the caller.
 */

export async function buildTrialBalance(options = {}) {
  const { startDate, endDate, asOfDate } = options;

  if (startDate && !isValidDateString(startDate)) {
    throw new Error("تاريخ بداية ميزان المراجعة غير صحيح.");
  }

  if (endDate && !isValidDateString(endDate)) {
    throw new Error("تاريخ نهاية ميزان المراجعة غير صحيح.");
  }

  if (asOfDate && !isValidDateString(asOfDate)) {
    throw new Error("تاريخ ميزان المراجعة غير صحيح.");
  }

  if (startDate && endDate && startDate > endDate) {
    throw new Error("تاريخ البداية يتجاوز تاريخ النهاية.");
  }

  if (asOfDate && (startDate || endDate)) {
    throw new Error(
      "اختر تاريخاً محدداً أو نطاقاً زمنياً، وليس الاثنين معاً."
    );
  }

  const { entries, lines } = await getTrialBalanceSource({
    startDate,
    endDate,
    asOfDate
  });

  const accounts = getPostingAccounts();

  if (!Array.isArray(accounts)) {
    throw new Error("تعذر تحميل دليل الحسابات.");
  }

  const accountMap = new Map();

  for (const account of accounts) {
    accountMap.set(account.id, {
      account,
      debit: 0,
      credit: 0
    });
  }

  for (const line of lines) {
    const accountId = getLineAccountId(line);

    if (!accountId) {
      throw new Error("يوجد سطر قيد دون حساب محدد.");
    }

    const account = getAccountInfo(accountId);

    if (!accountMap.has(accountId)) {
      throw new Error(
        `الحساب ${account.name} ليس حساباً قابلاً للترحيل.`
      );
    }

    const side = getLineSide(line);

    if (!side) {
      throw new Error(
        "يوجد سطر قيد دون تحديد المدين أو الدائن."
      );
    }

    const amount = getLineAmount(line);

    const record = accountMap.get(accountId);

    if (side === "debit") {
      record.debit += amount;
    } else {
      record.credit += amount;
    }
  }

  const openingBalances = options.openingBalances || {};

  const rows = [];

  let totalDebit = 0;
  let totalCredit = 0;

  for (const [accountId, record] of accountMap) {
    const openingBalance = Number(
      openingBalances[accountId] || 0
    );

    if (!Number.isFinite(openingBalance)) {
      throw new Error(
        `الرصيد الافتتاحي للحساب ${accountId} غير صحيح.`
      );
    }

    const accountDebit =
      record.debit + Math.max(openingBalance, 0);

    const accountCredit =
      record.credit + Math.max(-openingBalance, 0);

    const netBalance = accountDebit - accountCredit;

    const debitBalance = Math.max(netBalance, 0);
    const creditBalance = Math.max(-netBalance, 0);

    totalDebit += debitBalance;
    totalCredit += creditBalance;

    rows.push({
      accountId,
      accountCode: record.account.code,
      accountName: record.account.name,
      accountType: record.account.type,
      totalDebit: roundAmount(accountDebit),
      totalCredit: roundAmount(accountCredit),
      debitBalance: roundAmount(debitBalance),
      creditBalance: roundAmount(creditBalance)
    });
  }

  const difference = roundAmount(
    totalDebit - totalCredit
  );

  return {
    generatedAt: new Date().toISOString(),
    startDate: startDate || null,
    endDate: endDate || null,
    asOfDate: asOfDate || null,
    entryCount: entries.length,
    accountCount: rows.length,
    rows,
    totals: {
      debit: roundAmount(totalDebit),
      credit: roundAmount(totalCredit),
      difference: roundAmount(Math.abs(difference))
    },
    balanced: Math.abs(difference) < 0.01
  };
}

/* =================================
   ACCOUNT TRIAL BALANCE
================================= */

export async function getAccountTrialBalance(accountId, options = {}) {
  if (!accountId) {
    throw new Error("معرّف الحساب غير موجود.");
  }

  const trialBalance = await buildTrialBalance(options);

  const row = trialBalance.rows.find(
    item => item.accountId === accountId
  );

  if (!row) {
    throw new Error("الحساب غير موجود في ميزان المراجعة.");
  }

  return row;
}

/* =================================
   BALANCE CHECK
================================= */

export async function checkTrialBalance(options = {}) {
  const trialBalance = await buildTrialBalance(options);

  return {
    balanced: trialBalance.balanced,
    totalDebit: trialBalance.totals.debit,
    totalCredit: trialBalance.totals.credit,
    difference: trialBalance.totals.difference,
    accountCount: trialBalance.accountCount
  };
}
