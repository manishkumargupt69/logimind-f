import { TranslationService } from '@/core/i18n/translation.service';
import { Component, OnInit, inject } from '@angular/core';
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
import { DocumentService } from '../../document.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

@Component({
  selector: 'app-doc-type-form',
  standalone: true,
  providers: [UiLabelPipe],
  imports: [
    CommonModule, 
    ReactiveFormsModule, 
    InputTextModule, 
    ButtonModule, 
    DropdownModule, 
    CheckboxModule,
    ChipsModule,
    UiLabelPipe
  ],
  templateUrl: './doc-type-form.component.html',
  styleUrl: './doc-type-form.component.scss'
})
export class DocTypeFormComponent {
  private utilityService = new UtilityService();
  private translationService = inject(TranslationService);
  
  editForm!: FormGroup;
  docOptions: any[] = [];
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
    private docTypeService: DocumentService,
    private quickService: QuickCodeService,
    private networkService: NetworkService,
    private orgService: OrgService
  ) {}

  ngOnInit(): void {
    this.editForm = this.fb.group({
      documentTypeId: [null, Validators.required],
      description: [''],
      category: [[], Validators.required]
    });

    const state = window.history.state;
    if (state && state.row) {
      this.addEditType = 'Update';
      // If editing, fetch detail and patch form
      this.docTypeService.detailDocType(state.row.id, {
        include: {
          documentType: { select: { id: true, codeValue: true } }
        }
      }).subscribe((res: any) => {
        const data = res?.data?.data || {};
        this.editForm.patchValue({
          documentTypeId: data.documentType?.id || null,
          description: data.description || '',
          category: data.category || []
        });
      });
    } else {
      this.addEditType = 'Save';
    }
    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
    this.loadDocTypeOptions();
  }

  onSubmit() {
    if (this.editForm.valid) {
      this.onUpdateTripsheet();
    }
  }

  onCancel() {
    this.router.navigate(['/master/document/doc-type']);
  }

  onUpdateTripsheet() {
    if (this.editForm.valid) {
      const id = window?.history?.state?.row?.id;
      const data = {
        documentTypeId: this.editForm.value.documentTypeId,
        description: this.editForm.value.description,
        category: this.editForm.value.category || []
      };
      if (id) {
        this.docTypeService.updateDocType(id, data).subscribe({
          next: (res: any) => {
            this.utilityService.showSuccess(
            res?.message
            );
            this.router.navigate(['/master/document/doc-type']);
          },
          error: (err: any) => {
            this.utilityService.showError(err?.message);
          }
        });
      } else {
        this.docTypeService.addDocType(data).subscribe({
          next: (res: any) => {
            this.utilityService.showSuccess(
              res?.message
            );
            this.router.navigate(['/master/document/doc-type']);
          },
          error: (err: any) => {
            this.utilityService.showError(err?.message);
          }
        });
      }
    }
  }

  loadDocTypeOptions() {
    this.quickService.getQuickCode({
      filters: { codeType: 'DocumentType' },
      sortBy: 'codeValue', sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.docOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  onDocTypeDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'DocumentType' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.docOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }
}


