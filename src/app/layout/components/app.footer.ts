import {Component, inject, OnInit} from '@angular/core';
import { ProjectNameService } from '@/shared/services/project-name.service';
import {ButtonModule} from 'primeng/button';
import {LayoutService} from "@/layout/service/layout.service";

@Component({
    standalone: true,
    selector: '[app-footer]',
    imports: [ButtonModule],
  template: ` <span class="font-medium text-lg text-muted-color">
    {{ projectName }}
    <!-- <img src="/layout/images/logo/footer-ultima{{layoutService.isDarkTheme() ? '-dark.svg' : '.svg'}}"/> -->
  </span>
        <div class="flex gap-2">
            <button pButton icon="pi pi-github" rounded text severity="secondary"></button>
            <button pButton icon="pi pi-facebook" rounded text severity="secondary"></button>
            <button pButton icon="pi pi-twitter" rounded text severity="secondary"></button>
        </div>`,
      styles: [`
    :host {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0rem 1rem;
      height: 1.5rem;
      background-color: #84a8b9;
    }
  `],

    
})
export class AppFooter implements OnInit {
  layoutService = inject(LayoutService);
  projectNameService = inject(ProjectNameService);
  projectName: string = 'LOGIMIND';

  ngOnInit() {
    this.projectNameService.loadProjectName().then(name => this.projectName = name);
  }
}
