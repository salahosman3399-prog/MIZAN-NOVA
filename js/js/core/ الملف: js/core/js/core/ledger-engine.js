
/*
 * MIZAN NOVA
 * File: js/core/ledger-engine.js
 * Purpose: General ledger calculations from posted journal entries.
 */

import {
  dbGetAll
} from "../db.js";

import {
  getAccount,
  getAccountNormalBalance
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

function getLineAmount(line) {
  const amount = Number(line?.amount);

  return Number.isFinite(amount) && amount >= 0
    ? amount
    : 0;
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

function getEntryDate(entry) {
  return entry?.date || entry?.entryDate || "";
}

function getEntryDescription(entry) {
  return entry?.description || entry?.narration || "";
}

function compareEntries(first, second) {
  const dateComparison = getEntryDate(first).localeCompare(
    getEntryDate(second)
  );

  if (dateComparison !== 0) {
    return dateComparison;
  }

  return String(getEntryId(first) || "").localeCompare(
    String(getEntryId(second) || "")
  );
}

function roundAmount(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getNormalSide(account) {
  const normalBalance = getAccountNormalBalance(
    account.id
  );

  if (
    ["debit", "مدين", "dr"].includes(
      String(normalBalance).toLowerCase()
    )
  ) {
    return "debit";
  }

  return "credit";
}

/* =================================
   LOAD POSTED DATA
================================= */

export async function getPostedLedgerSource() {
  const [entries, lines] = await Promise.all([
    dbGetAll("journalEntries"),
    dbGetAll("journalLines")
  ]);

  const postedEntries = (entries || [])
    .filter(entry => entry.status === "posted")
    .sort(compareEntries);

  const postedEntryIds = new Set(
    postedEntries.map(getEntryId)
  );

  const postedLines = (lines || [])
    .filter(line =>
      postedEntryIds.has(getLineEntryId(line))
    );

  return {
    entries: postedEntries,
    lines: postedLines
  };
}

/* =================================
   BUILD ACCOUNT LEDGER
================================= */

export function buildAccountLedger(
  accountId,
  entries,
  lines,
  options = {}
) {
  if (!accountId) {
    throw new Error("معرّف الحساب غير موجود.");
  }

  if (!Array.isArray(entries) || !Array.isArray(lines)) {
    throw new Error("بيانات اليومية غير صحيحة.");
  }

  const account = getAccount(accountId);

  if (!account) {
    throw new Error("الحساب المطلوب غير موجود في دليل الحسابات.");
  }

  const openingBalance = Number(options.openingBalance || 0);

  if (!Number.isFinite(openingBalance)) {
    throw new Error("الرصيد الافتتاحي غير صحيح.");
  }

  const entryMap = new Map(
    entries
      .filter(entry => entry.status === "posted")
      .map(entry => [getEntryId(entry), entry])
  );

  const movements = lines
    .filter(line =>
      getLineAccountId(line) === accountId
    )
    .map(line => {
      const entry = entryMap.get(getLineEntryId(line));

      if (!entry) return null;

      const side = getLineSide(line);

      if (!side) {
        throw new Error(
          "توجد حركة بحساب دون تحديد طبيعتها المدينة أو الدائنة."
        );
      }

      const amount = getLineAmount(line);

      if (amount <= 0) {
        throw new Error(
          "توجد حركة مالية بمبلغ غير صالح."
        );
      }

      return {
        entryId: getEntryId(entry),
        lineId: line.id || null,
        date: getEntryDate(entry),
        description:
          line.description || getEntryDescription(entry),
        reference: entry.reference || "",
        debit: side === "debit" ? amount : 0,
        credit: side === "credit" ? amount : 0
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      const dateComparison = a.date.localeCompare(b.date);

      if (dateComparison !== 0) return dateComparison;

      return String(a.entryId).localeCompare(
        String(b.entryId)
      );
    });

  let totalDebit = 0;
  let totalCredit = 0;

  let debitRunning = openingBalance;
  let creditRunning = openingBalance;

  const normalSide = getNormalSide(account);

  const ledgerMovements = movements.map(movement => {
    totalDebit += movement.debit;
    totalCredit += movement.credit;

    if (normalSide === "debit") {
      debitRunning += movement.debit;
      creditRunning -= movement.credit;
    } else {
      creditRunning += movement.credit;
      debitRunning -= movement.debit;
    }

    const balance = normalSide === "debit"
      ? debitRunning
      : creditRunning;

    return {
      ...movement,
      runningBalance: roundAmount(balance),
      balanceSide: balance >= 0
        ? normalSide
        : normalSide === "debit" ? "credit" : "debit"
    };
  });

  const netMovement = totalDebit - totalCredit;

  const endingBalance = normalSide === "debit"
    ? openingBalance + netMovement
    : openingBalance - netMovement;

  const absoluteBalance = Math.abs(endingBalance);

  const endingBalanceSide = endingBalance === 0
    ? "zero"
    : endingBalance > 0
      ? normalSide
      : normalSide === "debit" ? "credit" : "debit";

  return {
    accountId: account.id,
    accountCode: account.code,
    accountName: account.name,
    accountType: account.type,
    normalSide,
    openingBalance: roundAmount(openingBalance),
    totalDebit: roundAmount(totalDebit),
    totalCredit: roundAmount(totalCredit),
    endingBalance: roundAmount(absoluteBalance),
    endingBalanceSide,
    movements: ledgerMovements
  };
}

/* =================================
   BUILD ALL LEDGERS
================================= */

export async function buildGeneralLedger(options = {}) {
  const { entries, lines } = await getPostedLedgerSource();

  const accounts = Array.isArray(options.accountIds)
    ? options.accountIds
        .map(accountId => getAccount(accountId))
        .filter(Boolean)
    : null;

  const selectedAccounts = accounts || [];

  if (!accounts) {
    const allAccountLines = new Set(
      lines.map(getLineAccountId)
    );

    for (const accountId of allAccountLines) {
      const account = getAccount(accountId);

      if (account) selectedAccounts.push(account);
    }
  }

  const ledgers = selectedAccounts.map(account => {
    const openingBalance =
      options.openingBalances?.[account.id] || 0;

    return buildAccountLedger(
      account.id,
      entries,
      lines,
      { openingBalance }
    );
  });

  return {
    generatedAt: new Date().toISOString(),
    entryCount: entries.length,
    accountCount: ledgers.length,
    ledgers
  };
}

/* =================================
   ACCOUNT BALANCE
================================= */

export async function getAccountBalance(accountId) {
  const ledger = await buildGeneralLedger({
    accountIds: [accountId]
  });

  if (!ledger.ledgers.length) {
    throw new Error("تعذر استخراج رصيد الحساب.");
  }

  const accountLedger = ledger.ledgers[0];

  return {
    accountId: accountLedger.accountId,
    accountCode: accountLedger.accountCode,
    accountName: accountLedger.accountName,
    balance: accountLedger.endingBalance,
    balanceSide: accountLedger.endingBalanceSide
  };
}

/* =================================
   PERIOD LEDGER
================================= */

export async function buildPeriodLedger(
  startDate,
  endDate,
  accountId = null
) {
  if (
    typeof startDate !== "string" ||
    typeof endDate !== "string" ||
    startDate > endDate
  ) {
    throw new Error("نطاق الفترة المحاسبية غير صحيح.");
  }

  const { entries, lines } = await getPostedLedgerSource();

  const periodEntries = entries.filter(entry => {
    const date = getEntryDate(entry);

    return date >= startDate && date <= endDate;
  });

  const periodEntryIds = new Set(
    periodEntries.map(getEntryId)
  );

  const periodLines = lines.filter(line =>
    periodEntryIds.has(getLineEntryId(line)) &&
    (!accountId || getLineAccountId(line) === accountId)
  );

  if (accountId) {
    return buildAccountLedger(
      accountId,
      periodEntries,
      periodLines
    );
  }

  const accountIds = [
    ...new Set(periodLines.map(getLineAccountId))
  ];

  const ledgers = accountIds
    .filter(Boolean)
    .map(id =>
      buildAccountLedger(
        id,
        periodEntries,
        periodLines
      )
    );

  return {
    startDate,
    endDate,
    accountCount: ledgers.length,
    ledgers
  };
}
