import { Injectable } from '@angular/core';

export interface SkillDictionary {
  [skill: string]: string;
}

export interface AppSettings {
  openRouterApiKey?: string;
  preferredModel?: string;
  autoClassify?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private dbName = 'SkillClassifierDB';
  private dbVersion = 2;
  private storeName = 'skillDictionary';
  private settingsStoreName = 'appSettings';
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

        // Create settings store if it doesn't exist
        if (!db.objectStoreNames.contains(this.settingsStoreName)) {
          const settingsStore = db.createObjectStore(this.settingsStoreName, { keyPath: 'key' });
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

  // Settings management methods
  async saveSettings(settings: AppSettings): Promise<void> {
    if (!this.db) {
      await this.initDB();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction([this.settingsStoreName], 'readwrite');
      const store = transaction.objectStore(this.settingsStoreName);

      // Encrypt API key if present
      const encryptedSettings = { ...settings };
      if (settings.openRouterApiKey) {
        encryptedSettings.openRouterApiKey = this.simpleEncrypt(settings.openRouterApiKey);
      }

      const request = store.put({
        key: 'appSettings',
        ...encryptedSettings
      });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async loadSettings(): Promise<AppSettings> {
    if (!this.db) {
      await this.initDB();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction([this.settingsStoreName], 'readonly');
      const store = transaction.objectStore(this.settingsStoreName);
      const request = store.get('appSettings');

      request.onsuccess = () => {
        const result = request.result;
        if (!result) {
          // Return default settings if none exist
          resolve({
            openRouterApiKey: '',
            preferredModel: 'openai/gpt-3.5-turbo',
            autoClassify: false
          });
          return;
        }

        // Decrypt API key if present
        const decryptedSettings = { ...result };
        delete decryptedSettings.key; // Remove the key field used by IndexedDB
        
        if (result.openRouterApiKey) {
          try {
            decryptedSettings.openRouterApiKey = this.simpleDecrypt(result.openRouterApiKey);
          } catch (error) {
            console.error('Failed to decrypt API key:', error);
            decryptedSettings.openRouterApiKey = '';
          }
        }

        resolve(decryptedSettings);
      };

      request.onerror = () => reject(request.error);
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async clearSettings(): Promise<void> {
    if (!this.db) {
      await this.initDB();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction([this.settingsStoreName], 'readwrite');
      const store = transaction.objectStore(this.settingsStoreName);
      const request = store.delete('appSettings');

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
      transaction.onerror = () => reject(transaction.error);
    });
  }

  // Simple encryption/decryption for API keys (basic obfuscation)
  private simpleEncrypt(text: string): string {
    return btoa(text.split('').reverse().join(''));
  }

  private simpleDecrypt(encrypted: string): string {
    return atob(encrypted).split('').reverse().join('');
  }
}