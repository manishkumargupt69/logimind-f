import { TranslationService } from '@/core/i18n/translation.service';

import { Component, OnInit, Input, Output, EventEmitter, OnChanges, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { CheckboxModule } from 'primeng/checkbox';
import { InputNumberModule } from 'primeng/inputnumber';
import { JOB_ENDPOINTS } from '@/apiEndPoint';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { environment } from 'src/environment/environment';

@Component({
  selector: 'app-service-jobs-embedded',
  templateUrl: './service-jobs-embedded.component.html',
  styleUrls: ['./service-jobs-embedded.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    CardModule,
    ButtonModule,
    TooltipModule,
    TableModule,
    FormsModule,
    DialogModule,
    DropdownModule,
    CheckboxModule,
    InputNumberModule,
  ]
})

export class ServiceJobsEmbeddedComponent {
readonly translationService = inject(TranslationService);
readonly t = this.translationService.translate.bind(this.translationService);
  private readonly commonFunctionService = inject(CommonFunctionService);

  jobTableDragIndex: number | null = null;
  jobTableDragging: number | null = null;
  dragOverRow: number | null = null;
  @Input() bookingJobs: any[] = [];
  @Output() navigateToStep = new EventEmitter<number>();
  @Output() bookingJobsChange = new EventEmitter<any[]>();
  bookingJobsTable: any[] = [];
  expandedTask: number | null = null;
  expandedLeg: number | null = null;
  showAddJobDialog: boolean = false;
  jobOptions: Array<{ label: string; value: string; data: any }> = [];
  isJobOptionsLoading = false;

  addJobFormData: any = this.getDefaultAddJobFormData();

  show: boolean = false;

  ngOnInit(): void {
    this.bookingJobsTable = this.bookingJobs.length > 0 ? this.bookingJobs : [];
  }

  updateBookingJobs() {
    this.bookingJobsTable.forEach((job) => {
      job.status = 'Not_Due';
      if(job.sequence === 1){
        job.status = 'Due';
      }
    });
    const updated = [...this.bookingJobsTable];
    this.bookingJobsChange.emit(updated);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['bookingJobs']?.firstChange) {
      this.updateBookingJobs();
    }
  }

  openAddJobDialog() {
    this.addJobFormData = this.getDefaultAddJobFormData();
    this.addJobFormData.sequence = this.getLastSequence() + 1;
    this.showAddJobDialog = true;
    this.loadJobOptions();
  }

  closeAddJobDialog() {
    this.showAddJobDialog = false;
    this.jobOptions = [];
    this.locationOptions = [];
  }

  onIsLinehaulChange() {
    this.addJobFormData.jobId = null;
    this.addJobFormData.selectedJob = null;
    this.jobOptions = [];
    this.loadJobOptions();
    this.addJobFormData.geoType = null;
    this.addJobFormData.location = null;
    this.locationOptions = [];
    this.syncLinehaulSplitModel();
  }

  onSequenceChange() {
    this.syncLinehaulSplitModel();
  }

  onJobChange() {
    const selected = this.jobOptions.find(o => o.value === this.addJobFormData.jobId)?.data;
    this.addJobFormData.selectedJob = selected || null;
    this.addJobFormData.mandatory = !!(selected?.jobName?.mandatory ?? selected?.mandatory ?? false);
    this.addJobFormData.transitTime = Number(selected?.timeDuration ?? selected?.jobName?.timeDuration ?? 0) || 0;
  }

  onGeoTypeChange() {
    this.addJobFormData.location = null;
    this.addJobFormData.locationLabel = null;
    this.locationOptions = [];
    this.onLocationTypeahead('');
  }

  onJobDropdownTypeahead(event: any): void {
    this.loadJobOptions(event?.filter ?? '');
  }

  onLocationDropdownTypeahead(event: any): void {
    this.onLocationTypeahead(event?.filter ?? '');
  }

  addJob() {
    if (!this.addJobFormData?.jobId || !this.addJobFormData?.selectedJob) return;

    const maxSequence = this.bookingJobsTable.length + 1;
    const desiredSequenceRaw = Number(this.addJobFormData.sequence || maxSequence);
    const desiredSequence = Math.min(Math.max(desiredSequenceRaw, 1), maxSequence);

    if (desiredSequence < 1) {
      return;
    }

    const createdRows = this.buildRowsFromSelectedJob(desiredSequence);
    if (!createdRows.length) return;

    // Insert (as append + move) so existing sequence-shift logic stays intact
    for (const row of createdRows) {
      row.sequence = this.bookingJobsTable.length + 1;
      row.id = this.getNextId();
      this.bookingJobsTable.push(row);
      if (desiredSequence !== this.bookingJobsTable.length) {
        this.moveByIndex(this.bookingJobsTable, this.bookingJobsTable.length - 1, desiredSequence - 1);
      }
    }

    this.updateBookingJobs();
    this.closeAddJobDialog();
  }

  deleteJobRow(index: number) {
    if (index < 0 || index >= this.bookingJobsTable.length) return;

    const deleting = this.bookingJobsTable[index];
    const isLinehaul = (deleting?.legBehavior || '').toString().toLowerCase() === 'linehaul';
    if (isLinehaul) {
      const prev = index > 0 ? this.bookingJobsTable[index - 1] : null;
      const next = index < this.bookingJobsTable.length - 1 ? this.bookingJobsTable[index + 1] : null;
      if (prev && next) {
        // Keep chain connected after deletion: prev -> next
        prev.to = deleting?.to || prev.to;
        next.from = deleting?.to || next.from;
      } else if (!prev && next) {
        next.from = deleting?.from || next.from;
      } else if (prev && !next) {
        prev.to = deleting?.to || prev.to;
      }
    }

    this.bookingJobsTable.splice(index, 1);
    this.resequenceAndNormalize();
    this.updateBookingJobs();
  }

  toggleRowTasks(index: number) {
    this.expandedTask = this.expandedTask === index ? null : index;
  }

  toggleRowLegs(index: number) {
    this.expandedLeg = this.expandedLeg === index ? null : index;
  }

  toggleServiceExpansion(service: any): void {
    service.isExpanded = !service.isExpanded;
  }

  goToBasicInfo(): void {
    this.navigateToStep.emit(1);
  }

  getTotalServices(): number {
    const uniqueNames = new Set(
    this.bookingJobsTable
      .filter(row => row.serviceName != null)
      .map(row => row.serviceName)
    );
    return uniqueNames.size;
  }

  getTotalJobs(): number {
    return this.bookingJobsTable.length;
  }

  // Returns total number of tasks (TaskMaster)
  getTotalTasks(): number {
    let count = 0;
    for (const job of this.bookingJobsTable) {
      if (job.bookingTask && Array.isArray(job.bookingTask)) {
        count += job.bookingTask.length;
      }
    }
    return count;
  }

  onJobTableDragStart(event: DragEvent, index: number): void {
    this.jobTableDragIndex = index;
    this.jobTableDragging = index;
  }

  onJobTableDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  sortBySequence(arr: any[]): any[] {
    return arr.sort((a, b) => a.sequence - b.sequence);
  }

  moveByIndex(arr: any[], fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex) return;

    const fromSeq = arr[fromIndex].sequence;
    const toSeq = arr[toIndex].sequence;

    const fromId = arr[fromIndex].id;
    const toId = arr[toIndex].id;

    const movingUp = fromIndex > toIndex;

    for (const item of arr) {
      // ---- MOVING UP (ex: 8 → 4) ----
      if (movingUp) {
        // Sequence shift
        if (item.sequence === fromSeq) {
          item.sequence = toSeq;
        } else if (item.sequence >= toSeq && item.sequence < fromSeq) {
          item.sequence += 1;
        }

        // ID shift (same pattern, independent values)
        if (item.id === fromId) {
          item.id = toId;
        } else if (item.id >= toId && item.id < fromId) {
          item.id += 1;
        }
      }

      // ---- MOVING DOWN (ex: 4 → 8) ----
      else {
        // Sequence shift
        if (item.sequence === fromSeq) {
          item.sequence = toSeq;
        } else if (item.sequence > fromSeq && item.sequence <= toSeq) {
          item.sequence -= 1;
        }

        // ID shift (same pattern)
        if (item.id === fromId) {
          item.id = toId;
        } else if (item.id > fromId && item.id <= toId) {
          item.id -= 1;
        }
      }
    }

    // Sort final list by sequence
    arr.sort((a, b) => a.sequence - b.sequence);
  }

  onJobTableDrop(event: DragEvent, targetIndex: number): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.jobTableDragIndex !== null && this.jobTableDragIndex !== targetIndex) {
      this.moveByIndex(this.bookingJobsTable, this.jobTableDragIndex, targetIndex);
      this.bookingJobsTable = [...this.bookingJobsTable];
    }
    this.jobTableDragIndex = null;
    this.jobTableDragging = null;
    this.updateBookingJobs();
  }

  onJobTableDragEnter(event: DragEvent, index: number): void {
    event.preventDefault();
    this.dragOverRow = index;
  }

  onJobTableDragLeave(event: DragEvent, index: number): void {
    this.dragOverRow = index;
  }

  onJobTableDragEnd(event: DragEvent): void {
    this.jobTableDragIndex = null;
    this.jobTableDragging = null;
    this.dragOverRow = null;
  }

  trackById(index: number, item: any) {
    return item.id;
  }

  private getDefaultAddJobFormData() {
    return {
      isLinehaul: false,
      jobId: null,
      selectedJob: null,
      mandatory: false,
      transitTime: 0,
      sequence: 1,
      geoType: null,
      location: null,
      km1: null,
      transitTime1: null,
      splitSecondLeg: false,
      km2: null,
      transitTime2: null,
    };
  }

  private getLastSequence(): number {
    if (!this.bookingJobsTable.length) return 0;
    return Math.max(...this.bookingJobsTable.map(j => Number(j.sequence) || 0));
  }

  private getNextId(): number {
    if (!this.bookingJobsTable.length) return 0;
    return Math.max(...this.bookingJobsTable.map(j => Number(j.id) || 0)) + 1;
  }

  private loadJobOptions(searchTerm = '') {
    this.isJobOptionsLoading = true;
    const payload = this.buildSearchJobPayload(!!this.addJobFormData.isLinehaul);
    const endpoint = environment.baseUrls.api + JOB_ENDPOINTS.GET_ALL;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'jobName.nameCode',
      payload
    ).subscribe({
      next: (res: any) => {
        const rows = res?.data?.data || res?.data || [];
        this.jobOptions = (Array.isArray(rows) ? rows : []).map((item: any) => ({
          label: item?.jobName?.nameCode || item?.jobName?.name || item?.jobNameId || item?.id || '',
          value: item?.id,
          data: item,
        })).filter(o => !!o.value);
        this.isJobOptionsLoading = false;
      },
      error: () => {
        this.jobOptions = [];
        this.isJobOptionsLoading = false;
      }
    });
  }

  private buildSearchJobPayload(isLinehaul: boolean) {
    return {
      page: 1,
      limit: 25,
      sortBy: 'jobName.nameCode',
      sortOrder: 'asc',
      include: { jobName: true, service: true, subService: true, TaskMaster: true },
      filters: {
        jobName: isLinehaul
          ? { linehaul: true }
          : { delivery: false, pickupAndDelivery: false, pickup: false }
      }
    };
  }

  private buildRowsFromSelectedJob(desiredSequence: number): any[] {
    const selectedJob = this.addJobFormData.selectedJob;

    const baseRow: any = {
      serviceName: this.inferServiceName(desiredSequence),
      subServiceName: this.inferSubServiceName(desiredSequence),
      jobType: selectedJob?.jobType || this.inferJobType(desiredSequence),
      jobLocation: selectedJob?.jobLocation || '',
      descriptions: selectedJob?.descriptions || '',
      jobName: selectedJob?.jobName?.nameCode || selectedJob?.jobName || '',
      legBehavior: selectedJob?.legBehavior || (this.addJobFormData.isLinehaul ? 'Linehaul' : ''),
      mandatory: !!this.addJobFormData.mandatory,
      bookingTask: Array.isArray(selectedJob?.TaskMaster) ? selectedJob.TaskMaster : [],
      tasksCount: Array.isArray(selectedJob?.TaskMaster) ? selectedJob.TaskMaster.length : 0,
    };

    if (!this.addJobFormData.isLinehaul) {
      return [{
        ...baseRow,
        from: '',
        to: '',
        mode: '',
        distance: 0,
        transitTime: Number(this.addJobFormData.transitTime) || 0,
      }];
    }

    const locationLabel = this.addJobFormData.locationLabel || this.addJobFormData.location;
    if (!this.addJobFormData.geoType || !locationLabel) return [];

    const splitExisting = desiredSequence <= this.bookingJobsTable.length;
    const targetIndex = Math.max(desiredSequence - 1, 0);
    const targetRow = splitExisting ? this.bookingJobsTable[targetIndex] : null;

    const fromValue = splitExisting ? (targetRow?.from || '') : (this.bookingJobsTable.at(-1)?.to || '');
    const toValue = splitExisting ? (targetRow?.to || '') : locationLabel;
    const newPoint = locationLabel;

    const leg1Km = Number(this.addJobFormData.km1);
    const leg1Tt = Number(this.addJobFormData.transitTime1 ?? this.addJobFormData.transitTime);
    if (!isFinite(leg1Km) || leg1Km <= 0) return [];
    if (!isFinite(leg1Tt) || leg1Tt < 0) return [];

    const insertedRow = {
      ...baseRow,
      from: fromValue,
      to: newPoint,
      distance: leg1Km,
      transitTime: leg1Tt,
      geoType: this.addJobFormData.geoType,
      location: newPoint,
    };

    if (!splitExisting) {
      return [insertedRow];
    }

    const leg2Km = Number(this.addJobFormData.km2);
    const leg2Tt = Number(this.addJobFormData.transitTime2);
    if (!isFinite(leg2Km) || leg2Km <= 0) return [];
    if (!isFinite(leg2Tt) || leg2Tt < 0) return [];

    // Update the existing leg so chain remains connected: newPoint -> oldTo
    targetRow.from = newPoint;
    targetRow.to = toValue;
    targetRow.distance = leg2Km;
    targetRow.transitTime = leg2Tt;

    return [insertedRow];
  }

  private inferServiceName(desiredSequence: number): string {
    return this.getContextRow(desiredSequence)?.serviceName || this.bookingJobsTable.at(-1)?.serviceName || '';
  }

  private inferSubServiceName(desiredSequence: number): string {
    return this.getContextRow(desiredSequence)?.subServiceName || this.bookingJobsTable.at(-1)?.subServiceName || '';
  }

  private inferJobType(desiredSequence: number): string {
    return this.getContextRow(desiredSequence)?.jobType || this.bookingJobsTable.at(-1)?.jobType || '';
  }

  private getContextRow(desiredSequence: number): any | null {
    if (!this.bookingJobsTable.length) return null;
    const idx = Math.min(Math.max(desiredSequence - 1, 0), this.bookingJobsTable.length - 1);
    return this.bookingJobsTable[idx] || null;
  }

  private syncLinehaulSplitModel() {
    if (!this.addJobFormData.isLinehaul) {
      this.addJobFormData.splitSecondLeg = false;
      return;
    }
    const desiredSequence = Number(this.addJobFormData.sequence || (this.getLastSequence() + 1));
    const splitExisting = desiredSequence >= 1 && desiredSequence <= this.bookingJobsTable.length;
    this.addJobFormData.splitSecondLeg = splitExisting;
    if (splitExisting) {
      const targetRow = this.bookingJobsTable[Math.max(desiredSequence - 1, 0)];
      if (targetRow) {
        this.addJobFormData.km2 = this.addJobFormData.km2 ?? (Number(targetRow.distance) || null);
        this.addJobFormData.transitTime2 = this.addJobFormData.transitTime2 ?? (Number(targetRow.transitTime) || null);
      }
    }
  }

  onGeoTypeFilter(event: any) {
    const searchTerm = event?.target?.value ?? '';
    if (searchTerm && searchTerm.length < 2) return;
  }

  geoTypeOptions = [
    { label: 'City', value: 'City' },
    { label: 'State', value: 'State' },
    { label: 'District', value: 'District' },
    { label: 'Country', value: 'Country' },
    { label: 'ShipPoint', value: 'ShipPoint' }
  ];

  locationOptions: Array<{ label: string; value: string }> = [];

  onLocationTypeahead(search: string) {
    const geoType = this.addJobFormData.geoType;
    if (!geoType) return;
    const config = this.getGeoTypeConfig(geoType);
    if (!config) return;
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrls.api + config.endpoint,
      search,
      config.optionValue,
      config.payload
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.locationOptions = arr.map((item: any) => ({
        label: config.optionLabel(item),
        value: item[config.optionValue]
      }));
    });
  }

  onLocationChange() {
    const opt = this.locationOptions.find(o => o.value === this.addJobFormData.location);
    this.addJobFormData.locationLabel = opt?.label || this.addJobFormData.location;
  }

  private getGeoTypeConfig(geoType: string): { endpoint: string; optionLabel: (item: any) => string; optionValue: string; payload: any } | null {
    const geoTypeEndpoints: Record<string, any> = {
      State: {
        endpoint: 'state/search-state',
        optionLabel: (item: any) => `${item.code} - ${item.name}`,
        optionValue: 'name',
        payload: { sortBy: 'nameCode', sortOrder: 'asc' }
      },
      City: {
        endpoint: 'city/search-city',
        optionLabel: (item: any) => item.name,
        optionValue: 'name',
        payload: { sortBy: 'name', sortOrder: 'asc' }
      },
      District: {
        endpoint: 'district/search-district',
        optionLabel: (item: any) => item.name,
        optionValue: 'name',
        payload: { sortBy: 'name', sortOrder: 'asc' }
      },
      Country: {
        endpoint: 'country/search-country',
        optionLabel: (item: any) => `${item.code} - ${item.name}`,
        optionValue: 'name',
        payload: { sortBy: 'nameCode', sortOrder: 'asc' }
      },
      ShipPoint: {
        endpoint: 'shipPoint/search-shipPoint',
        optionLabel: (item: any) => item.name,
        optionValue: 'name',
        payload: {}
      }
    };
    return geoTypeEndpoints[geoType] || null;
  }

  private resequenceAndNormalize() {
    this.bookingJobsTable.sort((a, b) => (Number(a.sequence) || 0) - (Number(b.sequence) || 0));
    this.bookingJobsTable.forEach((row, idx) => {
      row.sequence = idx + 1;
      row.id = idx;
    });
  }
}




