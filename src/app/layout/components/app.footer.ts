import {Component, inject, OnInit} from '@angular/core';
import { ProjectNameService } from '@/shared/services/project-name.service';
import {ButtonModule} from 'primeng/button';
import {LayoutService} from "@/layout/service/layout.service";

@Component({
    standalone: true,
    selector: '[app-footer]',
    imports: [ButtonModule],
  template: ` <span class="font-md text-md text-secondary-color">
    © {{ currentYear }} {{ projectName }}. All Rights Reserved. &nbsp; &nbsp;&nbsp;  Contact: Mr. Manish Gupta&nbsp;
      <a href="mailto:manish.gupta@agarwalpackers.com">
        &nbsp;✉️ manish.gupta&#64;agarwalpackers.com
      </a>
    <!-- <img src="/layout/images/logo/footer-ultima{{layoutService.isDarkTheme() ? '-dark.svg' : '.svg'}}"/> -->
  </span>
        <div class="flex gap-2">
            <button pButton icon="pi pi-github" rounded text severity="primary"></button>
            <button pButton icon="pi pi-facebook" rounded text severity="primary"></button>
            <button pButton icon="pi pi-twitter" rounded text severity="primary"></button>
        </div>`,
      styles: [`
    :host {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0rem 1rem;
      color: white;
      font-size: 0.875rem;
      height: 1.5rem;
      background-color: #84a8b9;
    }
  `],

    
})
export class AppFooter implements OnInit {
  layoutService = inject(LayoutService);
  projectNameService = inject(ProjectNameService);
  projectName: string = 'LOGIMIND';
  currentYear: number = new Date().getFullYear();

  ngOnInit() {
    this.projectNameService.loadProjectName().then(name => this.projectName = name);
    this.currentYear = new Date().getFullYear();
  }
}
