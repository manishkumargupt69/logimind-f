import { TranslationService } from '@/core/i18n/translation.service';
import { Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef, TemplateRef, ViewChild, AfterViewInit, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { primeNgModules } from '@/importPrimeNg';
import { JobSheetFormStore } from '../../job-sheet-form.store';
import { JobSheetFacadeService } from '../../job-sheet-facade.service';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

@Component({
  selector: 'app-step7-missed-preventive',
  standalone: true,
  imports: [CommonModule, primeNgModules, SortableFilterTableComponent],
  templateUrl: './step7-missed-preventive.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Step7MissedPreventiveComponent implements OnInit, AfterViewInit {
  private cdr = inject(ChangeDetectorRef);
  private facade = inject(JobSheetFacadeService);
  readonly store = inject(JobSheetFormStore);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  loading = false;
  missedItems: any[] = [];

  @Output() onMoveToWorkList = new EventEmitter<any>();

  @ViewChild('mandatoryCol') mandatoryCol!: TemplateRef<any>;
  @ViewChild('overdueKmCol') overdueKmCol!: TemplateRef<any>;
  @ViewChild('overdueDaysCol') overdueDaysCol!: TemplateRef<any>;
  @ViewChild('snoCol') snoCol!: TemplateRef<any>;

  cellTemplates: Record<string, TemplateRef<any>> = {};

  readonly tableColumns: SortableFilterColumn[] = [
    { key: 'lineNo', header: '#', sortable: false, filterable: false, minWidth: '3rem', align: 'center' },
    { key: 'workGroupName', header: this.t('label.workGroup', 'Work Group'), minWidth: '14rem' },
    { key: 'workItemName', header: this.t('label.workItem', 'Work Item'), minWidth: '14rem' },
    { key: 'mandatory', header: this.t('label.mandatory', 'Mandatory'), minWidth: '6rem', align: 'center' },
    { key: 'overdueKm', header: this.t('label.overdueKm', 'Overdue KM'), minWidth: '9rem', align: 'center' },
    { key: 'overdueDays', header: this.t('label.overdueDate', 'Overdue Days'), minWidth: '9rem', align: 'center' }
  ];

  ngOnInit() {
    this.loadMissedItems();
  }

  ngAfterViewInit(): void {
    this.cellTemplates = {
      lineNo: this.snoCol,
      mandatory: this.mandatoryCol,
      overdueKm: this.overdueKmCol,
      overdueDays: this.overdueDaysCol
    };
    this.cdr.markForCheck();
  }

  loadMissedItems() {
    const vehicleInfo = this.store.vehicleInfo;
    const modelName = vehicleInfo?.model || '';
    if (!modelName) {
      this.missedItems = [];
      this.cdr.markForCheck();
      return;
    }

    this.loading = true;
    this.cdr.markForCheck();

    this.facade.getPreventiveScheduleForVehicle(modelName).subscribe({
      next: (schedules) => {
        const allItems: any[] = [];
        schedules.forEach(schedule => {
          const details: any[] = schedule.details || [];
          details.forEach(detail => {
            allItems.push(detail);
          });
        });

        const selectedWorkItemIds = new Set<string>();
        this.store.preventiveMaintenances.controls.forEach(ctrl => {
          const wId = ctrl.get('workItemId')?.value;
          if (wId) {
            selectedWorkItemIds.add(wId);
          }
        });

        const missingDetails = allItems.filter(d => {
          const wId = d.workItem?.id;
          return wId && !selectedWorkItemIds.has(wId);
        });

        if (missingDetails.length === 0) {
          this.missedItems = [];
          this.loading = false;
          this.cdr.markForCheck();
          return;
        }

        const missingWorkItemIds = missingDetails.map(d => d.workItem?.id).filter(id => !!id);
        const vehicleNumber = this.store.vehicleNumber;

        if (missingWorkItemIds.length > 0 && vehicleNumber) {
          this.facade.getPreviousWorkDone(missingWorkItemIds, vehicleNumber, missingWorkItemIds.length).subscribe({
            next: (resData) => {
              const latestWorkMap = new Map<string, any>();
              (resData || []).forEach((work: any) => {
                const wId = work.workItem?.id || work.workItemId;
                if (wId && !latestWorkMap.has(wId)) {
                  latestWorkMap.set(wId, work);
                }
              });

              this.missedItems = missingDetails.map(detail => {
                const wId = detail.workItem?.id;
                const lastWork = latestWorkMap.get(wId);
                const lastJobKmRunVal = lastWork ? (lastWork.kmReading ?? null) : null;
                const lastJobDateVal = lastWork ? (lastWork.currentDate || lastWork.createdAt || null) : null;

                console.log({
                  lastJobKmRun: lastJobKmRunVal !== null ? lastJobKmRunVal : 0,
                  lastJobDate: lastJobDateVal || this.store.vehicleInfo?.registrationDate || null,
                  everyRunKm: detail.everyRunKm,
                  periodDays: detail.periodDays,
                  currentKm: this.store.currentKm
                })
                const res = this.store.calculateDueStatusWithValues({
                  lastJobKmRun: lastJobKmRunVal !== null ? lastJobKmRunVal : 0,
                  lastJobDate: lastJobDateVal || this.store.vehicleInfo?.registrationDate || null,
                  everyRunKm: detail.everyRunKm,
                  periodDays: detail.periodDays,
                  currentKm: this.store.currentKm
                });

                return {
                  scheduleDetailId: detail.id || null,
                  workGroupId: detail.workGroup?.id || null,
                  workItemId: wId,
                  everyRunKm: detail.everyRunKm,
                  periodDays: detail.periodDays,
                  workGroupName: detail.workGroup?.itemWorkSubGroup?.codeValue || '',
                  workItemName: detail.workItem?.nameCode || detail.workItem?.itemName || '',
                  mandatory: detail.mandatory || false,
                  overdueKm: res.overDueKm !== undefined ? res.overDueKm : null,
                  overdueDays: res.overDueDays !== undefined ? res.overDueDays : null,
                  dueDate: res.dueDate || null,
                  lastJobKmRun: lastJobKmRunVal !== null ? lastJobKmRunVal : null,
                  lastJobDate: lastJobDateVal || null,
                  selected: true,
                  additional: false,
                  isPreventive: true,
                  isRemoved: false
                };
              });

              this.loading = false;
              this.cdr.markForCheck();
            },
            error: () => {
              this.setFallbackMissingItems(missingDetails);
            }
          });
        } else {
          this.setFallbackMissingItems(missingDetails);
        }

      },
      error: () => {
        this.missedItems = [];
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private setFallbackMissingItems(missingDetails: any[]) {
    this.missedItems = missingDetails.map(detail => ({
      scheduleDetailId: detail.id || null,
      workGroupId: detail.workGroup?.id || null,
      workItemId: detail.workItem?.id,
      everyRunKm: detail.everyRunKm,
      periodDays: detail.periodDays,
      workGroupName: detail.workGroup?.itemWorkSubGroup?.codeValue || '',
      workItemName: detail.workItem?.nameCode || detail.workItem?.itemName || '',
      mandatory: detail.mandatory || false,
      overdueKm: null,
      overdueDays: null,
      dueDate: null,
      lastJobKmRun: null,
      lastJobDate: null,
      selected: true,
      additional: false,
      isPreventive: true,
      isRemoved: false
    }));
    this.loading = false;
    this.cdr.markForCheck();
  }

  moveToWorkList(item: any) {
    this.onMoveToWorkList.emit(item);
    setTimeout(() => {
      this.loadMissedItems();
    }, 100);
  }
}
