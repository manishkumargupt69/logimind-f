import { TranslationService } from '@/core/i18n/translation.service';
import {Component, OnInit, inject } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { ChipsModule } from 'primeng/chips';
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
import { GlobalService } from '../../global.service';
import { primeNgModules } from '@/importPrimeNg';
// import { ChipOption } from '../../../../../shared/components/mixed-chips.component';

@Component({
  selector: 'app-uom-form',
  standalone: true,
  imports: [
    CommonModule, 
    ReactiveFormsModule, 
    InputTextModule, 
    ButtonModule, 
    DropdownModule, 
    CheckboxModule,
    ChipsModule,
    primeNgModules
  ],
  templateUrl: './uom-form.component.html',
  styleUrl: './uom-form.component.scss'
})

export class UomFormComponent {
readonly translationService = inject(TranslationService);
readonly t = this.translationService.translate.bind(this.translationService);
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  typeOptions: any[] = [];
  addEditType: 'Save' | 'Update' = 'Save';
  tabularFieldData: { [key: string]: any[] } = {};
  isReadOnly = false;
  endpoints = {
    quickCode: 'quick/search-generalCode',
  };
  chipOptions: any[] = [];
  clientId:number | string = '';
  selectedData: any = null;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private configService: ConfigService,
    private http: HttpClient,
    private commonFunctionService: CommonFunctionService,
    private globalService: GlobalService,
    private quickService: QuickCodeService,
    private networkService: NetworkService,
    private orgService: OrgService
  ) { this.clientId = this.commonFunctionService.getCurrentUserClientId() || ''}

  ngOnInit(): void {
    this.editForm = this.fb.group({
      typeId: [null, Validators.required],
      description: [''],
      options: [[], Validators.required]
    });

    const state = window.history.state;
    this.selectedData = state?.row || null;
    if (state && state.row) {
      this.addEditType = 'Update';
      // If editing, fetch detail and patch form
      this.globalService.detailUom(state.row.id, {
        include: {
          type: { select: { id: true, codeValue: true } }
        }
      }).subscribe((res: any) => {
        const data = res?.data?.data || {};
        this.editForm.patchValue({
          typeId: data.typeId || null,
          description: data.description || '',
          options: data.options || []
        });

        this.selectedData= data?.optionDetails?.length ? data : this.selectedData;

        let readonlyValues: any = [];

        this.selectedData?.optionDetails?.forEach((option: any) => {
          if (this.clientId === 1000 && option.isOwnClientData) {
              readonlyValues.push(option?.option);
          }else if (this.clientId !== 1000 && option.isSuperAdminData) {
              readonlyValues.push(option?.option);
          }
        });        

        this.chipOptions = this.selectedData?.options?.map((val: any) => ({
          value: val,
          isReadOnly: readonlyValues.includes(val)
        }));

      });
    } else {
      this.addEditType = 'Save';
    }
    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
    this.loadTypeOptions();
  }

  onSubmit() {
    if (this.editForm.valid) {
      this.onUpdateUom();
    }
  }

  onCancel() {
    this.router.navigate(['/master/global/uom']);
  }

  onUpdateUom() {
    if (this.editForm.valid) {
      const id = window?.history?.state?.row?.id;
      const data = {
        typeId: this.editForm.value.typeId,
        description: this.editForm.value.description,
        options: this.editForm.value.options || []
      };
      if (id) {
        this.globalService.updateUom(id, data).subscribe({
          next: (response: any) => {
            // ✅ API response as-is (no uiLabel)
            this.utilityService.showSuccess(response?.data?.message || response?.message);
            this.router.navigate(['/master/global/uom']);
          },
          error: (err: any) => {
            // ✅ API error as-is (no uiLabel)
            this.utilityService.showError(err?.error?.message || err?.message);
          }
        });
      } else {
        this.globalService.addUom(data).subscribe({
          next: (response: any) => {
            // ✅ API response as-is (no uiLabel)
            this.utilityService.showSuccess(response?.data?.message || response?.message);
            this.router.navigate(['/master/global/uom']);
          },
          error: (err: any) => {
            // ✅ API error as-is (no uiLabel)
            this.utilityService.showError(err?.error?.message || err?.message);
          }
        });
      }
    }
  }

  loadTypeOptions() {
    this.quickService.getQuickCode({
      filters: { codeType: 'UOMType' },
      sortBy: 'codeValue', sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.typeOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  onTypeDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'UOMType' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.typeOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }
}




