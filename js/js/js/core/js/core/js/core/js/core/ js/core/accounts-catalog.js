
/* =========================================
   MIZAN NOVA
   ACCOUNTS CATALOG
   ========================================= */

export const ACCOUNT_TYPES = Object.freeze({
  ASSET: "asset",
  LIABILITY: "liability",
  EQUITY: "equity",
  REVENUE: "revenue",
  EXPENSE: "expense"
});

export const NORMAL_BALANCES = Object.freeze({
  DEBIT: "debit",
  CREDIT: "credit"
});

export const ACCOUNTS_CATALOG = Object.freeze([

  // =====================================
  // 1. ASSETS — الأصول
  // =====================================

  {
    id: "1000",
    code: "1000",
    name: "الأصول",
    type: "asset",
    normalBalance: "debit",
    parentId: null,
    isGroup: true
  },
  {
    id: "1100",
    code: "1100",
    name: "الأصول المتداولة",
    type: "asset",
    normalBalance: "debit",
    parentId: "1000",
    isGroup: true
  },
  {
    id: "1110",
    code: "1110",
    name: "الصندوق",
    type: "asset",
    normalBalance: "debit",
    parentId: "1100"
  },
  {
    id: "1120",
    code: "1120",
    name: "البنك",
    type: "asset",
    normalBalance: "debit",
    parentId: "1100"
  },
  {
    id: "1130",
    code: "1130",
    name: "العملاء",
    type: "asset",
    normalBalance: "debit",
    parentId: "1100"
  },
  {
    id: "1140",
    code: "1140",
    name: "أوراق القبض",
    type: "asset",
    normalBalance: "debit",
    parentId: "1100"
  },
  {
    id: "1150",
    code: "1150",
    name: "المخزون",
    type: "asset",
    normalBalance: "debit",
    parentId: "1100"
  },
  {
    id: "1160",
    code: "1160",
    name: "مصروفات مدفوعة مقدماً",
    type: "asset",
    normalBalance: "debit",
    parentId: "1100"
  },
  {
    id: "1170",
    code: "1170",
    name: "إيرادات مستحقة",
    type: "asset",
    normalBalance: "debit",
    parentId: "1100"
  },
  {
    id: "1180",
    code: "1180",
    name: "ضريبة مدخلات",
    type: "asset",
    normalBalance: "debit",
    parentId: "1100"
  },

  {
    id: "1200",
    code: "1200",
    name: "الأصول غير المتداولة",
    type: "asset",
    normalBalance: "debit",
    parentId: "1000",
    isGroup: true
  },
  {
    id: "1210",
    code: "1210",
    name: "الأراضي",
    type: "asset",
    normalBalance: "debit",
    parentId: "1200"
  },
  {
    id: "1220",
    code: "1220",
    name: "المباني",
    type: "asset",
    normalBalance: "debit",
    parentId: "1200"
  },
  {
    id: "1230",
    code: "1230",
    name: "الأثاث والتجهيزات",
    type: "asset",
    normalBalance: "debit",
    parentId: "1200"
  },
  {
    id: "1240",
    code: "1240",
    name: "الآلات والمعدات",
    type: "asset",
    normalBalance: "debit",
    parentId: "1200"
  },
  {
    id: "1250",
    code: "1250",
    name: "السيارات ووسائل النقل",
    type: "asset",
    normalBalance: "debit",
    parentId: "1200"
  },
  {
    id: "1290",
    code: "1290",
    name: "مجمع الإهلاك",
    type: "asset",
    normalBalance: "credit",
    parentId: "1200",
    isContra: true
  },

  // =====================================
  // 2. LIABILITIES — الالتزامات
  // =====================================

  {
    id: "2000",
    code: "2000",
    name: "الالتزامات",
    type: "liability",
    normalBalance: "credit",
    parentId: null,
    isGroup: true
  },
  {
    id: "2100",
    code: "2100",
    name: "الالتزامات المتداولة",
    type: "liability",
    normalBalance: "credit",
    parentId: "2000",
    isGroup: true
  },
  {
    id: "2110",
    code: "2110",
    name: "الموردون",
    type: "liability",
    normalBalance: "credit",
    parentId: "2100"
  },
  {
    id: "2120",
    code: "2120",
    name: "أوراق الدفع",
    type: "liability",
    normalBalance: "credit",
    parentId: "2100"
  },
  {
    id: "2130",
    code: "2130",
    name: "مصروفات مستحقة",
    type: "liability",
    normalBalance: "credit",
    parentId: "2100"
  },
  {
    id: "2140",
    code: "2140",
    name: "إيرادات مقدمة",
    type: "liability",
    normalBalance: "credit",
    parentId: "2100"
  },
  {
    id: "2150",
    code: "2150",
    name: "قروض قصيرة الأجل",
    type: "liability",
    normalBalance: "credit",
    parentId: "2100"
  },
  {
    id: "2160",
    code: "2160",
    name: "ضريبة مخرجات",
    type: "liability",
    normalBalance: "credit",
    parentId: "2100"
  },

  {
    id: "2200",
    code: "2200",
    name: "الالتزامات طويلة الأجل",
    type: "liability",
    normalBalance: "credit",
    parentId: "2000",
    isGroup: true
  },
  {
    id: "2210",
    code: "2210",
    name: "قروض طويلة الأجل",
    type: "liability",
    normalBalance: "credit",
    parentId: "2200"
  },

  // =====================================
  // 3. EQUITY — حقوق الملكية
  // =====================================

  {
    id: "3000",
    code: "3000",
    name: "حقوق الملكية",
    type: "equity",
    normalBalance: "credit",
    parentId: null,
    isGroup: true
  },
  {
    id: "3100",
    code: "3100",
    name: "رأس المال",
    type: "equity",
    normalBalance: "credit",
    parentId: "3000"
  },
  {
    id: "3200",
    code: "3200",
    name: "المسحوبات الشخصية",
    type: "equity",
    normalBalance: "debit",
    parentId: "3000"
  },
  {
    id: "3300",
    code: "3300",
    name: "الأرباح المحتجزة",
    type: "equity",
    normalBalance: "credit",
    parentId: "3000"
  },
  {
    id: "3400",
    code: "3400",
    name: "نتيجة النشاط",
    type: "equity",
    normalBalance: "credit",
    parentId: "3000"
  },

  // =====================================
  // 4. REVENUES — الإيرادات
  // =====================================

  {
    id: "4000",
    code: "4000",
    name: "الإيرادات",
    type: "revenue",
    normalBalance: "credit",
    parentId: null,
    isGroup: true
  },
  {
    id: "4100",
    code: "4100",
    name: "إيرادات المبيعات",
    type: "revenue",
    normalBalance: "credit",
    parentId: "4000"
  },
  {
    id: "4200",
    code: "4200",
    name: "إيرادات الخدمات",
    type: "revenue",
    normalBalance: "credit",
    parentId: "4000"
  },
  {
    id: "4300",
    code: "4300",
    name: "إيرادات العمولات",
    type: "revenue",
    normalBalance: "credit",
    parentId: "4000"
  },
  {
    id: "4400",
    code: "4400",
    name: "إيرادات أخرى",
    type: "revenue",
    normalBalance: "credit",
    parentId: "4000"
  },
  {
    id: "4500",
    code: "4500",
    name: "مردودات وخصومات المبيعات",
    type: "revenue",
    normalBalance: "debit",
    parentId: "4000",
    isContra: true
  },

  // =====================================
  // 5. EXPENSES — المصروفات
  // =====================================

  {
    id: "5000",
    code: "5000",
    name: "المصروفات",
    type: "expense",
    normalBalance: "debit",
    parentId: null,
    isGroup: true
  },
  {
    id: "5100",
    code: "5100",
    name: "تكلفة البضاعة المباعة",
    type: "expense",
    normalBalance: "debit",
    parentId: "5000"
  },
  {
    id: "5200",
    code: "5200",
    name: "مصروف الرواتب",
    type: "expense",
    normalBalance: "debit",
    parentId: "5000"
  },
  {
    id: "5300",
    code: "5300",
    name: "مصروف الإيجار",
    type: "expense",
    normalBalance: "debit",
    parentId: "5000"
  },
  {
    id: "5400",
    code: "5400",
    name: "مصروف الكهرباء والمياه",
    type: "expense",
    normalBalance: "debit",
    parentId: "5000"
  },
  {
    id: "5500",
    code: "5500",
    name: "مصروف النقل",
    type: "expense",
    normalBalance: "debit",
    parentId: "5000"
  },
  {
    id: "5600",
    code: "5600",
    name: "مصروف الصيانة",
    type: "expense",
    normalBalance: "debit",
    parentId: "5000"
  },
  {
    id: "5700",
    code: "5700",
    name: "مصروف التأمين",
    type: "expense",
    normalBalance: "debit",
    parentId: "5000"
  },
  {
    id: "5800",
    code: "5800",
    name: "مصروف الإهلاك",
    type: "expense",
    normalBalance: "debit",
    parentId: "5000"
  },
  {
    id: "5900",
    code: "5900",
    name: "مصروف الفوائد",
    type: "expense",
    normalBalance: "debit",
    parentId: "5000"
  },
  {
    id: "5950",
    code: "5950",
    name: "مصروفات أخرى",
    type: "expense",
    normalBalance: "debit",
    parentId: "5000"
  }
]);

// =====================================
// LOOKUP FUNCTIONS
// =====================================

export function getAccount(accountId) {
  return ACCOUNTS_CATALOG.find(
    account => account.id === String(accountId)
  ) || null;
}

export function getAccountByCode(code) {
  return ACCOUNTS_CATALOG.find(
    account => account.code === String(code)
  ) || null;
}

export function getAccountsByType(type) {
  return ACCOUNTS_CATALOG.filter(
    account => account.type === type
  );
}

export function getChildAccounts(parentId) {
  return ACCOUNTS_CATALOG.filter(
    account => account.parentId === String(parentId)
  );
}

export function getPostingAccounts() {
  return ACCOUNTS_CATALOG.filter(
    account => account.isGroup !== true
  );
}

export function isPostingAccount(accountId) {
  const account = getAccount(accountId);

  return Boolean(
    account && account.isGroup !== true
  );
}

export function getAccountNormalBalance(accountId) {
  const account = getAccount(accountId);

  return account ? account.normalBalance : null;
}
