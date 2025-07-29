import { OemComponent } from '@/pages/master/item/oem/oem.component';
import { Injectable } from '@angular/core';
import { AbstractControl, ValidationErrors, Validators } from '@angular/forms';

@Injectable({ providedIn: 'root' })
export class MasterFieldConfigService {
  
  getFields(master: string, regions: any[] = [], countries: any[] = [], states: any[] = [], districts: any[] = [], cities: any[] = [], zones: any[] = [], subzones: any[] = [], suburbs: any[] = [], roles: any[] = [], components: any[] = [], users: any[] = [], postalCodes: any[] = [],quick: { articleCategory?: any[], articleLocation?: any[] } = {}, oem: any[] = [], articles: any[] = [], items: any[] = []) {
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
          validators: [Validators.required, Validators.pattern(/^[A-Z]{2}$/)],
          placeholder: 'eg : DL for Delhi'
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
          placeholder: 'e.g. USD'
        },
        {
          name: 'callingCode',
          label: 'Calling Code',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^\+\d{1,4}$/)],
          placeholder: 'e.g. +91'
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
          label: 'Time Zone',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'e.g. Asia/Kolkata'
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
          name: 'displayName',
          label: 'Display Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Display Name'
        },
        {
          name: 'mobile',
          label: 'Mobile',
          type: 'number',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^\d{10}$/) ],
          placeholder: 'e.g. 9876543210',
        },
        {
          name: 'panNo',
          label: 'Pan No',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[A-Z]{5}[0-9]{4}[A-Z]$/)],
          placeholder: 'e.g. ABCDE1234F',
        },
        {
          name: 'gstNo',
          label: 'Gst No',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/)],
          placeholder: 'e.g. 22AAAAA0000A1Z5',
        },
        {
          name: 'tanNo',
          label: 'Tan No',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[A-Z]{4}[0-9]{5}[A-Z]{1}$/)],
          placeholder: 'e.g. ABCD12345E',
        },
        {
          name: 'email',
          label: 'Email',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
          ],
          placeholder: 'e.g. example@email.com',
        },
        {
          name: 'employeeCount',
          label: 'Employee Count',
          type: 'number',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^\d+$/)],
          placeholder: 'e.g. 4'
        },
        {
          name: 'address1',
          label: 'Address',
          type: 'text',
          colClass: 'w-full md:w-1 px-2 mb-4',
          validators: [Validators.pattern(/^[a-zA-Z0-9\s,'’\-./#()&]+$/)],
          placeholder: "e.g. 123 Main St, Apt 4B"
        },
        {
          name: 'address2',
          label: 'Address 2',
          type: 'text',
          colClass: 'w-full md:w-1 px-2 mb-4',
          validators: [Validators.pattern(/^[a-zA-Z0-9\s,'’\-./#()&]+$/)],
          placeholder: 'e.g. 12 Main St, Apt 4C'
        },
        // {
        //   name: 'logo',
        //   label: 'Logo',
        //   type: 'file',
        //   colClass: 'w-full md:w-1/2 px-2 mb-4',
        //   validators: [this.imageFileValidator],
        //   placeholder: 'Upload Logo'
        // },
        {
          name: 'cityId',
          label: 'City Name',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          placeholder: 'Select a city',
          options: cities,
          optionLabel: 'name',
          optionValue: 'id'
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
          placeholder: 'e.g. 9876543210',
        },
        {
          name: 'email',
          label: 'Email',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)],
          placeholder: 'e.g. user@example.com',
        },
        {
          name: 'userId',
          label: 'User Id',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern('^[a-zA-Z0-9 ]*$')],
          placeholder: 'e.g. user123',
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
          name: 'department',
          label: 'Department',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'Department'
        },
        {
          name: 'dob',
          label: 'DOB',
          type: 'date',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          placeholder: 'DOB',
          validators: []
        },
        {
          name: 'city',
          label: 'City',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'City'
        },
        {
          name: 'state',
          label: 'State',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[^0-9]*$/)],
          placeholder: 'State'
        },
        {
          name: 'postalCode',
          label: 'Postal Code',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^\d{6}$/)],
          placeholder: 'Postal Code'
        },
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
          name: 'legalName',
          label: 'Display Name',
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
          placeholder: 'e.g. 9876543210',
        },
        {
          name: 'address1',
          label: 'Address',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[a-zA-Z0-9\s,.'#\-\/]{5,100}$/)],
          placeholder: 'e.g. 123 Main St, Apt 4B',
        },
        {
          name: 'email',
          label: 'Email',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)],
          placeholder: 'e.g. user@example.com',
        },
        {
          name: 'pan',
          label: 'Pan No',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[A-Z]{5}[0-9]{4}[A-Z]$/)],
          placeholder: 'e.g. ABCDE1234F',
        },
        {
          name: 'gst',
          label: 'Gst No',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/)],
          placeholder: 'e.g. 22AAAAA0000A1Z5',
        },
        {
          name: 'tan',
          label: 'Tan No',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[A-Z]{4}[0-9]{5}[A-Z]{1}$/)],
          placeholder: 'e.g. ABCD12345E',
        },
        {
          name: 'CIN',
          label: 'CIN',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/)],
          placeholder: 'e.g. L12345MH2020PLC123456'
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
          placeholder: 'e.g. HINDI',
        }, {
          name: 'code',
          label: 'Code',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z]+$/)],
          placeholder: 'e.g. HN',
        },
        {
          name: 'nativeName',
          label: 'Native Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'e.g. हिन्दी',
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
          placeholder: 'Parameter Name'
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
    if (master === 'article') {
      return [
        {
          name: 'articleCategory',
          label: 'Article Category',
          type: 'select',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, ],
          placeholder: 'e.g. APPL',
  options: quick.articleCategory,
          optionLabel:'codeValue',
          optionValue:'codeValue',
        },
        {
          name: 'articleName',
          label: 'Article Name',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'e.g. Microwave Oven'
        },
        {
          name: 'articleDescription',
          label: 'Article Description',
          type: 'textarea',
          colClass: 'w-full px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'e.g. 800W digital microwave'
        },
       {
  name: 'articleLocation',
  label: 'Article Location',
  type: 'select',
  colClass: 'w-full md:w-1/2 px-2 mb-4',
  validators: [Validators.required],
  placeholder: 'Select location',
  options: quick.articleLocation,
  optionLabel: 'codeValue',
  optionValue: 'codeValue'
},
        {
          name: 'weightKg',
          label: 'Weight (kg)',
          type: 'number',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.min(0)],
          placeholder: 'e.g. 12'
        },
        {
          name: 'pieces',
          label: 'Pieces',
          type: 'number',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.min(1)],
          placeholder: 'e.g. 1'
        },
        {
          name: 'dimensionLength',
          label: 'Length (cm)',
          type: 'number',
          colClass: 'w-full md:w-1/3 px-2 mb-4',
          validators: [Validators.required, Validators.min(0)],
          placeholder: 'e.g. 60'
        },
        {
          name: 'dimensionWidth',
          label: 'Width (cm)',
          type: 'number',
          colClass: 'w-full md:w-1/3 px-2 mb-4',
          validators: [Validators.required, Validators.min(0)],
          placeholder: 'e.g. 40'
        },
        {
          name: 'dimensionHeight',
          label: 'Height (cm)',
          type: 'number',
          colClass: 'w-full md:w-1/3 px-2 mb-4',
          validators: [Validators.required, Validators.min(0)],
          placeholder: 'e.g. 35'
        },
         { name: 'volumeCalculated',
           type: 'number',
           label: 'volume Calculated',
            defaultValue: 0,
             disabled: true },

        {
          name: 'dimensionUom',
          label: 'Dimension Unit',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Z]+$/)],
          placeholder: 'e.g. CM'
        },
        {
          name: 'volumeUom',
          label: 'Volume Unit',
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          placeholder: 'e.g. Cubic Meter'
        },
        {
          name: 'volumeWithoutPacking',
          label: 'Volume Without Packing',
          type: 'number',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.min(0)],
          placeholder: 'e.g. 0.08'
        },
        {
          name: 'volumeWithPacking',
          label: 'Volume With Packing',
          type: 'number',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.min(0)],
          placeholder: 'e.g. 0.1'
        },
        {
          name: 'skillsRequired',
          label: 'Skills Required',
          type: 'text',
          colClass: 'w-full px-2 mb-4',
          validators: [],
          placeholder: 'e.g. Electrical'
        },
        {
          name: 'deinstallationEffortHrs',
          label: 'Deinstallation Effort (hrs)',
          type: 'number',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0)],
          placeholder: 'e.g. 0'
        },
        {
          name: 'deinstallationCost',
          label: 'Deinstallation Cost',
          type: 'number',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0)],
          placeholder: 'e.g. 0',
          showWhen: { field: 'deinstallationRequired', value: true }
        },
        {
          name: 'installationEffortHrs',
          label: 'Installation Effort (hrs)',
          type: 'number',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0)],
          placeholder: 'e.g. 0',
          showWhen: { field: 'installationRequired', value: true }
        },
        {
          name: 'installationCostPerUnit',
          label: 'Installation Cost Per Unit',
          type: 'number',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0)],
          placeholder: 'e.g. 0',
          showWhen: { field: 'installationRequired', value: true }
        },

        {
          name: 'remarks',
          label: 'Remarks',
          type: 'textarea',
          colClass: 'w-full px-2 mb-4',
          validators: [],
          placeholder: 'Any additional notes'
        },
        {
          name: 'isActive',
          label: 'Is Active',
          type: 'checkbox',
          colClass: 'w-full md:w-1/5 px-2 flex items-center mb-0'
        },
        {
          name: 'deinstallationRequired',
          label: 'Deinstallation Required',
          type: 'checkbox',
          colClass: 'w-full md:w-1/5 px-2 flex items-center mb-0'
        },
        {
          name: 'installationRequired',
          label: 'Installation Required',
          type: 'checkbox',
          colClass: 'w-full md:w-1/5 px-2 flex items-center mb-0'
        },
        {
          name: 'fragile',
          label: 'Fragile',
          type: 'checkbox',
          colClass: 'w-full md:w-1/5 px-2 flex items-center mb-0'
        },
        {
          name: 'cratingRequired',
          label: 'Crating Required',
          type: 'checkbox',
          colClass: 'w-full md:w-1/5 px-2 flex items-center mb-0'
        }
      ]
    }
    if (master === 'item') {
      return [
        {
          name: 'itemId',
          label: 'Item ID',
          type: 'text',
          placeholder: 'e.g., ITEM1',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Z0-9]{5,}$/)]
        },
        {
          name: 'itemCode',
          label: 'Item Code',
          type: 'text',
          placeholder: 'e.g., ABCD123',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Z0-9]+$/)]
        },
        {
          name: 'itemName',
          label: 'Item Name',
          type: 'text',
          placeholder: 'e.g., Fridge - Double Door',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z0-9\s\-()]+$/)]
        },
        {
          name: 'goodsService',
          label: 'Goods/Service',
          type: 'select',
          options: this.goodsServiceOptions,
          placeholder: 'e.g., Goods',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'itemType',
          label: 'Item Type',
          type: 'text',
          placeholder: 'e.g., Consumable',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)]
        },
        {
          name: 'purpose',
          label: 'Purpose',
          type: 'text',
          placeholder: 'e.g., Manufacturing',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[A-Za-z\s]+$/)]
        },
        {
          name: 'partModel',
          label: 'Part/Model',
          type: 'text',
          placeholder: 'e.g., PMX-220',
          colClass: 'w-full md:w-1/2 px-2 mb-4'
        },
        {
          name: 'oemid',
          label: 'OEM ID',
          type: 'select',
          options: oem,
          placeholder: 'Select an OEM',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          optionLabel: 'name',
          optionValue: 'id'
        },
        {
          name: 'ghu',
          label: 'GHU',
          type: 'checkbox',
          colClass: 'w-full md:w-1/2 px-2 mb-4'
        },
        {
          name: 'workGroup',
          label: 'Work Group',
          type: 'text',
          placeholder: 'e.g., Electrical',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[A-Za-z\s]+$/)]
        },
        {
          name: 'workSubGroup',
          label: 'Work Sub Group',
          type: 'text',
          placeholder: 'e.g., Panel',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[A-Za-z\s]+$/)]
        },
        {
          name: 'usedInItemCode',
          label: 'Used In Item Code',
          type: 'text',
          placeholder: 'e.g., ABC123',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[A-Z0-9]+$/)]
        },
        {
          name: 'afterUse',
          label: 'After Use',
          type: 'text',
          placeholder: 'e.g., Scrap',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[A-Za-z\s]+$/)]
        },
        {
          name: 'itemGroup',
          label: 'Item Group',
          type: 'text',
          placeholder: 'e.g., Spare',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[A-Za-z\s]+$/)]
        },
        {
          name: 'hsnOrSacCode',
          label: 'HSN/SAC Code',
          type: 'text',
          placeholder: 'e.g., 12345678',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^\d{8}$/)]
        },
        {
          name: 'invTrackingMethod',
          label: 'Inventory Tracking',
          type: 'select',
          options: this.invTrackingOptions,
          placeholder: 'e.g., Serial',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'minStockLevel',
          label: 'Min Stock Level',
          type: 'number',
          placeholder: 'e.g., 10',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0), Validators.pattern(/^\d+$/)]
        },
        {
          name: 'maxStockLevel',
          label: 'Max Stock Level',
          type: 'number',
          placeholder: 'e.g., 100',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0), Validators.pattern(/^\d+$/)]
        },
        {
          name: 'reorderLevel',
          label: 'Reorder Level',
          type: 'number',
          placeholder: 'e.g., 20',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0), Validators.pattern(/^\d+$/)]
        },
        {
          name: 'reorderQty',
          label: 'Reorder Quantity',
          type: 'number',
          placeholder: 'e.g., 50',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0), Validators.pattern(/^\d+$/)]
        },
        {
          name: 'leadTime',
          label: 'Lead Time (days)',
          type: 'number',
          placeholder: 'e.g., 7',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0), Validators.pattern(/^\d+$/)]
        },
        {
          name: 'defaultLocation',
          label: 'Default Location',
          type: 'text',
          placeholder: 'e.g., WH-A01',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[A-Z0-9\-]+$/)]
        },
        {
          name: 'safetyStock',
          label: 'Safety Stock',
          type: 'number',
          placeholder: 'e.g., 5',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0), Validators.pattern(/^\d+$/)]
        },
        {
          name: 'purchasePrice',
          label: 'Purchase Price',
          type: 'number',
          placeholder: 'e.g., 1999.99',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0), Validators.pattern(/^\d+(\.\d{1,2})?$/)]
        },
        {
          name: 'vendorId',
          label: 'Vendor ID',
          type: 'text',
          placeholder: 'e.g., VND123',
          colClass: 'w-full md:w-1/2 px-2 mb-4'
        },
        {
          name: 'vendorLeadTime',
          label: 'Vendor Lead Time',
          type: 'number',
          placeholder: 'e.g., 14',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^\d+$/)]
        },
        {
          name: 'moq',
          label: 'Minimum Order Quantity (MOQ)',
          type: 'number',
          placeholder: 'e.g., 25',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0), Validators.pattern(/^\d+$/)]
        },
        {
          name: 'warrantyPeriod',
          label: 'Warranty Period (months)',
          type: 'number',
          placeholder: 'e.g., 12',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0), Validators.pattern(/^\d+$/)]
        },
        {
          name: 'assetType',
          label: 'Asset Type',
          type: 'text',
          placeholder: 'e.g., Capital Asset',
          colClass: 'w-full md:w-1/2 px-2 mb-4'
        },
        {
          name: 'assetId',
          label: 'Asset ID',
          type: 'text',
          placeholder: 'e.g., AST-1001',
          colClass: 'w-full md:w-1/2 px-2 mb-4'
        },
        {
          name: 'serialNumber',
          label: 'Serial Number',
          type: 'text',
          placeholder: 'e.g., SN-1234/AB',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[a-zA-Z0-9\-\/]+$/)]
        },
        {
          name: 'depreciationMethod',
          label: 'Depreciation Method',
          type: 'text',
          placeholder: 'e.g., Straight Line',
          colClass: 'w-full md:w-1/2 px-2 mb-4'
        },
        {
          name: 'expectedLife',
          label: 'Expected Life (months)',
          type: 'number',
          placeholder: 'e.g., 60',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.min(0), Validators.pattern(/^\d+$/)]
        },
        {
          name: 'fsnCategory',
          label: 'FSN Category',
          type: 'select',
          options: this.fsnCategoryOptions,
          placeholder: 'e.g., Fast Moving',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        }
      ]
    }
    if (master === 'ghu') {
      return [
        {
          name: 'code',
          label: 'Code',
          type: 'text',
          placeholder: 'e.g., ABC123',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Z]{3}[0-9]{3}$/)]
        },
        {
          name: 'description',
          label: 'Description',
          type: 'text',
          placeholder: "e.g., Plastic Container - Large",
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[a-zA-Z0-9 ,.'-/]{3,100}$/)]
        },
        {
          name: 'status',
          label: 'Status',
          type: 'text',
          placeholder: 'e.g., Active',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'reusable',
          label: 'Reusable',
          type: 'checkbox',
          colClass: 'w-full md:w-1/2 px-2 mb-4'
        },
        {
          name: 'size',
          label: 'Size',
          type: 'select',
          options: [
            { label: 'Small', value: 'Small' },
            { label: 'Medium', value: 'Medium' },
            { label: 'Large', value: 'Large' }
          ],
          placeholder: 'Select Size',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'tareWeight',
          label: 'Tare Weight',
          type: 'number',
          placeholder: 'e.g., 5.5',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[0-9]+(\.[0-9]+)?$/)]
        },
        {
          name: 'capacity',
          label: 'Capacity',
          type: 'number',
          placeholder: 'e.g., 50.0',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[0-9]+(\.[0-9]+)?$/)]
        },
        {
          name: 'uom',
          label: 'Unit of Measure',
          type: 'select',
          options: [
            { label: 'Cubic Meter', value: 'CubicMeter' },
            { label: 'Cubic Feet', value: 'CubicFeet' },
            { label: 'Kilogram', value: 'Kilogram' }
          ],
          placeholder: 'Select UOM',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'internalLength',
          label: 'Internal Length',
          type: 'number',
          placeholder: 'e.g., 100.5',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[0-9]+(\.[0-9]+)?$/)]
        },
        {
          name: 'internalWidth',
          label: 'Internal Width',
          type: 'number',
          placeholder: 'e.g., 80.0',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[0-9]+(\.[0-9]+)?$/)]
        },
        {
          name: 'internalHeight',
          label: 'Internal Height',
          type: 'number',
          placeholder: 'e.g., 60.0',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[0-9]+(\.[0-9]+)?$/)]
        },
        {
          name: 'internalUom',
          label: 'Internal UOM',
          type: 'select',
          options: [
            { label: 'Cubic Meter', value: 'CubicMeter' },
            { label: 'Cubic Feet', value: 'CubicFeet' },
            { label: 'Kilogram', value: 'Kilogram' }
          ],
          placeholder: 'Select Internal UOM',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'externalLength',
          label: 'External Length',
          type: 'number',
          placeholder: 'e.g., 110.5',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[0-9]+(\.[0-9]+)?$/)]
        },
        {
          name: 'externalWidth',
          label: 'External Width',
          type: 'number',
          placeholder: 'e.g., 85.0',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[0-9]+(\.[0-9]+)?$/)]
        },
        {
          name: 'externalHeight',
          label: 'External Height',
          type: 'number',
          placeholder: 'e.g., 65.0',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[0-9]+(\.[0-9]+)?$/)]
        },
        {
          name: 'externalUom',
          label: 'External UOM',
          type: 'select',
          options: [
            { label: 'Cubic Meter', value: 'CubicMeter' },
            { label: 'Cubic Feet', value: 'CubicFeet' },
            { label: 'Kilogram', value: 'Kilogram' }
          ],
          placeholder: 'Select External UOM',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'material',
          label: 'Material',
          type: 'text',
          placeholder: 'e.g., Plastic / Steel',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[a-zA-Z0-9 /-]{3,50}$/)]
        },
        {
          name: 'checkWeightConstraints',
          label: 'Check Weight Constraints',
          type: 'checkbox',
          colClass: 'w-full md:w-1/2 px-2 mb-4'
          // To enforce mandatory selection use Validators.requiredTrue
        },
        {
          name: 'checkVolumeConstraints',
          label: 'Check Volume Constraints',
          type: 'checkbox',
          colClass: 'w-full md:w-1/2 px-2 mb-4'
        }
      ]

    }
    if (master === 'cusGhuMap') {
      return [
        {
          name: 'customerGHUCode',
          label: 'Customer GHU Code',
          type: 'text',
          placeholder: 'e.g., GHU123',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Z0-9]+$/)]
        },
        {
          name: 'customerGHUDescription',
          label: 'Customer GHU Description',
          type: 'text',
          placeholder: 'e.g., Warehouse Entry Zone A',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z0-9\s.,\-]+$/)]
        },
        {
          name: 'status',
          label: 'Status',
          type: 'text',
          placeholder: 'e.g., Active',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'GHUCode',
          label: 'GHU Code',
          type: 'text',
          placeholder: 'e.g., GHU001',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'customerName',
          label: 'Customer Name',
          type: 'text',
          placeholder: 'e.g., ABC Industries',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'customerCode',
          label: 'Customer Code',
          type: 'text',
          placeholder: 'e.g., CUST123',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'remark',
          label: 'Remark',
          type: 'textarea',
          placeholder: 'Remarks',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.pattern(/^[A-Za-z0-9\s.,\-]*$/)]
        }
      ]
    }
    if (master === 'oem') {
      return [
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          placeholder: 'e.g., Honda Motors',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)]
        },
        {
          name: 'code',
          label: 'OEM Code',
          type: 'text',
          placeholder: 'e.g., OEM123',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^OEM\d{3}$/)]
        },
        {
          name: 'product',
          label: 'Product',
          type: 'text',
          placeholder: 'e.g., Engine Assembly',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        }
      ]
    }
    if (master === 'packingMaterial') {
      return [
        {
          name: 'articleMasterId',
          label: 'Article Master ID',
          type: 'select',
          options: articles,
          placeholder: 'e.g., Select an article',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          optionLabel: 'articleName',
          optionValue: 'id'
        },
        {
          name: 'itemName',
          label: 'Item Name',
          type: 'select',
          options: items,
          placeholder: 'Select an item',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          optionLabel: 'itemName',
          optionValue: 'itemName'
        },
        {
          name: 'itemCode',
          label: 'Item Code',
          type: 'select',
          placeholder: 'Select an item code',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required],
          options: items,
          optionLabel: 'itemCode',
          optionValue: 'itemCode'
        },
        {
          name: 'requiredUom',
          label: 'Required UOM',
          type: 'text',
          placeholder: 'e.g., Kilogram',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'requiredQty',
          label: 'Required Quantity',
          type: 'number',
          placeholder: 'e.g., 10.5',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^\d+(\.\d+)?$/)]
        },
        {
          name: 'stockedUom',
          label: 'Stocked UOM',
          type: 'text',
          placeholder: 'e.g., Gram',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required]
        },
        {
          name: 'stockedQty',
          label: 'Stocked Quantity',
          type: 'number',
          placeholder: 'e.g., 10500',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^\d+(\.\d+)?$/)]
        },
        {
          name: 'stockedToRequiredRatio',
          label: 'Stocked to Required Ratio',
          type: 'number',
          placeholder: 'e.g., 1000',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^\d+(\.\d+)?$/)]
        },
        {
          name: 'remarks',
          label: 'Remarks',
          type: 'textarea',
          placeholder: 'e.g., Used in packing',
          colClass: 'w-full md:w-full px-2 mb-4',
          validators: [Validators.required]
        }
      ]
    }
    // Add more master configs as needed
    return [];
  }

  goodsServiceOptions = [
    { label: 'GOODS', value: 'GOODS' },
    { label: 'SERVICES', value: 'SERVICES' }
  ];

  invTrackingOptions = [
    { label: 'SERIAL', value: 'SERIAL' },
    { label: 'BATCH', value: 'BATCH' },
    { label: 'NONE', value: 'NONE' }
  ];

  fsnCategoryOptions = [
    { label: 'FAST', value: 'FAST' },
    { label: 'SLOW', value: 'SLOW' },
    { label: 'NO_MOVING', value: 'NO_MOVING' }
  ];

  // imageFileValidator(control: AbstractControl): ValidationErrors | null {
  //   const file = control.value;
  //   if (!file) return null;

  //   const isImage = file.type?.startsWith('image/');
  //   const isValidSize = file.size <= 3 * 1024 * 1024;

  //   if (!isImage) {
  //     return { invalidType: true };
  //   }

  //   if (!isValidSize) {
  //     return { maxSizeExceeded: true };
  //   }

  //   return null;
  // }

} 