import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ClassificationResult } from '../../classification';

@Component({
  selector: 'app-classification-results',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './classification-results.component.html',
  styleUrl: './classification-results.component.scss'
})
export class ClassificationResultsComponent {
  @Input() result!: ClassificationResult;

  getFormattedCategorized(): { category: string; skills: string; count: number }[] {
    if (!this.result) return [];
    
    return Object.entries(this.result.categorized).map(([category, skills]) => ({
      category: this.capitalizeFirst(category),
      skills: skills.join(', '),
      count: skills.length
    }));
  }

  private capitalizeFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  hasResults(): boolean {
    if (!this.result) return false;
    return Object.keys(this.result.categorized).length > 0 || this.result.uncategorized.length > 0;
  }

  getCategorizedCount(): number {
    if (!this.result) return 0;
    return Object.values(this.result.categorized).reduce((sum, skills) => sum + skills.length, 0);
  }

  getUncategorizedCount(): number {
    if (!this.result) return 0;
    return this.result.uncategorized.length;
  }
}