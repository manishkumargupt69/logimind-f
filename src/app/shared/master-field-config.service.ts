import { Injectable } from '@angular/core';
import { Validators } from '@angular/forms';

@Injectable({ providedIn: 'root' })
export class MasterFieldConfigService {
  getFields(master: string, regions: any[] = [], countries: any[] = [], states: any[] = [], districts: any[] = [], cities: any[] = [], zones: any[] = [], subzones: any[] = [], suburbs: any[] = []) {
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
          validators: [Validators.required, Validators.pattern(/^[A-Za-z\s]{2,50}$/)],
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
    // Add more master configs as needed
    return [];
  }
} 