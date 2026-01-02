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
      try {
        await this.classification.addToDictionary(skill, category);
        this.newSkill.set('');
        this.newCategory.set('');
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
}