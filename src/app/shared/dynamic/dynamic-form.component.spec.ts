import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { DynamicFormV2Component } from './dynamic-form.component';
import { DynamicFieldGroup } from './models/dynamic-form.model';
import { TranslationService } from '@/core/i18n/translation.service';
import { DynamicOptionsService } from '../services/dynamic-options.service';
import { ApiClientService } from '@/core/api/api-client.service';

describe('DynamicFormV2Component', () => {
  let component: DynamicFormV2Component;
  let fixture: ComponentFixture<DynamicFormV2Component>;

  const itemLikeFields: DynamicFieldGroup[] = [
    {
      group: 'Basic Information',
      fields: [
        {
          name: 'itemGroupId',
          label: 'Item Group',
          placeholder: 'Select Item Group',
          config: { type: 'select', editable: true, validations: { required: true } },
          options: {
            type: 'dynamic',
            endpoint: 'itemGroup/search-itemGroup',
            optionLabel: 'nameCode',
            optionValue: 'id'
          }
        },
        {
          name: 'itemSubGroupId',
          label: 'Item Sub Group',
          placeholder: 'Select Item Sub Group',
          config: { type: 'select', editable: true, validations: { required: true } },
          options: {
            type: 'dependent',
            endpoint: 'itemSubGroup/search-itemSubGroup',
            optionLabel: 'nameCode',
            optionValue: 'id',
            parentField: 'itemGroupId'
          }
        }
      ]
    },
    {
      group: 'Classification Details',
      fields: [
        {
          name: 'hsnSacCodeId',
          label: 'HSN/SAC Code',
          placeholder: 'Select HSN/SAC Code',
          config: { type: 'select', editable: true, validations: { required: true } },
          options: {
            type: 'dynamic',
            endpoint: 'hsnCode/search-hsnCode',
            optionLabel: 'hsnSacCode',
            optionValue: 'id'
          }
        }
      ]
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DynamicFormV2Component, NoopAnimationsModule],
      providers: [
        {
          provide: TranslationService,
          useValue: { translate: (_key: string, fallback: string) => fallback || _key }
        },
        {
          provide: DynamicOptionsService,
          useValue: { getOptions: () => of([]) }
        },
        {
          provide: ApiClientService,
          useValue: { post: () => of({ data: { data: [], totalRecords: 0 } }) }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DynamicFormV2Component);
    component = fixture.componentInstance;
    component.fields = itemLikeFields;
  });

  it('should NOT clear Item Sub Group when clicking Save or Save & Exit while mandatory fields below are empty', () => {
    component.isAddMode = true;
    component.initialValue = {};
    fixture.detectChanges();

    component.form.get('itemGroupId')?.setValue('grp-1');
    component.form.get('itemSubGroupId')?.setValue('sub-1');
    fixture.detectChanges();

    component.onSaveAndStay();
    fixture.detectChanges();
    expect(component.form.get('itemSubGroupId')?.value).toBe('sub-1');

    component.onSubmit();
    fixture.detectChanges();
    expect(component.form.get('itemSubGroupId')?.value).toBe('sub-1');

    // Missing mandatory field below must still show its required validation error
    const hsnCtrl = component.form.get('hsnSacCodeId');
    expect(hsnCtrl?.invalid).toBeTrue();
    expect(hsnCtrl?.touched).toBeTrue();
    expect(hsnCtrl?.dirty).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('This field is required');
  });

  it('should NOT clear Item Sub Group when clicking Update in edit mode while mandatory fields below are empty', () => {
    component.isAddMode = false;
    component.isEditMode = true;
    component.initialValue = {
      id: 'item-1',
      itemGroupId: 'grp-1',
      itemGroup: { id: 'grp-1', nameCode: 'Fixed Asset (IG016)' },
      itemSubGroupId: 'sub-1',
      itemSubGroup: { id: 'sub-1', nameCode: 'Office Equipment (ISG01)' },
      hsnSacCodeId: ''
    };
    fixture.detectChanges();

    component.onSubmit();
    fixture.detectChanges();

    expect(component.form.get('itemSubGroupId')?.value).toBe('sub-1');
    expect(component.form.get('hsnSacCodeId')?.invalid).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('This field is required');
  });

  it('should still clear Item Sub Group when Item Group actually changes', () => {
    component.isAddMode = true;
    component.initialValue = {};
    fixture.detectChanges();

    component.form.get('itemGroupId')?.setValue('grp-1');
    component.form.get('itemSubGroupId')?.setValue('sub-1');
    fixture.detectChanges();

    component.form.get('itemGroupId')?.setValue('grp-2');
    fixture.detectChanges();

    expect(component.form.get('itemSubGroupId')?.value).toBeNull();
  });
});

