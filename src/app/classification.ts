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
    const trimmedSkill = skill.trim();
    const formattedCategory = this.formatCategoryName(category.trim());
    
    // Check if skill already exists (case-insensitive)
    const existingEntry = Object.entries(current).find(([dictSkill]) => 
      dictSkill.toLowerCase() === trimmedSkill.toLowerCase()
    );
    
    if (existingEntry) {
      throw new Error(`Skill "${trimmedSkill}" already exists in category "${existingEntry[1]}"`);
    }
    
    const updated = {
      ...current,
      [trimmedSkill]: formattedCategory
    };
    this.dictionary.set(updated);
    await this.saveDictionaryToStorage();
  }

  private formatCategoryName(category: string): string {
    return category.charAt(0).toUpperCase() + category.slice(1).toLowerCase();
  }

  async removeFromDictionary(skill: string) {
    const current = this.dictionary();
    const updated = { ...current };
    const trimmedSkill = skill.trim();
    
    // Find the exact key (case-sensitive for removal)
    const exactKey = Object.keys(current).find(key => key === trimmedSkill);
    if (exactKey) {
      delete updated[exactKey];
    }
    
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
      const trimmedSkill = skill.trim();
      // Find category by case-insensitive matching
      const matchedEntry = Object.entries(dictionary).find(([dictSkill]) => 
        dictSkill.toLowerCase() === trimmedSkill.toLowerCase()
      );
      
      if (matchedEntry) {
        const category = matchedEntry[1];
        if (!categorized[category]) {
          categorized[category] = [];
        }
        categorized[category].push(trimmedSkill);
      } else {
        uncategorized.push(trimmedSkill);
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
    
    // Keep only skills that don't belong to the category being removed (case-insensitive comparison)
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
