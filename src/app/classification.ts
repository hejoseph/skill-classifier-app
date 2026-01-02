import { Injectable, signal } from '@angular/core';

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

  getDictionary() {
    return this.dictionary();
  }

  addToDictionary(skill: string, category: string) {
    const current = this.dictionary();
    this.dictionary.set({
      ...current,
      [skill.toLowerCase().trim()]: category
    });
  }

  removeFromDictionary(skill: string) {
    const current = this.dictionary();
    const updated = { ...current };
    delete updated[skill.toLowerCase().trim()];
    this.dictionary.set(updated);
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

  clearDictionary() {
    this.dictionary.set({});
  }
}
