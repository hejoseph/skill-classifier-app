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

  constructor(private classification: Classification) {}

  getDictionary() {
    return this.classification.getDictionary();
  }

  getDictionaryEntries() {
    const dict = this.getDictionary();
    return Object.entries(dict).map(([skill, category]) => ({ skill, category }));
  }

  addToDictionary() {
    const skill = this.newSkill().trim();
    const category = this.newCategory().trim();
    
    if (skill && category) {
      this.classification.addToDictionary(skill, category);
      this.newSkill.set('');
      this.newCategory.set('');
    }
  }

  removeFromDictionary(skill: string) {
    this.classification.removeFromDictionary(skill);
  }

  clearDictionary() {
    this.classification.clearDictionary();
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