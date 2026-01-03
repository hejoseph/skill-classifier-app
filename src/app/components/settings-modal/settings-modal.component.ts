import { Component, EventEmitter, Input, Output, signal, OnChanges, SimpleChanges } from '@angular/core';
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
export class SettingsModalComponent implements OnChanges {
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
  
  // Available models (for quick selection)
  availableModels = [
    { value: 'openai/gpt-3.5-turbo', label: 'GPT-3.5 Turbo (Recommended)' },
    { value: 'openai/gpt-4', label: 'GPT-4 (Higher Quality)' },
    { value: 'openai/gpt-4-turbo', label: 'GPT-4 Turbo' },
    { value: 'anthropic/claude-3-sonnet', label: 'Claude 3 Sonnet' },
    { value: 'anthropic/claude-3-haiku', label: 'Claude 3 Haiku' },
    { value: 'meta-llama/llama-2-70b-chat', label: 'Llama 2 70B' },
    { value: 'custom', label: 'Custom Model...' }
  ];

  // UI state for custom model
  isCustomModel = signal(false);
  customModelName = signal('');

  constructor(
    private storageService: StorageService,
    private openRouterService: OpenRouterService
  ) {}

  async ngOnChanges(changes: SimpleChanges) {
    console.log('🔄 ngOnChanges called:', changes);
    // Load settings whenever the modal is opened
    if (changes['isOpen']) {
      const isOpenChange = changes['isOpen'];
      console.log('📂 Modal open state changed:', {
        previousValue: isOpenChange.previousValue,
        currentValue: isOpenChange.currentValue,
        firstChange: isOpenChange.firstChange
      });
      
      if (isOpenChange.currentValue === true) {
        console.log('🔧 Loading settings because modal opened...');
        // Clear any previous test results when reopening
        this.testResult.set(null);
        await this.loadSettings();
      }
    }
  }

  async loadSettings() {
    try {
      console.log('📥 Loading settings from storage...');
      const settings = await this.storageService.loadSettings();
      console.log('📋 Loaded settings:', settings);
      
      this.apiKey.set(settings.openRouterApiKey || '');
      
      const modelValue = settings.preferredModel || 'openai/gpt-3.5-turbo';
      console.log('🤖 Model value from storage:', modelValue);
      
      // Check if the loaded model is in our predefined list
      const isKnownModel = this.availableModels.some(model => model.value === modelValue);
      console.log('🔍 Is known model?', isKnownModel);
      
      if (isKnownModel) {
        console.log('✅ Setting known model:', modelValue);
        this.preferredModel.set(modelValue);
        this.isCustomModel.set(false);
        this.customModelName.set('');
      } else {
        // It's a custom model
        console.log('🔧 Setting custom model:', modelValue);
        this.preferredModel.set('custom');
        this.isCustomModel.set(true);
        this.customModelName.set(modelValue);
      }
      
      this.autoClassify.set(settings.autoClassify || false);
      
      console.log('📊 Final component state:', {
        preferredModel: this.preferredModel(),
        isCustomModel: this.isCustomModel(),
        customModelName: this.customModelName()
      });
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  toggleApiKeyVisibility() {
    this.showApiKey.set(!this.showApiKey());
  }

  onModelSelectionChange(selectedValue: string) {
    this.preferredModel.set(selectedValue);
    
    if (selectedValue === 'custom') {
      this.isCustomModel.set(true);
      // Keep existing custom model name or set a default
      if (!this.customModelName().trim()) {
        this.customModelName.set('');
      }
    } else {
      this.isCustomModel.set(false);
      this.customModelName.set('');
    }
  }

  getEffectiveModelName(): string {
    if (this.isCustomModel() && this.customModelName().trim()) {
      return this.customModelName().trim();
    }
    return this.preferredModel() === 'custom' ? 'openai/gpt-3.5-turbo' : this.preferredModel();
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
      const effectiveModel = this.getEffectiveModelName();
      console.log('🧪 Testing API key with model:', effectiveModel);
      
      const isValid = await this.openRouterService.testApiKey(apiKeyValue);
      
      if (isValid) {
        this.testResult.set({
          success: true,
          message: `API key is valid and working with model: ${effectiveModel}!`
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
      const effectiveModel = this.getEffectiveModelName();
      console.log('💾 Saving settings with model:', effectiveModel);
      
      const settings: AppSettings = {
        openRouterApiKey: apiKeyValue,
        preferredModel: effectiveModel,
        autoClassify: this.autoClassify()
      };

      await this.storageService.saveSettings(settings);
      console.log('💾 Settings saved successfully:', settings);
      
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