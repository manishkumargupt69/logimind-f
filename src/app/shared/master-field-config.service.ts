import { Injectable } from '@angular/core';
import { Validators } from '@angular/forms';
import { V } from 'node_modules/@angular/cdk/scrolling-module.d-ud2XrbF8';

@Injectable({ providedIn: 'root' })
export class MasterFieldConfigService {
  getFields(master: string, regions: any[] = [], countries: any[] = [], states: any[] = [], districts: any[] = [], cities: any[] = [], zones: any[] = [], subzones: any[] = [], suburbs: any[] = [], roles: any[] = [], components: any[] = []) {
    if (master === 'state') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Name'
        },
        {
          name: 'code',
          label: 'Code',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Code'
        },
        {
          name: 'regionId',
          label: 'Region Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Select a Region',
          options: regions,
          optionLabel: 'name',
          optionValue: 'id'
        },
        {
          name: 'countryId',
          label: 'Country Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Select a Country',
          options: countries,
          optionLabel: 'name',
          optionValue: 'id'
        }
      ];
    }
    if (master === 'region') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Name'
        }
      ]
    }
    if (master === 'country') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]{2,50}$/)],
          placeholder: 'Name'
        },
        {
          name: 'code',
          label: 'Code',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Z]{2}$/)],
          placeholder: 'Code'
        },
        {
          name: 'currency',
          label: 'Currency',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Z]{3}$/)],
          placeholder: 'Currency'
        },
        {
          name: 'callingCode',
          label: 'Calling Code',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^\+\d{1,4}$/)],
          placeholder: 'Calling Code'
        },
        {
          name: 'continent',
          label: 'Continent',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Continent'
        },
        {
          name: 'timezone',
          label: 'Time Zonev',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z_]+\/[A-Za-z_]+$/)],
          placeholder: 'Timezone'
        }
      ]
    }
    if (master === 'district') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Name'
        },
        {
          name: 'stateId',
          label: 'State Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Select a State',
          options: states,
          optionLabel: 'name',
          optionValue: 'id'
        }
      ]
    }
    if (master === 'city') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Name'
        },
        {
          name: 'stateId',
          label: 'State Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Select a State',
          options: states,
          optionLabel: 'name',
          optionValue: 'id'
        },
        {
          name: 'districtId',
          label: 'District Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Select a District',
          options: districts,
          optionLabel: 'name',
          optionValue: 'id'
        }
      ]
    }
    if (master === 'zone') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Name'
        },
        {
          name: 'cityId',
          label: 'City Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Select a City',
          options: cities,
          optionLabel: 'name',
          optionValue: 'id'
        }
      ]
    }
    if (master === 'subzone') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Name'
        },
        {
          name: 'zoneId',
          label: 'Zone Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Select a zone',
          options: zones,
          optionLabel: 'name',
          optionValue: 'id'
        }
      ]
    }
    if (master === 'suburb') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Name'
        },
        {
          name: 'cityId',
          label: 'City Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Select a city',
          options: cities,
          optionLabel: 'name',
          optionValue: 'id'
        },
        {
          name: 'subZoneId',
          label: 'Subzone Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Select a subzone',
          options: subzones,
          optionLabel: 'name',
          optionValue: 'id'
        }
      ]
    }
    if (master === 'postalCode') {
      return [
        {
          name: 'code',
          label: 'Code',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^\d{6}$/)],
          placeholder: 'Code'
        },
        {
          name: 'suburbId',
          label: 'Suburb Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Select a suburb',
          options: suburbs,
          optionLabel: 'name',
          optionValue: 'id'
        }
      ]
    }
    if (master === 'client') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Name'
        },
        {
          name: 'mobile',
          label: 'Mobile',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)],
          placeholder: 'Mobile',
        },
        {
          name: 'email',
          label: 'Email',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
          ],
          placeholder: 'Email',
        }
      ]
    }
    if (master === 'user') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Name'
        },
        {
          name: 'mobile',
          label: 'Mobile',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)],
          placeholder: 'Mobile',
        },
        {
          name: 'email',
          label: 'Email',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)],
          placeholder: 'Email',
        },
        {
          name: 'userId',
          label: 'User Id',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern('^[a-zA-Z ]*$')],
          placeholder: 'User Id',
        },
        {
          name: 'pwdHash',
          label: 'Pwd Hash',
          type: 'password',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Pwd Hash',
        },
        {
          name: 'employeeCode',
          label: 'Employee Code',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern('^[a-zA-Z0-9 ]*$')],
          placeholder: 'Employee Code'
        }
      ]
    }
    if (master === 'company') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Name'
        },
        {
          name: 'phone',
          label: 'Phone',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)],
          placeholder: 'Phone',
        },
        {
          name: 'address1',
          label: 'Address',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[a-zA-Z0-9\s,.'#\-\/]{5,100}$/)],
          placeholder: 'Address',
        },
        {
          name: 'email',
          label: 'Email',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
          ],
          placeholder: 'Email',
        }
      ]
    }
    if (master === 'quickCode') {
      return [
        {
          name: 'codeType',
          label: 'Code Type',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Code Type',
        },
        {
          name: 'codeValue',
          label: 'Code Value',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Code Value',
        },
        {
          name: 'description',
          label: 'Description',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Description',
        }
      ]
    }
    if (master === 'financialYear') {
      return [
        {
          name: 'code',
          label: 'Code',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^\d{4}-\d{2}$/)],
          placeholder: 'e.g. 2029-30',
        },
        {
          name: 'label',
          label: 'Label',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^FY \d{4}-\d{2}$/)],
          placeholder: 'e.g. FY 2029-30'
        },
        {
          name: 'startDate',
          label: 'Start Date',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Start Date',
          defaultValue: (() => {
            const today = new Date();
            const yyyy = today.getFullYear();
            const mm = String(today.getMonth() + 1).padStart(2, '0');
            const dd = String(today.getDate()).padStart(2, '0');
            console.log(today, yyyy, mm, dd);
            return `${yyyy}-${mm}-${dd}`;
          })(),
          autoFill: true,
          readOnly: true
        },
        {
          name: 'endDate',
          label: 'End Date',
          type: 'date',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'End Date',
          defaultValue: (() => {
            const today = new Date();
            const yyyy = today.getFullYear();
            const mm = String(today.getMonth() + 1).padStart(2, '0');
            const dd = String(today.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd}`;
          })(),
          autoFill: true,
          readOnly: true
        }
      ]
    }
    if (master === 'language') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Name',
        }, {
          name: 'code',
          label: 'Code',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Z]+$/)],
          placeholder: 'Code',
        },
        {
          name: 'nativeName',
          label: 'Native Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Native Name',
        }
      ]
    }
    if (master === 'processLevel') {
      return [
        {
          name: 'processName',
          label: 'Process Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Process Name',
        },
        {
          name: 'subProcess',
          label: 'Sub Process',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Sub Process',
        },
        {
          name: 'parameterName',
          label: 'Parameter Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Parameter Name',
        },
        {
          name: 'parameterValue',
          label: 'Parameter Value',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)],
          placeholder: 'Parameter Value',
        },
        {
          name: 'impact',
          label: 'Impact',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Impact',
        },
        {
          name: 'remark',
          label: 'Remark',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z0-9\s.,'-]*$/)],
          placeholder: 'Remark',
        }
      ]
    }
    if (master === 'systemLevel') {
      return [
        {
          name: 'level',
          label: 'Level',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Level',
        },
        {
          name: 'parameterName',
          label: 'Parameter Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
        },
        {
          name: 'parameterValue',
          label: 'Parameter Value',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)],
          placeholder: 'Parameter Value'
        },
        {
          name: 'impact',
          label: 'Impact',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Impact'
        },
        {
          name: 'remark',
          label: 'Remark',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z0-9\s.,'-]*$/)],
          placeholder: 'Remark'
        }
      ]
    }
    if (master === 'job') {
      return [
        {
          name: 'jobName',
          label: 'Job Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Job Name',
        },
        {
          name: 'jobSequence',
          label: 'Job Sequence',
          type: 'number',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^\d+$/)],
          placeholder: 'Job Sequence',
        },
        {
          name: 'instructions',
          label: 'Instructions',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          Validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Instructions',
        }
      ]
    }
    if (master === 'component') {
      return [
        {
          name: 'moduleName',
          label: 'Module Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Module Name'
        },
        {
          name: 'componentName',
          label: 'Component Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Component Name',
        },
        {
          name: 'componentType',
          label: 'Component Type',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Component Type'
        },
        {
          name: 'description',
          label: 'Description',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Description'
        }
      ]
    }
    if (master === 'role') {
      return [
        {
          name: 'roleName',
          label: 'Role Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)],
          placeholder: 'Role Name'
        }
      ]
    }
    if (master === 'roleComponent') {
      return [
        {
          name: 'roleId',
          label: 'Role Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Select a role',
          options: roles,
          optionLabel: 'roleName',
          optionValue: 'id'
        },
        {
          name: 'componentId',
          label: 'Component Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'Select a component',
          options: components,
          optionLabel: 'componentName',
          optionValue: 'id'
        }
      ]
    }
    // Add more master configs as needed
    return [];
  }
} 