import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StorageService, AppSettings } from '../../services/storage.service';
import { OpenRouterService } from '../../services/openrouter.service';

@Component({
  selector: 'app-settings-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings-modal.component.html',
  styleUrls: ['./settings-modal.component.scss']
})
export class SettingsModalComponent {
  @Input() isOpen = false;
  @Output() closeModal = new EventEmitter<void>();
  @Output() settingsSaved = new EventEmitter<AppSettings>();

  // Form state
  apiKey = signal('');
  preferredModel = signal('openai/gpt-3.5-turbo');
  autoClassify = signal(false);
  
  // UI state
  showApiKey = signal(false);
  isTestingApiKey = signal(false);
  isSaving = signal(false);
  testResult = signal<{ success: boolean; message: string } | null>(null);
  
  // Available models
  availableModels = [
    { value: 'openai/gpt-3.5-turbo', label: 'GPT-3.5 Turbo (Recommended)' },
    { value: 'openai/gpt-4', label: 'GPT-4 (Higher Quality)' },
    { value: 'openai/gpt-4-turbo', label: 'GPT-4 Turbo' },
    { value: 'anthropic/claude-3-sonnet', label: 'Claude 3 Sonnet' },
    { value: 'anthropic/claude-3-haiku', label: 'Claude 3 Haiku' },
    { value: 'meta-llama/llama-2-70b-chat', label: 'Llama 2 70B' }
  ];

  constructor(
    private storageService: StorageService,
    private openRouterService: OpenRouterService
  ) {}

  async ngOnInit() {
    await this.loadSettings();
  }

  async loadSettings() {
    try {
      const settings = await this.storageService.loadSettings();
      this.apiKey.set(settings.openRouterApiKey || '');
      this.preferredModel.set(settings.preferredModel || 'openai/gpt-3.5-turbo');
      this.autoClassify.set(settings.autoClassify || false);
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  toggleApiKeyVisibility() {
    this.showApiKey.set(!this.showApiKey());
  }

  async testApiKey() {
    const apiKeyValue = this.apiKey().trim();
    
    if (!apiKeyValue) {
      this.testResult.set({
        success: false,
        message: 'Please enter an API key first'
      });
      return;
    }

    this.isTestingApiKey.set(true);
    this.testResult.set(null);

    try {
      const isValid = await this.openRouterService.testApiKey(apiKeyValue);
      
      if (isValid) {
        this.testResult.set({
          success: true,
          message: 'API key is valid and working!'
        });
      } else {
        this.testResult.set({
          success: false,
          message: 'API key test failed. Please check your key.'
        });
      }
    } catch (error: any) {
      this.testResult.set({
        success: false,
        message: error.message || 'Failed to test API key'
      });
    } finally {
      this.isTestingApiKey.set(false);
    }
  }

  async saveSettings() {
    const apiKeyValue = this.apiKey().trim();
    
    if (!apiKeyValue) {
      this.testResult.set({
        success: false,
        message: 'API key is required'
      });
      return;
    }

    this.isSaving.set(true);
    
    try {
      const settings: AppSettings = {
        openRouterApiKey: apiKeyValue,
        preferredModel: this.preferredModel(),
        autoClassify: this.autoClassify()
      };

      await this.storageService.saveSettings(settings);
      
      this.settingsSaved.emit(settings);
      this.testResult.set({
        success: true,
        message: 'Settings saved successfully!'
      });

      // Auto-close after successful save
      setTimeout(() => {
        this.close();
      }, 1500);
      
    } catch (error: any) {
      this.testResult.set({
        success: false,
        message: 'Failed to save settings: ' + (error.message || 'Unknown error')
      });
    } finally {
      this.isSaving.set(false);
    }
  }

  async clearSettings() {
    if (!confirm('Are you sure you want to clear all settings? This will remove your API key.')) {
      return;
    }

    try {
      await this.storageService.clearSettings();
      
      // Reset form
      this.apiKey.set('');
      this.preferredModel.set('openai/gpt-3.5-turbo');
      this.autoClassify.set(false);
      
      this.testResult.set({
        success: true,
        message: 'Settings cleared successfully!'
      });
      
    } catch (error: any) {
      this.testResult.set({
        success: false,
        message: 'Failed to clear settings: ' + (error.message || 'Unknown error')
      });
    }
  }

  close() {
    this.testResult.set(null);
    this.closeModal.emit();
  }

  onBackdropClick(event: Event) {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  getApiKeyDisplay(): string {
    const key = this.apiKey();
    if (!key) return '';
    if (this.showApiKey()) return key;
    return '•'.repeat(Math.min(key.length, 32));
  }
}