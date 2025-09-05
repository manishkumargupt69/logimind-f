import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { Tooltip } from "primeng/tooltip";

@Component({
  selector: 'app-back-button',
  standalone: true,
  imports: [CommonModule, ButtonModule, RippleModule, Tooltip],
  template: `
    <button 
      pButton 
      pRipple 
      type="button" 
      [icon]="icon" 
      [label]="label"
      [class]="buttonClass"
      (click)="goBack()"
      [pTooltip]="tooltip">
    </button>
  `,
  styles: [`
    :host {
      display: inline-block;
    }
  `]
})
export class BackButtonComponent {
  @Input() icon: string = 'pi pi-arrow-left';
  @Input() label: string = 'Back';
  @Input() buttonClass: string = 'p-button-outlined p-button-secondary';
  @Input() tooltip: string = 'Go Back';
  @Input() backPath?: string; // Optional path to navigate to

  constructor(private router: Router) {}

  goBack(): void {
    if (this.backPath) {
      // If a specific path is provided, navigate to it
      // Strip query parameters to avoid issues with moduleName/componentName
      const pathWithoutQuery = this.backPath.split('?')[0];
      this.router.navigate([pathWithoutQuery]);
    } else {
      // Fallback to browser back
      window.history.back();
    }
  }
} 