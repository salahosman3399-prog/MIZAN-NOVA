
/* =========================================
   MIZAN NOVA
   ACCOUNTING RULES ENGINE
   ========================================= */

/*
  هذا الملف يحدد قواعد المعالجة المحاسبية.
  لا ينشئ القيود ولا يرحّلها.

  mode:
  template  = قاعدة جاهزة قابلة للتنفيذ
  dynamic   = تحتاج تحديد حساب أو بيانات إضافية
  calculated = تحتاج حسابات ونتائج سابقة
  manual    = تحتاج معالجة خاصة
*/

export const RULE_MODES = Object.freeze({
  TEMPLATE: "template",
  DYNAMIC: "dynamic",
  CALCULATED: "calculated",
  MANUAL: "manual"
});

export const ACCOUNTING_RULES = Object.freeze({

  // =====================================
  // SALES — المبيعات
  // =====================================

  cash_sale: {
    mode: "template",
    description: "إثبات عملية بيع نقدي",
    lines: [
      { accountId: "1110", side: "debit", amount: "amount" },
      { accountId: "4100", side: "credit", amount: "amount" }
    ]
  },

  credit_sale: {
    mode: "template",
    description: "إثبات عملية بيع بالآجل",
    lines: [
      { accountId: "1130", side: "debit", amount: "amount" },
      { accountId: "4100", side: "credit", amount: "amount" }
    ]
  },

  sales_return: {
    mode: "dynamic",
    description: "إثبات مردودات المبيعات",
    requires: ["settlementAccount"],
    lines: [
      { accountId: "4500", side: "debit", amount: "amount" },
      { accountRole: "settlementAccount", side: "credit", amount: "amount" }
    ]
  },

  sales_discount: {
    mode: "dynamic",
    description: "إثبات خصم ممنوح للعميل",
    requires: ["settlementAccount"],
    lines: [
      { accountId: "4500", side: "debit", amount: "amount" },
      { accountRole: "settlementAccount", side: "credit", amount: "amount" }
    ]
  },

  // =====================================
  // PURCHASES — المشتريات
  // =====================================

  cash_purchase: {
    mode: "template",
    description: "شراء بضاعة نقداً بنظام الجرد المستمر",
    lines: [
      { accountId: "1150", side: "debit", amount: "amount" },
      { accountId: "1110", side: "credit", amount: "amount" }
    ]
  },

  credit_purchase: {
    mode: "template",
    description: "شراء بضاعة بالآجل بنظام الجرد المستمر",
    lines: [
      { accountId: "1150", side: "debit", amount: "amount" },
      { accountId: "2110", side: "credit", amount: "amount" }
    ]
  },

  purchase_return: {
    mode: "dynamic",
    description: "إثبات مردودات المشتريات",
    requires: ["settlementAccount"],
    lines: [
      { accountRole: "settlementAccount", side: "debit", amount: "amount" },
      { accountId: "1150", side: "credit", amount: "amount" }
    ]
  },

  purchase_discount: {
    mode: "dynamic",
    description: "إثبات خصم مكتسب من المورد",
    requires: ["settlementAccount"],
    lines: [
      { accountRole: "settlementAccount", side: "debit", amount: "amount" },
      { accountId: "1150", side: "credit", amount: "amount" }
    ]
  },

  // =====================================
  // CUSTOMERS — العملاء
  // =====================================

  customer_collection: {
    mode: "dynamic",
    description: "تحصيل مبلغ من عميل",
    requires: ["cashAccount"],
    lines: [
      { accountRole: "cashAccount", side: "debit", amount: "amount" },
      { accountId: "1130", side: "credit", amount: "amount" }
    ]
  },

  customer_advance: {
    mode: "dynamic",
    description: "استلام دفعة مقدمة من عميل",
    requires: ["cashAccount"],
    lines: [
      { accountRole: "cashAccount", side: "debit", amount: "amount" },
      { accountId: "2140", side: "credit", amount: "amount" }
    ]
  },

  bad_debt: {
    mode: "template",
    description: "إثبات دين معدوم",
    lines: [
      { accountId: "5950", side: "debit", amount: "amount" },
      { accountId: "1130", side: "credit", amount: "amount" }
    ],
    note: "المعالجة المبسطة المباشرة، دون استخدام مخصص ديون مشكوك فيها."
  },

  customer_adjustment: {
    mode: "manual",
    description: "تسوية حساب عميل",
    requires: ["debitAccount", "creditAccount"]
  },

  // =====================================
  // SUPPLIERS — الموردون
  // =====================================

  supplier_payment: {
    mode: "dynamic",
    description: "سداد مبلغ مستحق لمورد",
    requires: ["cashAccount"],
    lines: [
      { accountId: "2110", side: "debit", amount: "amount" },
      { accountRole: "cashAccount", side: "credit", amount: "amount" }
    ]
  },

  supplier_advance: {
    mode: "dynamic",
    description: "دفع مبلغ مقدم لمورد",
    requires: ["cashAccount"],
    lines: [
      { accountId: "1160", side: "debit", amount: "amount" },
      { accountRole: "cashAccount", side: "credit", amount: "amount" }
    ]
  },

  supplier_adjustment: {
    mode: "manual",
    description: "تسوية حساب مورد",
    requires: ["debitAccount", "creditAccount"]
  },

  // =====================================
  // CASH AND BANKS — النقدية والبنوك
  // =====================================

  deposit: {
    mode: "dynamic",
    description: "إيداع نقدية في البنك",
    requires: ["sourceAccount"],
    lines: [
      { accountId: "1120", side: "debit", amount: "amount" },
      { accountRole: "sourceAccount", side: "credit", amount: "amount" }
    ]
  },

  withdrawal: {
    mode: "dynamic",
    description: "سحب نقدية من البنك",
    requires: ["destinationAccount"],
    lines: [
      { accountRole: "destinationAccount", side: "debit", amount: "amount" },
      { accountId: "1120", side: "credit", amount: "amount" }
    ]
  },

  account_transfer: {
    mode: "manual",
    description: "تحويل بين حسابين نقديين",
    requires: ["debitAccount", "creditAccount"]
  },

  bank_reconciliation: {
    mode: "manual",
    description: "إثبات فروقات التسوية البنكية",
    requires: ["debitAccount", "creditAccount"]
  },

  // =====================================
  // EXPENSES — المصروفات
  // =====================================

  salaries: {
    mode: "dynamic",
    description: "إثبات مصروف الرواتب",
    requires: ["paymentAccount"],
    lines: [
      { accountId: "5200", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  rent: {
    mode: "dynamic",
    description: "إثبات مصروف الإيجار",
    requires: ["paymentAccount"],
    lines: [
      { accountId: "5300", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  electricity: {
    mode: "dynamic",
    description: "إثبات مصروف الكهرباء",
    requires: ["paymentAccount"],
    lines: [
      { accountId: "5400", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  water: {
    mode: "dynamic",
    description: "إثبات مصروف المياه",
    requires: ["paymentAccount"],
    lines: [
      { accountId: "5400", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  transport: {
    mode: "dynamic",
    description: "إثبات مصروف النقل",
    requires: ["paymentAccount"],
    lines: [
      { accountId: "5500", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  maintenance: {
    mode: "dynamic",
    description: "إثبات مصروف الصيانة",
    requires: ["paymentAccount"],
    lines: [
      { accountId: "5600", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  insurance: {
    mode: "dynamic",
    description: "إثبات مصروف التأمين",
    requires: ["paymentAccount"],
    lines: [
      { accountId: "5700", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  // =====================================
  // REVENUES — الإيرادات
  // =====================================

  service_revenue: {
    mode: "dynamic",
    description: "إثبات إيراد خدمات",
    requires: ["receiptAccount"],
    lines: [
      { accountRole: "receiptAccount", side: "debit", amount: "amount" },
      { accountId: "4200", side: "credit", amount: "amount" }
    ]
  },

  commissions: {
    mode: "dynamic",
    description: "إثبات إيراد عمولات",
    requires: ["receiptAccount"],
    lines: [
      { accountRole: "receiptAccount", side: "debit", amount: "amount" },
      { accountId: "4300", side: "credit", amount: "amount" }
    ]
  },

  other_revenue: {
    mode: "dynamic",
    description: "إثبات إيراد آخر",
    requires: ["receiptAccount"],
    lines: [
      { accountRole: "receiptAccount", side: "debit", amount: "amount" },
      { accountId: "4400", side: "credit", amount: "amount" }
    ]
  },

  accrued_revenue: {
    mode: "template",
    description: "إثبات إيراد مستحق",
    lines: [
      { accountId: "1170", side: "debit", amount: "amount" },
      { accountId: "4200", side: "credit", amount: "amount" }
    ]
  },

  // =====================================
  // FIXED ASSETS — الأصول الثابتة
  // =====================================

  asset_purchase: {
    mode: "dynamic",
    description: "شراء أصل ثابت",
    requires: ["assetAccount", "paymentAccount"],
    lines: [
      { accountRole: "assetAccount", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  asset_sale: {
    mode: "calculated",
    description: "بيع أصل ثابت",
    requires: ["assetAccount", "cashAccount", "accumulatedDepreciation", "gainOrLoss"],
    note: "يجب حساب مجمع الإهلاك والقيمة الدفترية والربح أو الخسارة قبل إنشاء القيد."
  },

  depreciation: {
    mode: "template",
    description: "إثبات مصروف الإهلاك",
    lines: [
      { accountId: "5800", side: "debit", amount: "amount" },
      { accountId: "1290", side: "credit", amount: "amount" }
    ]
  },

  asset_disposal: {
    mode: "calculated",
    description: "استبعاد أصل ثابت",
    requires: ["assetAccount", "accumulatedDepreciation", "gainOrLoss"],
    note: "تحدد المعالجة بناءً على القيمة الدفترية للأصل."
  },

  // =====================================
  // INVENTORY — المخزون
  // =====================================

  inventory_purchase: {
    mode: "dynamic",
    description: "شراء بضاعة للمخزون",
    requires: ["paymentAccount"],
    lines: [
      { accountId: "1150", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  inventory_sale: {
    mode: "calculated",
    description: "بيع بضاعة وإثبات تكلفة المبيعات",
    requires: ["settlementAccount", "costOfGoodsSold"],
    note: "ينشأ قيدان: قيد إثبات البيع، وقيد إثبات تكلفة البضاعة المباعة."
  },

  inventory_returns: {
    mode: "manual",
    description: "إثبات مردودات المخزون",
    requires: ["returnType", "settlementAccount"]
  },

  inventory_damage: {
    mode: "template",
    description: "إثبات تلف المخزون",
    lines: [
      { accountId: "5950", side: "debit", amount: "amount" },
      { accountId: "1150", side: "credit", amount: "amount" }
    ]
  },

  inventory_difference: {
    mode: "manual",
    description: "معالجة عجز أو زيادة المخزون",
    requires: ["differenceType", "debitAccount", "creditAccount"]
  },

  // =====================================
  // FINANCING — التمويل
  // =====================================

  loan_received: {
    mode: "dynamic",
    description: "استلام قرض",
    requires: ["cashAccount", "loanAccount"],
    lines: [
      { accountRole: "cashAccount", side: "debit", amount: "amount" },
      { accountRole: "loanAccount", side: "credit", amount: "amount" }
    ]
  },

  loan_payment: {
    mode: "calculated",
    description: "سداد قرض",
    requires: ["cashAccount", "loanAccount", "principal", "interest"]
  },

  interest: {
    mode: "dynamic",
    description: "إثبات مصروف فوائد",
    requires: ["paymentAccount"],
    lines: [
      { accountId: "5900", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  owner_financing: {
    mode: "dynamic",
    description: "تمويل مقدم من المالك",
    requires: ["cashAccount"],
    lines: [
      { accountRole: "cashAccount", side: "debit", amount: "amount" },
      { accountId: "3100", side: "credit", amount: "amount" }
    ]
  },

  // =====================================
  // EQUITY — حقوق الملكية
  // =====================================

  capital: {
    mode: "dynamic",
    description: "إثبات رأس المال",
    requires: ["cashAccount"],
    lines: [
      { accountRole: "cashAccount", side: "debit", amount: "amount" },
      { accountId: "3100", side: "credit", amount: "amount" }
    ]
  },

  drawings: {
    mode: "dynamic",
    description: "إثبات مسحوبات المالك",
    requires: ["paymentAccount"],
    lines: [
      { accountId: "3200", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  dividends: {
    mode: "dynamic",
    description: "إثبات توزيعات الأرباح",
    requires: ["paymentAccount"],
    lines: [
      { accountId: "3300", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  // =====================================
  // TAXES — الضرائب
  // =====================================

  purchase_tax: {
    mode: "dynamic",
    description: "إثبات ضريبة مشتريات قابلة للاسترداد",
    requires: ["settlementAccount"],
    lines: [
      { accountId: "1180", side: "debit", amount: "taxAmount" },
      { accountRole: "settlementAccount", side: "credit", amount: "totalAmount" }
    ],
    note: "يجب فصل قيمة المشتريات عن الضريبة قبل إنشاء القيد."
  },

  sales_tax: {
    mode: "dynamic",
    description: "إثبات ضريبة مبيعات",
    requires: ["settlementAccount"],
    lines: [
      { accountRole: "settlementAccount", side: "debit", amount: "totalAmount" },
      { accountId: "2160", side: "credit", amount: "taxAmount" }
    ],
    note: "يجب فصل قيمة المبيعات عن الضريبة قبل إنشاء القيد."
  },

  tax_adjustment: {
    mode: "manual",
    description: "تسوية حسابات الضرائب",
    requires: ["debitAccount", "creditAccount"]
  },

  // =====================================
  // ADJUSTMENTS — التسويات المحاسبية
  // =====================================

  accrued_expense: {
    mode: "dynamic",
    description: "إثبات مصروف مستحق",
    requires: ["expenseAccount"],
    lines: [
      { accountRole: "expenseAccount", side: "debit", amount: "amount" },
      { accountId: "2130", side: "credit", amount: "amount" }
    ]
  },

  prepaid_expense: {
    mode: "dynamic",
    description: "إثبات مصروف مدفوع مقدماً",
    requires: ["paymentAccount"],
    lines: [
      { accountId: "1160", side: "debit", amount: "amount" },
      { accountRole: "paymentAccount", side: "credit", amount: "amount" }
    ]
  },

  accrued_income: {
    mode: "template",
    description: "إثبات إيراد مستحق",
    lines: [
      { accountId: "1170", side: "debit", amount: "amount" },
      { accountId: "4200", side: "credit", amount: "amount" }
    ]
  },

  unearned_revenue: {
    mode: "dynamic",
    description: "إثبات إيراد مقدم",
    requires: ["receiptAccount"],
    lines: [
      { accountRole: "receiptAccount", side: "debit", amount: "amount" },
      { accountId: "2140", side: "credit", amount: "amount" }
    ]
  },

  // =====================================
  // CLOSING — العمليات الختامية
  // =====================================

  close_accounts: {
    mode: "calculated",
    description: "إقفال الحسابات المؤقتة",
    requires: ["periodResults"],
    note: "تحدد الأرصدة النهائية قبل إنشاء قيود الإقفال."
  },

  transfer_result: {
    mode: "calculated",
    description: "ترحيل نتيجة النشاط",
    requires: ["netIncome"],
    note: "تعتمد المعالجة على نتيجة النشاط وسياسة المنشأة."
  },

  financial_statements: {
    mode: "calculated",
    description: "إعداد القوائم المالية",
    requires: ["trialBalance", "adjustments", "closingStatus"]
  }

});

// =====================================
// LOOKUP FUNCTIONS
// =====================================

export function getAccountingRule(operationId) {
  return ACCOUNTING_RULES[operationId] || null;
}

export function getRuleMode(operationId) {
  const rule = getAccountingRule(operationId);

  return rule ? rule.mode : null;
}

export function getRuleDescription(operationId) {
  const rule = getAccountingRule(operationId);

  return rule ? rule.description : null;
}

export function getRuleRequirements(operationId) {
  const rule = getAccountingRule(operationId);

  return rule ? (rule.requires || []) : [];
}

export function getRuleLines(operationId) {
  const rule = getAccountingRule(operationId);

  return rule ? (rule.lines || []) : [];
}

export function isRuleExecutable(operationId) {
  const rule = getAccountingRule(operationId);

  return Boolean(
    rule &&
    rule.mode === RULE_MODES.TEMPLATE &&
    Array.isArray(rule.lines) &&
    rule.lines.length >= 2
  );
}

export function validateOperationRule(operationId) {
  const rule = getAccountingRule(operationId);

  if (!rule) {
    return {
      valid: false,
      code: "RULE_NOT_FOUND",
      message: "لا توجد قاعدة محاسبية لهذه العملية."
    };
  }

  if (!Object.values(RULE_MODES).includes(rule.mode)) {
    return {
      valid: false,
      code: "INVALID_RULE_MODE",
      message: "نوع المعالجة المحاسبية غير صحيح."
    };
  }

  if (
    rule.mode === RULE_MODES.TEMPLATE &&
    (!Array.isArray(rule.lines) || rule.lines.length < 2)
  ) {
    return {
      valid: false,
      code: "INVALID_RULE_LINES",
      message: "قاعدة العملية لا تحتوي على أسطر قيد كافية."
    };
  }

  return {
    valid: true,
    code: "RULE_VALID",
    message: "قاعدة العملية موجودة وصالحة من حيث البنية.",
    mode: rule.mode
  };
}

export function getAllRuleOperationIds() {
  return Object.keys(ACCOUNTING_RULES);
}
