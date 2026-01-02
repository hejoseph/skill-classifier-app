import { NgModule, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { App } from './app';
import { TextInputComponent } from './components/text-input/text-input.component';
import { DictionaryManagerComponent } from './components/dictionary-manager/dictionary-manager.component';
import { ClassificationResultsComponent } from './components/classification-results/classification-results.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';

@NgModule({
  declarations: [
    App,
    SidebarComponent
  ],
  imports: [
    BrowserModule,
    FormsModule,
    TextInputComponent,
    DictionaryManagerComponent,
    ClassificationResultsComponent
  ],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection()
  ],
  bootstrap: [App]
})
export class AppModule { }
