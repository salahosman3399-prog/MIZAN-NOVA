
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

export const ACCOUNTS_CATALOG = Object.freeze([
  {
    code: "1000",
    name: "الأصول",
    type: "asset",
    parent: null,
    level: 1
  },
  {
    code: "1100",
    name: "الأصول المتداولة",
    type: "asset",
    parent: "1000",
    level: 2
  },
  {
    code: "1110",
    name: "النقدية بالصندوق",
    type: "asset",
    parent: "1100",
    level: 3
  },
  {
    code: "1120",
    name: "البنوك",
    type: "asset",
    parent: "1100",
    level: 3
  },
  {
    code: "1130",
    name: "العملاء",
    type: "asset",
    parent: "1100",
    level: 3
  },
  {
    code: "1140",
    name: "أوراق القبض",
    type: "asset",
    parent: "1100",
    level: 3
  },
  {
    code: "1150",
    name: "المخزون",
    type: "asset",
    parent: "1100",
    level: 3
  },
  {
    code: "1160",
    name: "المصروفات المقدمة",
    type: "asset",
    parent: "1100",
    level: 3
  },
  {
    code: "1170",
    name: "الإيرادات المستحقة",
    type: "asset",
    parent: "1100",
    level: 3
  },
  {
    code: "1200",
    name: "الأصول غير المتداولة",
    type: "asset",
    parent: "1000",
    level: 2
  },
  {
    code: "1210",
    name: "الأراضي",
    type: "asset",
    parent: "1200",
    level: 3
  },
  {
    code: "1220",
    name: "المباني",
    type: "asset",
    parent: "1200",
    level: 3
  },
  {
    code: "1230",
    name: "الآلات والمعدات",
    type: "asset",
    parent: "1200",
    level: 3
  },
  {
    code: "1240",
    name: "الأثاث",
    type: "asset",
    parent: "1200",
    level: 3
  },
  {
    code: "1250",
    name: "السيارات",
    type: "asset",
    parent: "1200",
    level: 3
  },
  {
    code: "1260",
    name: "مجمع الإهلاك",
    type: "asset",
    parent: "1200",
    level: 3,
    contra: true
  },

  {
    code: "2000",
    name: "الخصوم",
    type: "liability",
    parent: null,
    level: 1
  },
  {
    code: "2100",
    name: "الخصوم المتداولة",
    type: "liability",
    parent: "2000",
    level: 2
  },
  {
    code: "2110",
    name: "الموردون",
    type: "liability",
    parent: "2100",
    level: 3
  },
  {
    code: "2120",
    name: "أوراق الدفع",
    type: "liability",
    parent: "2100",
    level: 3
  },
  {
    code: "2130",
    name: "المصروفات المستحقة",
    type: "liability",
    parent: "2100",
    level: 3
  },
  {
    code: "2140",
    name: "الإيرادات المقدمة",
    type: "liability",
    parent: "2100",
    level: 3
  },
  {
    code: "2150",
    name: "ضرائب مستحقة",
    type: "liability",
    parent: "2100",
    level: 3
  },
  {
    code: "2200",
    name: "الخصوم طويلة الأجل",
    type: "liability",
    parent: "2000",
    level: 2
  },
  {
    code: "2210",
    name: "القروض طويلة الأجل",
    type: "liability",
    parent: "2200",
    level: 3
  },

  {
    code: "3000",
    name: "حقوق الملكية",
    type: "equity",
    parent: null,
    level: 1
  },
  {
    code: "3110",
    name: "رأس المال",
    type: "equity",
    parent: "3000",
    level: 2
  },
  {
    code: "3120",
    name: "المسحوبات الشخصية",
    type: "equity",
    parent: "3000",
    level: 2
  },
  {
    code: "3130",
    name: "الأرباح المحتجزة",
    type: "equity",
    parent: "3000",
    level: 2
  },
  {
    code: "3140",
    name: "نتيجة النشاط",
    type: "equity",
    parent: "3000",
    level: 2
  },

  {
    code: "4000",
    name: "الإيرادات",
    type: "revenue",
    parent: null,
    level: 1
  },
  {
    code: "4110",
    name: "إيرادات المبيعات",
    type: "revenue",
    parent: "4000",
    level: 2
  },
  {
    code: "4120",
    name: "إيرادات الخدمات",
    type: "revenue",
    parent: "4000",
    level: 2
  },
  {
    code: "4130",
    name: "إيرادات العمولات",
    type: "revenue",
    parent: "4000",
    level: 2
  },
  {
    code: "4140",
    name: "إيرادات أخرى",
    type: "revenue",
    parent: "4000",
    level: 2
  },
  {
    code: "4150",
    name: "مردودات المبيعات",
    type: "revenue",
    parent: "4000",
    level: 2,
    contra: true
  },
  {
    code: "4160",
    name: "خصومات المبيعات",
    type: "revenue",
    parent: "4000",
    level: 2,
    contra: true
  },

  {
    code: "5000",
    name: "المصروفات",
    type: "expense",
    parent: null,
    level: 1
  },
  {
    code: "5110",
    name: "تكلفة البضاعة المباعة",
    type: "expense",
    parent: "5000",
    level: 2
  },
  {
    code: "5120",
    name: "الرواتب والأجور",
    type: "expense",
    parent: "5000",
    level: 2
  },
  {
    code: "5130",
    name: "مصروف الإيجار",
    type: "expense",
    parent: "5000",
    level: 2
  },
  {
    code: "5140",
    name: "مصروف الكهرباء",
    type: "expense",
    parent: "5000",
    level: 2
  },
  {
    code: "5150",
    name: "مصروف المياه",
    type: "expense",
    parent: "5000",
    level: 2
  },
  {
    code: "5160",
    name: "مصروف النقل",
    type: "expense",
    parent: "5000",
    level: 2
  },
  {
    code: "5170",
    name: "مصروف الصيانة",
    type: "expense",
    parent: "5000",
    level: 2
  },
  {
    code: "5180",
    name: "مصروف التأمين",
    type: "expense",
    parent: "5000",
    level: 2
  },
  {
    code: "5190",
    name: "مصروف الإهلاك",
    type: "expense",
    parent: "5000",
    level: 2
  },
  {
    code: "5200",
    name: "مصروف الفوائد",
    type: "expense",
    parent: "5000",
    level: 2
  },
  {
    code: "5210",
    name: "الديون المعدومة",
    type: "expense",
    parent: "5000",
    level: 2
  },
  {
    code: "5220",
    name: "مردودات المشتريات",
    type: "expense",
    parent: "5000",
    level: 2
  },
  {
    code: "5230",
    name: "خصومات المشتريات",
    type: "expense",
    parent: "5000",
    level: 2
  }
]);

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

export function getChildAccounts(parentCode) {
  return ACCOUNTS_CATALOG.filter(
    account => account.parent === String(parentCode)
  );
}

export function getPostingAccounts() {
  const parentCodes = new Set(
    ACCOUNTS_CATALOG
      .filter(account => account.parent !== null)
      .map(account => account.parent)
  );

  return ACCOUNTS_CATALOG.filter(
    account => !parentCodes.has(account.code)
  );
}
