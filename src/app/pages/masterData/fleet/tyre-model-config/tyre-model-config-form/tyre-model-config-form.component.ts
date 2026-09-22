import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';

import { FleetService } from '../../fleet.service';
import { UtilityService } from '@/layout/service/utility.service';

// Vehicle Diagram Imports
import { VehicleTyreDiagramComponent } from '@/shared/components/vehicle-tyre-diagram/vehicle-tyre-diagram.component';
import {
  DualAxleView,
  GenericPositionView,
  SteeringAxleView,
  TyreClickEvent,
  TyreStatusMeta
} from '@/shared/components/vehicle-tyre-diagram/vehicle-tyre-diagram.types';

// PrimeNG Imports
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { MultiSelectModule } from 'primeng/multiselect';

const EMPTY_META: TyreStatusMeta = {
  cssClass: 'status-empty',
  label: 'Available Position',
  legendColor: '#94a3b8'
};

function createPosView(code: string, side: 'Left' | 'Right', wheel?: 'Inner' | 'Outer'): GenericPositionView {
  return {
    code,
    label: code,
    side,
    wheel,
    tyre: null,
    statusMeta: EMPTY_META
  };
}

@Component({
  selector: 'app-tyre-model-config-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    DropdownModule,
    MultiSelectModule,
    VehicleTyreDiagramComponent
  ],
  templateUrl: './tyre-model-config-form.component.html',
  styleUrl: './tyre-model-config-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TyreModelConfigFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fleetService = inject(FleetService);
  private readonly utilityService = inject(UtilityService);
  private readonly navigationInfo = (this.router.getCurrentNavigation()?.extras as any)?.info;

  readonly tyreCountOptions = [
    { label: '4 Tyres', value: 4 },
    { label: '6 Tyres', value: 6 },
    { label: '8 Tyres', value: 8 },
    { label: '10 Tyres', value: 10 },
    { label: '12 Tyres', value: 12 },
    { label: '14 Tyres', value: 14 },
    { label: '16 Tyres', value: 16 },
    { label: '18 Tyres', value: 18 },
    { label: '20 Tyres', value: 20 },
    { label: '22 Tyres', value: 22 },
    { label: '24 Tyres', value: 24 },
    { label: '28 Tyres', value: 28 }
  ];

  form!: FormGroup;
  modelId: string | null = null;
  isViewOnly = false;
  returnUrl = '/masterData/fleet/tyre-model-config';

  readonly isSubmitting = signal<boolean>(false);
  readonly isLoadingModels = signal<boolean>(false);
  readonly isLoadingDetails = signal<boolean>(false);
  readonly productModelOptions = signal<any[]>([]);
  readonly selectedPositions = signal<Set<string>>(new Set());
  readonly targetCount = signal<number>(6);

  // Max 28-Wheeler Diagram Layout Definition
  readonly steeringAxles: SteeringAxleView[] = [
    {
      axleCode: 'S1',
      label: 'Steering Axle 1',
      left: createPosView('S1L', 'Left'),
      right: createPosView('S1R', 'Right')
    },
    {
      axleCode: 'S2',
      label: 'Steering Axle 2',
      left: createPosView('S2L', 'Left'),
      right: createPosView('S2R', 'Right')
    }
  ];

  readonly tractorDualAxles: DualAxleView[] = [
    {
      axleCode: 'D1',
      unit: 'Tractor',
      label: 'Drive Axle 1',
      leftOuter: createPosView('D1LO', 'Left', 'Outer'),
      leftInner: createPosView('D1LI', 'Left', 'Inner'),
      rightInner: createPosView('D1RI', 'Right', 'Inner'),
      rightOuter: createPosView('D1RO', 'Right', 'Outer')
    },
    {
      axleCode: 'D2',
      unit: 'Tractor',
      label: 'Drive Axle 2',
      leftOuter: createPosView('D2LO', 'Left', 'Outer'),
      leftInner: createPosView('D2LI', 'Left', 'Inner'),
      rightInner: createPosView('D2RI', 'Right', 'Inner'),
      rightOuter: createPosView('D2RO', 'Right', 'Outer')
    },
    {
      axleCode: 'D3',
      unit: 'Tractor',
      label: 'Drive Axle 3',
      leftOuter: createPosView('D3LO', 'Left', 'Outer'),
      leftInner: createPosView('D3LI', 'Left', 'Inner'),
      rightInner: createPosView('D3RI', 'Right', 'Inner'),
      rightOuter: createPosView('D3RO', 'Right', 'Outer')
    }
  ];

  readonly trailerDualAxles: DualAxleView[] = [
    {
      axleCode: 'T1',
      unit: 'Trailer',
      label: 'Trailer Axle 1',
      leftOuter: createPosView('T1LO', 'Left', 'Outer'),
      leftInner: createPosView('T1LI', 'Left', 'Inner'),
      rightInner: createPosView('T1RI', 'Right', 'Inner'),
      rightOuter: createPosView('T1RO', 'Right', 'Outer')
    },
    {
      axleCode: 'T2',
      unit: 'Trailer',
      label: 'Trailer Axle 2',
      leftOuter: createPosView('T2LO', 'Left', 'Outer'),
      leftInner: createPosView('T2LI', 'Left', 'Inner'),
      rightInner: createPosView('T2RI', 'Right', 'Inner'),
      rightOuter: createPosView('T2RO', 'Right', 'Outer')
    },
    {
      axleCode: 'T3',
      unit: 'Trailer',
      label: 'Trailer Axle 3',
      leftOuter: createPosView('T3LO', 'Left', 'Outer'),
      leftInner: createPosView('T3LI', 'Left', 'Inner'),
      rightInner: createPosView('T3RI', 'Right', 'Inner'),
      rightOuter: createPosView('T3RO', 'Right', 'Outer')
    }
  ];

  ngOnInit(): void {
    this.initForm();
    this.extractNavigationState();

    if (this.modelId) {
      this.loadDetail(this.modelId);
    } else {
      this.onTyreCountChange(6);
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      noOfTyresWithoutStephne: [6, [Validators.required]],
      productModelId: [[], [Validators.required]]
    });
  }

  private extractNavigationState(): void {
    const nav = this.router.getCurrentNavigation();
    const info =
      this.navigationInfo ||
      (nav?.extras as any)?.info ||
      nav?.extras?.state?.['info'] ||
      (history.state && history.state['info']);

    if (info) {
      if (info.returnUrl) {
        this.returnUrl = info.returnUrl;
      }
      this.isViewOnly = !!info.viewOnly;

      const initial = info.initialValue;
      if (initial) {
        this.modelId = initial.id || initial._id || null;
      } else if (info.id) {
        this.modelId = info.id;
      }
    }

    if (!this.modelId) {
      this.modelId = this.route.snapshot.queryParams['id'] || this.route.snapshot.params['id'] || null;
    }
    if (this.route.snapshot.queryParams['viewOnly'] === 'true') {
      this.isViewOnly = true;
    }

    if (this.isViewOnly) {
      this.form.disable();
    }
  }

  loadDetail(id: string): void {
    this.isLoadingDetails.set(true);

    this.fleetService.detailTyreModelConfigure(id)
      .pipe(finalize(() => this.isLoadingDetails.set(false)))
      .subscribe({
        next: (res: any) => {
          this.patchDetailData(res?.data?.data);
        },
        error: () => {
          this.utilityService.showError('Failed to load tyre model configuration details.');
        }
      });
  }

  private patchDetailData(detail: any): void {
    if (!detail) return;

    const count = detail.noOfTyresWithoutStephne || 6;
    const modelIds = detail.productModelDetails?.map((item: any) => item.productModelId) || [];

    if (detail.productModelDetails?.length) {
      this.productModelOptions.set(
        detail.productModelDetails.map((item: any) => ({
          id: item.productModelId,
          modelName: item.productModel?.modelName
        }))
      );
    }

    this.targetCount.set(count);
    this.selectedPositions.set(new Set(detail.selectedPositions || []));

    this.form.patchValue({
      noOfTyresWithoutStephne: count,
      productModelId: modelIds
    });

    this.loadProductModels(count);

    if (this.isViewOnly) {
      this.form.disable();
    }
  }

  onTyreCountChange(count: number): void {
    if (!count) {
      this.targetCount.set(0);
      this.productModelOptions.set([]);
      this.form.patchValue({ productModelId: [] });
      this.selectedPositions.set(new Set());
      return;
    }

    this.targetCount.set(count);
    this.loadProductModels(count);
  }

  loadProductModels(count: number): void {
    this.isLoadingModels.set(true);

    const payload = {
      filters: {
        product: { codeValue: 'Tyre' },
        noOfTyresWithoutStephne: count
      },
      page: 1,
      limit: 10,
      sortBy: 'modelName',
      sortOrder: 'asc',
      select: {
        id: true,
        modelName: true,
        noOfTyresWithoutStephne: true
      }
    };
    this.fleetService.getProductModel(payload)
      .pipe(finalize(() => this.isLoadingModels.set(false)))
      .subscribe({
        next: (res: any) => {
          const list = res?.data?.data || [];
          this.productModelOptions.set(list);
        },
        error: () => { }
      });
  }

  onDiagramTyreClick(event: TyreClickEvent): void {
    if (this.isViewOnly) return;

    const code = event.positionCode;
    if (!code) return;

    this.selectedPositions.update((current) => {
      const updated = new Set(current);
      if (updated.has(code)) {
        updated.delete(code);
      } else {
        updated.add(code);
      }
      return updated;
    });
  }

  nodeStatusClassFn = (_tyre: any, positionCode: string): string => {
    return this.selectedPositions().has(positionCode) ? 'status-mounted' : 'status-empty';
  };

  nodeLabelFn = (_tyre: any, positionCode: string): string => {
    return positionCode;
  };

  isClickableFn = (): boolean => !this.isViewOnly && !this.isLoadingDetails();

  clearPositions(): void {
    if (this.isViewOnly) return;
    this.selectedPositions.set(new Set());
  }

  onSubmit(): void {
    if (this.isViewOnly) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.utilityService.showWarn('Please select No. of Tyres and at least one Product Model.');
      return;
    }

    const selectedCodes = Array.from(this.selectedPositions());
    const target = this.targetCount();

    if (selectedCodes.length !== target) {
      this.utilityService.showWarn(
        `Selected positions count (${selectedCodes.length}) does not match No. of Tyres (${target}). Please select exactly ${target} positions.`
      );
      return;
    }

    const raw = this.form.getRawValue();
    const modelIds = Array.isArray(raw.productModelId) ? raw.productModelId : [raw.productModelId];

    if (!modelIds || modelIds.length === 0) {
      this.utilityService.showWarn('Please select at least one Product Model.');
      return;
    }

    this.isSubmitting.set(true);

    const payload = {
      productModelId: modelIds,
      noOfTyresWithoutStephne: raw.noOfTyresWithoutStephne,
      selectedPositions: selectedCodes
    };

    const request$ = this.modelId
      ? this.fleetService.updateTyreModelConfigure(this.modelId, payload)
      : this.fleetService.addTyreModelConfigure(payload);

    request$
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (res: any) => {
          this.utilityService.showSuccess(res?.message);
          this.goBack();
        },
        error: (err: any) => {
          this.utilityService.showError(err?.error?.message);
        }
      });
  }

  goBack(): void {
    this.router.navigateByUrl(this.returnUrl);
  }
}
