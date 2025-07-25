import { Injectable } from '@angular/core';
import { AbstractControl, ValidationErrors, Validators } from '@angular/forms';

@Injectable({ providedIn: 'root' })
export class MasterFieldConfigService {
  getFields(master: string, regions: any[] = [], countries: any[] = [], states: any[] = [], districts: any[] = [], cities: any[] = [], zones: any[] = [], subzones: any[] = [], suburbs: any[] = [], roles: any[] = [], components: any[] = [], users: any[] = [], postalCodes: any[] = [], quick: any[]=[]) {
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
          type: 'text',
          colClass: 'w-full md:w-1/2 px-2 mb-4',
          validators: [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)],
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
    type: 'text',
    colClass: 'w-full md:w-1/2 px-2 mb-4',
    validators: [Validators.required, Validators.pattern(/^[A-Z]+$/)],
    placeholder: 'e.g. APPL'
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
    type: 'text',
    colClass: 'w-full md:w-1/2 px-2 mb-4',
    validators: [Validators.required],
    placeholder: 'e.g. KITCHEN'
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
  {
    name: 'dimensionUom',
    label: 'Dimension Unit',
    type: 'text',
    colClass: 'w-full md:w-1/2 px-2 mb-4',
    validators: [Validators.required, Validators.pattern(/^[A-Z]+$/)],
    placeholder: 'e.g. CM'
  },
  {
    name: 'volumeCalculated',
    label: 'Volume (calculated)',
    type: 'number',
    colClass: 'w-full md:w-1/2 px-2 mb-4',
    validators: [Validators.required, Validators.min(0)],
    placeholder: 'e.g. 0.084'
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
    showWhen:{field: 'deinstallationRequired', value: true}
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
    // Add more master configs as needed
    return [];
  }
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