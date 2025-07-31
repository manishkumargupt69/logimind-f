import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DynamicFormComponent } from './dynamic-form/dynamic-form.component';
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
    const nav: any = this.router.getCurrentNavigation();
    if (nav?.extras?.info) {
      this.master = nav.extras.info['master'];
      const options = nav.extras.info['options'] || {};
      this.fields = this.configService.getFields(
        this.master,
        options.regions, options.countries, options.states, options.districts,
        options.cities, options.zones, options.subzones, options.suburbs,
        options.roles, options.components, options.users, options.postalCodes, options.quick, options.oem, options.items, options.articles
      ) || [];
      this.initialValue = nav.extras.info['initialValue'] || {};
      const action = (this.initialValue && Object.keys(this.initialValue).length) ? 'Update' : 'Add';
      this.submitLabel = `${action} ${this.master.charAt(0).toUpperCase() + this.master.slice(1)}`;
    } else {
      this.router.navigate(['/dashboards']);
    }
  }

  formSubmit(value: any) {
    const id = this.initialValue?.id;
    this.formEvents.formSubmit$.next({ master: this.master, value, id });
  }
  formCancel() {
    this.formEvents.formCancel$.next({ master: this.master, value: true });
  }

} 