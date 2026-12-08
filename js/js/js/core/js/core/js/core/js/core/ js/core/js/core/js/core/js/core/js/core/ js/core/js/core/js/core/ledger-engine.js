
import { dbGetAll } from "../db.js";

/**
 * MIZAN NOVA
 * Ledger Engine
 *
 * يبني دفتر الأستاذ من القيود المرحلة فقط.
 */

/**
 * جلب القيود المرحلة مرتبة حسب التاريخ.
 */
export async function getPostedJournalEntries() {
  const entries = await dbGetAll("journalEntries");

  return entries
    .filter(entry => entry.status === "posted")
    .sort((a, b) => {
      const dateCompare = String(a.date || "").localeCompare(
        String(b.date || "")
      );

      if (dateCompare !== 0) return dateCompare;

      return String(a.id || "").localeCompare(String(b.id || ""));
    });
}

/**
 * إنشاء دفتر الأستاذ لحساب واحد.
 */
export async function buildAccountLedger(accountId, options = {}) {
  if (!accountId) {
    throw new Error("يجب تحديد الحساب.");
  }

  const entries = await getPostedJournalEntries();

  const fromDate = options.fromDate || null;
  const toDate = options.toDate || null;

  const movements = [];

  for (const entry of entries) {
    if (fromDate && entry.date < fromDate) continue;
    if (toDate && entry.date > toDate) continue;

    const lines = Array.isArray(entry.lines) ? entry.lines : [];

    for (const line of lines) {
      if (line.accountId !== accountId) continue;

      movements.push({
        entryId: entry.id,
        entryNumber: entry.entryNumber || entry.id,
        date: entry.date,
        description: line.description || entry.description || "",
        debit: line.side === "debit" ? Number(line.amount) : 0,
        credit: line.side === "credit" ? Number(line.amount) : 0
      });
    }
  }

  movements.sort((a, b) => {
    const dateCompare = String(a.date || "").localeCompare(
      String(b.date || "")
    );

    if (dateCompare !== 0) return dateCompare;

    return String(a.entryId || "").localeCompare(
      String(b.entryId || "")
    );
  });

  let totalDebit = 0;
  let totalCredit = 0;
  let balance = 0;

  const rows = movements.map(movement => {
    totalDebit += movement.debit;
    totalCredit += movement.credit;

    balance += movement.debit - movement.credit;

    return {
      ...movement,
      balance: Math.round(balance * 100) / 100,
      balanceSide: balance > 0
        ? "debit"
        : balance < 0
          ? "credit"
          : "balanced"
    };
  });

  return {
    accountId,
    fromDate,
    toDate,
    movements: rows,
    totalDebit: Math.round(totalDebit * 100) / 100,
    totalCredit: Math.round(totalCredit * 100) / 100,
    endingBalance: Math.round(balance * 100) / 100,
    balanceSide: balance > 0
      ? "debit"
      : balance < 0
        ? "credit"
        : "balanced",
    movementCount: rows.length
  };
}

/**
 * إنشاء دفتر الأستاذ لجميع الحسابات التي ظهرت في القيود المرحلة.
 */
export async function buildGeneralLedger(options = {}) {
  const entries = await getPostedJournalEntries();
  const ledgerMap = new Map();

  for (const entry of entries) {
    if (options.fromDate && entry.date < options.fromDate) continue;
    if (options.toDate && entry.date > options.toDate) continue;

    const lines = Array.isArray(entry.lines) ? entry.lines : [];

    for (const line of lines) {
      if (!line.accountId) continue;

      if (!ledgerMap.has(line.accountId)) {
        ledgerMap.set(line.accountId, {
          accountId: line.accountId,
          accountCode: line.accountCode || "",
          accountName: line.accountName || "",
          totalDebit: 0,
          totalCredit: 0,
          balance: 0,
          movementCount: 0
        });
      }

      const account = ledgerMap.get(line.accountId);
      const amount = Number(line.amount) || 0;

      if (line.side === "debit") {
        account.totalDebit += amount;
        account.balance += amount;
      } else if (line.side === "credit") {
        account.totalCredit += amount;
        account.balance -= amount;
      }

      account.movementCount++;
    }
  }

  return Array.from(ledgerMap.values())
    .map(account => ({
      ...account,
      totalDebit: Math.round(account.totalDebit * 100) / 100,
      totalCredit: Math.round(account.totalCredit * 100) / 100,
      balance: Math.round(account.balance * 100) / 100,
      balanceSide: account.balance > 0
        ? "debit"
        : account.balance < 0
          ? "credit"
          : "balanced"
    }))
    .sort((a, b) =>
      String(a.accountCode).localeCompare(String(b.accountCode))
    );
}
