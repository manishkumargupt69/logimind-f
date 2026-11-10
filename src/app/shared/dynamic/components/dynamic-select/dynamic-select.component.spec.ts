import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { SimpleChange } from '@angular/core';
import { of } from 'rxjs';
import { DynamicSelectComponent } from './dynamic-select.component';
import { DynamicField } from '../../models/dynamic-form.model';
import { TranslationService } from '@/core/i18n/translation.service';
import { DynamicOptionsService } from '../../../services/dynamic-options.service';
import { ApiClientService } from '@/core/api/api-client.service';

describe('DynamicSelectComponent', () => {
  let component: DynamicSelectComponent;
  let fixture: ComponentFixture<DynamicSelectComponent>;

  const dependentField: DynamicField = {
    name: 'itemSubGroupId',
    label: 'Item Sub Group',
    placeholder: 'Select Item Sub Group',
    config: {
      type: 'select',
      editable: true,
      validations: { required: true }
    },
    options: {
      type: 'dependent',
      endpoint: 'itemSubGroup/search-itemSubGroup',
      optionLabel: 'nameCode',
      optionValue: 'id',
      parentField: 'itemGroupId'
    }
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DynamicSelectComponent],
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

    fixture = TestBed.createComponent(DynamicSelectComponent);
    component = fixture.componentInstance;
  });

  it('should NOT clear dependent child control when parent valueChanges emits the same value', () => {
    const form = new FormGroup({
      itemGroupId: new FormControl('grp-1', Validators.required),
      itemSubGroupId: new FormControl('sub-1', Validators.required)
    });

    component.field = dependentField;
    component.form = form;
    fixture.detectChanges();

    component.onOptionSelect({ id: 'sub-1', nameCode: 'Sub Group 1' });
    form.get('itemGroupId')?.updateValueAndValidity({ emitEvent: true });

    expect(form.get('itemSubGroupId')?.value).toBe('sub-1');
    expect(component.selectedOptionData).toEqual(jasmine.objectContaining({ id: 'sub-1', nameCode: 'Sub Group 1' }));
  });

  it('should clear dependent child control when parent value genuinely changes', () => {
    const form = new FormGroup({
      itemGroupId: new FormControl('grp-1', Validators.required),
      itemSubGroupId: new FormControl('sub-1', Validators.required)
    });

    component.field = dependentField;
    component.form = form;
    fixture.detectChanges();

    component.onOptionSelect({ id: 'sub-1', nameCode: 'Sub Group 1' });
    form.get('itemGroupId')?.setValue('grp-2');

    expect(form.get('itemSubGroupId')?.value).toBeNull();
    expect(component.selectedOptionData).toBeNull();
  });

  it('should preserve dependent child control after silent initialValue patch via ngOnChanges', () => {
    const form = new FormGroup({
      itemGroupId: new FormControl('', Validators.required),
      itemSubGroupId: new FormControl('', Validators.required)
    });

    component.field = dependentField;
    component.form = form;
    component.initialValue = {};
    fixture.detectChanges();

    // Simulate DynamicFormV2Component.ngOnChanges patching form with emitEvent: false
    form.patchValue({ itemGroupId: 'grp-1', itemSubGroupId: 'sub-1' }, { emitEvent: false });
    const nextInitial = {
      itemGroupId: 'grp-1',
      itemSubGroupId: 'sub-1',
      itemSubGroup: { id: 'sub-1', nameCode: 'Sub Group 1' }
    };
    component.initialValue = nextInitial;
    component.ngOnChanges({
      initialValue: new SimpleChange({}, nextInitial, false)
    });

    form.get('itemGroupId')?.updateValueAndValidity({ emitEvent: true });

    expect(form.get('itemSubGroupId')?.value).toBe('sub-1');
  });
});

