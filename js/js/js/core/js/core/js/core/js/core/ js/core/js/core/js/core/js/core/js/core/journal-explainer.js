
/* =========================================
   MIZAN NOVA
   JOURNAL EXPLAINER
   ========================================= */

import {
  getAccount
} from "./accounts-catalog.js";

import {
  getOperation
} from "./operations-catalog.js";

const TYPE_LABELS = Object.freeze({
  asset: "أصل",
  liability: "التزام",
  equity: "حقوق ملكية",
  revenue: "إيراد",
  expense: "مصروف"
});

function formatAmount(value, currency = "SDG") {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "مبلغ غير محدد";
  }

  return `${amount.toLocaleString("ar")} ${currency}`;
}

function getSideLabel(side) {
  return side === "debit" ? "مدين" : "دائن";
}

function getAccountEffect(account, side) {
  if (!account) return "غير محدد";

  const increases =
    account.normalBalance === side;

  return increases ? "زيادة" : "نقصان";
}

function explainLine(line, currency) {
  const account = getAccount(line.accountId);

  if (!account) {
    return {
      accountName: line.accountName || "حساب غير معروف",
      explanation: "تعذر تحديد طبيعة الحساب."
    };
  }

  const effect = getAccountEffect(account, line.side);
  const type = TYPE_LABELS[account.type] || "حساب";

  return {
    accountName: account.name,
    side: getSideLabel(line.side),
    amount: formatAmount(line.amount, currency),
    effect,
    accountType: type,
    explanation:
      `تم تسجيل الحساب ${account.name} في جانب ${getSideLabel(line.side)} ` +
      `لأن العملية أدت إلى ${effect} هذا الحساب، وهو من نوع ${type}.`
  };
}

function getOperationDescription(operationId) {
  const groups = [
    "sales",
    "purchases",
    "customers",
    "suppliers",
    "cash_banks",
    "expenses",
    "revenues",
    "fixed_assets",
    "inventory",
    "financing",
    "equity",
    "taxes",
    "adjustments",
    "closing"
  ];

  for (const groupId of groups) {
    const operation = getOperation(groupId, operationId);

    if (operation) return operation.name;
  }

  return operationId || "عملية محاسبية";
}

function buildGeneralExplanation(entry, lines) {
  const operationName = getOperationDescription(
    entry.operationId
  );

  const debitLines = lines
    .filter(line => line.side === "debit")
    .map(line => line.accountName);

  const creditLines = lines
    .filter(line => line.side === "credit")
    .map(line => line.accountName);

  const debitText = debitLines.join("، ");
  const creditText = creditLines.join("، ");

  return (
    `العملية هي: ${operationName}. ` +
    `تم تسجيل ${debitText} في الجانب المدين، ` +
    `وتسجيل ${creditText} في الجانب الدائن. ` +
    `يعكس هذا القيد الأثر المالي للعملية على الحسابات المعنية.`
  );
}

export function explainJournalEntry(entry) {
  if (!entry || !Array.isArray(entry.lines)) {
    return {
      success: false,
      code: "INVALID_ENTRY",
      message: "لا توجد بيانات قيد صالحة للشرح."
    };
  }

  const currency = entry.currency || "SDG";

  const explainedLines = entry.lines.map(
    line => explainLine(line, currency)
  );

  const debitTotal = formatAmount(
    entry.totals?.debit || 0,
    currency
  );

  const creditTotal = formatAmount(
    entry.totals?.credit || 0,
    currency
  );

  return {
    success: true,
    code: "EXPLANATION_CREATED",
    title: "شرح القيد المحاسبي",
    operationName: getOperationDescription(entry.operationId),
    generalExplanation: buildGeneralExplanation(
      entry,
      explainedLines
    ),
    lines: explainedLines,
    totals: {
      debit: debitTotal,
      credit: creditTotal,
      balanced: Boolean(entry.totals?.balanced)
    },
    conclusion: entry.totals?.balanced
      ? "القيد متوازن؛ إجمالي المدين يساوي إجمالي الدائن."
      : "يجب مراجعة القيد؛ إجمالي المدين لا يساوي إجمالي الدائن."
  };
}
