import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  ViewEncapsulation,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import type { ColDef } from 'ag-grid-community';
import { MasterListComponent } from '@/shared/master-list.component';
import {
  HubCnInvSearchPayload,
  HubManagementService,
  buildShortHubCnInvPayload
} from '../hub.service';

@Component({
  selector: 'app-short',
  standalone: true,
  imports: [MasterListComponent],
  templateUrl: './short.component.html',
  styleUrl: './short.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShortComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly hubService = inject(HubManagementService);
  private readonly destroyRef = inject(DestroyRef);

  readonly tableKey = 'SHORT-BAY';
  readonly rowData = signal<Record<string, unknown>[]>([]);
  readonly totalItems = signal<number>(0);

  lastPayload: HubCnInvSearchPayload = buildShortHubCnInvPayload();

  moduleName = '';
  componentName = '';
  columnDefs: ColDef[] = [];
  defaultColDef = {
    resizable: true,
    editable: false,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: Partial<HubCnInvSearchPayload>) =>
    this.hubService.searchHubCnInv(buildShortHubCnInvPayload(payload));

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });

    this.lastPayload = buildShortHubCnInvPayload();
    this.getData(this.lastPayload);
  }

  onTablePayload(payload: Partial<HubCnInvSearchPayload>): void {
    this.lastPayload = buildShortHubCnInvPayload(payload);
    this.getData(this.lastPayload);
  }

  getData(payload: Partial<HubCnInvSearchPayload>): void {
    const apiPayload = buildShortHubCnInvPayload(payload);
    this.hubService
      .searchHubCnInv(apiPayload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((response) => {
        this.rowData.set(response?.data?.data || []);
        this.totalItems.set(response?.data?.totalRecords || response?.data?.totalCount || 0);
      });
  }
}
