
/* =========================================
   MIZAN NOVA
   ACCOUNTING OPERATIONS CATALOG
   ========================================= */

export const OPERATION_GROUPS = Object.freeze([
  {
    id: "sales",
    name: "المبيعات",
    operations: [
      { id: "cash_sale", name: "بيع نقدي" },
      { id: "credit_sale", name: "بيع بالآجل" },
      { id: "sales_return", name: "مردودات المبيعات" },
      { id: "sales_discount", name: "خصومات المبيعات" }
    ]
  },
  {
    id: "purchases",
    name: "المشتريات",
    operations: [
      { id: "cash_purchase", name: "شراء نقدي" },
      { id: "credit_purchase", name: "شراء بالآجل" },
      { id: "purchase_return", name: "مردودات المشتريات" },
      { id: "purchase_discount", name: "خصومات المشتريات" }
    ]
  },
  {
    id: "customers",
    name: "العملاء",
    operations: [
      { id: "customer_collection", name: "تحصيل من عميل" },
      { id: "customer_advance", name: "دفعة مقدمة من عميل" },
      { id: "bad_debt", name: "ديون معدومة" },
      { id: "customer_adjustment", name: "تسوية حساب عميل" }
    ]
  },
  {
    id: "suppliers",
    name: "الموردون",
    operations: [
      { id: "supplier_payment", name: "سداد مورد" },
      { id: "supplier_advance", name: "دفعة مقدمة لمورد" },
      { id: "supplier_adjustment", name: "تسوية حساب مورد" }
    ]
  },
  {
    id: "cash_banks",
    name: "النقدية والبنوك",
    operations: [
      { id: "deposit", name: "إيداع" },
      { id: "withdrawal", name: "سحب" },
      { id: "account_transfer", name: "تحويل بين الحسابات" },
      { id: "bank_reconciliation", name: "تسوية بنكية" }
    ]
  },
  {
    id: "expenses",
    name: "المصروفات",
    operations: [
      { id: "salaries", name: "رواتب" },
      { id: "rent", name: "إيجار" },
      { id: "electricity", name: "كهرباء" },
      { id: "water", name: "مياه" },
      { id: "transport", name: "نقل" },
      { id: "maintenance", name: "صيانة" },
      { id: "insurance", name: "تأمين" }
    ]
  },
  {
    id: "revenues",
    name: "الإيرادات",
    operations: [
      { id: "service_revenue", name: "إيرادات خدمات" },
      { id: "commissions", name: "عمولات" },
      { id: "other_revenue", name: "إيرادات أخرى" },
      { id: "accrued_revenue", name: "إيرادات مستحقة" }
    ]
  },
  {
    id: "fixed_assets",
    name: "الأصول الثابتة",
    operations: [
      { id: "asset_purchase", name: "شراء أصل" },
      { id: "asset_sale", name: "بيع أصل" },
      { id: "depreciation", name: "إهلاك" },
      { id: "asset_disposal", name: "استبعاد أصل" }
    ]
  },
  {
    id: "inventory",
    name: "المخزون",
    operations: [
      { id: "inventory_purchase", name: "شراء بضاعة" },
      { id: "inventory_sale", name: "بيع بضاعة" },
      { id: "inventory_returns", name: "مردودات" },
      { id: "inventory_damage", name: "تلف" },
      { id: "inventory_difference", name: "عجز وزيادة مخزون" }
    ]
  },
  {
    id: "financing",
    name: "التمويل",
    operations: [
      { id: "loan_received", name: "قرض" },
      { id: "loan_payment", name: "سداد قرض" },
      { id: "interest", name: "فوائد" },
      { id: "owner_financing", name: "تمويل من المالك" }
    ]
  },
  {
    id: "equity",
    name: "حقوق الملكية",
    operations: [
      { id: "capital", name: "رأس مال" },
      { id: "drawings", name: "مسحوبات شخصية" },
      { id: "dividends", name: "أرباح موزعة" }
    ]
  },
  {
    id: "taxes",
    name: "الضرائب",
    operations: [
      { id: "purchase_tax", name: "ضريبة مشتريات" },
      { id: "sales_tax", name: "ضريبة مبيعات" },
      { id: "tax_adjustment", name: "تسوية ضريبية" }
    ]
  },
  {
    id: "adjustments",
    name: "التسويات المحاسبية",
    operations: [
      { id: "accrued_expense", name: "مصروف مستحق" },
      { id: "prepaid_expense", name: "مصروف مقدم" },
      { id: "accrued_income", name: "إيراد مستحق" },
      { id: "unearned_revenue", name: "إيراد مقدم" }
    ]
  },
  {
    id: "closing",
    name: "العمليات الختامية",
    operations: [
      { id: "close_accounts", name: "إقفال الحسابات" },
      { id: "transfer_result", name: "ترحيل نتيجة النشاط" },
      { id: "financial_statements", name: "إعداد القوائم المالية" }
    ]
  }
]);

export function getOperationGroup(groupId) {
  return OPERATION_GROUPS.find(
    group => group.id === groupId
  ) || null;
}

export function getOperation(groupId, operationId) {
  const group = getOperationGroup(groupId);

  if (!group) return null;

  return group.operations.find(
    operation => operation.id === operationId
  ) || null;
}
