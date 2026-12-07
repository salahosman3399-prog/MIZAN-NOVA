
/* =========================================
   MIZAN NOVA
   Local Database — IndexedDB
   Version: 1.0
   ========================================= */

const DB_NAME = "MIZAN_NOVA_DATABASE";
const DB_VERSION = 1;

const STORES = {
  PROBLEMS: "problems",
  ACCOUNTS: "accounts",
  JOURNAL_ENTRIES: "journalEntries",
  JOURNAL_LINES: "journalLines",
  ACCOUNTING_TRENDS: "accountingTrends",
  APP_SETTINGS: "appSettings"
};

let database = null;

/* Open and initialize database */

export function initializeDatabase() {
  return new Promise((resolve, reject) => {

    if (database) {
      resolve(database);
      return;
    }

    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB is not supported."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = event => {
      const db = event.target.result;

      createStores(db);
    };

    request.onsuccess = event => {
      database = event.target.result;

      database.onversionchange = () => {
        database.close();
        database = null;
      };

      resolve(database);
    };

    request.onerror = () => {
      reject(request.error);
    };

    request.onblocked = () => {
      console.warn("Database upgrade is blocked.");
    };

  });
}

/* Create database tables */

function createStores(db) {

  if (!db.objectStoreNames.contains(STORES.PROBLEMS)) {
    const store = db.createObjectStore(
      STORES.PROBLEMS,
      { keyPath: "id", autoIncrement: true }
    );

    store.createIndex("status", "status", { unique: false });
    store.createIndex("createdAt", "createdAt", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORES.ACCOUNTS)) {
    const store = db.createObjectStore(
      STORES.ACCOUNTS,
      { keyPath: "id", autoIncrement: true }
    );

    store.createIndex("accountCode", "accountCode", { unique: true });
    store.createIndex("accountType", "accountType", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORES.JOURNAL_ENTRIES)) {
    const store = db.createObjectStore(
      STORES.JOURNAL_ENTRIES,
      { keyPath: "id", autoIncrement: true }
    );

    store.createIndex("problemId", "problemId", { unique: false });
    store.createIndex("entryDate", "entryDate", { unique: false });
    store.createIndex("status", "status", { unique: false });
    store.createIndex("entryType", "entryType", { unique: false });
    store.createIndex("originalEntryId", "originalEntryId", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORES.JOURNAL_LINES)) {
    const store = db.createObjectStore(
      STORES.JOURNAL_LINES,
      { keyPath: "id", autoIncrement: true }
    );

    store.createIndex("entryId", "entryId", { unique: false });
    store.createIndex("accountId", "accountId", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORES.ACCOUNTING_TRENDS)) {
    const store = db.createObjectStore(
      STORES.ACCOUNTING_TRENDS,
      { keyPath: "id", autoIncrement: true }
    );

    store.createIndex("publishedAt", "publishedAt", { unique: false });
    store.createIndex("source", "source", { unique: false });
  }

  if (!db.objectStoreNames.contains(STORES.APP_SETTINGS)) {
    db.createObjectStore(
      STORES.APP_SETTINGS,
      { keyPath: "key" }
    );
  }
}

/* Get all records */

export async function dbGetAll(storeName) {
  const store = getStore(storeName, "readonly");

  return requestResult(store.getAll());
}

/* Get one record */

export async function dbGetById(storeName, id) {
  const store = getStore(storeName, "readonly");

  return requestResult(store.get(id));
}

/* Add a new record */

export async function dbAdd(storeName, record) {
  const store = getStore(storeName, "readwrite");

  return requestResult(store.add(record));
}

/* Add or update a record */

export async function dbPut(storeName, record) {
  const store = getStore(storeName, "readwrite");

  return requestResult(store.put(record));
}

/* Delete one record */

export async function dbDelete(storeName, id) {
  const store = getStore(storeName, "readwrite");

  return requestResult(store.delete(id));
}

/* Delete all records from a store */

export async function dbClear(storeName) {
  const store = getStore(storeName, "readwrite");

  return requestResult(store.clear());
}

/* Count records */

export async function dbCount(storeName) {
  const store = getStore(storeName, "readonly");

  return requestResult(store.count());
}

/* Get records using an index */

export async function dbGetByIndex(storeName, indexName, value) {
  const store = getStore(storeName, "readonly");

  if (!store.indexNames.contains(indexName)) {
    throw new Error("Unknown database index: " + indexName);
  }

  return requestResult(
    store.index(indexName).getAll(value)
  );
}

/* Internal helpers */

function getStore(storeName, mode) {

  if (!database) {
    throw new Error("Database has not been initialized.");
  }

  if (!database.objectStoreNames.contains(storeName)) {
    throw new Error("Unknown database store: " + storeName);
  }

  const transaction = database.transaction(
    storeName,
    mode
  );

  return transaction.objectStore(storeName);
}

function requestResult(request) {

  return new Promise((resolve, reject) => {

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };

  });
}

/* Export database information */

export function getDatabaseInfo() {
  return {
    name: DB_NAME,
    version: DB_VERSION,
    stores: Object.values(STORES)
  };
}

export { STORES };
