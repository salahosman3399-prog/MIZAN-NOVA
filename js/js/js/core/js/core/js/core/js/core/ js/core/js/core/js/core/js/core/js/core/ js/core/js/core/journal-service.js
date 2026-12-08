
/* =========================================
   MIZAN NOVA
   JOURNAL SERVICE
   ========================================= */

import {
  buildJournalEntry
} from "./journal-builder.js";

import {
  buildReversalEntry,
  linkReversalEntries
} from "./journal-reversal.js";

import {
  validateJournalLines
} from "./journal-validator.js";

import {
  dbGetById,
  dbPut,
  dbDelete
} from "../db.js";

const ENTRY_STORE = "journalEntries";
const LINE_STORE = "journalLines";

function failure(code, message, errors = []) {
  return {
    success: false,
    code,
    message,
    errors
  };
}

function createTimestamp() {
  return new Date().toISOString();
}

function makeLineRecords(entry) {
  return entry.lines.map((line, index) => ({
    id: `${entry.id}-${index + 1}`,
    entryId: entry.id,
    lineNumber: index + 1,
    accountId: line.accountId,
    accountCode: line.accountCode,
    accountName: line.accountName,
    side: line.side,
    amount: line.amount,
    description: line.description || ""
  }));
}

async function saveEntry(entry) {
  await dbPut(ENTRY_STORE, entry);

  const lineRecords = makeLineRecords(entry);

  for (const line of lineRecords) {
    await dbPut(LINE_STORE, line);
  }

  return entry;
}

async function getEntry(entryId) {
  const entry = await dbGetById(ENTRY_STORE, entryId);

  if (!entry) return null;

  return entry;
}

// =====================================
// CREATE DRAFT
// =====================================

export async function createJournalDraft(
  operationId,
  data = {}
) {
  try {
    const result = buildJournalEntry(operationId, data);

    if (!result.success) {
      return result;
    }

    await saveEntry(result.entry);

    return {
      success: true,
      code: "DRAFT_SAVED",
      message: "تم إنشاء مسودة القيد وحفظها بنجاح.",
      entry: result.entry
    };

  } catch (error) {
    return failure(
      "DRAFT_SAVE_FAILED",
      "تعذر حفظ مسودة القيد.",
      [{ message: error.message }]
    );
  }
}

// =====================================
// GET ENTRY
// =====================================

export async function getJournalEntry(entryId) {
  try {
    const entry = await getEntry(entryId);

    if (!entry) {
      return failure(
        "ENTRY_NOT_FOUND",
        "القيد المطلوب غير موجود."
      );
    }

    return {
      success: true,
      code: "ENTRY_FOUND",
      entry
    };

  } catch (error) {
    return failure(
      "ENTRY_READ_FAILED",
      "تعذر قراءة بيانات القيد.",
      [{ message: error.message }]
    );
  }
}

// =====================================
// POST DRAFT
// =====================================

export async function postJournalEntry(entryId) {
  try {
    const entry = await getEntry(entryId);

    if (!entry) {
      return failure(
        "ENTRY_NOT_FOUND",
        "القيد المطلوب غير موجود."
      );
    }

    if (entry.status !== "draft") {
      return failure(
        "INVALID_ENTRY_STATUS",
        "لا يمكن ترحيل هذا القيد؛ فهو ليس مسودة."
      );
    }

    if (!Array.isArray(entry.lines)) {
      return failure(
        "INVALID_ENTRY_LINES",
        "أسطر القيد غير موجودة."
      );
    }

    const validation = validateJournalLines(entry.lines);

    if (!validation.valid) {
      return failure(
        "VALIDATION_FAILED",
        validation.message,
        validation.errors
      );
    }

    const updatedEntry = {
      ...entry,
      status: "posted",
      postedAt: createTimestamp(),
      totals: validation.totals
    };

    await dbPut(ENTRY_STORE, updatedEntry);

    return {
      success: true,
      code: "ENTRY_POSTED",
      message: "تم ترحيل القيد بنجاح.",
      entry: updatedEntry
    };

  } catch (error) {
    return failure(
      "POST_FAILED",
      "تعذر ترحيل القيد.",
      [{ message: error.message }]
    );
  }
}

// =====================================
// CANCEL DRAFT
// =====================================

export async function cancelJournalDraft(entryId) {
  try {
    const entry = await getEntry(entryId);

    if (!entry) {
      return failure(
        "ENTRY_NOT_FOUND",
        "القيد المطلوب غير موجود."
      );
    }

    if (entry.status !== "draft") {
      return failure(
        "CANNOT_CANCEL_POSTED_ENTRY",
        "لا يمكن إلغاء قيد تم ترحيله."
      );
    }

    await dbDelete(ENTRY_STORE, entryId);

    for (let index = 0; index < entry.lines.length; index++) {
      await dbDelete(
        LINE_STORE,
        `${entryId}-${index + 1}`
      );
    }

    return {
      success: true,
      code: "DRAFT_CANCELLED",
      message: "تم إلغاء مسودة القيد."
    };

  } catch (error) {
    return failure(
      "CANCEL_FAILED",
      "تعذر إلغاء مسودة القيد.",
      [{ message: error.message }]
    );
  }
}

// =====================================
// CREATE REVERSAL DRAFT
// =====================================

export async function createReversalDraft(
  originalEntryId,
  reason,
  reversalDate
) {
  try {
    const originalEntry = await getEntry(originalEntryId);

    if (!originalEntry) {
      return failure(
        "ORIGINAL_ENTRY_NOT_FOUND",
        "القيد الأصلي غير موجود."
      );
    }

    if (originalEntry.reversalEntryId) {
      return failure(
        "ALREADY_REVERSED",
        "تم عكس هذا القيد سابقاً."
      );
    }

    const result = buildReversalEntry(
      originalEntry,
      reason,
      reversalDate
    );

    if (!result.success) {
      return result;
    }

    await saveEntry(result.reversalEntry);

    return {
      success: true,
      code: "REVERSAL_DRAFT_SAVED",
      message: "تم حفظ القيد العكسي كمسودة للمراجعة.",
      originalEntry,
      reversalEntry: result.reversalEntry
    };

  } catch (error) {
    return failure(
      "REVERSAL_SAVE_FAILED",
      "تعذر إنشاء مسودة القيد العكسي.",
      [{ message: error.message }]
    );
  }
}

// =====================================
// POST REVERSAL
// =====================================

export async function postReversalEntry(reversalEntryId) {
  try {
    const reversalEntry = await getEntry(reversalEntryId);

    if (!reversalEntry) {
      return failure(
        "REVERSAL_NOT_FOUND",
        "القيد العكسي غير موجود."
      );
    }

    if (reversalEntry.entryType !== "reversal") {
      return failure(
        "NOT_A_REVERSAL",
        "القيد المحدد ليس قيداً عكسياً."
      );
    }

    if (reversalEntry.status !== "draft") {
      return failure(
        "INVALID_REVERSAL_STATUS",
        "القيد العكسي ليس مسودة."
      );
    }

    const originalEntry = await getEntry(
      reversalEntry.originalEntryId
    );

    if (!originalEntry) {
      return failure(
        "ORIGINAL_ENTRY_NOT_FOUND",
        "القيد الأصلي المرتبط غير موجود."
      );
    }

    if (originalEntry.reversalEntryId) {
      return failure(
        "ALREADY_REVERSED",
        "تم عكس القيد الأصلي بالفعل."
      );
    }

    const linkResult = linkReversalEntries(
      originalEntry,
      reversalEntry
    );

    if (!linkResult.success) {
      return linkResult;
    }

    const validation = validateJournalLines(
      reversalEntry.lines
    );

    if (!validation.valid) {
      return failure(
        "REVERSAL_VALIDATION_FAILED",
        validation.message,
        validation.errors
      );
    }

    const postedReversal = {
      ...reversalEntry,
      status: "posted",
      postedAt: createTimestamp(),
      totals: validation.totals
    };

    const updatedOriginal = {
      ...linkResult.originalEntryUpdate,
      status: "posted"
    };

    await dbPut(ENTRY_STORE, postedReversal);
    await dbPut(ENTRY_STORE, updatedOriginal);

    return {
      success: true,
      code: "REVERSAL_POSTED",
      message: "تم ترحيل القيد العكسي وربطه بالقيد الأصلي.",
      originalEntry: updatedOriginal,
      reversalEntry: postedReversal
    };

  } catch (error) {
    return failure(
      "REVERSAL_POST_FAILED",
      "تعذر ترحيل القيد العكسي.",
      [{ message: error.message }]
    );
  }
}
