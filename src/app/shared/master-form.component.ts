import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DynamicFormComponent } from './dynamic-form/dynamic-form.component';
import { MasterFieldConfigService } from './services/master-field-config.service';
import { MasterFormEventsService } from './services/master-form-events.service';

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
      [returnUrl]="returnUrl"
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
  private isSubmitting = false;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private configService: MasterFieldConfigService,
    private formEvents: MasterFormEventsService
  ) {
    const nav: any = this.router.getCurrentNavigation();
    
    if (nav?.extras?.info) {
      // Handle navigation with extras (from Add/Edit buttons)
      this.master = nav.extras.info['master'];
      const options = nav.extras.info['options'] || {};
      this.fields = this.configService.getFields(this.master) || [];
      this.initialValue = nav.extras.info['initialValue'] || {};
      this.returnUrl = nav.extras.info['returnUrl'] || '/dashboards';
      const action = (this.initialValue && Object.keys(this.initialValue).length) ? 'Update' : 'Add';
      this.submitLabel = `${action} ${this.master.charAt(0).toUpperCase() + this.master.slice(1)}`;
    } else {
      // Handle direct URL access - extract master from URL path
      const urlSegments = this.router.url.split('/');
      
      const masterIndex = urlSegments.findIndex(segment => 
        ['state', 'district', 'region', 'country', 'city', 'zone', 'sub-zone', 'postal-code', 'suburb',
         'item', 'article', 'packing-material', 'oem', 'equipment',
         'client', 'user', 'company', 'role', 'user-role', 'role-component', 'component',
         'language', 'financial-year', 'process-level', 'system-level', 'job', 'access-management', 'access-management-table',
         'transport-route', 'service-network', 'location', 'ship-point',
         'customer', 'vendor','billing-party', 'ghu', 'cus-ghu-map', 'quick-code'].includes(segment)
      );
      
      if (masterIndex !== -1) {
        this.master = urlSegments[masterIndex];
        this.fields = this.configService.getFields(this.master) || [];
        this.initialValue = {};
        this.submitLabel = `Add ${this.master.charAt(0).toUpperCase() + this.master.slice(1)}`;
        // For direct access, try to construct a reasonable return URL
        this.returnUrl = '/' + urlSegments.slice(0, masterIndex + 1).join('/');
      } else {
        this.router.navigate(['/dashboards']);
      }
    }
  }

  formSubmit(value: any) {
    if (this.isSubmitting) {
      console.log('Form submission already in progress, ignoring duplicate call');
      return;
    }

    this.isSubmitting = true;
    const id = this.initialValue?.id;
    console.log('Emitting formSubmit event:', { master: this.master, value, id });  
    this.formEvents.formSubmit$.next({ master: this.master, value, id });

    // Reset submission state after a delay to allow for API response
    // This prevents immediate resubmission while allowing retries after failures
    setTimeout(() => {
      this.isSubmitting = false;
    }, 1000);
  }
  
  formCancel() {
    this.formEvents.formCancel$.next({ master: this.master, value: true });
  }
} 