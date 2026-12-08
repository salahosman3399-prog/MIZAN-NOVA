
/*
 * MIZAN NOVA
 * File: js/core/financial-statements-engine.js
 * Purpose: Generate basic financial statements.
 */

import {
  dbGetAll
} from "../db.js";

import {
  getAccount,
  getPostingAccounts
} from "./accounts-catalog.js";

/* =================================
   UTILITIES
================================= */

function getEntryId(entry) {
  return entry?.id || entry?.entryId || entry?.EntryID || null;
}

function getLineEntryId(line) {
  return line?.entryId || line?.EntryID || line?.entryID || null;
}

function getAccountId(line) {
  return line?.accountId || line?.AccountID || null;
}

function getSide(line) {
  const value = String(
    line?.side || line?.type || line?.nature || ""
  ).toLowerCase();

  if (["debit", "مدين", "dr"].includes(value)) return "debit";
  if (["credit", "دائن", "cr"].includes(value)) return "credit";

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

function round(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function withinRange(date, options = {}) {
  if (options.startDate && date < options.startDate) return false;
  if (options.endDate && date > options.endDate) return false;
  if (options.asOfDate && date > options.asOfDate) return false;

  return true;
}

function validateOptions(options = {}) {
  if (
    options.startDate &&
    options.endDate &&
    options.startDate > options.endDate
  ) {
    throw new Error("نطاق التاريخ غير صحيح.");
  }

  if (
    options.asOfDate &&
    (options.startDate || options.endDate)
  ) {
    throw new Error("لا يمكن الجمع بين تاريخ محدد ونطاق زمني.");
  }
}

/* =================================
   LOAD FINANCIAL DATA
================================= */

export async function getFinancialStatementSource(options = {}) {
  validateOptions(options);

  const [entries, lines] = await Promise.all([
    dbGetAll("journalEntries"),
    dbGetAll("journalLines")
  ]);

  const postedEntries = (entries || []).filter(entry =>
    entry.status === "posted" &&
    withinRange(getDate(entry), options)
  );

  const entryIds = new Set(
    postedEntries.map(getEntryId)
  );

  const postedLines = (lines || []).filter(line =>
    entryIds.has(getLineEntryId(line))
  );

  return {
    entries: postedEntries,
    lines: postedLines
  };
}

/* =================================
   BUILD ACCOUNT BALANCES
================================= */

export function calculateStatementBalances(
  entries,
  lines
) {
  if (!Array.isArray(entries) || !Array.isArray(lines)) {
    throw new Error("بيانات القوائم المالية غير صحيحة.");
  }

  const entryIds = new Set(
    entries
      .filter(entry => entry.status === "posted")
      .map(getEntryId)
  );

  const balances = new Map();

  for (const line of lines) {
    if (!entryIds.has(getLineEntryId(line))) continue;

    const accountId = getAccountId(line);
    const account = getAccount(accountId);

    if (!account) {
      throw new Error(
        `الحساب ${accountId} غير موجود في دليل الحسابات.`
      );
    }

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
        accountType: account.type,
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
   CLASSIFY ACCOUNTS
================================= */

function getType(account) {
  return String(account?.type || "").toLowerCase();
}

function getAccountCategory(account) {
  const type = getType(account);

  const aliases = {
    assets: ["asset", "assets", "أصول", "الاصول", "الأصول"],
    liabilities: [
      "liability",
      "liabilities",
      "التزامات",
      "خصوم"
    ],
    equity: [
      "equity",
      "owner_equity",
      "حقوق الملكية",
      "رأس المال"
    ],
    revenue: [
      "revenue",
      "income",
      "revenues",
      "إيرادات",
      "الايرادات",
      "الإيرادات"
    ],
    expenses: [
      "expense",
      "expenses",
      "مصروفات",
      "المصروفات"
    ]
  };

  for (const [category, values] of Object.entries(aliases)) {
    if (values.includes(type)) return category;
  }

  return null;
}

function getNormalBalanceAmount(balance, category) {
  if (category === "assets" || category === "expenses") {
    return balance.debit - balance.credit;
  }

  return balance.credit - balance.debit;
}

function classifyBalances(balances) {
  return balances.map(balance => {
    const account = getAccount(balance.accountId);
    const category = getAccountCategory(account);

    return {
      ...balance,
      category,
      amount: category
        ? round(getNormalBalanceAmount(balance, category))
        : 0
    };
  });
}

/* =================================
   INCOME STATEMENT
================================= */

export async function buildIncomeStatement(options = {}) {
  const source = await getFinancialStatementSource(options);

  const balances = classifyBalances(
    calculateStatementBalances(
      source.entries,
      source.lines
    )
  );

  const revenues = balances.filter(item =>
    item.category === "revenue"
  );

  const expenses = balances.filter(item =>
    item.category === "expenses"
  );

  const totalRevenue = round(
    revenues.reduce((sum, item) => sum + item.amount, 0)
  );

  const totalExpenses = round(
    expenses.reduce((sum, item) => sum + item.amount, 0)
  );

  const netIncome = round(totalRevenue - totalExpenses);

  return {
    statement: "income_statement",
    generatedAt: new Date().toISOString(),
    period: {
      startDate: options.startDate || null,
      endDate: options.endDate || options.asOfDate || null
    },
    revenues,
    expenses,
    totalRevenue,
    totalExpenses,
    netIncome,
    result: netIncome >= 0 ? "profit" : "loss"
  };
}

/* =================================
   BALANCE SHEET
================================= */

export async function buildBalanceSheet(options = {}) {
  const source = await getFinancialStatementSource(options);

  const balances = classifyBalances(
    calculateStatementBalances(
      source.entries,
      source.lines
    )
  );

  const assets = balances.filter(item =>
    item.category === "assets"
  );

  const liabilities = balances.filter(item =>
    item.category === "liabilities"
  );

  const equity = balances.filter(item =>
    item.category === "equity"
  );

  const totalAssets = round(
    assets.reduce((sum, item) => sum + item.amount, 0)
  );

  const totalLiabilities = round(
    liabilities.reduce((sum, item) => sum + item.amount, 0)
  );

  const totalEquity = round(
    equity.reduce((sum, item) => sum + item.amount, 0)
  );

  const totalLiabilitiesAndEquity = round(
    totalLiabilities + totalEquity
  );

  return {
    statement: "balance_sheet",
    generatedAt: new Date().toISOString(),
    asOfDate: options.asOfDate || options.endDate || null,
    assets,
    liabilities,
    equity,
    totalAssets,
    totalLiabilities,
    totalEquity,
    totalLiabilitiesAndEquity,
    difference: round(
      totalAssets - totalLiabilitiesAndEquity
    ),
    balanced:
      Math.abs(
        totalAssets - totalLiabilitiesAndEquity
      ) < 0.01
  };
}

/* =================================
   EQUITY CHANGES
================================= */

export async function buildEquityStatement(options = {}) {
  const source = await getFinancialStatementSource(options);

  const balances = classifyBalances(
    calculateStatementBalances(
      source.entries,
      source.lines
    )
  );

  const equityAccounts = balances.filter(item =>
    item.category === "equity"
  );

  const income = await buildIncomeStatement(options);

  const totalEquity = round(
    equityAccounts.reduce(
      (sum, item) => sum + item.amount,
      0
    )
  );

  return {
    statement: "equity_changes",
    generatedAt: new Date().toISOString(),
    accounts: equityAccounts,
    currentPeriodResult: income.netIncome,
    totalEquityIncludingResult: round(
      totalEquity + income.netIncome
    )
  };
}

/* =================================
   CASH FLOW SUMMARY
================================= */

export async function buildCashFlowSummary(options = {}) {
  const source = await getFinancialStatementSource(options);

  const balances = calculateStatementBalances(
    source.entries,
    source.lines
  );

  const cashAccounts = getPostingAccounts().filter(account => {
    const text = (
      `${account.name || ""} ${account.code || ""} ${account.id || ""}`
    ).toLowerCase();

    return (
      text.includes("cash") ||
      text.includes("bank") ||
      text.includes("صندوق") ||
      text.includes("بنك") ||
      text.includes("نقدية")
    );
  });

  const rows = cashAccounts.map(account => {
    const balance = balances.find(
      item => item.accountId === account.id
    );

    const debit = balance?.debit || 0;
    const credit = balance?.credit || 0;

    return {
      accountId: account.id,
      accountName: account.name,
      totalDebit: round(debit),
      totalCredit: round(credit),
      netMovement: round(debit - credit)
    };
  });

  return {
    statement: "cash_flow_summary",
    generatedAt: new Date().toISOString(),
    accounts: rows,
    totalCashMovement: round(
      rows.reduce(
        (sum, item) => sum + item.netMovement,
        0
      )
    ),
    note:
      "هذا ملخص لحركة الحسابات النقدية، وليس قائمة تدفقات نقدية كاملة وفق التصنيف التشغيلي والاستثماري والتمويلي."
  };
}

/* =================================
   ALL FINANCIAL STATEMENTS
================================= */

export async function buildFinancialStatements(options = {}) {
  const [
    incomeStatement,
    balanceSheet,
    equityStatement,
    cashFlowSummary
  ] = await Promise.all([
    buildIncomeStatement(options),
    buildBalanceSheet(options),
    buildEquityStatement(options),
    buildCashFlowSummary(options)
  ]);

  return {
    generatedAt: new Date().toISOString(),
    incomeStatement,
    balanceSheet,
    equityStatement,
    cashFlowSummary
  };
}
