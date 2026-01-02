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

  getCopyableText(): string {
    if (!this.result) return '';
    
    const lines: string[] = [];
    
    // Add categorized skills - one line per category
    Object.entries(this.result.categorized).forEach(([category, skills]) => {
      const categoryName = this.capitalizeFirst(category);
      const skillsList = skills.join(', ');
      lines.push(`${categoryName}: ${skillsList}`);
    });
    
    // Add uncategorized skills if any
    if (this.result.uncategorized.length > 0) {
      lines.push(`Uncategorized: ${this.result.uncategorized.join(', ')}`);
    }
    
    return lines.join('\n');
  }

  async copyToClipboard(): Promise<void> {
    const text = this.getCopyableText();
    try {
      await navigator.clipboard.writeText(text);
      // Could add a toast notification here
      console.log('Copied to clipboard successfully');
    } catch (err) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      console.log('Copied to clipboard using fallback method');
    }
  }
}