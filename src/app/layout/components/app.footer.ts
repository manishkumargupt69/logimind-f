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
    `,
    styles: [`
      :host {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.45rem;
        padding: 0.16rem 0.55rem;
        color: var(--topbar-item-text-color);
        border: 1px solid #2563eb22;
        font-size: 0.74rem;
        min-height: 1.55rem;
        height: 1.55rem;
        line-height: 1;
        background-color: color-mix(in srgb, var(--topbar-bg) 80%, white 40%);
        overflow: hidden;
      }

      .app-footer__text {
        display: flex;
        align-items: center;
        min-height: 1.1rem;
        white-space: nowrap;
        overflow: hidden;
      }

      .app-footer__actions {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        flex-shrink: 0;
        height: 100%;
      }

      .app-footer__icon-btn {
        width: 1.35rem !important;
        min-width: 1.35rem !important;
        height: 1.35rem !important;
        padding: 0;
        margin: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        align-self: center;
        background: transparent;
        border: none;
        border-radius: 0;
        box-shadow: none;
        outline: none;
        appearance: none;
        -webkit-appearance: none;
        color: var(--primary-color);
        cursor: pointer;
        transition: background-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
      }

      .app-footer__icon-btn:hover,
      .app-footer__icon-btn:focus,
      .app-footer__icon-btn:focus-visible {
        background: color-mix(in srgb, var(--primary-color) 14%, transparent);
        border: none;
        border-radius: 999px;
        box-shadow: none;
        outline: none;
        color: color-mix(in srgb, var(--primary-color) 85%, black 15%);
        transform: translateY(-1px);
      }

      .app-footer__icon-btn:active {
        background: color-mix(in srgb, var(--primary-color) 22%, transparent);
        border: none;
        border-radius: 999px;
        box-shadow: none;
        outline: none;
        color: color-mix(in srgb, var(--primary-color) 82%, black 18%);
        transform: translateY(0) scale(0.92);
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
