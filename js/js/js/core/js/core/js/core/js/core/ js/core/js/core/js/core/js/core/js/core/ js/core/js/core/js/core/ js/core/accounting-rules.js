
/* =========================================
   MIZAN NOVA
   ACCOUNTING RULES
   ========================================= */

const rule = (
  operationId,
  name,
  description,
  lines,
  options = {}
) => ({
  operationId,
  name,
  description,
  lines,
  requiresManualReview: options.requiresManualReview ?? false,
  notes: options.notes ?? ""
});

const line = (
  side,
  accountId,
  label,
  amountKey = "amount"
) => ({
  side,
  accountId,
  label,
  amountKey
});

const selectableLine = (
  side,
  accountType,
  label,
  amountKey = "amount"
) => ({
  side,
  accountType,
  label,
  amountKey,
  requiresAccountSelection: true
});

export const ACCOUNTING_RULES = Object.freeze({

  // =====================================
  // SALES — المبيعات
  // =====================================

  cash_sale: rule(
    "cash_sale",
    "بيع نقدي",
    "إثبات البيع النقدي.",
    [
      line("debit", "1110", "الصندوق"),
      line("credit", "4100", "إيرادات المبيعات")
    ],
    {
      notes: "لا يشمل تكلفة البضاعة المباعة؛ تعالج وفق نظام المخزون المستخدم."
    }
  ),

  credit_sale: rule(
    "credit_sale",
    "بيع بالآجل",
    "إثبات البيع على الحساب.",
    [
      line("debit", "1130", "العملاء"),
      line("credit", "4100", "إيرادات المبيعات")
    ]
  ),

  sales_return: rule(
    "sales_return",
    "مردودات المبيعات",
    "إثبات مردودات المبيعات.",
    [
      line("debit", "4500", "مردودات وخصومات المبيعات"),
      line("credit", "1130", "العملاء")
    ],
    {
      notes: "يُحدد حساب الطرف الدائن بحسب كون البيع الأصلي نقدياً أو آجلاً."
    }
  ),

  sales_discount: rule(
    "sales_discount",
    "خصومات المبيعات",
    "إثبات الخصم الممنوح للعميل.",
    [
      line("debit", "4500", "مردودات وخصومات المبيعات"),
      selectableLine("credit", "asset", "النقدية أو حساب العميل")
    ],
    {
      requiresManualReview: true,
      notes: "يختار الحساب الدائن وفق طريقة تسوية الخصم."
    }
  ),

  // =====================================
  // PURCHASES — المشتريات
  // =====================================

  cash_purchase: rule(
    "cash_purchase",
    "شراء نقدي",
    "إثبات شراء البضاعة نقداً.",
    [
      line("debit", "1150", "المخزون"),
      line("credit", "1110", "الصندوق")
    ]
  ),

  credit_purchase: rule(
    "credit_purchase",
    "شراء بالآجل",
    "إثبات شراء البضاعة على الحساب.",
    [
      line("debit", "1150", "المخزون"),
      line("credit", "2110", "الموردون")
    ]
  ),

  purchase_return: rule(
    "purchase_return",
    "مردودات المشتريات",
    "إثبات إعادة البضاعة إلى المورد.",
    [
      line("debit", "2110", "الموردون"),
      line("credit", "1150", "المخزون")
    ],
    {
      notes: "يُحدد الطرف المدين بحسب طريقة تسوية الشراء الأصلي."
    }
  ),

  purchase_discount: rule(
    "purchase_discount",
    "خصومات المشتريات",
    "إثبات الخصم المكتسب من المورد.",
    [
      line("debit", "2110", "الموردون"),
      selectableLine("credit", "asset", "المخزون أو حساب التسوية")
    ],
    {
      requiresManualReview: true,
      notes: "تختلف المعالجة بحسب نظام المخزون وطبيعة الخصم."
    }
  ),

  // =====================================
  // CUSTOMERS — العملاء
  // =====================================

  customer_collection: rule(
    "customer_collection",
    "تحصيل من عميل",
    "إثبات تحصيل مبلغ من عميل.",
    [
      line("debit", "1110", "الصندوق"),
      line("credit", "1130", "العملاء")
    ]
  ),

  customer_advance: rule(
    "customer_advance",
    "دفعة مقدمة من عميل",
    "إثبات استلام مبلغ قبل تقديم الخدمة أو تسليم البضاعة.",
    [
      line("debit", "1110", "الصندوق"),
      line("credit", "2140", "إيرادات مقدمة")
    ]
  ),

  bad_debt: rule(
    "bad_debt",
    "ديون معدومة",
    "إثبات شطب دين عميل.",
    [
      selectableLine("debit", "expense", "مصروف الديون المعدومة"),
      line("credit", "1130", "العملاء")
    ],
    {
      requiresManualReview: true,
      notes: "قد تتطلب المعالجة استخدام مخصص خسائر ائتمانية بدلاً من المصروف المباشر."
    }
  ),

  customer_adjustment: rule(
    "customer_adjustment",
    "تسوية حساب عميل",
    "تسوية رصيد حساب العميل.",
    [
      selectableLine("debit", "asset", "الحساب المدين"),
      selectableLine("credit", "asset", "الحساب الدائن")
    ],
    {
      requiresManualReview: true
    }
  ),

  // =====================================
  // SUPPLIERS — الموردون
  // =====================================

  supplier_payment: rule(
    "supplier_payment",
    "سداد مورد",
    "إثبات سداد مستحقات المورد.",
    [
      line("debit", "2110", "الموردون"),
      line("credit", "1110", "الصندوق")
    ]
  ),

  supplier_advance: rule(
    "supplier_advance",
    "دفعة مقدمة لمورد",
    "إثبات دفع مبلغ مقدماً للمورد.",
    [
      selectableLine("debit", "asset", "دفعات مقدمة للموردين"),
      line("credit", "1110", "الصندوق")
    ],
    {
      requiresManualReview: true,
      notes: "يلزم تخصيص حساب مستقل للدفعات المقدمة للموردين في دليل الحسابات."
    }
  ),

  supplier_adjustment: rule(
    "supplier_adjustment",
    "تسوية حساب مورد",
    "تسوية رصيد حساب المورد.",
    [
      selectableLine("debit", "liability", "الحساب المدين"),
      selectableLine("credit", "liability", "الحساب الدائن")
    ],
    {
      requiresManualReview: true
    }
  ),

  // =====================================
  // CASH AND BANKS — النقدية والبنوك
  // =====================================

  deposit: rule(
    "deposit",
    "إيداع",
    "إيداع نقدية في البنك.",
    [
      line("debit", "1120", "البنك"),
      line("credit", "1110", "الصندوق")
    ]
  ),

  withdrawal: rule(
    "withdrawal",
    "سحب",
    "سحب نقدية من البنك.",
    [
      line("debit", "1110", "الصندوق"),
      line("credit", "1120", "البنك")
    ]
  ),

  account_transfer: rule(
    "account_transfer",
    "تحويل بين الحسابات",
    "تحويل مبلغ بين حسابين نقديين أو مصرفيين.",
    [
      selectableLine("debit", "asset", "الحساب المستلم"),
      selectableLine("credit", "asset", "الحساب المحول منه")
    ],
    {
      requiresManualReview: true
    }
  ),

  bank_reconciliation: rule(
    "bank_reconciliation",
    "تسوية بنكية",
    "إثبات الفروق التي تتطلب قيوداً محاسبية.",
    [
      selectableLine("debit", "asset", "الحساب المدين"),
      selectableLine("credit", "asset", "الحساب الدائن")
    ],
    {
      requiresManualReview: true,
      notes: "لا تُسجل الفروق التوقيتية غير المحتاجة إلى قيد محاسبي."
    }
  ),

  // =====================================
  // EXPENSES — المصروفات
  // =====================================

  salaries: rule(
    "salaries",
    "رواتب",
    "إثبات دفع الرواتب.",
    [
      line("debit", "5200", "مصروف الرواتب"),
      line("credit", "1110", "الصندوق")
    ]
  ),

  rent: rule(
    "rent",
    "إيجار",
    "إثبات مصروف الإيجار.",
    [
      line("debit", "5300", "مصروف الإيجار"),
      line("credit", "1110", "الصندوق")
    ]
  ),

  electricity: rule(
    "electricity",
    "كهرباء",
    "إثبات مصروف الكهرباء.",
    [
      line("debit", "5400", "مصروف الكهرباء والمياه"),
      line("credit", "1110", "الصندوق")
    ]
  ),

  water: rule(
    "water",
    "مياه",
    "إثبات مصروف المياه.",
    [
      line("debit", "5400", "مصروف الكهرباء والمياه"),
      line("credit", "1110", "الصندوق")
    ]
  ),

  transport: rule(
    "transport",
    "نقل",
    "إثبات مصروف النقل.",
    [
      line("debit", "5500", "مصروف النقل"),
      line("credit", "1110", "الصندوق")
    ]
  ),

  maintenance: rule(
    "maintenance",
    "صيانة",
    "إثبات مصروف الصيانة.",
    [
      line("debit", "5600", "مصروف الصيانة"),
      line("credit", "1110", "الصندوق")
    ]
  ),

  insurance: rule(
    "insurance",
    "تأمين",
    "إثبات مصروف التأمين.",
    [
      line("debit", "5700", "مصروف التأمين"),
      line("credit", "1110", "الصندوق")
    ]
  ),

  // =====================================
  // REVENUES — الإيرادات
  // =====================================

  service_revenue: rule(
    "service_revenue",
    "إيرادات خدمات",
    "إثبات إيراد تقديم الخدمات.",
    [
      line("debit", "1110", "الصندوق"),
      line("credit", "4200", "إيرادات الخدمات")
    ],
    {
      notes: "إذا كان الإيراد آجلاً يستخدم حساب العملاء بدلاً من الصندوق."
    }
  ),

  commissions: rule(
    "commissions",
    "عمولات",
    "إثبات إيرادات العمولات.",
    [
      line("debit", "1110", "الصندوق"),
      line("credit", "4300", "إيرادات العمولات")
    ]
  ),

  other_revenue: rule(
    "other_revenue",
    "إيرادات أخرى",
    "إثبات الإيرادات الأخرى.",
    [
      line("debit", "1110", "الصندوق"),
      line("credit", "4400", "إيرادات أخرى")
    ],
    {
      requiresManualReview: true
    }
  ),

  accrued_revenue: rule(
    "accrued_revenue",
    "إيرادات مستحقة",
    "إثبات إيراد تحقق ولم يُقبض بعد.",
    [
      line("debit", "1170", "إيرادات مستحقة"),
      line("credit", "4200", "إيرادات الخدمات")
    ],
    {
      requiresManualReview: true
    }
  ),

  // =====================================
  // FIXED ASSETS — الأصول الثابتة
  // =====================================

  asset_purchase: rule(
    "asset_purchase",
    "شراء أصل",
    "إثبات شراء أصل ثابت.",
    [
      selectableLine("debit", "asset", "الأصل الثابت المشترى"),
      line("credit", "1110", "الصندوق")
    ],
    {
      requiresManualReview: true,
      notes: "يختار المستخدم حساب الأصل المناسب وطريقة السداد."
    }
  ),

  asset_sale: rule(
    "asset_sale",
    "بيع أصل",
    "إثبات بيع أصل ثابت.",
    [
      selectableLine("debit", "asset", "النقدية أو حساب المشتري"),
      selectableLine("debit", "asset", "مجمع الإهلاك"),
      selectableLine("credit", "asset", "الأصل بالتكلفة"),
      selectableLine("debit", "expense", "خسارة بيع الأصل"),
      selectableLine("credit", "revenue", "ربح بيع الأصل")
    ],
    {
      requiresManualReview: true,
      notes: "تحدد الأسطر والمبالغ الفعلية بحسب تكلفة الأصل ومجمع إهلاكه وسعر البيع. لا تستخدم جميع الأسطر تلقائياً."
    }
  ),

  depreciation: rule(
    "depreciation",
    "إهلاك",
    "إثبات مصروف الإهلاك.",
    [
      line("debit", "5800", "مصروف الإهلاك"),
      line("credit", "1290", "مجمع الإهلاك")
    ]
  ),

  asset_disposal: rule(
    "asset_disposal",
    "استبعاد أصل",
    "إثبات استبعاد أصل ثابت.",
    [
      selectableLine("debit", "asset", "مجمع الإهلاك أو النقدية"),
      selectableLine("credit", "asset", "الأصل بالتكلفة"),
      selectableLine("debit", "expense", "خسارة الاستبعاد"),
      selectableLine("credit", "revenue", "ربح الاستبعاد")
    ],
    {
      requiresManualReview: true,
      notes: "تحدد الأسطر المطلوبة وفق حالة الأصل وقيمته الدفترية."
    }
  ),

  // =====================================
  // INVENTORY — المخزون
  // =====================================

  inventory_purchase: rule(
    "inventory_purchase",
    "شراء بضاعة",
    "إثبات شراء بضاعة للمخزون.",
    [
      line("debit", "1150", "المخزون"),
      selectableLine("credit", "asset", "الصندوق أو البنك أو حساب آخر")
    ],
    {
      requiresManualReview: true
    }
  ),

  inventory_sale: rule(
    "inventory_sale",
    "بيع بضاعة",
    "إثبات عملية بيع البضاعة.",
    [
      selectableLine("debit", "asset", "النقدية أو العملاء"),
      line("credit", "4100", "إيرادات المبيعات"),
      line("debit", "5100", "تكلفة البضاعة المباعة"),
      line("credit", "1150", "المخزون")
    ],
    {
      requiresManualReview: true,
      notes: "يتطلب تحديد قيمة البيع وتكلفة البضاعة المباعة. لا تخلط بين القيدين."
    }
  ),

  inventory_returns: rule(
    "inventory_returns",
    "مردودات المخزون",
    "إثبات مردودات البضاعة.",
    [
      selectableLine("debit", "liability", "الموردون أو حساب التسوية"),
      line("credit", "1150", "المخزون")
    ],
    {
      requiresManualReview: true,
      notes: "يحدد اتجاه القيد وفق كون المردود من المشتريات أو من المبيعات."
    }
  ),

  inventory_damage: rule(
    "inventory_damage",
    "تلف المخزون",
    "إثبات خسارة تلف المخزون.",
    [
      selectableLine("debit", "expense", "خسائر تلف المخزون"),
      line("credit", "1150", "المخزون")
    ],
    {
      requiresManualReview: true
    }
  ),

  inventory_difference: rule(
    "inventory_difference",
    "عجز وزيادة مخزون",
    "تسوية فروق الجرد.",
    [
      selectableLine("debit", "expense", "حساب العجز أو التسوية"),
      selectableLine("credit", "asset", "حساب المخزون أو التسوية")
    ],
    {
      requiresManualReview: true,
      notes: "يحدد اتجاه القيد وفق نتيجة الجرد؛ الزيادة قد تتطلب عكس اتجاه القيد."
    }
  ),

  // =====================================
  // FINANCING — التمويل
  // =====================================

  loan_received: rule(
    "loan_received",
    "قرض",
    "إثبات الحصول على قرض.",
    [
      line("debit", "1120", "البنك"),
      selectableLine("credit", "liability", "القرض المستحق")
    ],
    {
      requiresManualReview: true
    }
  ),

  loan_payment: rule(
    "loan_payment",
    "سداد قرض",
    "إثبات سداد القرض.",
    [
      selectableLine("debit", "liability", "القرض المستحق"),
      line("credit", "1120", "البنك"),
      line("debit", "5900", "مصروف الفوائد")
    ],
    {
      requiresManualReview: true,
      notes: "يفصل مبلغ أصل القرض عن الفوائد؛ لا يُستخدم سطر الفوائد إذا لم توجد فوائد."
    }
  ),

  interest: rule(
    "interest",
    "فوائد",
    "إثبات مصروف الفوائد.",
    [
      line("debit", "5900", "مصروف الفوائد"),
      selectableLine("credit", "liability", "الفوائد المستحقة أو الحساب المسدد")
    ],
    {
      requiresManualReview: true
    }
  ),

  owner_financing: rule(
    "owner_financing",
    "تمويل من المالك",
    "إثبات تمويل مقدم من المالك.",
    [
      line("debit", "1110", "الصندوق"),
      line("credit", "3100", "رأس المال")
    ]
  ),

  // =====================================
  // EQUITY — حقوق الملكية
  // =====================================

  capital: rule(
    "capital",
    "رأس مال",
    "إثبات تقديم رأس المال.",
    [
      line("debit", "1110", "الصندوق"),
      line("credit", "3100", "رأس المال")
    ]
  ),

  drawings: rule(
    "drawings",
    "مسحوبات شخصية",
    "إثبات مسحوبات المالك.",
    [
      line("debit", "3200", "المسحوبات الشخصية"),
      line("credit", "1110", "الصندوق")
    ]
  ),

  dividends: rule(
    "dividends",
    "أرباح موزعة",
    "إثبات توزيع الأرباح.",
    [
      line("debit", "3300", "الأرباح المحتجزة"),
      selectableLine("credit", "liability", "أرباح مستحقة أو حساب الدفع")
    ],
    {
      requiresManualReview: true
    }
  ),

  // =====================================
  // TAXES — الضرائب
  // =====================================

  purchase_tax: rule(
    "purchase_tax",
    "ضريبة مشتريات",
    "إثبات ضريبة المدخلات.",
    [
      line("debit", "1180", "ضريبة مدخلات"),
      selectableLine("credit", "liability", "المورد أو حساب السداد")
    ],
    {
      requiresManualReview: true,
      notes: "تطبق فقط إذا كانت الضريبة قابلة للاسترداد وفق المعالجة المعتمدة."
    }
  ),

  sales_tax: rule(
    "sales_tax",
    "ضريبة مبيعات",
    "إثبات ضريبة المخرجات.",
    [
      selectableLine("debit", "asset", "النقدية أو العملاء"),
      line("credit", "2160", "ضريبة مخرجات")
    ],
    {
      requiresManualReview: true,
      notes: "يُفصل مبلغ الضريبة عن قيمة البيع."
    }
  ),

  tax_adjustment: rule(
    "tax_adjustment",
    "تسوية ضريبية",
    "إثبات تسوية ضريبية.",
    [
      selectableLine("debit", "asset", "الحساب المدين"),
      selectableLine("credit", "liability", "الحساب الدائن")
    ],
    {
      requiresManualReview: true
    }
  ),

  // =====================================
  // ADJUSTMENTS — التسويات
  // =====================================

  accrued_expense: rule(
    "accrued_expense",
    "مصروف مستحق",
    "إثبات مصروف تحقق ولم يُدفع بعد.",
    [
      selectableLine("debit", "expense", "حساب المصروف"),
      line("credit", "2130", "مصروفات مستحقة")
    ]
  ),

  prepaid_expense: rule(
    "prepaid_expense",
    "مصروف مقدم",
    "إثبات دفع مصروف يخص فترات مستقبلية.",
    [
      line("debit", "1160", "مصروفات مدفوعة مقدماً"),
      selectableLine("credit", "asset", "الصندوق أو البنك")
    ]
  ),

  accrued_income: rule(
    "accrued_income",
    "إيراد مستحق",
    "إثبات إيراد تحقق ولم يُقبض.",
    [
      line("debit", "1170", "إيرادات مستحقة"),
      selectableLine("credit", "revenue", "حساب الإيراد")
    ]
  ),

  unearned_revenue: rule(
    "unearned_revenue",
    "إيراد مقدم",
    "إثبات إيراد تم قبضه قبل استحقاقه.",
    [
      selectableLine("debit", "asset", "الصندوق أو البنك"),
      line("credit", "2140", "إيرادات مقدمة")
    ]
  ),

  // =====================================
  // CLOSING — العمليات الختامية
  // =====================================

  close_accounts: rule(
    "close_accounts",
    "إقفال الحسابات",
    "إقفال الحسابات المؤقتة في نهاية الفترة.",
    [],
    {
      requiresManualReview: true,
      notes: "تعالجها وحدة الإقفال وفق أرصدة الحسابات، ولا ينشأ قيد ثابت مسبقاً."
    }
  ),

  transfer_result: rule(
    "transfer_result",
    "ترحيل نتيجة النشاط",
    "ترحيل صافي الربح أو الخسارة.",
    [],
    {
      requiresManualReview: true,
      notes: "يتحدد اتجاه القيد ومبلغه بعد حساب نتيجة النشاط."
    }
  ),

  financial_statements: rule(
    "financial_statements",
    "إعداد القوائم المالية",
    "إعداد القوائم من الأرصدة المحاسبية.",
    [],
    {
      requiresManualReview: true,
      notes: "هذه عملية إعداد تقارير وليست قيداً يومياً مستقلاً."
    }
  )
});

// =====================================
// RULE LOOKUP
// =====================================

export function getAccountingRule(operationId) {
  return ACCOUNTING_RULES[operationId] || null;
}

export function getAllAccountingRules() {
  return Object.values(ACCOUNTING_RULES);
}

export function hasAccountingRule(operationId) {
  return Object.prototype.hasOwnProperty.call(
    ACCOUNTING_RULES,
    operationId
  );
}

export function getRuleLines(operationId) {
  const accountingRule = getAccountingRule(operationId);

  return accountingRule
    ? accountingRule.lines
    : [];
}

export function requiresManualReview(operationId) {
  const accountingRule = getAccountingRule(operationId);

  return accountingRule
    ? accountingRule.requiresManualReview
    : true;
}
