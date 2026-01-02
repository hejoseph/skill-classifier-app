import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Classification } from '../../classification';

@Component({
  selector: 'app-dictionary-manager',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './dictionary-manager.component.html',
  styleUrl: './dictionary-manager.component.scss'
})
export class DictionaryManagerComponent {
  newSkill = signal('');
  newCategory = signal('');
  isLoading = signal(false);
  isEditMode = signal(false);
  editText = signal('');
  editError = signal('');
  addError = signal('');

  constructor(private classification: Classification) {}

  getDictionary() {
    return this.classification.getDictionary();
  }

  getDictionaryEntries() {
    const dict = this.getDictionary();
    return Object.entries(dict).map(([skill, category]) => ({ skill, category }));
  }

  async addToDictionary() {
    const skill = this.newSkill().trim();
    const category = this.newCategory().trim();
    
    if (skill && category) {
      this.isLoading.set(true);
      this.addError.set('');
      try {
        await this.classification.addToDictionary(skill, category);
        this.newSkill.set('');
        this.newCategory.set('');
      } catch (error) {
        this.addError.set(error instanceof Error ? error.message : 'Failed to add skill');
      } finally {
        this.isLoading.set(false);
      }
    }
  }

  async removeFromDictionary(skill: string) {
    await this.classification.removeFromDictionary(skill);
  }

  async clearDictionary() {
    await this.classification.clearDictionary();
  }

  async removeCategory(category: string) {
    if (confirm(`Are you sure you want to delete the entire "${category}" category and all its skills?`)) {
      this.isLoading.set(true);
      try {
        await this.classification.removeCategory(category);
      } finally {
        this.isLoading.set(false);
      }
    }
  }

  getCategoryGroups() {
    const dict = this.getDictionary();
    const groups: { [category: string]: string[] } = {};
    
    Object.entries(dict).forEach(([skill, category]) => {
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(skill);
    });
    
    return Object.entries(groups).map(([category, skills]) => ({ category, skills }));
  }

  toggleEditMode() {
    if (this.isEditMode()) {
      // Exit edit mode - save changes
      this.saveTextEdits();
    } else {
      // Enter edit mode - convert dictionary to text
      this.enterEditMode();
    }
  }

  private enterEditMode() {
    const categoryGroups = this.getCategoryGroups();
    const textLines = categoryGroups.map(group => 
      `${group.category}: ${group.skills.join(', ')}`
    );
    
    this.editText.set(textLines.join('\n'));
    this.editError.set('');
    this.isEditMode.set(true);
  }

  private async saveTextEdits() {
    const text = this.editText().trim();
    
    if (!text) {
      // Empty text = clear dictionary
      await this.classification.clearDictionary();
      this.isEditMode.set(false);
      return;
    }

    try {
      const newDictionary = this.parseEditText(text);
      
      // Clear existing dictionary and rebuild from text
      await this.classification.clearDictionary();
      
      // Add all entries from parsed text
      for (const [skill, category] of Object.entries(newDictionary)) {
        await this.classification.addToDictionary(skill, category);
      }
      
      this.editError.set('');
      this.isEditMode.set(false);
    } catch (error) {
      this.editError.set(error instanceof Error ? error.message : 'Invalid format');
    }
  }

  private parseEditText(text: string): { [skill: string]: string } {
    const dictionary: { [skill: string]: string } = {};
    const lines = text.split('\n').filter(line => line.trim());
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const colonIndex = line.indexOf(':');
      if (colonIndex === -1) {
        throw new Error(`Line ${i + 1}: Missing ':' separator. Format should be "Category: skill1, skill2"`);
      }
      
      const category = line.substring(0, colonIndex).trim();
      const skillsText = line.substring(colonIndex + 1).trim();
      
      if (!category) {
        throw new Error(`Line ${i + 1}: Category name is required before ':'`);
      }
      
      if (!skillsText) {
        throw new Error(`Line ${i + 1}: At least one skill is required after ':'`);
      }
      
      const skills = skillsText.split(',').map(s => s.trim()).filter(s => s);
      
      if (skills.length === 0) {
        throw new Error(`Line ${i + 1}: No valid skills found after ':'`);
      }
      
      // Add each skill to dictionary
      skills.forEach(skill => {
        // Check for duplicates using case-insensitive comparison
        const existingEntry = Object.entries(dictionary).find(([dictSkill]) => 
          dictSkill.toLowerCase() === skill.toLowerCase()
        );
        
        if (existingEntry) {
          throw new Error(`Line ${i + 1}: Skill "${skill}" is already defined in category "${existingEntry[1]}"`);
        }
        
        // Store with original case for skill, formatted case for category
        dictionary[skill] = this.formatCategoryName(category);
      });
    }
    
    return dictionary;
  }

  cancelEdit() {
    this.isEditMode.set(false);
    this.editError.set('');
  }

  private formatCategoryName(category: string): string {
    return category.charAt(0).toUpperCase() + category.slice(1).toLowerCase();
  }

  clearAddError() {
    this.addError.set('');
  }
}