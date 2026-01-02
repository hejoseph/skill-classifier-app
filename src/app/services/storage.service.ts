import { Injectable } from '@angular/core';

export interface SkillDictionary {
  [skill: string]: string;
}

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private dbName = 'SkillClassifierDB';
  private dbVersion = 1;
  private storeName = 'skillDictionary';
  private db: IDBDatabase | null = null;

  constructor() {
    this.initDB();
  }

  private async initDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => {
        console.error('Failed to open IndexedDB:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // Create object store if it doesn't exist
        if (!db.objectStoreNames.contains(this.storeName)) {
          const store = db.createObjectStore(this.storeName, { keyPath: 'id' });
          // Create an index for easier searching if needed
          store.createIndex('skill', 'skill', { unique: true });
        }
      };
    });
  }

  async saveDictionary(dictionary: SkillDictionary): Promise<void> {
    if (!this.db) {
      await this.initDB();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);

      // Clear existing data
      const clearRequest = store.clear();
      
      clearRequest.onsuccess = () => {
        // Add new dictionary entries
        const entries = Object.entries(dictionary);
        let completed = 0;

        if (entries.length === 0) {
          resolve();
          return;
        }

        entries.forEach(([skill, category], index) => {
          const addRequest = store.add({
            id: index,
            skill: skill,
            category: category
          });

          addRequest.onsuccess = () => {
            completed++;
            if (completed === entries.length) {
              resolve();
            }
          };

          addRequest.onerror = () => {
            reject(addRequest.error);
          };
        });
      };

      clearRequest.onerror = () => {
        reject(clearRequest.error);
      };

      transaction.onerror = () => {
        reject(transaction.error);
      };
    });
  }

  async loadDictionary(): Promise<SkillDictionary> {
    if (!this.db) {
      await this.initDB();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.getAll();

      request.onsuccess = () => {
        const results = request.result;
        const dictionary: SkillDictionary = {};

        results.forEach((item: any) => {
          dictionary[item.skill] = item.category;
        });

        resolve(dictionary);
      };

      request.onerror = () => {
        reject(request.error);
      };

      transaction.onerror = () => {
        reject(transaction.error);
      };
    });
  }

  async clearDictionary(): Promise<void> {
    if (!this.db) {
      await this.initDB();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.clear();

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(request.error);
      };

      transaction.onerror = () => {
        reject(transaction.error);
      };
    });
  }

  async isSupported(): Promise<boolean> {
    return 'indexedDB' in window;
  }
}