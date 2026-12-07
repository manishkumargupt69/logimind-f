import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { MasterListComponent } from '@/shared/master-list.component';
import { HubBayTypeListBase } from '../hub-bay-type-list.base';
import { SHORT_HUB_CN_INV_ACTIVITY_TYPES } from '../hub.service';

@Component({
    selector: 'app-short',
    standalone: true,
    imports: [MasterListComponent],
    templateUrl: './short.component.html',
    styleUrl: './short.component.scss',
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShortComponent extends HubBayTypeListBase {
    protected override readonly activityTypes = SHORT_HUB_CN_INV_ACTIVITY_TYPES;
}
