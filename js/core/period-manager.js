
/*
 * MIZAN NOVA
 * File: js/core/period-manager.js
 * Purpose: Accounting period management
 *
 * Current storage: In-memory.
 * Persistent storage will be connected during database integration.
 */

let accountingPeriods = [];

/* ================================
   DATE UTILITIES
================================ */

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

function createPeriodId() {
  return (
    "PER-" +
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 8)
  );
}

function clonePeriod(period) {
  return { ...period };
}

/* ================================
   INITIALIZATION
================================ */

export function initializePeriodManager(initialPeriods = []) {
  if (!Array.isArray(initialPeriods)) {
    throw new Error("بيانات الفترات المحاسبية غير صحيحة.");
  }

  accountingPeriods = [];

  for (const period of initialPeriods) {
    const result = validatePeriodData(period);

    if (!result.valid) {
      throw new Error(result.message);
    }

    if (
      accountingPeriods.some(existing =>
        periodsOverlap(existing, period)
      )
    ) {
      throw new Error("توجد فترات محاسبية متداخلة.");
    }

    accountingPeriods.push(clonePeriod(period));
  }

  return getAccountingPeriods();
}

/* ================================
   PERIOD VALIDATION
================================ */

export function validatePeriodData(period) {
  if (!period || typeof period !== "object") {
    return {
      valid: false,
      message: "بيانات الفترة المحاسبية غير مكتملة."
    };
  }

  if (
    !period.startDate ||
    !period.endDate ||
    !isValidDateString(period.startDate) ||
    !isValidDateString(period.endDate)
  ) {
    return {
      valid: false,
      message: "تاريخ بداية الفترة أو نهايتها غير صحيح."
    };
  }

  if (period.startDate > period.endDate) {
    return {
      valid: false,
      message: "تاريخ بداية الفترة يجب ألا يتجاوز تاريخ نهايتها."
    };
  }

  if (
    period.status &&
    !["open", "closed"].includes(period.status)
  ) {
    return {
      valid: false,
      message: "حالة الفترة المحاسبية غير صحيحة."
    };
  }

  return { valid: true };
}

function periodsOverlap(first, second) {
  return (
    first.startDate <= second.endDate &&
    second.startDate <= first.endDate
  );
}

/* ================================
   CREATE PERIOD
================================ */

export function createAccountingPeriod(input) {
  const validation = validatePeriodData(input);

  if (!validation.valid) {
    throw new Error(validation.message);
  }

  const newPeriod = {
    id: input.id || createPeriodId(),
    name:
      input.name ||
      `الفترة من ${input.startDate} إلى ${input.endDate}`,
    startDate: input.startDate,
    endDate: input.endDate,
    status: input.status || "open",
    createdAt: new Date().toISOString(),
    closedAt: input.closedAt || null
  };

  if (
    accountingPeriods.some(period =>
      period.id === newPeriod.id
    )
  ) {
    throw new Error("معرّف الفترة المحاسبية مستخدم مسبقاً.");
  }

  const overlappingPeriod = accountingPeriods.find(period =>
    periodsOverlap(period, newPeriod)
  );

  if (overlappingPeriod) {
    throw new Error(
      "لا يمكن إنشاء الفترة؛ لأنها تتداخل مع فترة محاسبية موجودة."
    );
  }

  accountingPeriods.push(newPeriod);

  return clonePeriod(newPeriod);
}

/* ================================
   READ PERIODS
================================ */

export function getAccountingPeriods() {
  return accountingPeriods
    .map(clonePeriod)
    .sort((a, b) =>
      a.startDate.localeCompare(b.startDate)
    );
}

export function getAccountingPeriodById(periodId) {
  const period = accountingPeriods.find(
    item => item.id === periodId
  );

  return period ? clonePeriod(period) : null;
}

export function findAccountingPeriodByDate(date) {
  if (!isValidDateString(date)) {
    return null;
  }

  const period = accountingPeriods.find(item =>
    date >= item.startDate &&
    date <= item.endDate
  );

  return period ? clonePeriod(period) : null;
}

export function getOpenAccountingPeriods() {
  return accountingPeriods
    .filter(period => period.status === "open")
    .map(clonePeriod);
}

/* ================================
   DATE AND POSTING VALIDATION
================================ */

export function validateDateInOpenPeriod(date) {
  if (!isValidDateString(date)) {
    return {
      valid: false,
      period: null,
      message: "تاريخ القيد غير صحيح."
    };
  }

  const period = findAccountingPeriodByDate(date);

  if (!period) {
    return {
      valid: false,
      period: null,
      message: "تاريخ القيد لا ينتمي إلى فترة محاسبية معرفة."
    };
  }

  if (period.status !== "open") {
    return {
      valid: false,
      period,
      message: "لا يمكن ترحيل قيد داخل فترة محاسبية مغلقة."
    };
  }

  return {
    valid: true,
    period,
    message: "التاريخ يقع ضمن فترة محاسبية مفتوحة."
  };
}

export function canPostJournalEntry(entry) {
  if (!entry || !entry.date) {
    return {
      allowed: false,
      period: null,
      message: "تاريخ القيد غير موجود."
    };
  }

  const result = validateDateInOpenPeriod(entry.date);

  return {
    allowed: result.valid,
    period: result.period,
    message: result.message
  };
}

/* ================================
   CLOSE PERIOD
================================ */

export function closeAccountingPeriod(periodId) {
  const period = accountingPeriods.find(
    item => item.id === periodId
  );

  if (!period) {
    throw new Error("الفترة المحاسبية غير موجودة.");
  }

  if (period.status === "closed") {
    throw new Error("الفترة المحاسبية مغلقة بالفعل.");
  }

  period.status = "closed";
  period.closedAt = new Date().toISOString();

  return clonePeriod(period);
}

/* ================================
   REOPEN PERIOD
================================ */

export function reopenAccountingPeriod(periodId) {
  const period = accountingPeriods.find(
    item => item.id === periodId
  );

  if (!period) {
    throw new Error("الفترة المحاسبية غير موجودة.");
  }

  if (period.status === "open") {
    throw new Error("الفترة المحاسبية مفتوحة بالفعل.");
  }

  period.status = "open";
  period.closedAt = null;

  return clonePeriod(period);
}

/* ================================
   PERIOD INFORMATION
================================ */

export function getPeriodStatus(periodId) {
  const period = accountingPeriods.find(
    item => item.id === periodId
  );

  if (!period) return null;

  return {
    id: period.id,
    name: period.name,
    status: period.status,
    startDate: period.startDate,
    endDate: period.endDate,
    closedAt: period.closedAt
  };
}

export function isPeriodOpen(periodId) {
  const period = accountingPeriods.find(
    item => item.id === periodId
  );

  return Boolean(period && period.status === "open");
}
