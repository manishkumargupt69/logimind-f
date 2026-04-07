import {Component, inject, OnInit, Signal} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProjectNameService } from '@/shared/services/project-name.service';
import {LayoutService} from "@/layout/service/layout.service";
import { ChatbotComponent } from './chatbot/chatbot.component';


@Component({
    standalone: true,
    selector: '[app-footer]',
    imports: [CommonModule, ChatbotComponent],
    template: ` 
      <span class="app-footer__text font-md text-md text-secondary-color">
        © {{ currentYear }} {{ projectName() }}. All Rights Reserved. &nbsp; &nbsp;&nbsp;  Contact: Mr. Manish Gupta&nbsp;
        <a href="mailto:manish.gupta@agarwalpackers.com">
          &nbsp;✉️ manish.gupta&#64;agarwalpackers.com
        </a>
    <!-- <img src="/layout/images/logo/footer-ultima{{layoutService.isDarkTheme() ? '-dark.svg' : '.svg'}}"/> -->
      </span>
      <div class="app-footer__actions">
        <button type="button" class="app-footer__icon-btn" aria-label="Facebook">
          <i class="pi pi-facebook"></i>
        </button>
        <button type="button" class="app-footer__icon-btn" aria-label="Twitter">
          <i class="pi pi-twitter"></i>
        </button>
        <button type="button" class="app-footer__icon-btn" aria-label="Chat" (click)="toggleChatbot()">
          <i class="pi pi-comments"></i>
        </button>
      </div>
      
      <app-chatbot *ngIf="showChatbot" (onClose)="toggleChatbot()"></app-chatbot>
    `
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
