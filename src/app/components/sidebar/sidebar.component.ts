import { Component, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  standalone: false,
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  @Output() toolSelected = new EventEmitter<string>();

  selectTool(toolName: string): void {
    this.toolSelected.emit(toolName);
  }
}