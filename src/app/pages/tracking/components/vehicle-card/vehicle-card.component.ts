// src/app/pages/tracking/components/vehicle-card/vehicle-card.component.ts

import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { MenuModule } from 'primeng/menu';
import { MenuItem } from 'primeng/api';
import { Vehicle, STATUS_COLORS, GPS_STATUS_COLORS } from '@/pages/tracking/tracking.model';

@Component({
  selector: 'app-vehicle-card',
  standalone: true,
  imports: [CommonModule, ButtonModule, TagModule, TooltipModule, MenuModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './vehicle-card.component.html',
  styleUrls: ['./vehicle-card.component.scss']
})
export class VehicleCardComponent implements OnInit {
  @Input({ required: true }) vehicle!: Vehicle;
  @Input() selected = false;

  @Output() vehicleSelect = new EventEmitter<Vehicle>();
  @Output() playbackOpen = new EventEmitter<Vehicle>();

  menuItems: MenuItem[] = [];

  ngOnInit(): void {
    this.menuItems = [
      {
        label: 'View on Map',
        icon: 'pi pi-map-marker',
        command: () => this.vehicleSelect.emit(this.vehicle)
      },
      {
        label: 'Playback / History',
        icon: 'pi pi-history',
        command: () => this.playbackOpen.emit(this.vehicle)
      },
      { separator: true },
      {
        label: 'Vehicle Details',
        icon: 'pi pi-info-circle',
        command: () => {}
      },
      {
        label: 'Share Location',
        icon: 'pi pi-share-alt',
        command: () => {}
      }
    ];
  }

  onCardClick(): void { this.vehicleSelect.emit(this.vehicle); }

  getStatusColor(): string {
    return STATUS_COLORS[this.vehicle.status] ?? '#6b7280';
  }

  getGpsStatusColor(): string {
    return GPS_STATUS_COLORS[this.vehicle.gpsStatus] ?? '#6b7280';
  }

  getStatusSeverity(): 'success' | 'warn' | 'danger' | 'secondary' | 'info' {
    switch (this.vehicle.status) {
      case 'Running': return 'success';
      case 'Idle': return 'warn';
      case 'Stopped': return 'danger';
      case 'Offline': return 'secondary';
      case 'Maintenance': return 'info';
      default: return 'secondary';
    }
  }

  getGpsSeverity(): 'success' | 'warn' | 'danger' | 'secondary' {
    switch (this.vehicle.gpsStatus) {
      case 'Active': return 'success';
      case 'Stopped': return 'danger';
      case 'Offline': return 'warn';
      default: return 'secondary';
    }
  }
}
