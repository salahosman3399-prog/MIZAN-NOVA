
/*
 * MIZAN NOVA
 * File: js/core/posting-manager.js
 * Purpose: Journal posting, cancellation and reversal management.
 */

import {
  dbAdd,
  dbPut,
  dbGetById,
  dbGetAll
} from "../db.js";

import {
  canPostJournalEntry
} from "./period-manager.js";

import {
  validateJournalEntry
} from "./journal-validator.js";

import {
  createReversalEntry
} from "./journal-engine.js";

/* =================================
   CONSTANTS
================================= */

const ENTRY_STATUS = {
  DRAFT: "draft",
  POSTED: "posted",
  CANCELLED: "cancelled"
};

const ENTRY_TYPE = {
  NORMAL: "normal",
  REVERSAL: "reversal"
};

/* =================================
   INTERNAL UTILITIES
================================= */

function createId(prefix = "ID") {
  return (
    prefix +
    "-" +
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 9)
  );
}

function getEntryId(entry) {
  return entry?.id || entry?.entryId || entry?.EntryID || null;
}

function getLineEntryId(line) {
  return line?.entryId || line?.EntryID || line?.entryID || null;
}

function normalizeLines(lines, entryId) {
  if (!Array.isArray(lines)) {
    throw new Error("أسطر القيد غير موجودة أو غير صحيحة.");
  }

  return lines.map((line, index) => ({
    ...line,
    id: line.id || line.lineId || createId("LINE"),
    entryId,
    lineOrder: index + 1
  }));
}

async function getEntryLines(entryId) {
  const allLines = await dbGetAll("journalLines");

  return (allLines || []).filter(
    line => getLineEntryId(line) === entryId
  );
}

async function getStoredEntry(entryId) {
  const entry = await dbGetById("journalEntries", entryId);

  if (!entry) {
    throw new Error("القيد المحاسبي غير موجود.");
  }

  const lines = await getEntryLines(entryId);

  return {
    ...entry,
    lines
  };
}

function ensureDraft(entry) {
  if (entry.status !== ENTRY_STATUS.DRAFT) {
    throw new Error("هذا الإجراء متاح للقيود غير المرحلة فقط.");
  }
}

function ensurePosted(entry) {
  if (entry.status !== ENTRY_STATUS.POSTED) {
    throw new Error("لا يمكن تنفيذ هذا الإجراء إلا على قيد مرحّل.");
  }
}

/* =================================
   SAVE DRAFT JOURNAL ENTRY
================================= */

export async function saveDraftJournalEntry(entry) {
  if (!entry || typeof entry !== "object") {
    throw new Error("بيانات القيد غير صحيحة.");
  }

  const entryId = getEntryId(entry) || createId("ENTRY");

  const existing = await dbGetById(
    "journalEntries",
    entryId
  );

  if (existing) {
    throw new Error("هذا القيد محفوظ مسبقاً.");
  }

  const lines = normalizeLines(entry.lines, entryId);

  const draftEntry = {
    ...entry,
    id: entryId,
    status: ENTRY_STATUS.DRAFT,
    entryType: entry.entryType || ENTRY_TYPE.NORMAL,
    createdAt: entry.createdAt || new Date().toISOString(),
    postedAt: null,
    cancelledAt: null
  };

  delete draftEntry.lines;

  await dbAdd("journalEntries", draftEntry);

  for (const line of lines) {
    await dbAdd("journalLines", line);
  }

  return {
    ...draftEntry,
    lines
  };
}

/* =================================
   POST JOURNAL ENTRY
================================= */

export async function postJournalEntry(entryId) {
  if (!entryId) {
    throw new Error("معرّف القيد غير موجود.");
  }

  const entry = await getStoredEntry(entryId);

  ensureDraft(entry);

  const validation = validateJournalEntry({
    ...entry,
    lines: entry.lines
  });

  if (!validation.valid) {
    throw new Error(
      validation.message || "القيد غير صالح للترحيل."
    );
  }

  const periodCheck = canPostJournalEntry(entry);

  if (!periodCheck.allowed) {
    throw new Error(periodCheck.message);
  }

  const updatedEntry = {
    ...entry,
    status: ENTRY_STATUS.POSTED,
    postedAt: new Date().toISOString(),
    periodId: periodCheck.period.id,
    periodName: periodCheck.period.name
  };

  delete updatedEntry.lines;

  await dbPut("journalEntries", updatedEntry);

  return {
    ...updatedEntry,
    lines: entry.lines
  };
}

/* =================================
   CANCEL DRAFT JOURNAL ENTRY
================================= */

export async function cancelDraftJournalEntry(
  entryId,
  reason = ""
) {
  if (!entryId) {
    throw new Error("معرّف القيد غير موجود.");
  }

  const entry = await getStoredEntry(entryId);

  ensureDraft(entry);

  const updatedEntry = {
    ...entry,
    status: ENTRY_STATUS.CANCELLED,
    cancelledAt: new Date().toISOString(),
    cancellationReason: reason
  };

  delete updatedEntry.lines;

  await dbPut("journalEntries", updatedEntry);

  return {
    ...updatedEntry,
    lines: entry.lines
  };
}

/* =================================
   CREATE REVERSAL DRAFT
================================= */

export async function createReversalDraft(
  originalEntryId,
  reason,
  reversalDate
) {
  if (!originalEntryId) {
    throw new Error("معرّف القيد الأصلي غير موجود.");
  }

  if (!reason || !String(reason).trim()) {
    throw new Error("يجب إدخال سبب عكس القيد.");
  }

  if (!reversalDate) {
    throw new Error("يجب تحديد تاريخ القيد العكسي.");
  }

  const originalEntry = await getStoredEntry(
    originalEntryId
  );

  ensurePosted(originalEntry);

  if (
    originalEntry.reversalEntryId ||
    originalEntry.Reversal_Entry_ID
  ) {
    throw new Error("تم عكس هذا القيد مسبقاً.");
  }

  const reversal = createReversalEntry(
    originalEntry,
    reason,
    reversalDate
  );

  const reversalId = getEntryId(reversal) || createId("ENTRY");

  const reversalDraft = {
    ...reversal,
    id: reversalId,
    status: ENTRY_STATUS.DRAFT,
    entryType: ENTRY_TYPE.REVERSAL,
    originalEntryId,
    reversalReason: String(reason).trim(),
    reversalDate,
    createdAt: new Date().toISOString(),
    postedAt: null
  };

  const savedReversal = await saveDraftJournalEntry(
    reversalDraft
  );

  const updatedOriginal = {
    ...originalEntry,
    reversalEntryId: reversalId,
    reversalReason: String(reason).trim(),
    reversalDate
  };

  delete updatedOriginal.lines;

  await dbPut("journalEntries", updatedOriginal);

  return {
    originalEntry: {
      ...updatedOriginal,
      lines: originalEntry.lines
    },
    reversalEntry: savedReversal
  };
}

/* =================================
   READ ENTRY STATUS
================================= */

export async function getJournalEntryStatus(entryId) {
  const entry = await dbGetById(
    "journalEntries",
    entryId
  );

  if (!entry) return null;

  return {
    id: getEntryId(entry),
    status: entry.status,
    entryType: entry.entryType || ENTRY_TYPE.NORMAL,
    postedAt: entry.postedAt || null,
    cancelledAt: entry.cancelledAt || null,
    originalEntryId: entry.originalEntryId || null,
    reversalEntryId: entry.reversalEntryId || null
  };
}

/* =================================
   READ JOURNAL ENTRIES
================================= */

export async function getJournalEntriesByStatus(status) {
  if (!Object.values(ENTRY_STATUS).includes(status)) {
    throw new Error("حالة القيد المطلوبة غير صحيحة.");
  }

  const entries = await dbGetAll("journalEntries");

  return (entries || [])
    .filter(entry => entry.status === status);
}

export async function getPostedJournalEntries() {
  return getJournalEntriesByStatus(
    ENTRY_STATUS.POSTED
  );
}

export async function getDraftJournalEntries() {
  return getJournalEntriesByStatus(
    ENTRY_STATUS.DRAFT
  );
}
