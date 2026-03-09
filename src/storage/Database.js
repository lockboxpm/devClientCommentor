/**
 * Database — IndexedDB persistence for DevCommentor.
 * Self-contained database that never touches the host app's storage.
 */

const DB_NAME = 'devCommentorDB';
const DB_VERSION = 1;

export class Database {
    constructor() {
        this._db = null;
        this._saveTimer = null;
    }

    async open() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('state')) {
                    db.createObjectStore('state');
                }
                if (!db.objectStoreNames.contains('media')) {
                    db.createObjectStore('media');
                }
            };
            req.onsuccess = (e) => {
                this._db = e.target.result;
                resolve();
            };
            req.onerror = (e) => reject(e.target.error);
        });
    }

    /* ---- State persistence ---- */
    async saveState(stateJSON) {
        return this._put('state', 'current', stateJSON);
    }

    async loadState() {
        return this._get('state', 'current');
    }

    /* ---- Debounced auto-save (500ms) ---- */
    scheduleSave(stateJSON) {
        clearTimeout(this._saveTimer);
        this._saveTimer = setTimeout(() => this.saveState(stateJSON), 500);
    }

    /* ---- Media blob storage ---- */
    async saveMedia(id, blob) {
        return this._put('media', id, blob);
    }

    async getMedia(id) {
        return this._get('media', id);
    }

    async getAllMediaKeys() {
        return new Promise((resolve, reject) => {
            const tx = this._db.transaction('media', 'readonly');
            const store = tx.objectStore('media');
            const req = store.getAllKeys();
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }

    /* ---- Clear everything ---- */
    async clearAll() {
        const tx = this._db.transaction(['state', 'media'], 'readwrite');
        tx.objectStore('state').clear();
        tx.objectStore('media').clear();
        return new Promise((resolve, reject) => {
            tx.oncomplete = resolve;
            tx.onerror = () => reject(tx.error);
        });
    }

    /* ---- Internal helpers ---- */
    _put(storeName, key, value) {
        return new Promise((resolve, reject) => {
            const tx = this._db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).put(value, key);
            tx.oncomplete = resolve;
            tx.onerror = () => reject(tx.error);
        });
    }

    _get(storeName, key) {
        return new Promise((resolve, reject) => {
            const tx = this._db.transaction(storeName, 'readonly');
            const req = tx.objectStore(storeName).get(key);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }
}
