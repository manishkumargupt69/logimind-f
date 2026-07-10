import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { FleetService } from '@/pages/masterData/fleet/fleet.service';
import { VEHICLE_ENDPOINTS } from '@/apiEndPoint';

@Component({
  selector: 'app-tyre-jobsheet',
  standalone: true,
  imports: [CommonModule, FormsModule, LazyDropdownComponent],
  templateUrl: './tyre-jobsheet.component.html',
  styleUrl: './tyre-jobsheet.component.scss'
})
export class TyreJobsheetComponent {
  private readonly fleetService = inject(FleetService);

  readonly vehicleEndpoint = VEHICLE_ENDPOINTS.GET_ALL;
  readonly vehiclePayload = {
    sortBy: 'vehicleNumber',
    sortOrder: 'asc',
    select: { id: true, vehicleNumber: true }
  };

  selectedVehicleId: string | null = null;
  selectedVehicleDetail: any = null;
  isLoading = false;

  onVehicleSelect(vehicleId: string | null): void {
    this.selectedVehicleId = vehicleId;
    this.selectedVehicleDetail = null;

    if (!vehicleId) {
      return;
    }

    this.loadVehicleDetail(vehicleId);
  }

  private loadVehicleDetail(vehicleId: string): void {
    this.isLoading = true;
    const payload = {
      select: {
        id: true,
        vehicleNumber: true,
        tyres: true
      }
    };

    this.fleetService.detailVehicle(vehicleId, payload).subscribe({
      next: (response: any) => {
        let vehicle = response?.data?.data || response?.data || response;
        if (Array.isArray(vehicle)) {
          vehicle = vehicle[0] || null;
        }
        this.selectedVehicleDetail = vehicle;
        this.isLoading = false;
      },
      error: () => {
        this.selectedVehicleDetail = null;
        this.isLoading = false;
      }
    });
  }
}
