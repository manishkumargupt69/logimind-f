import {Component, inject, OnInit} from '@angular/core';
import { ProjectNameService } from '@/shared/services/project-name.service';
import {LayoutService} from '@/layout/service/layout.service';
import {FormsModule} from '@angular/forms';
import {DrawerModule} from 'primeng/drawer';

@Component({
    selector: '[app-right-menu]',
    standalone: true,
    imports: [DrawerModule, FormsModule],
    template: `<p-drawer [(visible)]="rightMenuActive" position="right">
        <ng-template #headless>
            <div class="p-7">
            {{ projectName }}
            </div>
        </ng-template>
    </p-drawer>`
})
export class AppRightMenu implements OnInit {
    layoutService = inject(LayoutService);
    projectNameService = inject(ProjectNameService);
    projectName: string = 'LOGIMIND';

    ngOnInit() {
        this.projectNameService.loadProjectName().then(name => this.projectName = name);
    }

    get rightMenuActive(): boolean {
        return this.layoutService.layoutState().rightMenuActive;
    }

    set rightMenuActive(_val: boolean) {
        this.layoutService.layoutState.update((prev) => ({ ...prev, rightMenuActive: _val }));
    }
}
