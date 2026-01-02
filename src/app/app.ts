import { Component, signal, OnInit } from '@angular/core';
import { AppSettings } from './services/storage.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  standalone: false,
  styleUrl: './app.scss'
})
export class App implements OnInit {
  protected readonly title = signal('skill-classifier-app');
  protected readonly sidebarVisible = signal(true);
  protected readonly settingsModalOpen = signal(false);

  ngOnInit(): void {
    // Load sidebar state from localStorage
    const savedState = localStorage.getItem('sidebarVisible');
    if (savedState !== null) {
      this.sidebarVisible.set(JSON.parse(savedState));
    }
  }

  toggleSidebar(): void {
    const newState = !this.sidebarVisible();
    this.sidebarVisible.set(newState);
    // Save state to localStorage
    localStorage.setItem('sidebarVisible', JSON.stringify(newState));
  }

  onToolSelected(toolName: string): void {
    console.log(`Selected tool: ${toolName}`);
    // Tool selection logic can be expanded here
  }

  openSettings(): void {
    this.settingsModalOpen.set(true);
  }

  closeSettings(): void {
    this.settingsModalOpen.set(false);
  }

  onSettingsSaved(settings: AppSettings): void {
    console.log('Settings saved:', settings);
    // Handle settings update - could emit event or update service
  }
}
