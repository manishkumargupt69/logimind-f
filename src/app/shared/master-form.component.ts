import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DynamicFormComponent } from './dynamic-form.component';
import { MasterFieldConfigService } from './master-field-config.service';
import { MasterFormEventsService } from './master-form-events.service';

@Component({
  selector: 'app-master-form',
  standalone: true,
  imports: [DynamicFormComponent],
  providers: [MasterFieldConfigService],
  template: `
    <app-dynamic-form
      [fields]="fields"
      [initialValue]="initialValue"
      [submitLabel]="submitLabel"
      (formSubmit)="formSubmit($event)"
      (formCancel)="formCancel()"
    ></app-dynamic-form>
  `
})
export class MasterFormComponent {
  fields: any[] = [];
  initialValue: any = {};
  submitLabel = 'Save';
  returnUrl: string = '/dashboards';
  master: string = '';

  constructor(
    private router: Router,
    private configService: MasterFieldConfigService,
    private formEvents: MasterFormEventsService
  ) {
    const nav = this.router.getCurrentNavigation();
    if (nav?.extras?.state) {
      this.master = nav.extras.state['master'];
      const options = nav.extras.state['options'] || {};
      this.fields = this.configService.getFields(this.master, options.regions, options.countries);
      this.initialValue = nav.extras.state['initialValue'] || {};
      this.submitLabel = this.initialValue && Object.keys(this.initialValue).length ? 'Update' : 'Add';
    } else {
      this.router.navigate(['/dashboards']);
    }
  }

  formSubmit(value: any) {
    const id = this.initialValue?.id;
    this.formEvents.formSubmit$.next({ master: this.master, value, id });
  }
  formCancel() {
    this.formEvents.formCancel$.next({ master: this.master });
  }
  formReset() {
    this.formEvents.formReset$.next({ master: this.master });
  }
} 