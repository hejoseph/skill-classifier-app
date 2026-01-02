import { Injectable, signal } from '@angular/core';
import { StorageService } from './services/storage.service';

export interface ClassificationDictionary {
  [skill: string]: string;
}

export interface ClassificationResult {
  categorized: { [category: string]: string[] };
  uncategorized: string[];
}

@Injectable({
  providedIn: 'root',
})
export class Classification {
  private dictionary = signal<ClassificationDictionary>({});
  private isLoaded = signal(false);

  constructor(private storageService: StorageService) {
    this.loadDictionaryFromStorage();
  }

  getDictionary() {
    return this.dictionary();
  }

  async addToDictionary(skill: string, category: string) {
    const current = this.dictionary();
    const updated = {
      ...current,
      [skill.toLowerCase().trim()]: category
    };
    this.dictionary.set(updated);
    await this.saveDictionaryToStorage();
  }

  async removeFromDictionary(skill: string) {
    const current = this.dictionary();
    const updated = { ...current };
    delete updated[skill.toLowerCase().trim()];
    this.dictionary.set(updated);
    await this.saveDictionaryToStorage();
  }

  parseSkills(skillsInput: string): string[] {
    if (!skillsInput.trim()) return [];
    
    // Split by comma, semicolon, or newline
    const skills = skillsInput
      .split(/[,;\n]/)
      .map(skill => skill.trim())
      .filter(skill => skill.length > 0);
    
    return skills;
  }

  classifySkills(skills: string[]): ClassificationResult {
    const dictionary = this.dictionary();
    const categorized: { [category: string]: string[] } = {};
    const uncategorized: string[] = [];

    skills.forEach(skill => {
      const skillLower = skill.toLowerCase().trim();
      const category = dictionary[skillLower];
      
      if (category) {
        if (!categorized[category]) {
          categorized[category] = [];
        }
        categorized[category].push(skill);
      } else {
        uncategorized.push(skill);
      }
    });

    return { categorized, uncategorized };
  }

  async clearDictionary() {
    this.dictionary.set({});
    await this.saveDictionaryToStorage();
  }

  async removeCategory(categoryToRemove: string) {
    const current = this.dictionary();
    const updated: ClassificationDictionary = {};
    
    // Keep only skills that don't belong to the category being removed
    Object.entries(current).forEach(([skill, category]) => {
      if (category.toLowerCase() !== categoryToRemove.toLowerCase()) {
        updated[skill] = category;
      }
    });
    
    this.dictionary.set(updated);
    await this.saveDictionaryToStorage();
  }

  private async loadDictionaryFromStorage() {
    try {
      const loadedDictionary = await this.storageService.loadDictionary();
      this.dictionary.set(loadedDictionary);
      this.isLoaded.set(true);
      console.log('Dictionary loaded from IndexedDB:', loadedDictionary);
    } catch (error) {
      console.error('Failed to load dictionary from storage:', error);
      this.isLoaded.set(true);
    }
  }

  private async saveDictionaryToStorage() {
    try {
      await this.storageService.saveDictionary(this.dictionary());
      console.log('Dictionary saved to IndexedDB');
    } catch (error) {
      console.error('Failed to save dictionary to storage:', error);
    }
  }

  isDataLoaded() {
    return this.isLoaded();
  }
}
