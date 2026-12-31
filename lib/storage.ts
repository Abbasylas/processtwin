import type { StateStorage } from "zustand/middleware";

const memory = new Map<string, string>();
function legacy(key: string) {
  try {
    return typeof window === "undefined" ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}
async function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("processtwin-demo", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("workspace");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Browser storage is blocked."));
  });
}
async function transact<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction("workspace", mode);
      const request = operation(transaction.objectStore("workspace"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}
export const workspaceStorage: StateStorage = {
  async getItem(key) {
    if (typeof window === "undefined") return null;
    if (memory.has(key)) return memory.get(key)!;
    try {
      return (
        (await transact<string | undefined>("readonly", (store) =>
          store.get(key),
        )) ?? legacy(key)
      );
    } catch {
      return legacy(key);
    }
  },
  async setItem(key, value) {
    memory.set(key, value);
    try {
      await transact("readwrite", (store) => store.put(value, key));
      try {
        localStorage.removeItem(key);
      } catch {
        /* IndexedDB remains the primary store. */
      }
    } catch {
      try {
        localStorage.setItem(key, value);
      } catch {
        window.dispatchEvent(new Event("processtwin-storage-unavailable"));
      }
    }
  },
  async removeItem(key) {
    memory.delete(key);
    try {
      await transact("readwrite", (store) => store.delete(key));
    } catch {
      /* Remove the fallback independently. */
    }
    try {
      localStorage.removeItem(key);
    } catch {
      /* Browser storage may be unavailable. */
    }
  },
};
