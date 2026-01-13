import { Component, OnInit } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { ConfigService } from '@/pages/master/config/config.service';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from 'src/app/shared/services/common-function.service';
import { CheckboxModule } from 'primeng/checkbox';
import { PartyService } from '@/pages/master/party/party.service';
import { QuickCodeService } from '@/pages/master/quickCode/quick-code.service';
import { NetworkService } from '@/pages/master/network/network.service';
import { OrgService } from '@/pages/master/org/org.service';

@Component({
  selector: 'app-vehicle-event-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, ButtonModule, DropdownModule, CheckboxModule],
  templateUrl: './vehicle-event-form.component.html',
  styleUrl: './vehicle-event-form.component.scss'
})
export class VehicleEventFormComponent {
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  eventsOptions: any[] = [];
  addEditType: 'Save' | 'Update' = 'Save';
  tabularFieldData: { [key: string]: any[] } = {};
  isReadOnly = false;
  endpoints = {
    quickCode: 'quick/search-generalCode',
  };

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private configService: ConfigService,
    private http: HttpClient,
    private commonFunctionService: CommonFunctionService,
    private partyService: PartyService,
    private quickService: QuickCodeService,
    private networkService: NetworkService,
    private orgService: OrgService
  ) { }

  ngOnInit(): void {
    this.editForm = this.fb.group({
      eventNameId: [null, Validators.required],
      prerequisite: ['', Validators.required],
      description: ['', Validators.required]
    });
    const state = window.history.state;
    if (state && state.row) {
      this.addEditType = 'Update';
      // If editing, fetch detail and patch form
      this.partyService.detailVehicleEvent(state.row.id, {
        include: {
          eventName: { select: { id: true, codeValue: true } }
        }
      }).subscribe((res: any) => {
        const data = res?.data?.data || {};
        console.log('Vehicle Event detail data:', data);
        this.editForm.patchValue({
          eventNameId: data.eventName?.id || null,
          prerequisite: data.prerequisite || '',
          description: data.description || ''
        });
      });
    } else {
      this.addEditType = 'Save';
    }
    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
    this.loadEventNameOptions();
  }


  onSubmit() {
    if (this.editForm.valid) {
      this.onUpdateTripsheet();
    }
  }

  onCancel() {
    this.router.navigate(['/master/party/vehicle-event']);
  }

  onUpdateTripsheet() {
    if (this.editForm.valid) {
      const id = window?.history?.state?.row?.id;
      const data = {
        eventNameId: this.editForm.value.eventNameId,
        prerequisite: this.editForm.value.prerequisite,
        description: this.editForm.value.description
      };
      if (id) {
        this.partyService.updateVehicleEvent(id, data).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Vehicle Event updated successfully');
            this.router.navigate(['/master/party/vehicle-event']);
          },
          error: (err: any) => {
            const errorMessage = err?.error?.message || 'Failed to update vehicle event.';
            this.utilityService.openSnackBar(errorMessage);
          }
        });
      } else {
        this.partyService.addVehicleEvent(data).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Vehicle Event added successfully');
            this.router.navigate(['/master/party/vehicle-event']);
          },
          error: (err: any) => {
            const errorMessage = err?.error?.message;
            this.utilityService.openSnackBar(errorMessage);
          }
        });
      }
    }
  }

  loadEventNameOptions() {
    this.quickService.getQuickCode({
      filters: { codeType: 'EventName' },
      sortBy: 'codeValue', sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.eventsOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  onEventNameDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'EventName' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.eventsOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }
}
