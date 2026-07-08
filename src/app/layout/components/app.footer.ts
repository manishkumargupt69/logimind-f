import {Component, inject, OnInit, Signal} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ProjectNameService } from '@/shared/services/project-name.service';
import {LayoutService} from "@/layout/service/layout.service";


@Component({
    standalone: true,
    selector: '[app-footer]',
    imports: [CommonModule],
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
        <button type="button" class="app-footer__icon-btn" aria-label="Chat" (click)="openChatBot()">
          <i class="pi pi-comments"></i>
        </button>
      </div>
    `
})
export class AppFooter implements OnInit {
  layoutService = inject(LayoutService);
  private readonly router = inject(Router);
  projectNameService = inject(ProjectNameService);
  currentYear: number = new Date().getFullYear();
  projectName: Signal<string> = this.projectNameService.projectName;

  ngOnInit() {
    this.currentYear = new Date().getFullYear();
  }

  openChatBot(): void {
    void this.router.navigateByUrl('/ai/chat-bot');
  }
}
