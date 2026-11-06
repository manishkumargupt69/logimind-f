import {
    Component,
    OnInit,
    ChangeDetectionStrategy,
    inject,
    signal,
    computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TabsModule } from 'primeng/tabs';
import { BadgeModule } from 'primeng/badge';
import { TooltipModule } from 'primeng/tooltip';
import { TranslationService } from '@/core/i18n/translation.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { SortableFilterTableComponent } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import {
    VEHICLE_COLUMNS,
    DRIVER_COLUMNS,
    HANDLER_COLUMNS,
    EQUIPMENT_COLUMNS,
    GHU_COLUMNS
} from './resource-visibility.columns';
import { LOCATION_ENDPOINTS } from '@/apiEndPoint';
import { FleetService } from '@/pages/masterData/fleet/fleet.service';
import { InventoryService } from '@/pages/masterData/inventory/inventory.service';

export type LayoutMode = 'tabs' | 'list';

@Component({
    selector: 'app-resource-visibility',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ButtonModule,
        TabsModule,
        BadgeModule,
        TooltipModule,
        LazyDropdownComponent,
        SortableFilterTableComponent
    ],
    templateUrl: './resource-visibility.component.html',
    styleUrl: './resource-visibility.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResourceVisibilityComponent implements OnInit {
    private readonly translationService = inject(TranslationService);
    readonly t = this.translationService.translate.bind(this.translationService);
    readonly fleetService = inject(FleetService);
    readonly invService = inject(InventoryService);
    // Common Sortable Filter Table Column Definitions
    readonly vehicleColumns = VEHICLE_COLUMNS;
    readonly driverColumns = DRIVER_COLUMNS;
    readonly handlerColumns = HANDLER_COLUMNS;
    readonly equipmentColumns = EQUIPMENT_COLUMNS;
    readonly ghuColumns = GHU_COLUMNS;

    // Endpoints
    readonly locationEndpoint = LOCATION_ENDPOINTS.GET_ALL;
    readonly branchPayload = {
        sortBy: 'nameCode',
        sortOrder: 'asc'
    };

    // State Signals
    readonly selectedBranchId = signal<string | null>(null);
    readonly selectedBranchData = signal<any>(null);
    readonly layoutMode = signal<LayoutMode>('tabs');
    readonly activeTab = signal<string>('0');

    // Data Signals (Tabs: vehicle, driver, handler, equipment, ghu)
    readonly vehicles = signal<any[]>([]);
    readonly drivers = signal<any[]>([]);
    readonly handlers = signal<any[]>([]);
    readonly equipments = signal<any[]>([]);
    readonly ghus = signal<any[]>([]);

    // Loading State Signals
    readonly loadingVehicles = signal<boolean>(false);
    readonly loadingDrivers = signal<boolean>(false);
    readonly loadingHandlers = signal<boolean>(false);
    readonly loadingEquipments = signal<boolean>(false);
    readonly loadingGhus = signal<boolean>(false);

    // Counts
    readonly vehicleCount = computed(() => this.vehicles().length);
    readonly driverCount = computed(() => this.drivers().length);
    readonly handlerCount = computed(() => this.handlers().length);
    readonly equipmentCount = computed(() => this.equipments().length);
    readonly ghuCount = computed(() => this.ghus().length);
    readonly totalResources = computed(
        () =>
            this.vehicleCount() +
            this.driverCount() +
            this.handlerCount() +
            this.equipmentCount() +
            this.ghuCount()
    );

    ngOnInit(): void {
        this.loadAllResources();
    }

    // ─── Branch Selection Handlers ──────────────────────────────────────────

    onBranchSelect(event: any): void {
        if (!event) {
            this.onBranchClear();
            return;
        }
        const branch = event?.data || event;
        const branchId = branch?.id || (typeof event === 'string' ? event : null);

        this.selectedBranchId.set(branchId);
        this.selectedBranchData.set(branch);

        this.loadAllResources(branchId);
    }

    onBranchClear(): void {
        this.selectedBranchId.set(null);
        this.selectedBranchData.set(null);
        this.loadAllResources(null);
    }

    // ─── Data Loaders with Filter ───────────────────────────────────────────

    loadAllResources(branchId: string | null = this.selectedBranchId()): void {
        this.loadVehicles(branchId);
        this.loadDrivers(branchId);
        this.loadHandlers(branchId);
        this.loadEquipments(branchId);
        this.loadGhus(branchId);
    }

    loadVehicles(branchId: string | null = this.selectedBranchId()): void {
        this.loadingVehicles.set(true);
        const payload: any = {
            include: {
                vehicleStatus: { select: { codeValue: true } },
                vehicleType: { select: { vehicleType: true } },
                segment: { select: { codeValue: true } },
                controllingLocation: { select: { nameCode: true } },
                make: { select: { nameCode: true } },
                model: { select: { modelName: true } },
                fleetTraffic: { select: { fleetTrafficName: true } }
            }
        };
        if (branchId) {
            payload.filters = { controllingLocationId: { equals: branchId } };
        }

        this.fleetService.getVehicle(payload).subscribe({
            next: (res: any) => {
                this.vehicles.set(res?.data?.data || []);
                this.loadingVehicles.set(false);
            },
            error: () => {
                this.vehicles.set([]);
                this.loadingVehicles.set(false);
            }
        });
    }

    loadDrivers(branchId: string | null = this.selectedBranchId()): void {
        this.loadingDrivers.set(true);
        const payload: any = {
            include: {
                city: { select: { name: true } },
                state: { select: { nameCode: true } },
                status: { select: { codeValue: true } },
                licenseType: { select: { codeValue: true } }
            }
        };
        if (branchId) {
            payload.filters = { branchId: { equals: branchId } };
        }

        this.fleetService.getDriver(payload).subscribe({
            next: (res: any) => {
                this.drivers.set(res?.data?.data || []);
                this.loadingDrivers.set(false);
            },
            error: () => {
                this.drivers.set([]);
                this.loadingDrivers.set(false);
            }
        });
    }

    loadHandlers(branchId: string | null = this.selectedBranchId()): void {
        this.loadingHandlers.set(true);
        const payload: any = {};
        if (branchId) {
            payload.filters = { branchId: { equals: branchId } };
        }

        this.invService.getItem(payload).subscribe({
            next: (res: any) => {
                this.handlers.set(res?.data?.data || []);
                this.loadingHandlers.set(false);
            },
            error: () => {
                this.handlers.set([]);
                this.loadingHandlers.set(false);
            }
        });
    }

    loadEquipments(branchId: string | null = this.selectedBranchId()): void {
        this.loadingEquipments.set(true);
        const payload: any = {};
        if (branchId) {
            payload.filters = { branchId: { equals: branchId } };
        }

        this.invService.getItem(payload).subscribe({
            next: (res: any) => {
                this.equipments.set(res?.data?.data || []);
                this.loadingEquipments.set(false);
            },
            error: () => {
                this.equipments.set([]);
                this.loadingEquipments.set(false);
            }
        });
    }

    loadGhus(branchId: string | null = this.selectedBranchId()): void {
        this.loadingGhus.set(true);
        const payload: any = {};
        if (branchId) {
            payload.filters = { branchId: { equals: branchId } };
        }

        this.invService.getGhu(payload).subscribe({
            next: (res: any) => {
                this.ghus.set(res?.data?.data || []);
                this.loadingGhus.set(false);
            },
            error: () => {
                this.ghus.set([]);
                this.loadingGhus.set(false);
            }
        });
    }

    // ─── Layout Mode Toggle ──────────────────────────────────────────────

    setLayoutMode(mode: LayoutMode): void {
        this.layoutMode.set(mode);
    }
}
