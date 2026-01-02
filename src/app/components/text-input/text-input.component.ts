import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Classification } from '../../classification';
import { ClassificationResultsComponent } from '../classification-results/classification-results.component';

@Component({
  selector: 'app-text-input',
  standalone: true,
  imports: [FormsModule, CommonModule, ClassificationResultsComponent],
  templateUrl: './text-input.component.html',
  styleUrl: './text-input.component.scss'
})
export class TextInputComponent {
  skillsInput = signal('');
  parsedSkills = signal<string[]>([]);
  showResults = signal(false);

  constructor(private classification: Classification) {}

  onSkillsChange(value: string) {
    this.skillsInput.set(value);
    if (value.trim()) {
      const skills = this.classification.parseSkills(value);
      this.parsedSkills.set(skills);
    } else {
      this.parsedSkills.set([]);
    }
  }

  classifySkills() {
    if (this.parsedSkills().length > 0) {
      this.showResults.set(true);
    }
  }

  getClassificationResult() {
    return this.classification.classifySkills(this.parsedSkills());
  }

  clearSkills() {
    this.skillsInput.set('');
    this.parsedSkills.set([]);
    this.showResults.set(false);
  }
}