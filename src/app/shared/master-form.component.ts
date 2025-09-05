import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DynamicFormComponent } from './dynamic-form/dynamic-form.component';
import { MasterFieldConfigService } from './services/master-field-config.service';
import { MasterApiService } from './services/master-api.service';
import { UtilityService } from '../layout/service/utility.service';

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
    private masterApiService: MasterApiService,
    private utilityService: UtilityService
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
          'customer', 'vendor', 'billing-party', 'ghu', 'cus-ghu-map', 'quick-code','prefix','vehicle-type'].includes(segment)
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
      return;
    }

    this.isSubmitting = true;
    const id = this.initialValue?.id;

    if (id) {
      // Update existing record
      this.masterApiService.updateMaster(this.master, id, value).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully');
          this.router.navigate([this.getMasterListRoute()]);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error?.message || 'Error updating data');
          this.isSubmitting = false;
        }
      });
    } else {
      // Add new record
      this.masterApiService.addMaster(this.master, value).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Created Successfully');
          this.router.navigate([this.getMasterListRoute()]);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error?.message || 'Error creating data');
          this.isSubmitting = false;
        }
      });
    }
  }

  formCancel() {
    this.router.navigate([this.getMasterListRoute()]);
  }

  private getMasterListRoute(): string {
    const masterRouteMap: { [key: string]: string } = {
      'zone': '/master/geo-location/zone',
      'sub-zone': '/master/geo-location/sub-zone',
      'city': '/master/geo-location/city',
      'state': '/master/geo-location/state',
      'country': '/master/geo-location/country',
      'region': '/master/geo-location/region',
      'district': '/master/geo-location/district',
      'suburb': '/master/geo-location/suburb',
      'postal-code': '/master/geo-location/postal-code',
      'role': '/master/org/role',
      'user-role': '/master/org/user-role',
      'role-component': '/master/org/role-component',
      'component': '/master/org/component',
      'default-component': '/master/org/default-component',
      'user-branch': '/master/org/user-branch',
      'system-level': '/master/config/system-level',
      'process-level': '/master/config/process-level',
      'language': '/master/config/language',
      'financial-year': '/master/config/financial-year',
      'job': '/master/config/job',
      'access-management': '/master/config/access-management',
      'access-management-table': '/master/config/access-management-table',
      'stationary': '/master/config/stationary',
      'consignor-consignee': '/master/config/consignor-consignee',
      'material': '/master/config/material',
      'service': '/master/config/service',
      'quick-code': '/master/config/quickCode/quick-code',
      'client': '/master/client/client',
      'company': '/master/org/company',
      'user': '/master/org/user',
      'transport-route': '/master/network/transport-route',
      'service-network': '/master/network/service-network',
      'location': '/master/network/location',
      'ship-point': '/master/network/ship-point',
      'customer': '/master/party/customer',
      'vendor': '/master/party/vendor',
      'billing-party': '/master/party/billing-party',
      'customer-contract': '/master/party/customer-contract',
      'payment-terms': '/master/party/paymentTerm',
      'ghu': '/master/ghu/ghu',
      'cus-ghu-map': '/master/ghu/cus-ghumap',
      'item': '/master/item/item',
      'article': '/master/item/article',
      'packing-material': '/master/item/packing-material',
      'oem': '/master/item/oem',
      'equipment': '/master/item/equipment',
      'service-job-map': '/master/config/service-job-map',
      'prefix': '/master/network/prefix',
      'vehicle-type': '/master/party/vehicle-type',
    };

    return masterRouteMap[this.master] || this.returnUrl;
  }
} 