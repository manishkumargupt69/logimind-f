import {Component, inject, OnInit, Signal} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProjectNameService } from '@/shared/services/project-name.service';
import {ButtonModule} from 'primeng/button';
import {LayoutService} from "@/layout/service/layout.service";
import { ChatbotComponent } from './chatbot/chatbot.component';


@Component({
    standalone: true,
    selector: '[app-footer]',
    imports: [ButtonModule, CommonModule, ChatbotComponent],
    template: ` 
      <span class="font-md text-md text-secondary-color">
        © {{ currentYear }} {{ projectName() }}. All Rights Reserved. &nbsp; &nbsp;&nbsp;  Contact: Mr. Manish Gupta&nbsp;
        <a href="mailto:manish.gupta@agarwalpackers.com">
          &nbsp;✉️ manish.gupta&#64;agarwalpackers.com
        </a>
    <!-- <img src="/layout/images/logo/footer-ultima{{layoutService.isDarkTheme() ? '-dark.svg' : '.svg'}}"/> -->
      </span>
      <div class="flex gap-2">
        <button pButton icon="pi pi-github" rounded text severity="primary"></button>
        <button pButton icon="pi pi-facebook" rounded text severity="primary"></button>
        <button pButton icon="pi pi-twitter" rounded text severity="primary"></button>
        <button pButton icon="pi pi-comments" rounded text severity="primary" 
                (click)="toggleChatbot()">
        </button>
      </div>
      
      <app-chatbot *ngIf="showChatbot" (onClose)="toggleChatbot()"></app-chatbot>
    `,
    styles: [`
      :host {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0rem 1rem;
        color: var(--topbar-item-text-color);
        border: 1px solid #2563eb22;
        font-size: 0.875rem;
        height: 1.5rem;
        background-color: color-mix(in srgb, var(--topbar-bg) 80%, white 40%);
      }
    `],
})
export class AppFooter implements OnInit {
  layoutService = inject(LayoutService);
  projectNameService = inject(ProjectNameService);
  currentYear: number = new Date().getFullYear();
  projectName: Signal<string> = this.projectNameService.projectName;
  
  showChatbot: boolean = false;

  ngOnInit() {
    this.currentYear = new Date().getFullYear();
  }

  toggleChatbot() {
    this.showChatbot = !this.showChatbot;
  }
}