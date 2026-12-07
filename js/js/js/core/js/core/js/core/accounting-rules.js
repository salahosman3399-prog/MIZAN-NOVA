
/* =========================================
   MIZAN NOVA
   ACCOUNTING RULES ENGINE
   ========================================= */

import { getOperation } from "./operations-catalog.js";
import { getAccountByCode } from "./accounts-catalog.js";

const RULES = {
  cash_sale: {
    description: "بيع نقدي",
    lines: [
      { account: "1110", side: "debit", amount: "total" },
      { account: "4110", side: "credit", amount: "total" }
    ]
  },

  credit_sale: {
    description: "بيع بالآجل",
    lines: [
      { account: "1130", side: "debit", amount: "total" },
      { account: "4110", side: "credit", amount: "total" }
    ]
  },

  sales_return: {
    description: "مردودات المبيعات",
    lines: [
      { account: "4150", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  sales_discount: {
    description: "خصومات المبيعات",
    lines: [
      { account: "4160", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  cash_purchase: {
    description: "شراء نقدي",
    lines: [
      { account: "1150", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  credit_purchase: {
    description: "شراء بالآجل",
    lines: [
      { account: "1150", side: "debit", amount: "total" },
      { account: "2110", side: "credit", amount: "total" }
    ]
  },

  purchase_return: {
    description: "مردودات المشتريات",
    lines: [
      { account: "2110", side: "debit", amount: "total" },
      { account: "1150", side: "credit", amount: "total" }
    ]
  },

  purchase_discount: {
    description: "خصومات المشتريات",
    lines: [
      { account: "2110", side: "debit", amount: "total" },
      { account: "1150", side: "credit", amount: "total" }
    ]
  },

  customer_collection: {
    description: "تحصيل من عميل",
    lines: [
      { account: "1110", side: "debit", amount: "total" },
      { account: "1130", side: "credit", amount: "total" }
    ]
  },

  customer_advance: {
    description: "دفعة مقدمة من عميل",
    lines: [
      { account: "1110", side: "debit", amount: "total" },
      { account: "2140", side: "credit", amount: "total" }
    ]
  },

  bad_debt: {
    description: "ديون معدومة",
    lines: [
      { account: "5210", side: "debit", amount: "total" },
      { account: "1130", side: "credit", amount: "total" }
    ]
  },

  customer_adjustment: {
    description: "تسوية حساب عميل",
    lines: []
  },

  supplier_payment: {
    description: "سداد مورد",
    lines: [
      { account: "2110", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  supplier_advance: {
    description: "دفعة مقدمة لمورد",
    lines: [
      { account: "1160", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  supplier_adjustment: {
    description: "تسوية حساب مورد",
    lines: []
  },

  deposit: {
    description: "إيداع نقدية في البنك",
    lines: [
      { account: "1120", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  withdrawal: {
    description: "سحب نقدية من البنك",
    lines: [
      { account: "1110", side: "debit", amount: "total" },
      { account: "1120", side: "credit", amount: "total" }
    ]
  },

  account_transfer: {
    description: "تحويل بين الحسابات",
    lines: []
  },

  bank_reconciliation: {
    description: "تسوية بنكية",
    lines: []
  },

  salaries: {
    description: "رواتب",
    lines: [
      { account: "5120", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  rent: {
    description: "إيجار",
    lines: [
      { account: "5130", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  electricity: {
    description: "كهرباء",
    lines: [
      { account: "5140", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  water: {
    description: "مياه",
    lines: [
      { account: "5150", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  transport: {
    description: "نقل",
    lines: [
      { account: "5160", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  maintenance: {
    description: "صيانة",
    lines: [
      { account: "5170", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  insurance: {
    description: "تأمين",
    lines: [
      { account: "5180", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  service_revenue: {
    description: "إيرادات خدمات",
    lines: [
      { account: "1110", side: "debit", amount: "total" },
      { account: "4120", side: "credit", amount: "total" }
    ]
  },

  commissions: {
    description: "عمولات",
    lines: [
      { account: "1110", side: "debit", amount: "total" },
      { account: "4130", side: "credit", amount: "total" }
    ]
  },

  other_revenue: {
    description: "إيرادات أخرى",
    lines: [
      { account: "1110", side: "debit", amount: "total" },
      { account: "4140", side: "credit", amount: "total" }
    ]
  },

  accrued_revenue: {
    description: "إيرادات مستحقة",
    lines: [
      { account: "1170", side: "debit", amount: "total" },
      { account: "4120", side: "credit", amount: "total" }
    ]
  },

  asset_purchase: {
    description: "شراء أصل",
    lines: []
  },

  asset_sale: {
    description: "بيع أصل",
    lines: []
  },

  depreciation: {
    description: "إهلاك",
    lines: [
      { account: "5190", side: "debit", amount: "total" },
      { account: "1260", side: "credit", amount: "total" }
    ]
  },

  asset_disposal: {
    description: "استبعاد أصل",
    lines: []
  },

  inventory_purchase: {
    description: "شراء بضاعة",
    lines: [
      { account: "1150", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  inventory_sale: {
    description: "بيع بضاعة",
    lines: [
      { account: "5110", side: "debit", amount: "cost" },
      { account: "1150", side: "credit", amount: "cost" }
    ]
  },

  inventory_returns: {
    description: "مردودات مخزون",
    lines: []
  },

  inventory_damage: {
    description: "تلف مخزون",
    lines: [
      { account: "5210", side: "debit", amount: "total" },
      { account: "1150", side: "credit", amount: "total" }
    ]
  },

  inventory_difference: {
    description: "عجز وزيادة مخزون",
    lines: []
  },

  loan_received: {
    description: "استلام قرض",
    lines: [
      { account: "1110", side: "debit", amount: "total" },
      { account: "2210", side: "credit", amount: "total" }
    ]
  },

  loan_payment: {
    description: "سداد قرض",
    lines: [
      { account: "2210", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  interest: {
    description: "فوائد",
    lines: [
      { account: "5200", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  owner_financing: {
    description: "تمويل من المالك",
    lines: [
      { account: "1110", side: "debit", amount: "total" },
      { account: "3110", side: "credit", amount: "total" }
    ]
  },

  capital: {
    description: "رأس مال",
    lines: [
      { account: "1110", side: "debit", amount: "total" },
      { account: "3110", side: "credit", amount: "total" }
    ]
  },

  drawings: {
    description: "مسحوبات شخصية",
    lines: [
      { account: "3120", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  dividends: {
    description: "أرباح موزعة",
    lines: [
      { account: "3130", side: "debit", amount: "total" },
      { account: "1110", side: "credit", amount: "total" }
    ]
  },

  purchase_tax: {
    description: "ضريبة مشتريات",
    lines: []
  },

  sales_tax: {
    description: "ضريبة مبيعات",
    lines: []
  },

  tax_adjustment: {
    description: "تسوية ضريبية",
    lines: []
  },

  accrued_expense: {
    description: "مصروف مستحق",
    lines: []
  },

  prepaid_expense: {
    description: "مصروف مقدم",
    lines: []
  },

  accrued_income: {
    description: "إيراد مستحق",
    lines: []
  },

  unearned_revenue: {
    description: "إيراد مقدم",
    lines: [
      { account: "1110", side: "debit", amount: "total" },
      { account: "2140", side: "credit", amount: "total" }
    ]
  },

  close_accounts: {
    description: "إقفال الحسابات",
    lines: []
  },

  transfer_result: {
    description: "ترحيل نتيجة النشاط",
    lines: []
  },

  financial_statements: {
    description: "إعداد القوائم المالية",
    lines: []
  }
};

export function getAccountingRule(operationId) {
  return RULES[operationId] || null;
}

export function getAllAccountingRules() {
  return { ...RULES };
}

export function validateAccountingRule(operationId) {
  const operation = getOperation(
    getOperationGroupId(operationId),
    operationId
  );

  const rule = RULES[operationId];

  if (!operation) {
    return {
      valid: false,
      error: "العملية غير موجودة في دليل العمليات"
    };
  }

  if (!rule) {
    return {
      valid: false,
      error: "لا توجد قاعدة محاسبية لهذه العملية"
    };
  }

  if (!Array.isArray(rule.lines)) {
    return {
      valid: false,
      error: "تعريف أطراف القيد غير صالح"
    };
  }

  for (const line of rule.lines) {
    const account = getAccountByCode(line.account);

    if (!account) {
      return {
        valid: false,
        error: `الحساب ${line.account} غير موجود`
      };
    }

    if (!["debit", "credit"].includes(line.side)) {
      return {
        valid: false,
        error: "طبيعة الطرف المحاسبي غير صحيحة"
      };
    }
  }

  return {
    valid: true,
    error: null
  };
}

function getOperationGroupId(operationId) {
  const groups = [
    "sales", "purchases", "customers", "suppliers",
    "cash_banks", "expenses", "revenues", "fixed_assets",
    "inventory", "financing", "equity", "taxes",
    "adjustments", "closing"
  ];

  const { OPERATION_GROUPS } = getOperationCatalog();

  for (const group of OPERATION_GROUPS) {
    if (groups.includes(group.id) &&
        group.operations.some(item => item.id === operationId)) {
      return group.id;
    }
  }

  return null;
}

function getOperationCatalog() {
  return { OPERATION_GROUPS: [] };
}
