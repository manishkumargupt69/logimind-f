import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { MasterListComponent } from '@/shared/master-list.component';
import { HubBayTypeListBase } from '../hub-bay-type-list.base';

@Component({
  selector: 'app-excess',
  standalone: true,
  imports: [MasterListComponent],
  templateUrl: './excess.component.html',
  styleUrl: './excess.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExcessComponent extends HubBayTypeListBase {
  protected override readonly bayTypeCodeValue = 'Excess';
}
