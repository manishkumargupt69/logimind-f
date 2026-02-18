import { Injectable } from '@angular/core';
import { environment } from '../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class MasterFieldConfigService {
  getFields(master: string) {
    if (master === 'country') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'code',
              label: 'Code',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Z]{2}$'
                },
                errorMessages: {
                  required: 'Country code is required',
                  pattern: 'Country code must be exactly 2 uppercase letters'
                }
              },
              transformType: 'uppercase',
              placeholder: 'Code'
            },
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]{2,50}$'
                },
                errorMessages: {
                  required: 'Country name is required',
                  pattern: 'Country name must be 2-50 letters and spaces only'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            }
          ]
        },
        {
          group: 'Additional Information',
          fields: [
            {
              name: 'currency',
              label: 'Currency',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Z]{3}$'
                },
                errorMessages: {
                  pattern: 'Currency must be exactly 3 uppercase letters'
                }
              },
              transformType: 'uppercase',
              placeholder: 'e.g. USD'
            },
            {
              name: 'callingCode',
              label: 'Calling Code',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^\\+\\d{1,3}$'
                },
                errorMessages: {
                  pattern: 'Calling code must start with + followed by 1-3 digits'
                }
              },
              placeholder: 'e.g. +91',
              specialCase: '+'
            },
            {
              name: 'continent',
              label: 'Continent',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  pattern: 'Continent must contain only letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Continent',
              specialCase: '/'
            },
            {
              name: 'timezone',
              label: 'Time Zone',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[-+:/A-Za-z0-9 ]+$'
                },
                errorMessages: {
                  pattern: 'Timezone can only contain letters and forward slashes'
                }
              },
              placeholder: 'e.g. Asia/Kolkata',
              specialCase: '/-.:()+_'
            }
          ]
        }
      ];
    }
    if (master === 'state') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'code',
              label: 'Code',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Z]{2}$'
                },
                errorMessages: {
                  required: 'State code is required',
                  pattern: 'State code must be exactly 2 uppercase letters (e.g., DL)'
                }
              },
              transformType: 'uppercase',
              placeholder: 'e.g., DL for Delhi'
            },
            {
              name: 'stateCode',
              label: 'State Code',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[0-9]{2}$'
                },
                errorMessages: {
                  required: 'State code is required',
                  pattern: 'State code must be exactly 2 digits (e.g., 07)'
                }
              },
              transformType: 'numbers-only',
              placeholder: 'e.g., 07 for Delhi'
            },
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'State name is required',
                  pattern: 'State name cannot contain numbers or special characters'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter State Name'
            },
            {
              name: 'countryId',
              label: 'Country Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a country'
                }
              },
              placeholder: 'Select a Country',
              options: {
                type: 'dynamic',
                endpoint: 'country/search-country',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            }
          ]
        }
      ];
    }
    if (master === 'activityMaster') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Name is required',
                  pattern: 'Name cannot contain numbers or special characters'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Name'
            },
            {
              name: 'sequence',
              label: 'Sequence',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  pattern: '^[0-9]+$',
                  min: 0,
                  max: 10000
                },
                errorMessages: {
                  pattern: 'Secquence must be a positive number',
                  min: 'Sequence must be at least 0',
                  max: 'Sequence cannot exceed 10,000'
                }
              },
              placeholder: 'e.g. 4'
            },
            {
              name: 'mandatory',
              label: 'Mandatory',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false
              }
            },
            {
              name: 'repeat',
              label: 'Repeat',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false
              }
            },
            {
              name: 'multiUser',
              label: 'Multi User',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false
              }
            },
            {
              name: 'taskActions',
              label: 'Actions',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one action detail is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'actionType',
                      label: 'Action Type',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        }
                      },
                      placeholder: 'Select action type',
                      options: {
                        type: 'static',
                        data: [{ label: 'PRE', value: 'PRE' },
                        { label: 'DURING', value: 'DURING' },
                        { label: 'POST', value: 'POST' }],
                        optionLabel: 'label',
                        optionValue: 'value'
                      }
                    },
                    {
                      name: 'actionText',
                      label: 'Action Text',
                      colClass: 'col-span-3',
                      unique: false,
                      type: 'text',
                      validations: { required: true, pattern: '^[A-Za-z\\s]+$' },
                      errorMessages: { required: 'Action text is required', pattern: 'Action text can only contain letters and spaces' },
                      placeholder: 'Enter action text',
                    },
                    {
                      name: 'mandatory',
                      label: 'Mandatory',
                      colClass: 'col-span-1',
                      type: 'checkbox',
                      config: {
                        type: 'checkbox',
                        editable: true,
                        defaultValue: false
                      }
                    },

                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },
            {
              name: 'taskInstructions',
              label: 'Instructions',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one Instructions detail is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'instructionId',
                      label: 'Instruction',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        }
                      },
                      placeholder: 'Select instruction',
                      options: {
                        type: 'dynamic',
                        endpoint: 'instruction/search-instruction',
                        optionLabel: 'nameCode',
                        payload: {
                          sortBy: 'nameCode',
                          sortOrder: 'asc',
                          filters: { InstructionType: { codeValue: 'Delivery' } },
                          select: { id: true, nameCode: true, description: true, name: true }
                        },
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'remarks',
                      label: 'Remarks',
                      colClass: 'col-span-3',
                      unique: false,
                      type: 'text',
                      validations: { required: true },
                      errorMessages: { required: 'Remarks are required' },
                      placeholder: 'Enter remarks',
                    }
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },
          ]
        }
      ]
    }
    if (master === 'city') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'countryId',
              label: 'Country Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a country'
                }
              },
              placeholder: 'Select a Country',
              options: {
                type: 'dynamic',
                endpoint: 'country/search-country',
                optionLabel: 'nameCode',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionValue: 'id'
              }
            },
            {
              name: 'stateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a state'
                }
              },
              placeholder: 'Select a state',
              options: {
                type: 'dependent',
                endpoint: 'state/search-state',
                params: {},
                optionLabel: 'nameCode',
                optionValue: 'id',
                parentField: 'countryId',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'City name is required',
                  pattern: 'City name cannot contain numbers'
                }
              },
              placeholder: 'Name',
              transformType: 'capitalize'
            },
            {
              name: 'salesOfficeId',
              label: 'Sales Office',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Sales Office is required'
                }
              },
              placeholder: 'Select Sales Office',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'serviceOfficeId',
              label: 'Service Office',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'Please select a service office'
                }
              },
              placeholder: 'Select a Service Office',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'pickupBranchId',
              label: 'Pickup Branch',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Please select a branch code',
                },
              },
              placeholder: 'Select a branch code',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
            },
            {
              name: 'deliveryBranchId',
              label: 'Delivery Branch',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Please select a branch code',
                },
              },
              placeholder: 'Select a branch code',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
            },
            {
              name: 'hubId',
              label: 'HUB',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Please select a HUB',
                },
              },
              placeholder: 'Select a HUB',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc',
                  filters: { branchType: { codeValue: 'Hub' } },

                }
              },
            },
          ]
        }
      ]
    }
    if (master === 'postalCode') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'countryId',
              label: 'Country Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a country'
                }
              },
              placeholder: 'Select a Country',
              options: {
                type: 'dynamic',
                endpoint: 'country/search-country',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'stateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a state'
                }
              },
              placeholder: 'Select a state',
              options: {
                type: 'dependent',
                endpoint: 'state/search-state',
                params: {},
                optionLabel: 'nameCode',
                optionValue: 'id',
                parentField: 'countryId',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'cityId',
              label: 'City Name',
              colClass: 'col-span-3',
              linkKey: 'city',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a city'
                }
              },
              placeholder: 'Select a city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: 'stateId',
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'salesOfficeId',
              label: 'Sales Office',
              colClass: 'col-span-3',
              linkedField: 'salesOfficeId',
              linkedTo: 'city',
              hide: true,
              config: {
                type: 'text'
              }
            },
            {
              name: 'serviceOfficeId',
              label: 'Service Office',
              colClass: 'col-span-3',
              linkedTo: 'city',
              linkedField: 'serviceOfficeId',
              hide: true,
              config: {
                type: 'text'
              }
            },
            {
              name: 'area',
              label: 'Postal Code Area',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'At least one postal code details is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'code',
                      label: 'Code',
                      colClass: 'col-span-3',
                      unique: true,
                      type: 'text',
                      validations: { required: true, pattern: '^\\d{6}$' },
                      errorMessages: { required: 'Postal code is required', pattern: 'Postal code must be exactly 6 digits' },
                      placeholder: 'Enter postal code'
                    },
                    {
                      name: 'name',
                      label: 'City Area',
                      colClass: 'col-span-3',
                      unique: true,
                      type: 'text',
                      validations: { required: true, pattern: '^[A-Za-z\\s]+$' },
                      errorMessages: { required: 'City area is required', pattern: 'City area can only contain letters and spaces' },
                      placeholder: 'Enter city area',
                      transformType: 'uppercase',
                    }
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },
          ]
        }
      ]
    }
    if (master === 'suburb') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'countryId',
              label: 'Country Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a country'
                }
              },
              placeholder: 'Select a Country',
              options: {
                type: 'dynamic',
                endpoint: 'country/search-country',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'stateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a state'
                }
              },
              placeholder: 'Select a state',
              options: {
                type: 'dependent',
                endpoint: 'state/search-state',
                optionLabel: 'nameCode',
                optionValue: 'id',
                parentField: 'countryId',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'cityId',
              label: 'City Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a city'
                }
              },
              placeholder: 'Select a city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: 'stateId',
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'postalCode',
              label: 'Postal Code',
              colClass: 'col-span-3',
              config: {
                type: 'multi-select',
                mappingIdKey: 'postalCodeAreaId',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select postal code'
                }
              },
              placeholder: 'Select postal Code',
              options: {
                type: 'dependent',
                endpoint: 'postalCode/search-postalCode',
                parentField: 'cityId',
                payload: {
                  include: { area: { orderBy: { code: 'asc' } } }
                },
                optionLabel: 'code',
                optionValue: 'id',
                responseTransform: (response: any) => {
                  const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                  return areas.sort((a: { code: string }, b: { code: string }) =>
                    a.code.localeCompare(b.code)
                  );
                }
              }
            },
            {
              name: 'code',
              label: 'Code',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Z]{2}$'
                },
                errorMessages: {
                  required: 'Suburb code is required',
                  pattern: 'Suburb code must be exactly 2 uppercase letters (e.g., DL)'
                }
              },
              transformType: 'uppercase',
              placeholder: 'e.g., DL for Delhi'
            },
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Suburb name is required',
                  pattern: 'Suburb name cannot contain numbers'
                }
              },
              placeholder: 'Enter Suburb Name',
              transformType: 'capitalize'
            },
          ]
        }
      ]
    }
    if (master === 'region') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'code',
              label: 'Code',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Z]{2}$'
                },
                errorMessages: {
                  required: 'Region code is required',
                  pattern: 'Region code must be exactly 2 uppercase letters (e.g., DL)'
                }
              },
              transformType: 'uppercase',
              placeholder: 'e.g., DL for Delhi'
            },
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]{1,50}$'
                },
                errorMessages: {
                  required: 'Region name is required',
                  pattern: 'Region name cannot contain numbers'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'geoType',
              label: 'Geo Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a geo type'
                }
              },
              placeholder: 'Select a Geo Type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Geo' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'codeValue'
              },
            },
            {
              name: 'geo',
              label: 'From Geo Name',
              colClass: 'col-span-3',
              config: {
                editable: true,
                type: 'multi-select',
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'From geo name is required'
                },
              },
              syncKey: 'geo',
              placeholder: 'Enter from geo name',
              options: {
                type: 'dependent',
                parentField: 'geoType',
                // Dynamic endpoints based on geo type selection
                dynamicEndpoints: {
                  'State': {
                    endpoint: 'state/search-state',
                    optionLabel: 'nameCode',
                    optionValue: 'id',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    }
                  },
                  'City': {
                    endpoint: 'city/search-city',
                    optionLabel: 'name',
                    optionValue: 'id',
                    payload: {
                      sortBy: 'name',
                      sortOrder: 'asc'
                    },
                  },
                  'Country': {
                    endpoint: 'country/search-country',
                    optionLabel: 'nameCode',
                    optionValue: 'id',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'Suburb': {
                    endpoint: 'Suburb/search-Suburb',
                    optionLabel: 'nameCode',
                    optionValue: 'id',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'Postalcode': {
                    endpoint: 'postalCode/search-postalCode',
                    responseTransform: (response: any) => {
                      const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                      return areas.sort((a: { code: string }, b: { code: string }) =>
                        a.code.localeCompare(b.code)
                      );
                    },
                    optionLabel: 'code',
                    optionValue: 'id',
                    payload: {
                      include: { area: true }
                    },
                  }
                }
              },
            },
          ]
        }
      ]
    }
    if (master === 'zone') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'type',
              label: 'Zone Type',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]{1,50}$'
                },
                errorMessages: {
                  required: 'Zone name is required',
                  pattern: 'Zone name cannot contain numbers'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'code',
              label: 'Code',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Z]{2}$'
                },
                errorMessages: {
                  required: 'Zone code is required',
                  pattern: 'Zone code must be exactly 2 uppercase letters (e.g., DL)'
                }
              },
              transformType: 'uppercase',
              placeholder: 'e.g., DL for Delhi'
            },
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]{1,50}$'
                },
                errorMessages: {
                  required: 'Zone name is required',
                  pattern: 'Zone name cannot contain numbers'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'geoType',
              label: 'Geo Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a geo type'
                }
              },
              placeholder: 'Select a Geo Type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Geo' }, select: { codeValue: true }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'codeValue'
              },
            },
            {
              name: 'geo',
              label: 'From Geo Name',
              colClass: 'col-span-3',
              config: {
                editable: true,
                type: 'multi-select',
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'From geo name is required'
                },
              },
              syncKey: 'geo',
              placeholder: 'Enter from geo name',
              options: {
                type: 'dependent',
                parentField: 'geoType',
                // Dynamic endpoints based on geo type selection
                dynamicEndpoints: {
                  'State': {
                    endpoint: 'state/search-state',
                    optionLabel: 'nameCode',
                    optionValue: 'id',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'City': {
                    endpoint: 'city/search-city',
                    optionLabel: 'name',
                    optionValue: 'id',
                    payload: {
                      sortBy: 'name',
                      sortOrder: 'asc'
                    },
                  },
                  'Country': {
                    endpoint: 'country/search-country',
                    optionLabel: 'nameCode',
                    optionValue: 'id',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'Suburb': {
                    endpoint: 'Suburb/search-Suburb',
                    optionLabel: 'nameCode',
                    optionValue: 'id',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'Postalcode': {
                    endpoint: 'postalCode/search-postalCode',
                    responseTransform: (response: any) => {
                      const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                      return areas.sort((a: { code: string }, b: { code: string }) =>
                        a.code.localeCompare(b.code)
                      );
                    },
                    optionLabel: 'code',
                    optionValue: 'id',
                    payload: {
                      include: { area: true }
                    }
                  }
                }
              },
            },
          ]
        }
      ]
    }
    if (master === 'subzone') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'type',
              label: 'Type',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]{1,50}$'
                },
                errorMessages: {
                  required: 'Sub Zone name is required',
                  pattern: 'Sub Zone name cannot contain numbers'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'code',
              label: 'Code',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Z]{2}$'
                },
                errorMessages: {
                  required: 'Sub Zone code is required',
                  pattern: 'Sub Zone code must be exactly 2 uppercase letters (e.g., DL)'
                }
              },
              transformType: 'uppercase',
              placeholder: 'e.g., DL for Delhi'
            },
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]{1,50}$'
                },
                errorMessages: {
                  required: 'Sub Zone name is required',
                  pattern: 'Sub Zone name cannot contain numbers'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'geoType',
              label: 'Geo Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a geo type'
                }
              },
              placeholder: 'Select a Geo Type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Geo' }, select: { codeValue: true }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'codeValue'
              },
            },
            {
              name: 'geo',
              label: 'From Geo Name',
              colClass: 'col-span-3',
              config: {
                editable: true,
                type: 'multi-select',
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'From geo name is required'
                },
              },
              syncKey: 'geo',
              placeholder: 'Enter from geo name',
              options: {
                type: 'dependent',
                parentField: 'geoType',
                // Dynamic endpoints based on geo type selection
                dynamicEndpoints: {
                  'State': {
                    endpoint: 'state/search-state',
                    optionLabel: 'nameCode',
                    optionValue: 'id',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'City': {
                    endpoint: 'city/search-city',
                    optionLabel: 'name',
                    optionValue: 'id',
                    payload: {
                      sortBy: 'name',
                      sortOrder: 'asc'
                    },
                  },
                  'Country': {
                    endpoint: 'country/search-country',
                    optionLabel: 'nameCode',
                    optionValue: 'id',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'Suburb': {
                    endpoint: 'Suburb/search-Suburb',
                    optionLabel: 'nameCode',
                    optionValue: 'id',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'Postalcode': {
                    endpoint: 'postalCode/search-postalCode',
                    responseTransform: (response: any) => {
                      const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                      return areas.sort((a: { code: string }, b: { code: string }) =>
                        a.code.localeCompare(b.code)
                      );
                    },
                    optionLabel: 'code',
                    optionValue: 'id',
                    payload: {
                      include: { area: true }
                    },
                  }
                }
              },
            },
          ]
        }
      ]
    }
    if (master === 'client') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Client name is required',
                  pattern: 'Name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name',
            },
            {
              name: 'displayName',
              label: 'Display Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\.\\s]+$'
                },
                errorMessages: {
                  pattern: 'Display name can only contain letters, spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Display Name',
              specialCase: '.'
            },
            {
              name: 'mobile',
              label: 'Mobile',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[6-9]\\d{9}$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  required: 'Mobile number is required',
                  pattern: 'Mobile number must start with 6, 7, 8, or 9',
                  minlength: 'Mobile number must be exactly 10 digits',
                  maxlength: 'Mobile number must be exactly 10 digits'
                }
              },
              placeholder: 'e.g. 9876543210',
              transformType: 'numbers-only'
            },
            {
              name: 'email',
              label: 'Email',
              colClass: 'col-span-3',
              config: {
                type: 'email',
                editable: true,
                validations: {
                  required: true,
                  email: true,
                  pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'
                },
                errorMessages: {
                  required: 'Email address is required',
                  email: 'Please enter a valid email address',
                  pattern: 'Please enter a valid email address format'
                }
              },
              placeholder: 'e.g. example@email.com',
            },
            {
              name: 'employeeCount',
              label: 'Employee Count',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  pattern: '^[0-9]+$',
                  min: 0,
                  max: 10000
                },
                errorMessages: {
                  pattern: 'Employee count must be a positive number',
                  min: 'Employee count must be at least 0',
                  max: 'Employee count cannot exceed 10,000'
                }
              },
              placeholder: 'e.g. 4'
            }
          ]
        },
        {
          group: 'Address Information',
          fields: [
            {
              name: 'address1',
              label: 'Address 1',
              colClass: 'col-span-6',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: "e.g. 123 Main St, Apt 4B",
              specialCase: "-./#&, ()'"
            },
            {
              name: 'address2',
              label: 'Address 2',
              colClass: 'col-span-6',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: 'e.g. 12 Main St, Apt 4C',
              specialCase: "-./#&, ()'"
            },
            {
              name: 'stateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a state'
                }
              },
              placeholder: 'Select a State',
              options: {
                type: 'dynamic',
                endpoint: 'state/search-state',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'cityId',
              label: 'City Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a city'
                }
              },
              placeholder: 'Select a city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: 'stateId',
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            }
          ]
        },
        {
          group: 'Tax & Registration',
          fields: [
            {
              name: 'panNo',
              label: 'PAN No.',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  minlength: 10,
                  maxlength: 10,
                  pattern: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$',
                  required: true
                },
                errorMessages: {
                  pattern: 'PAN number must be in format: ABCDE1234F'
                }
              },
              transformType: 'uppercaseWithNumbers',
              placeholder: 'e.g. ABCDE1234F',
            },
            {
              name: 'gstNo',
              label: 'GST No.',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$',
                  required: true
                },
                errorMessages: {
                  pattern: 'GST must be in format: 22AAAAA0000A1Z5'
                }
              },
              placeholder: 'e.g. 22AAAAA0000A1Z5',
              transformType: 'uppercaseWithNumbers',
              syncConfig: {
                sourceFields: ['stateId', 'panNo'],
                prefixBuilder: 'gstPrefix'
              },
            },
            {
              name: 'tanNo',
              label: 'Tan No.',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Z]{4}[0-9]{5}[A-Z]{1}$'
                },
                errorMessages: {
                  pattern: 'TAN number must be in format: ABCD12345E'
                }
              },
              transformType: 'uppercaseWithNumbers',
              placeholder: 'e.g. ABCD12345E',
            }
          ]
        }
      ]
    }
    if (master === 'user') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'userType',
              label: 'User Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a user type'
                }
              },
              placeholder: 'Select a User Type',
              options: [
                { label: 'Vendor', value: 'VENDOR' },
                { label: 'Customer', value: 'CUSTOMER' },
                { label: 'Employee', value: 'EMPLOYEE' },
                { label: 'Driver', value: 'DRIVER' }
              ],
            },
            {
              name: 'employeeId',
              label: 'Employee',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                }
              },
              placeholder: 'Select Employee',
              showWhen: { field: 'userType', value: 'EMPLOYEE' },
              options: {
                type: 'dynamic',
                endpoint: 'employee/search-employee',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'vendorId',
              label: 'Vendor',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                }
              },
              placeholder: 'Select Vendor',
              showWhen: { field: 'userType', value: 'VENDOR' },
              options: {
                type: 'dynamic',
                endpoint: 'vendor/search-vendor',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'driverId',
              label: 'Driver',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                }
              },
              placeholder: 'Select Driver',
              showWhen: { field: 'userType', value: 'DRIVER' },
              options: {
                type: 'dynamic',
                endpoint: 'driverMaster/search-driverMaster',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'customerId',
              label: 'Customer',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                }
              },
              placeholder: 'Select Customer',
              showWhen: { field: 'userType', value: 'CUSTOMER' },
              options: {
                type: 'dynamic',
                endpoint: 'customer/search-customer',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'User name is required',
                  pattern: 'Name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'mobile',
              label: 'Mobile',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[6-9]\\d{9}$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  required: 'Mobile number is required',
                  pattern: 'Mobile number must start with 6, 7, 8, or 9',
                  minlength: 'Mobile number must be exactly 10 digits',
                  maxlength: 'Mobile number must be exactly 10 digits'
                }
              },
              placeholder: 'e.g. 9876543210',
              transformType: 'numbers-only'
            },
            {
              name: 'email',
              label: 'Email',
              colClass: 'col-span-3',
              config: {
                type: 'email',
                editable: true,
                validations: {
                  required: true,
                  email: true,
                  pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'

                },
                errorMessages: {
                  required: 'Email address is required',
                  email: 'Please enter a valid email address',
                  pattern: 'Please enter a valid email address format'
                }
              },
              placeholder: 'e.g. user@example.com',
            },
            {
              name: 'userId',
              label: 'User',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                hideInAddMode: true,
                editable: false,
                validations: {
                  required: false,
                }
              },
              transformType: 'alphanumeric',
              specialCase: '- ',
              placeholder: 'e.g. user123',
            },
            {
              name: 'dob',
              label: 'DOB',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                minDate: new Date('1900-01-01'),
                maxDate: new Date(new Date().setFullYear(new Date().getFullYear() - 18)),
                validations: {
                  maxDate: new Date(new Date().setFullYear(new Date().getFullYear() - 18))
                },
                errorMessages: {
                  maxDate: 'You must be at least 18 years old'
                }
              },
              placeholder: 'Age must be at least 18 years',
            },
            {
              name: 'pwdHash',
              label: 'Password',
              colClass: 'col-span-3',
              config: {
                type: 'password',
                editable: true,
                hideInEditMode: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Password is required'
                }
              },
              placeholder: 'Password',
            },
            {
              name: 'departmentId',
              label: 'Department',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Please select a department' }
              },
              options: {
                type: 'dynamic',
                endpoint: 'department/search-department',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' }
              },
              placeholder: 'Select Department'
            },
            {
              name: 'stateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a state'
                }
              },
              placeholder: 'Select a State',
              options: {
                type: 'dynamic',
                endpoint: 'state/search-state',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'cityId',
              label: 'City Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a city'
                }
              },
              placeholder: 'Select a city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: 'stateId',
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'postalCodeId',
              label: 'Postal Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select postal code'
                }
              },
              placeholder: 'Select postal Code',
              options: {
                type: 'dependent',
                endpoint: 'postalCode/search-postalCode',
                parentField: 'cityId',
                payload: {
                  include: { area: { orderBy: { code: 'asc' } } }
                },
                optionLabel: 'code',
                optionValue: 'id',
                responseTransform: (response: any) => {
                  const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                  return areas
                }
              }
            },


            {
              name: 'userVendor',
              label: 'Vendor',
              colClass: 'col-span-3',
              config: {
                type: 'multi-select',
                mappingIdKey: 'vendorId',
                editable: true,
              },
              options: {
                type: 'dynamic',
                endpoint: 'vendor/search-vendor',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
              placeholder: 'Select Vendor'
            },

            {
              name: 'userCustomer',
              label: 'Customer',
              colClass: 'col-span-3',
              config: {
                type: 'multi-select',
                mappingIdKey: 'customerId',
                editable: true,
              },
              options: {
                type: 'dynamic',
                endpoint: 'customer/search-customer',
                payload: { page: 1, limit: 50, sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
              placeholder: 'Select Customers'
            },


            {
              name: 'userCompany',
              label: 'Company Details',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one packing material is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'companyId',
                      label: 'Company',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Company is required'
                        }
                      },
                      options: {
                        type: 'dynamic',
                        endpoint: 'company/search-company',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      },
                      placeholder: 'Select company'
                    },
                    {
                      name: 'userBranch',
                      label: 'Branches',
                      colClass: 'col-span-3',
                      type: 'multi-select',
                      config: {
                        mappingIdKey: 'branchId',
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      options: {
                        type: 'dependent',
                        parentField: 'companyId',
                        endpoint: 'location/search-location',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      },
                      placeholder: 'Select branches'
                    },
                    {
                      name: 'userRole',
                      label: 'Roles',
                      colClass: 'col-span-3',
                      type: 'multi-select',
                      config: {
                        mappingIdKey: 'roleId',
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      options: {
                        type: 'dependent',
                        parentField: 'companyId',
                        endpoint: 'role/search-role',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      },
                      placeholder: 'Select roles'
                    },
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },
          ]
        }
      ]
    }
    if (master === 'company') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Company name is required',
                  pattern: 'Company name cannot contain numbers'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'legalName',
              label: 'Display Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s\\.]+$'
                },
                errorMessages: {
                  required: 'Legal name is required',
                  pattern: 'Legal name cannot contain numbers'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name',
              specialCase: '.'
            },
            {
              name: 'phone',
              label: 'Phone',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[6-9]\\d{9}$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  required: 'Phone number is required',
                  pattern: 'Phone number must start with 6, 7, 8, or 9',
                  minlength: 'Phone number must be exactly 10 digits',
                  maxlength: 'Phone number must be exactly 10 digits'
                }
              },
              transformType: 'numbers-only',
              placeholder: 'e.g. 9876543210',
            },
            {
              name: 'email',
              label: 'Email',
              colClass: 'col-span-3',
              config: {
                type: 'email',
                editable: true,
                validations: {
                  required: true,
                  email: true,
                  pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'

                },
                errorMessages: {
                  required: 'Email address is required',
                  email: 'Please enter a valid email address',
                  pattern: 'Please enter a valid email address format'
                }
              },
              placeholder: 'e.g. user@example.com',
            }
          ]
        },
        {
          group: 'Address Information',
          fields: [
            {
              name: 'address1',
              label: 'Address',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[a-zA-Z0-9\\s,.\'#\\-\\/]{5,100}$'
                },
                errorMessages: {
                  required: 'Address is required',
                  pattern: 'Address must be 5-100 characters and contain valid characters only'
                }
              },
              placeholder: 'e.g. 123 Main St, Apt 4B',
              specialCase: "-./#&, ()'"
            },
            {
              name: 'address2',
              label: 'Address 2',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: 'e.g. 12 Main St, Apt 4C',
              specialCase: "-./#&, ()'"
            },
            {
              name: 'stateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a state'
                }
              },
              placeholder: 'Select a State',
              options: {
                type: 'dynamic',
                endpoint: 'state/search-state',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'cityId',
              label: 'City Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a city'
                }
              },
              placeholder: 'Select a city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: 'stateId',
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'postalCodeId',
              label: 'Postal Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select postal code'
                }
              },
              placeholder: 'Select postal Code',
              options: {
                type: 'dependent',
                endpoint: 'postalCode/search-postalCode',
                parentField: 'cityId',
                payload: {
                  include: { area: { orderBy: { code: 'asc' } } }
                },
                optionLabel: 'code',
                optionValue: 'id',
                responseTransform: (response: any) => {
                  const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                  return areas.sort((a: { code: string }, b: { code: string }) =>
                    a.code.localeCompare(b.code)
                  );
                }
              }
            },
          ]
        },
        {
          group: 'Tax & Registration',
          fields: [
            {
              name: 'panNo',
              label: 'PAN No.',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  minlength: 10,
                  maxlength: 10,
                  pattern: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
                },
                errorMessages: {
                  pattern: 'PAN number must be in format: ABCDE1234F'
                }
              },
              transformType: 'uppercaseWithNumbers',
              placeholder: 'e.g. ABCDE1234F',
            },
            // {
            //   name: 'gstNo',
            //   label: 'GST No.',
            //   colClass: 'col-span-3',
            //   config: {
            //     type: 'text',
            //     editable: true,
            //     validations: {
            //       pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$'
            //     },
            //     errorMessages: {
            //       pattern: 'GST must be in format: 22AAAAA0000A1Z5'
            //     }
            //   },
            //   placeholder: 'e.g. 22AAAAA0000A1Z5',
            //   transformType: 'uppercaseWithNumbers',
            //   syncConfig: {
            //     sourceFields: ['stateId', 'panNo'],
            //     prefixBuilder: 'gstPrefix'
            //   },
            // },
            {
              name: 'tanNo',
              label: 'TAN No.',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Z]{4}[0-9]{5}[A-Z]$'
                },
                errorMessages: {
                  pattern: 'TAN must be in format : ANCD12345E'
                }
              },
              placeholder: 'e.g. ABCD12345E',
              transformType: 'uppercase'
            },
            {
              name: 'CIN',
              label: 'CIN',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$'
                },
                errorMessages: {
                  pattern: 'CIN must be in format: L12345MH2020PLC123456'
                }
              },
              placeholder: 'e.g. L12345MH2020PLC123456',
              transformType: 'uppercase'
            },
            {
              name: 'gstDetail',
              label: 'GST Details',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one packing material is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'address1',
                      label: 'Address',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {

                        editable: true,
                        validations: {
                          required: true,
                          pattern: '^[a-zA-Z0-9\\s,.\'#\\-\\/]{5,100}$'
                        },
                        errorMessages: {
                          required: 'Address is required',
                          pattern: 'Address must be 5-100 characters and contain valid characters only'
                        }
                      },
                      placeholder: 'e.g. 123 Main St, Apt 4B',
                      specialCase: "-./#&, ()'"
                    },
                    {
                      name: 'address2',
                      label: 'Address 2',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {

                        editable: true,
                        validations: {
                          pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                        },
                        errorMessages: {
                          pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                        }
                      },
                      placeholder: 'e.g. 12 Main St, Apt 4C',
                      specialCase: "-./#&, ()'"
                    },
                    {
                      name: 'stateId',
                      label: 'State Name',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {

                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Please select a state'
                        }
                      },
                      placeholder: 'Select a State',
                      options: {
                        type: 'dynamic',
                        endpoint: 'state/search-state',
                        optionLabel: 'nameCode',
                        optionValue: 'id',
                        payload: {
                          sortBy: 'nameCode',
                          sortOrder: 'asc'
                        }
                      }
                    },
                    {
                      name: 'gstNo',
                      label: 'GST No.',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {

                        editable: true,
                        validations: {
                          pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$'
                        },
                        errorMessages: {
                          pattern: 'GST must be in format: 22AAAAA0000A1Z5'
                        }
                      },
                      placeholder: 'e.g. 22AAAAA0000A1Z5',
                      transformType: 'uppercaseWithNumbers',
                      syncConfig: {
                        sourceFields: ['stateId', 'panNo'],
                        prefixBuilder: 'gstPrefix'
                      },
                    },


                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },

          ]
        }
      ]
    }
    if (master === 'quickCode') {
      return [
        {
          group: 'Code Information',
          fields: [
            {
              name: 'codeType',
              label: 'Code Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Code type is required' }
              },
              options: {
                type: 'dynamic',
                endpoint: 'codeType/search-codeType',
                payload: { sortBy: 'key', sortOrder: 'asc' },
                optionLabel: 'key',
                optionValue: 'key'
              },
              placeholder: 'Select Code Type'
            },
            {
              name: 'codeValue',
              label: 'Code Value',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Code value is required',
                  pattern: 'Code value can only contain letters and spaces'
                }
              },
              transformType: 'capitalizeWithNumbers',
              specialCase: '- /.:\|#$%"&',
              placeholder: 'Enter Code Value'
            },
            {
              name: 'moduleName',
              label: 'Module Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Module name is required',
                  pattern: 'Module name can only contain letters and spaces'
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'Enter Module Name',
              specialCase: '- /.:\|#$%"&'
            },
            {
              name: 'description',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Description is required',
                  pattern: 'Description cannot contain numbers'
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'Enter Description',
              specialCase: '- /.:\|#$%"&'
            }
          ]
        },

      ]
    }
    if (master === 'financialYear') {
      return [
        {
          group: 'Year Information',
          fields: [
            {
              name: 'code',
              label: 'Code',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^\\d{4}-\\d{2}$'
                },
                errorMessages: {
                  required: 'Financial year code is required',
                  pattern: 'Financial year code must be in format: YYYY-YY'
                }
              },
              placeholder: 'e.g. 2029-30',
              specialCase: '-'
            },
            {
              name: 'label',
              label: 'Label',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^FY \\d{4}-\\d{2}$'
                },
                errorMessages: {
                  required: 'Financial year label is required',
                  pattern: 'Financial year label must be in format: FY YYYY-YY'
                }
              },
              placeholder: 'e.g. FY 2029-30',
              specialCase: '-'
            },
            {
              name: 'startDate',
              label: 'Start Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Start date is required'
                }
              },
              placeholder: 'Start Date',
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
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'End date is required'
                }
              },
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
        },

      ]
    }
    if (master === 'language') {
      return [
        {
          group: 'Language Information',
          fields: [
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Language name is required',
                  pattern: 'Language name can only contain letters and spaces'
                }
              },
              placeholder: 'e.g. HINDI',
              transformType: 'capitalize'
            },
            {
              name: 'code',
              label: 'Code',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z]+$'
                },
                errorMessages: {
                  required: 'Language code is required',
                  pattern: 'Language code can only contain letters'
                }
              },
              placeholder: 'e.g. HN',
            },
            {
              name: 'nativeName',
              label: 'Native Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                required: true,
                validations: {
                  required: true
                  // No pattern restriction, allow all scripts/languages
                },
                errorMessages: {
                  required: 'Native name is required'
                }
              },
              transformType: 'none',
              placeholder: 'e.g. हिन्दी'
              // No transformType, allow all scripts/languages
            }
          ]
        }
      ]
    }
    if (master === 'processLevel') {
      return [
        {
          group: 'Process Information',
          fields: [
            {
              name: 'processScope',
              label: 'Process Scope',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a Process Scope'
                }
              },
              placeholder: 'Select a Process Scope',
              options: {
                type: 'static',
                data: [{ label: 'ENTITY_LEVEL', value: 'ENTITY_LEVEL' },
                { label: 'PROCESS_LEVEL', value: 'PROCESS_LEVEL' }],
                optionLabel: 'label',
                optionValue: 'value'
              }
            },
            {
              name: 'processName',
              label: 'Process Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Process name is required',
                  pattern: 'Process name can only contain letters and spaces'
                }
              },
              placeholder: 'Process Name',
              transformType: 'capitalize'
            },
            {
              name: 'subProcess',
              label: 'Sub Process',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Sub process is required',
                  pattern: 'Sub process can only contain letters and spaces'
                }
              },
              placeholder: 'Enter Sub Process',
              transformType: 'capitalize'
            },
            {
              name: 'parameterName',
              label: 'Parameter Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Parameter name is required',
                  pattern: 'Parameter name can only contain letters and spaces'
                }
              },
              placeholder: 'Enter Parameter Name',
              transformType: 'capitalize'
            },
            {
              name: 'parameterValue',
              label: 'Parameter Value',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-_\\./]+$',
                },
                errorMessages: {
                  required: 'Parameter is required',
                  pattern: 'Parameter can contain letters, numbers, spaces, hyphens, underscores, dots, and slashes only',
                }
              },
              specialCase: '-_./',
              placeholder: 'Enter Parameter Value',
              transformType: 'capitalizeWithNumbers'
            },
            {
              name: 'impact',
              label: 'Impact',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$',
                  min: 0

                },
                errorMessages: {
                  required: 'Impact is required',
                  pattern: 'Impact can only contain letters and spaces'
                }
              },
              placeholder: 'Impact',
              transformType: 'capitalize'
            },
            {
              name: 'remark',
              label: 'Remark',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[A-Za-z0-9\\s.,\'-]*$'
                },
                errorMessages: {
                  required: 'Remark is required',
                  pattern: 'Remark can only contain letters, numbers, spaces, dots, commas, and hyphens'
                }
              },
              placeholder: 'Remark',
              transformType: 'capitalize'
            }
          ]
        },

      ]
    }
    if (master === 'roleBasedDataSecurity') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'processId',
              label: 'Process',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Process is required',
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'process/search-process',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'select process'
            },
            {
              name: 'subProcessId',
              label: 'Sub Process',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Sub process is required',
                }
              },
              options: {
                type: 'dependent',
                endpoint: 'sub-Process/search-sub-Process',
                parentField: 'processId',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'e.g. User Creation'
            },
            {
              name: 'roleIds',
              label: 'Roles',
              colClass: 'col-span-3',
              config: {
                type: 'multi-select',
                mappingIdKey: 'roleId',
                editable: true,
                validations: {
                  required: false
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'role/search-role',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
              placeholder: 'Select roles'
            },
            {
              name: 'field',
              label: 'Fields',
              colClass: 'col-span-3',
              config: {
                type: 'multi-select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select Fields'
                }
              },
              placeholder: 'Select Field',
              options: {
                type: 'static',
                data: [{ label: 'Charge Rate', value: 'chargeRate' },
                { label: 'Charge Value', value: 'chargeValue' }
                ],
                optionLabel: 'label',
                optionValue: 'value'
              }
            },
          ]
        },

      ]
    }
    if (master === 'systemLevel') {
      return [
        {
          group: 'System Information',
          fields: [
            {
              name: 'level',
              label: 'System Level',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Level is required',
                  pattern: 'Level can only contain letters and spaces'
                }
              },
              placeholder: 'Level',
              transformType: 'capitalize'
            },
            {
              name: 'parameterName',
              label: 'Parameter Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Parameter name is required',
                  pattern: 'Parameter name can only contain letters and spaces'
                }
              },
              placeholder: 'Parameter Name',
              transformType: 'capitalize'
            },
            {
              name: 'parameterValue',
              label: 'Parameter Value',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^\\d+(\\.\\d{1,2})?$',
                  min: 1
                },
                errorMessages: {
                  required: 'Parameter value is required',
                  pattern: 'Parameter value must be a number',
                  min: 'Parameter value must be at least 1'
                }
              },
              placeholder: 'Enter Parameter Value'
            },
            {
              name: 'impact',
              label: 'Impact',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Impact is required',
                  pattern: 'Impact can only contain letters and spaces'
                }
              },
              placeholder: 'Enter Impact',
              transformType: 'capitalize'
            },
            {
              name: 'remark',
              label: 'Remark',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s.,\'-]*$'
                },
                errorMessages: {
                  required: 'Remark is required',
                  pattern: 'Remark can only contain letters, numbers, spaces, dots, commas, and hyphens'
                }
              },
              placeholder: 'Enter Remark',
              transformType: 'capitalize'
            }
          ]
        },

      ]
    }
    if (master === 'component') {
      return [
        {
          group: 'Component Information',
          fields: [
            {
              name: 'componentType',
              label: 'Component Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a Component Type'
                }
              },
              placeholder: 'Select a Component type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'ComponentType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'codeValue'
              }
            },
            {
              name: 'moduleName',
              label: 'Module Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a Module Type'
                }
              },
              placeholder: 'Select a Module',
              transformType: 'capitalize',
              options: {
                type: 'dependent',
                parentField: 'componentType',
                endpoint: 'quick/search-generalCode',
                payload: {
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                optionLabel: 'codeValue',
                optionValue: 'codeValue',
                dynamicEndpoints: {
                  'Sub-Component': {
                    endpoint: 'quick/search-generalCode',
                    optionLabel: 'codeValue',
                    optionValue: 'codeValue',
                    payload: {
                      filters: {
                        codeType: { equals: 'Component' },
                        codeValue: { contains: '' }
                      },
                      sortBy: 'codeValue',
                      sortOrder: 'asc'
                    }
                  },
                  'Component': {
                    endpoint: 'quick/search-generalCode',
                    optionLabel: 'codeValue',
                    optionValue: 'codeValue',
                    payload: {
                      filters: {
                        codeType: { equals: 'Sub-Module' },
                        codeValue: { contains: '' }
                      },
                      sortBy: 'codeValue',
                      sortOrder: 'asc'
                    }
                  },
                  'Sub-Module': {
                    endpoint: 'quick/search-generalCode',
                    optionLabel: 'codeValue',
                    optionValue: 'codeValue',
                    payload: {
                      filters: {
                        codeType: { equals: 'Module' },
                        codeValue: { contains: '' }
                      },
                      sortBy: 'codeValue',
                      sortOrder: 'asc'
                    }
                  },
                  'Module': {
                    endpoint: 'quick/search-generalCode',
                    optionLabel: 'codeValue',
                    optionValue: 'codeValue',
                    payload: {
                      filters: {
                        codeType: { equals: 'Module' },
                        codeValue: { contains: '' }
                      },
                      sortBy: 'codeValue',
                      sortOrder: 'asc'
                    }
                  }
                }
              }
            },
            {
              name: 'componentName',
              label: 'Component Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a Component Name'
                }
              },
              placeholder: 'Select a component',
              options: {
                type: 'dependent',
                parentField: 'componentType',
                endpoint: 'quick/search-generalCode',
                // payload: {
                //   filters: {
                //     codeType: ''
                //   }
                // },
                payload: {
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                optionLabel: 'codeValue',
                optionValue: 'codeValue',
                preserveParentValue: true
              }
            },
            {

              name: 'orderNo',
              label: 'Order Number',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^(?:[1-9]|[1-4][0-9]|50)$'
                },
                errorMessages: {
                  required: 'Order Number is required',
                  pattern: 'Enter a number between 1 and 50'
                }
              },
              placeholder: 'Enter Order Number',
              transformType: 'number-only'

            },
            {
              name: 'parentId',
              label: 'Parent ID',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a Parent type'
                }
              },
              placeholder: 'Select a Parent type',
              showWhen: { field: 'componentType', value: ['Sub-Component', 'Component', 'Sub-Module'] }, // <-- Only show for these
              options: {
                type: 'dependent',
                endpoint: 'component/search-component',
                optionLabel: 'componentName',
                optionValue: 'id',
                parentField: 'componentType',
                dynamicEndpoints: {
                  'Sub-Component': {
                    endpoint: 'component/search-component',
                    optionLabel: 'componentName',
                    optionValue: 'id',
                    payload: {
                      filters: {
                        componentType: { equals: 'Component' },
                        componentName: { contains: '' }
                      },
                      sortBy: 'componentName',
                      sortOrder: 'asc'
                    }
                  },
                  'Component': {
                    endpoint: 'component/search-component',
                    optionLabel: 'componentName',
                    optionValue: 'id',
                    payload: {
                      filters: {
                        componentType: { equals: 'Sub-Module' },
                        componentName: { contains: '' }
                      },
                      sortBy: 'componentName',
                      sortOrder: 'asc'
                    }
                  },
                  'Sub-Module': {
                    endpoint: 'component/search-component',
                    optionLabel: 'componentName',
                    optionValue: 'id',
                    payload: {
                      filters: {
                        componentType: { equals: 'Module' },
                        componentName: { contains: '' }
                      },
                      sortBy: 'componentName',
                      sortOrder: 'asc'
                    }
                  }
                }
              }
            },
            {
              name: 'routeLink',
              label: 'Router path',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,

                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Router path is required',
                }
              },
              showWhen: { field: 'componentType', value: ['Sub-Component', 'Component', 'Sub-Module'] }, // <-- Only show for these
              placeholder: 'Router Path',
              specialCase: '/-'
            },
            {
              name: 'icon',
              label: 'Icon Class',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                required: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Icon class is required',
                }
              },
              placeholder: 'Icon Class',
              specialCase: '-'
            },
            {
              name: 'description',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Description is required',
                  pattern: 'Description can only contain letters and spaces'
                }
              },
              placeholder: 'Enter Description',
            },
            {
              name: 'mobile',
              label: 'Mobile',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false
              }
            },
            {
              name: 'mobileRouteLink',
              label: 'Mobile Router path',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,

                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Router path is required',
                }
              },
              showWhen: { allOf: [{ field: 'componentType', value: ['Sub-Component', 'Component', 'Sub-Module'] }, { field: 'mobile', value: true }] },
              placeholder: 'Mobile Router Path',
              specialCase: '/-.\|}]{[-_+='
            },
            {
              name: 'mobileIcon',
              label: 'Mobile Icon Class',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                required: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Icon class is required',
                }
              },
              placeholder: 'Mobile Icon Class',
              showWhen: { field: 'mobile', value: true },
              specialCase: '-'
            },
            {
              name: 'web',
              label: 'Web',
              colClass: 'col-span-1',
              defaultValue: true,
              config: {
                type: 'checkbox',
                editable: true
              }
            },
          ]
        },

      ]
    }
    if (master === 'role') {
      return [
        {
          group: 'Role Information',
          fields: [
            {
              name: 'roleName',
              label: 'Role Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a role'
                }
              },
              placeholder: 'Select a role',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Role' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'codeValue'
              },
            },
            {
              name: 'admin',
              label: 'Admin',
              colClass: 'col-span-1',
              defaultValue: false,
              config: {
                type: 'checkbox',
                editable: true
              }
            }
          ]
        }
      ]
    }
    if (master === 'roleComponent') {
      return [
        {
          group: 'Role Component Mapping',
          fields: [
            {
              name: 'roleId',
              label: 'Role Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a role'
                }
              },
              placeholder: 'Select a role',
              options: {
                type: 'dynamic',
                endpoint: 'role/search-role',
                optionLabel: 'roleName',
                optionValue: 'id',
                sortBy: 'roleName',
                sortOrder: 'asc'
              },
              optionLabel: 'roleName',
              optionValue: 'id'
            },
            {
              name: 'componentId',
              label: 'Component Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a component'
                }
              },
              placeholder: 'Select a component',
              options: {
                type: 'dynamic',
                endpoint: 'component/search-component',
                payload: {
                  sortBy: 'componentName',
                  sortOrder: 'asc'
                },
                optionLabel: 'componentName',
                optionValue: 'id'
              }
            }
          ]
        }
      ]
    }
    if (master === 'article') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'articleCategoryId',
              label: 'Category',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Category is required'
                }
              },
              placeholder: 'e.g. APPL',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'ArticleCategory' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
            },
            {
              name: 'articleName',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,

                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  required: 'Name is required'
                }
              },
              placeholder: 'e.g. Microwave Oven',
              specialCase: "-./#&, ()'",
              transformType: 'capitalWithNumber'
            },
            {
              name: 'articleLocationId',
              label: 'Location',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Location is required'
                }
              },
              placeholder: 'Select location',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'ArticleLocation' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'weightKg',
              label: 'Weight (kg)',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  required: true,
                  min: 0,
                  pattern: '^\\d*(\\.\\d+)?$'
                },
                errorMessages: {
                  required: 'Weight is required',
                  min: 'Weight must be at least 0',
                  pattern: 'Weight must be a valid number'
                }
              },
              placeholder: 'e.g. 12.5'
            },
            {
              name: 'pieces',
              label: 'Pieces',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 1
                },
                errorMessages: {
                  required: 'Pieces is required',
                  min: 'Pieces must be at least 1'
                }
              },
              placeholder: 'e.g. 1'
            },
            {
              name: 'skills',
              label: 'Skills',
              colClass: 'col-span-3',
              config: {
                type: 'multi-select',
                mappingIdKey: 'skillId',
                editable: true,
                validations: {
                },
                errorMessages: {
                  required: 'Skill is required'
                }
              },
              placeholder: 'Select skill',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'ArticleSkill' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'remarks',
              label: 'Remark',
              placeholder: 'Enter Remark',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Za-z0-9\\s.,\\-]*$'
                },
                errorMessages: {
                  pattern: 'Remark can only contain letters, numbers, spaces, dots, commas, and hyphens'
                }
              },
              specialCase: ".,-",
              transformType: 'capitalizeWithNumbers'
            },
            {
              name: 'articleDescription',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true
              },
              placeholder: 'Enter Description',
              transformType: 'capitalizeWithNumbers',
              specialCase: "-./#&, ()'"
            },
          ]
        },
        {
          group: 'Dimensions',
          fields: [
            {
              name: 'dimensionLength',
              label: 'Length',
              colClass: 'col-span-3',
              config: {
                step: 'any',
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^\\d*(\\.\\d+)?$',
                  min: 0
                },
                errorMessages: {
                  required: 'Length is required',
                  min: 'Length must be at least 0'
                }
              },
              placeholder: 'e.g. 60'
            },
            {
              name: 'dimensionWidth',
              label: 'Width',
              colClass: 'col-span-3',
              config: {
                step: 'any',
                type: 'number',
                editable: true,
                validations: {
                  required: true,

                  min: 0
                },
                errorMessages: {
                  required: 'Width is required',
                  min: 'Width must be at least 0'
                }
              },
              placeholder: 'e.g. 40',
              transformType: 'number-only',
              specialcase: '.'
            },
            {
              name: 'dimensionHeight',
              label: 'Height',
              colClass: 'col-span-3',
              config: {
                step: 'any',
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 0
                },
                errorMessages: {
                  required: 'Height is required',
                  min: 'Height must be at least 0'
                }
              },
              placeholder: 'e.g. 35'
            },
            {
              name: 'dimensionUom',
              label: 'Dimension Unit',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Dimension unit is required'
                }
              },
              placeholder: 'Select unit',
              options: {
                type: 'dynamic',
                endpoint: 'uom/search-uom',
                payload: {
                  filters: { type: { codeValue: 'Area' } },
                  sortBy: 'options',
                  sortOrder: 'asc'
                },
                optionLabel: 'label',
                optionValue: 'value',
                responseTransform: (response: any) => {
                  const options = response.data?.data?.flatMap((item: any) => item?.options || []) || [];
                  return options
                    .map((option: string) => ({
                      label: option,
                      value: option
                    }))
                    .sort((a: { label: string }, b: { label: string }) =>
                      a.label.localeCompare(b.label)
                    );
                }
              }

            },
          ]
        },
        {
          group: 'Volume & Units',
          fields: [
            {
              name: 'volumeWithoutPacking',
              label: 'Volume Without Packing',
              colClass: 'col-span-3',
              config: {
                step: 'any',
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 0
                },
                errorMessages: {
                  required: 'Volume without packing is required',
                  min: 'Volume without packing must be at least 0'
                }
              },
              placeholder: 'e.g. 0.08'
            },
            {
              name: 'volumeWithPacking',
              label: 'Volume With Packing',
              colClass: 'col-span-3',
              config: {
                step: 'any',
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 0
                },
                errorMessages: {
                  required: 'Volume with packing is required',
                  min: 'Volume with packing must be at least 0',
                  volumeMismatch: 'Volume with packing cannot be less than volume without packing' // ✅ Add this

                }
              },
              placeholder: 'e.g. 0.1'
            },
            {
              name: 'volumeUom',
              label: 'Volume Unit',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Volume unit is required'
                }
              },
              placeholder: 'Select volume unit',
              options: {
                type: 'dynamic',
                endpoint: 'uom/search-uom',
                payload: {
                  filters: { type: { codeValue: 'Volume' } },
                  sortBy: 'options',
                  sortOrder: 'asc'
                },
                optionLabel: 'label',
                optionValue: 'value',
                responseTransform: (response: any) => {
                  const options = response.data?.data?.flatMap((item: any) => item?.options || []) || [];
                  return options
                    .map((option: string) => ({
                      label: option,
                      value: option
                    }))
                    .sort((a: { label: string }, b: { label: string }) =>
                      a.label.localeCompare(b.label)
                    );
                }
              }

            }
          ]
        },
        {
          group: 'Other Information',
          fields: [
            {
              name: 'deinstallationRequired',
              label: 'Deinstallation Required',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false  // Default to not required
              }
            },
            {
              name: 'installationRequired',
              label: 'Installation Required',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false  // Default to not required
              }
            },
            {
              name: 'isActive',
              label: 'Is Active',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false  // Default to active
              }
            },
            {
              name: 'fragile',
              label: 'Fragile',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false  // Default to not fragile
              }
            },
            {
              name: 'cratingRequired',
              label: 'Crating Required',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false  // Default to not required
              }
            },
            {
              name: 'deinstallationEffortHrs',
              label: 'Deinstallation Effort (hrs)',
              colClass: 'col-span-3',
              config: {
                step: 'any',
                type: 'number',
                editable: true,
                validations: {
                  min: 0
                },
                errorMessages: {
                  min: 'Deinstallation effort must be at least 0'
                }
              },
              placeholder: 'e.g. 0',
              showWhen: { field: 'deinstallationRequired', value: true }
            },
            {
              name: 'deinstallationCost',
              label: 'Deinstallation Cost',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0
                },
                errorMessages: {
                  min: 'Deinstallation cost must be at least 0'
                }
              },
              placeholder: 'e.g. 0',
              showWhen: { field: 'deinstallationRequired', value: true }
            },
            {
              name: 'installationCostPerUnit',
              label: 'Installation Cost Per Unit',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0
                },
                errorMessages: {
                  min: 'Installation cost must be at least 0'
                }
              },
              placeholder: 'e.g. 0',
              showWhen: { field: 'installationRequired', value: true }
            },
            {
              name: 'installationEffortHrs',
              label: 'Installation Effort (hrs)',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  min: 0
                },
                errorMessages: {
                  min: 'Installation effort must be at least 0'
                }
              },
              placeholder: 'e.g. 0',
              showWhen: { field: 'installationRequired', value: true }
            },
            {
              name: 'packingMaterials',
              label: 'Packing Materials',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'At least one packing material is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'itemId',
                      label: 'Item',
                      colClass: 'col-span-3',
                      unique: true,
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Item is required'
                        }
                      },
                      placeholder: 'Select an item',
                      linkKey: 'item',
                      options: {
                        type: 'dynamic',
                        endpoint: 'item/search-item',
                        payload: {
                          sortBy: 'nameCode',
                          sortOrder: 'asc'
                        },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      },
                    },
                    {
                      name: 'requiredUom',
                      label: 'Required Uom',
                      colClass: 'col-span-3',
                      type: 'text',
                      placeholder: 'Auto-filled from item',
                      linkedTo: 'item', // should match the item dropdown field name
                      linkedField: 'weightuom',
                      hidden: false,
                      config: {
                        editable: false
                      }
                    },
                    {
                      name: 'requiredQty',
                      label: 'Required Quantity',
                      type: 'number',
                      validations: { required: true, min: 1 },
                      errorMessages: { required: 'Required quantity is required' },
                      placeholder: 'Enter required quantity'
                    },
                    {
                      name: 'stockedUom',
                      label: 'Stocked UOM',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Stocked UOM is required'
                        }
                      },
                      placeholder: 'Select stocked UOM',
                      options: {
                        type: 'dynamic',
                        endpoint: 'uom/search-uom',
                        payload: {
                          filters: { type: { codeValue: 'Inventory' } },
                          sortBy: 'options',
                          sortOrder: 'asc'
                        },
                        optionLabel: 'label',
                        optionValue: 'value',
                        responseTransform: (response: any) => {
                          const options = response.data?.data?.flatMap((item: any) => item?.options || []) || [];
                          return options
                            .map((option: string) => ({
                              label: option,
                              value: option
                            }))
                            .sort((a: { label: string }, b: { label: string }) =>
                              a.label.localeCompare(b.label)
                            );
                        }
                      }
                    },
                    {
                      name: 'stockedQty',
                      label: 'Stocked Quantity',
                      type: 'number',
                      validations: { required: true, min: 0 },
                      errorMessages: { required: 'Stocked quantity is required' },
                      placeholder: 'Enter stocked quantity'
                    },
                    {
                      name: 'stockedToRequiredRatio',
                      label: 'Stocked to Required Ratio',
                      type: 'number',
                      validations: { required: true, min: 0 },
                      errorMessages: { required: 'Ratio is required' },
                      placeholder: 'Enter ratio'
                    },
                    {
                      name: 'remarks',
                      label: 'Remarks',
                      type: 'text',
                      validations: { required: false },
                      placeholder: 'Enter remarks'
                    }
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },
          ]
        }
      ]
    }
    if (master === 'item') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'goodsServiceId',
              label: 'Item Nature',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select goods or service'
                }
              },
              placeholder: 'e.g., Goods',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: {
                  filters: { codeType: 'GoodsService' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'itemGroupId',
              label: 'Item Group',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessage: {
                  required: 'Item group id required'
                }
              },
              placeholder: 'e.g., Spare',
              options: {
                type: 'dynamic',
                endpoint: 'itemGroup/search-itemGroup',
                optionLabel: 'nameCode',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionValue: 'id'
              }
            },
            {
              name: 'itemSubGroupId',
              label: 'Item Sub Group',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessage: {
                  required: 'Item sub group is required'
                }
              },
              placeholder: 'e.g., Spare',
              options: {
                type: 'dependent',
                endpoint: 'itemSubGroup/search-itemSubGroup',
                optionLabel: 'nameCode',
                optionValue: 'id',
                parentField: 'itemGroupId',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'itemCode',
              label: 'Item Code',
              placeholder: 'e.g., ABCD123',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Z0-9-]+$'
                },
                errorMessages: {
                  required: 'Item code is required',
                  pattern: 'Item code must contain only uppercase letters , Hyphens  and numbers'
                }
              },
              transformType: 'uppercaseWithNumbers',
              specialCase: '- '
            },
            {
              name: 'itemName',
              label: 'Item Name',
              placeholder: 'e.g., Fridge - Double Door',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-()]+$'
                },
                errorMessages: {
                  required: 'Item name is required',
                  pattern: 'Item name can only contain letters, numbers, spaces, hyphens, and parentheses'
                }
              },
              transformType: 'capitalizeWithNumbers',
              specialCase: '-() '
            },
            {
              name: 'uom',
              label: 'UOM',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'UOM is required'
                }
              },
              placeholder: 'Select Uom',
              options: {
                type: 'dynamic',
                endpoint: 'uom/search-uom',
                payload: {
                  filters: { type: { codeValue: 'Inventory' } },
                  sortBy: 'options',
                  sortOrder: 'asc'
                },
                optionLabel: 'label',
                optionValue: 'value',
                responseTransform: (response: any) => {
                  const options = response.data?.data?.flatMap((item: any) => item?.options || []) || [];
                  return options
                    .map((option: string) => ({
                      label: option,
                      value: option
                    }))
                    .sort((a: { label: string }, b: { label: string }) =>
                      a.label.localeCompare(b.label)
                    );
                }
              }
            },
            {
              name: 'itemTypeId',
              label: 'Item Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Item type is required'
                }
              },
              placeholder: 'e.g., Consumable',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: {
                  filters: { codeType: 'ItemType' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'purposeId',
              label: 'Purpose',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Purpose is required'
                }
              },
              placeholder: 'Select Purpose',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: {
                  filters: { codeType: 'Purpose' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'partModel',
              label: 'Part/Model',
              placeholder: 'e.g., PMX-220',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              transformType: 'uppercaseWithNumbers',
              specialCase: '- '
            },
            {
              name: 'oemid',
              label: 'OEM',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'Please select an OEM'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'oem/search-oem',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'Select an OEM'
            },
            {
              name: 'weightuom',
              label: 'Weight UOM',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Weight UOM is required'
                },
              },
              placeholder: 'Select Weight UOM',
              options: {
                type: 'dynamic',
                endpoint: 'uom/search-uom',
                payload: {
                  filters: { type: { codeValue: 'Weight' } },
                  sortBy: 'options',
                  sortOrder: 'asc'
                },
                optionLabel: 'label',
                optionValue: 'value',
                responseTransform: (response: any) => {
                  const options = response.data?.data?.flatMap((item: any) => item?.options || []) || [];
                  return options
                    .map((option: string) => ({
                      label: option,
                      value: option
                    }))
                    .sort((a: { label: string }, b: { label: string }) =>
                      a.label.localeCompare(b.label)
                    );
                }
              }
            },
            {
              name: 'weightKg',
              label: 'Weight',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  required: false,
                  min: 0,
                  pattern: '^\\d*(\\.\\d+)?$'
                },
                errorMessages: {
                  min: 'Weight must be at least 0',
                  pattern: 'Weight must be a valid number'
                }
              },
              placeholder: 'e.g. 12.5',
              specialCase: '.'
            },
            {
              name: 'volumeUom',
              label: 'Volume UOM',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Volume UOM is required'
                },
              },
              placeholder: 'Select Volume UOM',
              options: {
                type: 'dynamic',
                endpoint: 'uom/search-uom',
                payload: {
                  filters: { type: { codeValue: 'Volume' } },
                  sortBy: 'options',
                  sortOrder: 'asc'
                },
                optionLabel: 'label',
                optionValue: 'value',
                responseTransform: (response: any) => {
                  const options = response.data?.data?.flatMap((item: any) => item?.options || []) || [];
                  return options
                    .map((option: string) => ({
                      label: option,
                      value: option
                    }))
                    .sort((a: { label: string }, b: { label: string }) =>
                      a.label.localeCompare(b.label)
                    );
                }
              }
            },
            {
              name: 'volume',
              label: 'Volume',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d*(\\.\\d+)?$'
                },
                errorMessages: {
                  min: 'Volume must be at least 0',
                  pattern: 'Volume must be a valid number'
                }
              },
              placeholder: 'e.g. 12.5',
              specialCase: '.'
            },
            {
              name: 'description',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[A-Za-z0-9\\s]+$'
                },
                errorMessages: {
                  required: 'Description is required',
                  pattern: 'Description can only contain letters, numbers, and spaces'
                }
              },
              placeholder: 'Enter Description',
              transformType: 'capitalizeWithNumbers',
            },
            {
              name: 'ghu',
              label: 'GHU',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                validations: {
                  required: false
                }
              }
            },
            {
              name: 'serialNumber',
              label: 'Serial Number',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false,
                validations: {
                  required: false
                }
              }
            }
          ]
        },
        {
          group: 'Maintenance Details',
          fields: [
            {
              name: 'workGroupId',
              label: 'Work Group',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                }
              },
              placeholder: 'e.g., Electrical',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: {
                  filters: { codeType: 'WorkGroup' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'workSubGroupId',
              label: 'Work Sub Group',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                }
              },
              placeholder: 'e.g., Panel',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: {
                  filters: { codeType: 'WorkSubGroup' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'usedInItemCodeId',
              label: 'Used In Item Code',
              placeholder: 'e.g., ABC123',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'item/search-item',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
            },
            {
              name: 'defaultFitmentPos',
              label: 'Default Fitment Position',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Za-z\\s]+$',
                  required: false
                },
                errorMessages: {
                  pattern: 'Only letters and spaces are allowed'
                }
              },
              transformType: 'capitalize',
              placeholder: 'e.g., Front Left'
            },
            {
              name: 'afterUse',
              label: 'After Use',
              placeholder: 'e.g., Scrap',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Za-z\\s]+$',
                  required: false
                },
                errorMessages: {
                  pattern: 'After use can only contain letters and spaces'
                }
              },
              transformType: 'capitalize'
            },
            {
              name: 'expectedLife',
              label: 'Expected Life (months)',
              placeholder: 'e.g., 60',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d+$'
                },
                errorMessages: {
                  min: 'Expected life must be at least 0',
                  pattern: 'Expected life must be a valid number'
                }
              }
            },
          ]
        },
        {
          group: 'Classification & Control',
          fields: [
            {
              name: 'hsnSacCodeId',
              label: 'HSN/SAC Code',
              placeholder: 'select code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'HSN/SAC code is required',
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'hsnCode/search-hsnCode',
                payload: {
                  sortBy: 'hsnSacCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'hsnSacCode',
                optionValue: 'id'
              }
            },
            {
              name: 'invTracking',
              label: 'Inv Tracking',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false
              }
            },
            {
              name: 'invTrackingMethodId',
              label: 'Inventory Tracking',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select inventory tracking method'
                }
              },
              placeholder: 'e.g., Serial',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: {
                  filters: { codeType: 'InvTrackingMethod' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
              showWhen: { field: 'invTracking', value: true }
            },
          ]
        },
        {
          group: 'Inventory Details',
          fields: [
            {
              name: 'fsnCategoryId',
              label: 'FSN Category',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select FSN category'
                }
              },
              placeholder: 'e.g., Fast Moving',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: {
                  filters: { codeType: 'FSNCategory' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'minStockLevel',
              label: 'Min Stock Level',
              placeholder: 'e.g., 10',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d+$'
                },
                errorMessages: {
                  min: 'Min stock level must be at least 0',
                  pattern: 'Min stock level must be a valid number'
                }
              }
            },
            {
              name: 'maxStockLevel',
              label: 'Max Stock Level',
              placeholder: 'e.g., 100',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d+$'
                },
                errorMessages: {
                  min: 'Max stock level must be at least 0',
                  pattern: 'Max stock level must be a valid number'
                }
              }
            },
            {
              name: 'reorderLevel',
              label: 'Reorder Level',
              placeholder: 'e.g., 20',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d+$'
                },
                errorMessages: {
                  min: 'Reorder level must be at least 0',
                  pattern: 'Reorder level must be a valid number'
                }
              }
            },
            {
              name: 'reorderQty',
              label: 'Reorder Quantity',
              placeholder: 'e.g., 50',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d+$'
                },
                errorMessages: {
                  min: 'Reorder quantity must be at least 0',
                  pattern: 'Reorder quantity must be a valid number'
                }
              }
            },
            {
              name: 'leadTime',
              label: 'Lead Time (days)',
              placeholder: 'e.g., 7',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d+$'
                },
                errorMessages: {
                  min: 'Lead time must be at least 0',
                  pattern: 'Lead time must be a valid number'
                }
              },
              specialCase: '.'
            },
            {
              name: 'defaultLocation',
              label: 'Default Location',
              placeholder: 'e.g., WH-A01',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Z0-9\\-]+$'
                },
                errorMessages: {
                  pattern: 'Default location must contain only uppercase letters, numbers, and hyphens'
                }
              },
              transformType: 'uppercaseWithNumbers',
              specialCase: '-'
            },
            {
              name: 'safetyStock',
              label: 'Safety Stock',
              placeholder: 'e.g., 5',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d+$'
                },
                errorMessages: {
                  min: 'Safety stock must be at least 0',
                  pattern: 'Safety stock must be a valid number'
                }
              }
            }
          ]
        },
        {
          group: 'Pricing & Costing',
          fields: [
            {
              name: 'purchasePrice',
              label: 'Purchase Price',
              placeholder: 'e.g., 1999.99',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d+(\\.\\d{1,2})?$',
                  required: false
                },
                errorMessages: {
                  min: 'Purchase price must be at least 0',
                  pattern: 'Purchase price must be a valid number with up to 2 decimal places'
                }
              },
            },
            {
              name: 'preferredVendorId',
              label: 'Preferred Vendor',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                }
              },
              placeholder: 'Select Vendor',
              options: {
                type: 'dynamic',
                endpoint: 'vendor/search-vendor',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'         // Or 'vendorId' if that matches better
              }
            },
            {
              name: 'vendorPartCode',
              label: 'Vendor Part Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'Vendor part code is required'
                }
              },
              placeholder: 'Select Vendor Part Code',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: {
                  filters: { codeType: 'VendorPartCode' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'vendorLeadTime',
              label: 'Vendor Lead Time(Days)',
              placeholder: 'e.g., 14',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  pattern: '^\\d+$',
                  required: false
                },
                errorMessages: {
                  pattern: 'Vendor lead time must be a valid number'
                }
              },
            },
            {
              name: 'moq',
              label: 'Minimum Order Quantity (MOQ)',
              placeholder: 'e.g., 25',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d+$'
                },
                errorMessages: {
                  min: 'MOQ must be at least 0',
                  pattern: 'MOQ must be a valid number'
                }
              }
            },
            {
              name: 'warrantyPeriod',
              label: 'Warranty Period (months)',
              placeholder: 'e.g., 12',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d+$'
                },
                errorMessages: {
                  min: 'Warranty period must be at least 0',
                  pattern: 'Warranty period must be a valid number'
                }
              }
            }
          ]
        },
        {
          group: 'Asset Information',
          fields: [
            {
              name: 'assetTypeId',
              label: 'Asset Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                }
              },
              placeholder: 'e.g., Capital Asset',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: {
                  filters: { codeType: 'AssetType' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'assetId',
              label: 'Asset',
              colClass: 'col-span-3',
              placeholder: 'e.g., AST-1001',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Za-z0-9 \\s-]+$',
                  required: false
                },
                errorMessages: {
                  pattern: 'Asset Id can only contain Capital letters, numbers, hyphens like AST-111'
                }
              },
              tranzsformType: 'capitalizeWithNumbers',
              specialCase: '- '
            },
            {
              name: 'depreciationMethodId',
              label: 'Depreciation Method',
              placeholder: 'e.g., Straight Line',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Depreciation Method' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
            }
          ]
        }
      ];
    }
    if (master === 'ghu') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'ghuCodeId',
              label: 'GHU',
              placeholder: "Name",
              colClass: 'col-span-3',
              linkKey: 'item',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Name is required',
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'item/search-item',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc', filters: { ghu: true } }
              }
            },
            {
              name: 'size',
              label: 'Size',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Size is required'
                }
              },
              placeholder: 'Select Size',
              options: {
                type: 'dynamic',
                endpoint: 'uom/search-uom',
                payload: {
                  filters: { type: { codeValue: 'Size' } },
                  sortBy: 'options',
                  sortOrder: 'asc'
                },
                optionLabel: 'label',
                optionValue: 'value',
                responseTransform: (response: any) => {
                  const options = response.data?.data?.flatMap((item: any) => item?.options || []) || [];
                  return options
                    .map((option: string) => ({
                      label: option,
                      value: option
                    }))
                    .sort((a: { label: string }, b: { label: string }) =>
                      a.label.localeCompare(b.label)
                    );
                }
              }
            },
            {
              name: 'reUsable',
              label: 'Reusable',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'materialTypeId',
              label: 'Material',
              placeholder: 'e.g., Plastic / Steel',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Material is required',
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Material Type' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'description',
              label: 'Description',
              placeholder: "e.g., Plastic Container - Large",
              colClass: 'col-span-3',
              transformType: 'capitalize',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[a-zA-Z ,.\'\\-/]{3,100}$' // <-- added space after [a-zA-Z
                },
                errorMessages: {
                  required: 'Description is required',
                  pattern: 'Description must be and contain valid characters only'
                },
              }
            },
            {
              name: 'checkWeightConstraints',
              label: 'Check Weight Constraints',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false  // Default to checking weight constraints
              }
            },
            {
              name: 'checkVolumeConstraints',
              label: 'Check Volume Constraints',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'equipment',
              label: 'Handling Equipments',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                tabular: {
                  columns: [
                    {
                      name: 'equipmentId',
                      label: 'Equipment',
                      unique: true,
                      placeholder: 'Select Equipment',
                      type: 'select',
                      validations: { required: true },
                      errorMessages: { required: 'Equipment is required' },
                      options: {
                        type: 'dynamic',
                        endpoint: 'equipment/search-equipment', // <-- Typo here
                        optionLabel: 'nameCode',
                        optionValue: 'id',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' }
                      }
                    },
                    {
                      name: 'quantity',
                      label: 'Quantity',
                      type: 'number',
                      validations: {
                        required: true,
                        min: 0
                      },
                      errorMessages: {
                        required: 'Quantity is required'
                      }
                    },
                    {
                      name: 'instruction',
                      label: 'Instruction ',
                      unique: true,
                      type: 'text',
                      validations: {
                        required: false
                      },
                      errorMessages: { required: 'Instruction is required' },
                      placeholder: 'Instruction'
                    }
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 10,
                  minRows: 0
                }
              },
            },
            {
              name: 'incompatibility',
              label: 'Trip Incompatibility',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                tabular: {
                  columns: [
                    {
                      name: 'toId',
                      label: 'GHU',
                      unique: true,
                      type: 'select',
                      placeholder: 'Select ghu',
                      validations: { required: true },
                      errorMessages: { required: 'GHU is required' },
                      options: {
                        type: 'dynamic',
                        endpoint: 'ghu/search-ghu',
                        optionLabel: 'nameCode',
                        optionValue: 'id',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' }
                      }
                    },
                    {
                      name: 'description',
                      label: 'Description ',
                      unique: true,
                      type: 'text',
                      validations: {
                        required: false
                      },
                      placeholder: 'Description'
                    }
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 10,
                  minRows: 0
                }
              },
            }
          ]
        },
        {
          group: 'Weight',
          fields: [
            {
              name: 'tareWeight',
              label: 'Tare Weight',
              placeholder: 'e.g., 5.5',
              colClass: 'col-span-3',
              linkedTo: 'item',
              linkedField: 'weightKg',
              config: {
                type: 'number',
                editable: true,
                required: true,
                validations: {
                  required: false,
                  pattern: '^[0-9]+(\\.[0-9]+)?$',
                  min: 0
                },
                errorMessages: {
                  pattern: 'Tare weight must be a valid number',
                  min: 'Tare weight cannot be negative'
                }
              }
            },
            {
              name: 'maxWeight',
              label: 'Max Weight',
              placeholder: 'e.g., 100',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d+$'
                },
                errorMessages: {
                  min: 'Max stock level must be at least 0',
                  pattern: 'Max stock level must be a valid number'
                }
              }
            },
            {
              name: 'uom',
              label: 'Weight UOM',
              colClass: 'col-span-3',
              linkedTo: 'item',
              linkedField: 'weightuom',
              config: {
                type: 'text',
                editable: false,
                validations: {
                  required: false
                }
              },
              placeholder: 'Auto-fill from Item'
            },
          ]
        },
        {
          group: 'Volume',
          fields: [
            {
              name: 'internalVolume',
              label: 'Internal Volume',
              placeholder: 'e.g., 5.5',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[0-9]+(\\.[0-9]+)?$',
                  min: 0
                },
                errorMessages: {
                  pattern: 'Internal volume must be a valid number',
                  min: 'Internal volume cannot be negative'
                }
              }
            },
            {
              name: 'externalVolume',
              label: 'External Volume',
              placeholder: 'e.g., 5.5',
              colClass: 'col-span-3',
              linkedTo: 'item',
              linkedField: 'volume',
              config: {
                type: 'number',
                editable: false,
                validations: {
                  required: false,
                  pattern: '^[0-9]+(\\.[0-9]+)?$',
                  min: 0
                },
                errorMessages: {
                  pattern: 'External volume must be a valid number',
                  min: 'External volume cannot be negative'
                }
              }
            },
          ]
        },
        {
          group: 'External Dimensions',
          fields: [
            {
              name: 'externalLength',
              label: 'External Length',
              placeholder: 'e.g., 110.5',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[0-9]+(\\.[0-9]+)?$',
                  min: 0,
                },
                errorMessages: {
                  pattern: 'External length must be a valid number',
                  min: 'External length cannot be negative',
                }
              },
              specialCase: '.'
            },
            {
              name: 'externalWidth',
              label: 'External Width',
              placeholder: 'e.g., 85.0',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[0-9]+(\\.[0-9]+)?$',
                  min: 0,
                },
                errorMessages: {
                  pattern: 'External width must be a valid number',
                  min: 'External width cannot be negative',
                }
              },
              specialCase: '.'
            },
            {
              name: 'externalHeight',
              label: 'External Height',
              placeholder: 'e.g., 65.0',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[0-9]+(\\.[0-9]+)?$',
                  min: 0,
                },
                errorMessages: {
                  pattern: 'External height must be a valid number',
                  min: 'External height cannot be negative',
                }
              },
              specialCase: '.'
            },
            {
              name: 'externalUom',
              label: 'External UOM',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false,
                validations: {
                  required: false
                }
              },
              linkedTo: 'item',
              linkedField: 'volumeUom',
              placeholder: 'Auto-fill from Item',
            },
          ]
        },
        {
          group: 'Internal Dimensions',
          fields: [
            {
              name: 'internalLength',
              label: 'Internal Length',
              placeholder: 'e.g., 100.5',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[0-9]+(\\.[0-9]+)?$',
                  min: 0,
                },
                errorMessages: {
                  pattern: 'Internal length must be a valid number',
                  dimensionMismatch: 'Internal length cannot be greater than external length',
                  min: 'Internal length cannot be negative',
                }
              },
              specialCase: '.'
            },
            {
              name: 'internalWidth',
              label: 'Internal Width',
              placeholder: 'e.g., 80.0',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[0-9]+(\\.[0-9]+)?$',
                  min: 0,
                },
                errorMessages: {
                  pattern: 'Internal width must be a valid number',
                  dimensionMismatch: 'Internal width cannot be greater than external width',
                  min: 'Internal width cannot be negative',
                }
              },
              specialCase: '.'
            },
            {
              name: 'internalHeight',
              label: 'Internal Height',
              placeholder: 'e.g., 60.0',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[0-9]+(\\.[0-9]+)?$',
                  min: 0
                },
                errorMessages: {
                  pattern: 'Internal height must be a valid number',
                  dimensionMismatch: 'Internal height cannot be greater than external height',
                  min: 'Internal height cannot be negative',
                }
              },
              specialCase: '.'
            },
            {
              name: 'internalUom',
              label: 'Internal UOM',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false,
                validations: {
                  required: false
                }
              },
              linkedTo: 'item',
              linkedField: 'volumeUom',
              placeholder: 'Auto-fill from Item'
            },
          ]
        }
      ]
    }
    if (master === 'cusGhuMap') {
      return [
        {
          name: 'customerGHUCode',
          label: 'Customer GHU Code',
          placeholder: 'e.g., GHU123',
          colClass: 'col-span-3',
          config: {
            type: 'text',
            editable: true,
            validations: {
              required: true,
              pattern: '^[A-Z0-9]+$'
            },
            errorMessages: {
              required: 'Customer GHU code is required',
              pattern: 'Customer GHU code must contain only uppercase letters and numbers'
            }
          },
          transformType: 'capitalize'
        },
        {
          name: 'customerGHUDescription',
          label: 'Customer GHU Description',
          placeholder: 'e.g., Warehouse Entry Zone A',
          colClass: 'col-span-3',
          config: {
            type: 'text',
            editable: true,
            validations: {
              required: true,
              pattern: '^[A-Za-z\\s.,\\-]+$'
            },
            errorMessages: {
              required: 'Customer GHU description is required',
              pattern: 'It only contain letters, spaces, dots, commas, and hyphens'
            }
          },
          transformType: 'capitalize'
        },
        {
          name: 'status',
          label: 'Status',
          colClass: 'col-span-3',
          config: {
            type: 'select',
            editable: true,
            validations: {
              required: true
            },
            errorMessages: {
              required: 'Status is required'
            }
          },
          placeholder: 'Select Status',
          options: {
            type: 'dynamic',
            endpoint: 'quick/search-generalCode',
            payload: { filters: { codeType: 'Status' }, sortBy: 'codeValue', sortOrder: 'asc' },
            optionLabel: 'codeValue',
            optionValue: 'id'
          },
        },
        {
          name: 'GHUCode',
          label: 'GHU Code',
          colClass: 'col-span-3',
          config: {
            type: 'select',
            editable: true,
            validations: {
              required: false
            },
            errorMessages: {
              required: 'Please select a ghu code'
            }
          },
          placeholder: 'Select a ghu code',
          options: {
            type: 'dynamic',
            endpoint: 'ghu/search-ghu',
            optionLabel: 'nameCode',
            optionValue: 'id',
            payload: {
              sortBy: 'nameCode',
              sortOrder: 'asc'
            }
          }
        },
        {
          name: 'customerName',
          label: 'Customer Name',
          colClass: 'col-span-3',
          config: {
            type: 'select',
            editable: true,
            validations: {
              required: false
            },
            errorMessages: {
              required: 'Please select a customer name'
            }
          },
          placeholder: 'Select a customer name',
          options: {
            type: 'dynamic',
            endpoint: 'customer/search-customer',
            optionLabel: 'nameCode',
            optionValue: 'name',
            payload: {
              sortBy: 'nameCode',
              sortOrder: 'asc'
            }
          }
        },
        {
          name: 'customerCode',
          label: 'Customer Code',
          colClass: 'col-span-3',
          config: {
            type: 'select',
            editable: true,
            validations: {
              required: false
            },
            errorMessages: {
              required: 'Please select a customer code'
            }
          },
          placeholder: 'Select a customer code',
          options: {
            type: 'dynamic',
            endpoint: 'customer/search-customer',
            optionLabel: 'nameCode',
            optionValue: 'code',
            payload: {
              sortBy: 'nameCode',
              sortOrder: 'asc'
            }
          }
        },
        {
          name: 'remark',
          label: 'Remark',
          placeholder: 'Remarks',
          colClass: 'col-span-3',
          config: {
            type: 'textarea',
            editable: true,
            validations: {
              pattern: '^[A-Za-z\\s.,\\-]*$'
            },
            errorMessages: {
              pattern: 'Remark can only contain letters, spaces, dots, commas, and hyphens'
            }
          },
          transformType: 'capitalize',
        }
      ]
    }
    if (master === 'oem') {
      return [
        {
          name: 'name',
          label: 'Name',
          placeholder: 'e.g., Honda Motors',
          colClass: 'col-span-3',
          config: {
            type: 'text',
            editable: true,
            required: true,
            validations: {
              required: true,
              pattern: '^[A-Za-z\\s]+$'
            },
            errorMessages: {
              required: 'OEM name is required',
              pattern: 'OEM name can only contain letters and spaces'
            }
          },
          transformType: 'capitalize',
        },
        {
          name: 'productId',
          label: 'Product',
          colClass: 'col-span-3',
          config: {
            type: 'select',
            editable: true,
            validations: {
              required: true
            },
            errorMessages: {
              required: 'Product is required'
            }
          },
          placeholder: 'Select Product',
          options: {
            type: 'dynamic',
            endpoint: 'itemGroup/search-itemGroup',
            payload: { sortBy: 'nameCode', sortOrder: 'asc' },
            optionLabel: 'nameCode',
            optionValue: 'id'
          },
        }
      ]
    }
    if (master === 'defaultComponent') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'action',
              label: 'Action',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a Action Type'
                }
              },
              placeholder: 'Select a Action type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Permission' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'codeValue'
              },
            },
            {
              name: 'componentId',
              label: 'Component Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a component'
                }
              },
              placeholder: 'Select a component',
              options: {
                type: 'dynamic',
                endpoint: 'component/search-component',
                payload: { page: 1, limit: 150, sortBy: 'componentName', sortOrder: 'asc' },
                optionLabel: 'componentName',
                optionValue: 'id'
              },
            }]
        }
      ]
    }
    if (master === 'branch') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'branchName',
              label: 'Branch Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-_\\./]+$'
                },
                errorMessages: {
                  required: 'Branch name is required',
                  pattern: 'Branch name can only contain letters, spaces, hyphens, underscores, and dots'
                }
              },
              placeholder: 'Enter Branch Name',
              transformType: 'capitalizeWithNumbers',
              specialCase: './-_'
            },
            {
              name: 'branchStatusId',
              label: 'Branch Status',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a branch status'
                }
              },
              placeholder: 'Select Branch Status',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'BranchStatus' }, sortBy: 'codeValue', sortOrder: 'asc' },
                responseTransform: (response: any) => {
                  return response.data?.data?.filter((status: any) => status.codeValue !== 'Close');
                },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'branchTypeId',
              label: 'Branch Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a branch type'
                }
              },
              placeholder: 'Select Branch Type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'BranchType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'branchOpenDate',
              label: 'Branch Open Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Branch open date is required'
                }
              },
              placeholder: 'Select Branch Open Date'
            },
            {
              name: 'branchManager',
              label: 'Branch Manager',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a branch manager'
                }
              },
              placeholder: 'Select Branch Manager',
              options: {
                type: 'dynamic',
                endpoint: 'user/search-user',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            }
          ]
        },
        {
          group: 'Address Information',
          fields: [
            {
              name: 'branchAddress1',
              label: 'Address Line 1',
              colClass: 'col-span-6',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  required: 'Address is required',
                  pattern: 'Address must be 5-100 characters and contain valid characters only'
                }
              },
              placeholder: 'e.g. 123 Main St, Apt 4B',
              specialCase: "-./#&, ()'",
            },
            {
              name: 'branchAddress2',
              label: 'Address Line 2',
              colClass: 'col-span-6',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: 'e.g. 12 Main St, Apt 4C',
              specialCase: "-./#&, ()'"
            },
            {
              name: 'stateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a state'
                }
              },
              placeholder: 'Select a State',
              options: {
                type: 'dynamic',
                endpoint: 'state/search-state',
                optionLabel: 'nameCode',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionValue: 'id'
              }
            },
            {
              name: 'cityId',
              label: 'City Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a city'
                }
              },
              placeholder: 'Select a city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: 'stateId',
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'postalCodeId',
              label: 'Postal Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select postal code'
                }
              },
              placeholder: 'Select postal Code',
              options: {
                type: 'dependent',
                endpoint: 'postalCode/search-postalCode',
                parentField: 'cityId',
                payload: {
                  include: { area: { orderBy: { code: 'asc' } } }
                },
                optionLabel: 'code',
                optionValue: 'id',
                responseTransform: (response: any) => {
                  const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                  return areas.sort((a: { code: string }, b: { code: string }) =>
                    a.code.localeCompare(b.code)
                  );
                }
              }
            },
          ]
        },
        {
          group: 'Geographic Information',
          fields: [
            {
              name: 'latitude',
              label: 'Latitude',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Latitude is required'
                }
              },
              placeholder: 'Enter Latitude'
            },
            {
              name: 'longitude',
              label: 'Longitude',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Longitude is required',
                }
              },
              placeholder: 'Enter Longitude'
            },
            {
              name: 'zoneId',
              label: 'Zone',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Zone is required',
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'zone/search-zone',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
              placeholder: 'Select Zone'
            }
          ]
        },
        {
          group: 'Contact Information',
          fields: [
            {
              name: 'contactPerson',
              label: 'Contact Person',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Contact person is required',
                  pattern: 'Contact person name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Contact Person Name'
            },
            {
              name: 'contactPhone',
              label: 'Contact Phone',
              colClass: 'col-span-3',
              type: 'text',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[6-9]\\d{9}$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  required: 'Phone number is required',
                  pattern: 'Phone number must start with 6, 7, 8, or 9',
                  minlength: 'Phone number must be exactly 10 digits',
                  maxlength: 'Phone number must be exactly 10 digits'
                }
              },
              transformType: 'numbers-only',
              placeholder: 'e.g. 9876543210',
            },
            {
              name: 'contactEmail',
              label: 'Contact Email',
              colClass: 'col-span-3',
              config: {
                type: 'email',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'

                },
                errorMessages: {
                  required: 'Contact email is required',
                  pattern: 'Please enter a valid email address'
                }
              },
              placeholder: 'Enter Contact Email'
            },

          ]
        },
        // {
        //   group: 'Billing Configuration',
        //   fields: [
        //     {
        //       name: 'billSeries',
        //       label: 'Bill Series',
        //       colClass: 'col-span-3',
        //       config: {
        //         type: 'text',
        //         editable: true,
        //         validations: {
        //           required: false,
        //           pattern: '^[A-Z0-9\\-]+$'
        //         },
        //         errorMessages: {
        //           required: 'Bill series is required',
        //           pattern: 'Bill series must contain only uppercase letters, numbers, and hyphens'
        //         }
        //       },
        //       transformType: 'uppercase',
        //       placeholder: 'Enter Bill Series'
        //     },
        //     {
        //       name: 'billFormat',
        //       label: 'Bill Format',
        //       colClass: 'col-span-3',
        //       config: {
        //         type: 'select',
        //         editable: true,
        //         validations: {
        //           required: false
        //         },
        //         errorMessages: {
        //           required: 'Please select a bill format'
        //         }
        //       },
        //       placeholder: 'Select Bill Format',
        //       options: {
        //         type: 'dynamic',
        //         endpoint: 'quick/search-generalCode',
        //         payload: { filters: { codeType: 'Bill Cr Format' }, sortBy: 'codeValue', sortOrder: 'asc' },
        //         optionLabel: 'codeValue',
        //         optionValue: 'codeValue'
        //       }
        //     },
        //     {
        //       name: 'creditNoteSeries',
        //       label: 'Credit Note Series',
        //       colClass: 'col-span-3',
        //       config: {
        //         type: 'text',
        //         editable: true,
        //         validations: {
        //           required: false,
        //           pattern: '^[A-Z0-9\\-]+$'
        //         },
        //         errorMessages: {
        //           required: 'Credit note series is required',
        //           pattern: 'Credit note series must contain only uppercase letters, numbers, and hyphens'
        //         }
        //       },
        //       transformType: 'uppercase',
        //       placeholder: 'Enter Credit Note Series',
        //       specialCase: '-'
        //     },
        //     {
        //       name: 'debitNoteSeries',
        //       label: 'Debit Note Series',
        //       colClass: 'col-span-3',
        //       config: {
        //         type: 'text',
        //         editable: true,
        //         validations: {
        //           required: false,
        //           pattern: '^[A-Z0-9\\-]+$'
        //         },
        //         errorMessages: {
        //           required: 'Debit note series is required',
        //           pattern: 'Debit note series must contain only uppercase letters, numbers, and hyphens'
        //         }
        //       },
        //       transformType: 'uppercase',
        //       placeholder: 'Enter Debit Note Series',
        //       specialCase: '-'
        //     },
        //     {
        //       name: 'crdrFormat',
        //       label: 'CR/DR Format',
        //       colClass: 'col-span-3',
        //       config: {
        //         type: 'select',
        //         editable: true,
        //         validations: {
        //           required: false
        //         },
        //         errorMessages: {
        //           required: 'Please select a CR/DR format'
        //         }
        //       },
        //       placeholder: 'Select CR/DR Format',
        //       options: {
        //         type: 'dynamic',
        //         endpoint: 'quick/search-generalCode',
        //         payload: { filters: { codeType: 'Bill Cr Format' }, sortBy: 'codeValue', sortOrder: 'asc' },
        //         optionLabel: 'codeValue',
        //         optionValue: 'codeValue'
        //       }
        //     }
        //   ]
        // }
      ];
    }
    if (master === 'ship-point') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'name',
              label: 'Ship Point Name',
              colClass: 'sm',
              config: {
                type: 'text',
                editable: false,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-_\\.]+$'
                },
                errorMessages: {
                  required: 'Name is required',
                  pattern: 'Name can only contain letters, numbers, spaces, hyphens, underscores, and dots'
                }
              },
              readOnly: true,
              transformType: 'capitalize',
              placeholder: 'Enter Name'
            },
            {
              name: 'typeId',
              label: 'Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a Type Id'
                }
              },
              placeholder: 'Select Type Id',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'ShipPointType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'additionalName',
              label: 'Name',
              colClass: 'col-span-3',
              showWhen: { noneOf: [{ field: 'typeId', value: 'd3989f88-4ea4-4f96-9474-c3709fa24c37' }, { field: 'typeId', value: '' }] },
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[A-Za-z0-9\\s\\-_\\.]+$'
                },
                errorMessages: {
                  required: 'Name is required',
                  pattern: 'Name can only contain letters, numbers, spaces, hyphens, underscores, and dots'
                }
              },
              readOnly: false,
              transformType: 'capitalizeWithNumbers',
              placeholder: 'Enter Name'
            },
            {
              name: 'consigneeType',
              label: 'Consignee Type',
              colClass: 'col-span-3',
              showWhen: { field: 'typeId', value: 'd3989f88-4ea4-4f96-9474-c3709fa24c37' },
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'Please select a consignee type'
                }
              },
              placeholder: 'Select Consignee Type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'ConsignorType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'codeValue'
              }
            },
            {
              name: 'dealerName',
              label: 'Dealer Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Za-z0-9\\s\\-_\\.]+$'
                },
                errorMessages: {
                  pattern: 'Dealer Name can only contain letters, numbers, spaces, hyphens, underscores, and dots'
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'Enter Dealer Name',
              showWhen: { field: 'consigneeType', value: 'DEALER' }
            },
            {
              name: 'customerId',
              label: 'Customer Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                }
              },
              placeholder: 'Select Customer Name',
              showWhen: { field: 'typeId', value: 'd3989f88-4ea4-4f96-9474-c3709fa24c37' },
              options: {
                type: 'dynamic',
                endpoint: 'customer/search-customer',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            }
          ]
        },
        {
          group: 'Address Information',
          fields: [
            {
              name: 'address1',
              label: 'Address Line 1',
              colClass: 'col-span-6',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[a-zA-Z0-9\\s,.\'#\\-\\/]{5,100}$'
                },
                errorMessages: {
                  required: 'Address is required',
                  pattern: 'Address must be 5-100 characters and contain valid characters only'
                }
              },
              placeholder: 'e.g. 123 Main St, Apt 4B',
              specialCase: "-./#&, ()'"
            },
            {
              name: 'address2',
              label: 'Address Line 2',
              colClass: 'col-span-6',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: 'e.g. 12 Main St, Apt 4C',
              specialCase: "-./#&, ()'"
            },
            {
              name: 'locationName',
              label: 'Location Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Location name is required',
                  pattern: 'Name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'stateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a state'
                }
              },
              placeholder: 'Select a State',
              options: {
                type: 'dynamic',
                endpoint: 'state/search-state',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'cityId',
              label: 'City Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a city'
                }
              },
              placeholder: 'Select a city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: 'stateId',
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'postalCodeId',
              label: 'Postal Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select postal code'
                }
              },
              placeholder: 'Select postal Code',
              options: {
                type: 'dependent',
                endpoint: 'postalCode/search-postalCode',
                parentField: 'cityId',
                payload: {
                  include: { area: { orderBy: { code: 'asc' } } }
                },
                optionLabel: 'code',
                optionValue: 'id',
                responseTransform: (response: any) => {
                  const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                  return areas.sort((a: { code: string }, b: { code: string }) =>
                    a.code.localeCompare(b.code)
                  );
                }
              }
            },
            {
              name: 'Geofencing',
              label: 'Geofencing Status',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'Please select a bill format'
                }
              },
              placeholder: 'Select Bill Format',
              options: [
                { label: 'YES', value: 'YES' },
                { label: 'NO', value: 'NO' },
                { label: 'NOT_REQUIRED', value: 'NOT_REQUIRED' }
              ],
            }
          ]
        },
        {
          group: 'Geographic Information',
          fields: [
            {
              name: 'latitude',
              label: 'Latitude',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: false
              },
              placeholder: 'Enter Latitude',
              specialCase: '.'
            },
            {
              name: 'longitude',
              label: 'Longitude',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: false
              },
              placeholder: 'Longitude',
              specialCase: '.'
            },
            {
              name: 'googleLocation',
              label: 'Google Maps Link',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false,
              },
              placeholder: 'Google Maps URL',
              readOnly: true,
              specialCase: `./-',;:`
            }

          ]
        },
        {
          group: 'Contact Information',
          fields: [
            {
              name: 'contactPerson',
              label: 'Contact Person',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Contact person is required',
                  pattern: 'Contact person name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Contact Person Name'
            },
            {
              name: 'contactPhone',
              label: 'Contact Phone',
              type: 'text',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[6-9]\\d{9}$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  required: 'Phone number is required',
                  pattern: 'Phone number must start with 6, 7, 8, or 9',
                  minlength: 'Phone number must be exactly 10 digits',
                  maxlength: 'Phone number must be exactly 10 digits'
                }
              },
              transformType: 'numbers-only',
              placeholder: 'e.g. 9876543210',
            },
            {
              name: 'contactEmail',
              label: 'Contact Email',
              colClass: 'col-span-3',
              config: {
                type: 'email',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'

                },
                errorMessages: {
                  required: 'Contact email is required',
                  pattern: 'Please enter a valid email address'
                }
              },
              placeholder: 'Enter Contact Email'
            }
          ]
        },

      ];
    }
    if (master === 'customer') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s.]+$'
                },
                errorMessages: {
                  required: 'User name is required',
                  pattern: 'Name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'companyTypeId',
              label: 'Company Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a Type'
                }
              },
              placeholder: 'Select a company type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Company' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'customerGroupId',
              label: 'Customer Group',
              colClass: 'col-span-3',
              type: 'select',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Customer Group is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'CustomerGroup' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
              placeholder: 'Select customer group',
            },
            {
              name: 'categoryId',
              label: 'Category',
              colClass: 'col-span-3',
              type: 'select',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Category is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Category' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
              placeholder: 'Select Category',
            },
            {
              name: 'panNo',
              label: 'PAN No.',
              colClass: 'col-span-3',
              type: 'text',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  minlength: 10,
                  maxlength: 10,
                  pattern: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
                },
                errorMessages: {
                  required: 'Pan No. is required',
                  pattern: 'PAN number must be in format: ABCDE1234F'
                }
              },
              transformType: 'uppercaseWithNumbers',
              placeholder: 'e.g. ABCDE1234F',
            },
            {
              name: 'tanNo',
              label: 'TAN No',
              colClass: 'col-span-3',
              type: 'text',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Z]{4}[0-9]{5}[A-Z]$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  minlength: 'TIN number must be exactly 11 digits',
                  required: 'Tan No. is required',
                  maxlength: 'TIN number must be exactly 11 digits'
                }
              },
              placeholder: 'e.g. AAAA99999A',
              transformType: 'uppercase'
            },
            {
              name: 'LOBId',
              label: 'LOB',
              colClass: 'col-span-3',
              type: 'select',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'LOB is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'LOB' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
              placeholder: 'Select LOB',
            },
            {
              name: 'salesPersonId',
              label: 'Sales Person',
              colClass: 'col-span-3',
              type: 'select',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Sales Person is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'user/search-user',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc',
                }
              },
              placeholder: 'Select Sales Person',
            },
            {
              name: 'accountManagerId',
              label: 'Account Manager',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Account Manager is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'user/search-user',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'Select Account Manager',
            },
            {
              name: 'website',
              label: 'Website',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  url: true
                },
                errorMessages: {
                  url: 'Please enter a valid Website',
                  required: 'Website is required'
                }
              },
              placeholder: 'https://www.abclogistics.com',
              specialCase: './,:'
            },
            {
              name: 'clientVendorCode',
              label: 'Client Vendor Code',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[A-Za-z0-9\\s\\-_\\./]+$' // allow alphanumeric, dash, underscore
                },
                errorMessages: {
                  pattern: 'Client Vendor Code can only contain letters, numbers, dash or underscore'
                }
              },
              placeholder: 'Enter Client Vendor Code',
              specialCase: `.-_/`,

            },
            {
              name: 'clientVendorRating',
              label: 'Client Vendor Rating',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: false,
                  min: 0,
                  max: 10 // assuming rating is from 0-5
                },
                errorMessages: {
                  min: 'Rating cannot be less than 0',
                  max: 'Rating cannot be more than 10'
                }
              },
              placeholder: 'Enter Rating '
            },
            {
              name: 'customerApiKey',
              label: 'Customer API Key',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[A-Za-z0-9\\-]+$' // alphanumeric + dash
                },
                errorMessages: {
                  pattern: 'API Key can only contain letters, numbers, and dash'
                }
              },
              placeholder: 'Enter API Key'
            },
            {
              name: 'creditLimit',
              label: 'Credit Limit',
              placeholder: 'e.g., 50000',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[0-9,]*$'
                },
                errorMessages: {
                  pattern: 'Credit Limit must be a valid number'
                }
              },
              transformType: 'number-with-commas'
            },
            {
              name: 'grRequired',
              label: 'Gr Required',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false,
                validations: {
                  required: false
                }
              }
            },
            {
              name: 'rateOnFirstGr',
              label: 'Rate On First Gr',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false,
                validations: {
                  required: false
                }
              }
            },
            {
              name: 'billingDateManual',
              label: 'Billing Date Manual',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false,
                validations: {
                  required: false
                }
              }
            },
            {
              name: 'blacklisted',
              label: 'Blacklisted',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false,
                validations: {
                  required: false
                }
              }
            },
            {
              name: 'supplementaryBillWithoutMainBill',
              label: 'Supplementary Bill Without Main Bill',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false,
                validations: {
                  required: false
                }
              }
            },
            {
              name: 'isRateChartLocked',
              label: 'Is Rate Chart Locked',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false,
                validations: {
                  required: false
                }
              }
            },
            {
              name: 'isCNSAddAllowed',
              label: 'Show Consignor-Consignee Add in BR',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false,
                validations: {
                  required: false
                }
              }
            },
            // New Tabular Field Configuration
            {
              name: 'contacts',
              label: 'Contact Details',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one contact detail is required'
                },
                // Tabular configuration
                tabular: {
                  columns: [
                    {
                      name: 'name',
                      label: 'Contact Name',
                      unique: true,
                      type: 'text',
                      validations: {
                        required: true
                      },
                      errorMessages: { required: 'Contact name is required' },
                      placeholder: 'Enter contact name'
                    },
                    {
                      name: 'phone',
                      label: 'Phone Number',
                      type: 'text',
                      unique: true,
                      config: {
                        type: 'text',
                        editable: true,
                        validations: {
                          required: true,
                          pattern: '^[6-9]\\d{9}$',
                          minlength: 10,
                          maxlength: 10
                        },
                        errorMessages: {
                          required: 'Phone number is required',
                          pattern: 'Phone number must start with 6, 7, 8, or 9',
                          minlength: 'Phone number must be exactly 10 digits',
                          maxlength: 'Phone number must be exactly 10 digits'
                        }
                      },
                      transformType: 'numbers-only',
                      placeholder: 'e.g. 9876543210',
                    },
                    {
                      name: 'email',
                      label: 'Email',
                      type: 'email',
                      unique: true,
                      validations: {
                        required: true,
                        pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'

                      },
                      errorMessages: {
                        required: 'Email is required',
                        pattern: 'Invalid email format'
                      },
                      placeholder: 'Enter email address'
                    },
                    {
                      name: 'role',
                      label: 'Designation',
                      type: 'text',
                      validations: { required: true },
                      errorMessages: { required: 'Role is required' },
                      placeholder: 'Enter designation'
                    }
                  ],
                  // Default data structure
                  defaultData: [],
                  // Table settings
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 10,
                  minRows: 0
                }
              },
            }
          ]
        },
        {
          group: 'Address Information',
          fields: [
            {
              name: 'address1',
              label: 'Address',
              colClass: 'col-span-3',

              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[a-zA-Z0-9\\s,.\'#\\-\\/]{5,100}$'
                },
                errorMessages: {
                  required: 'Address is required',
                  pattern: 'Address must be 5-100 characters and contain valid characters only'
                }
              },
              placeholder: 'e.g. 123 Main St, Apt 4B',
              specialCase: "-./#&, ()'"
            },
            {
              name: 'address2',
              label: 'Address 2',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: 'e.g. 12 Main St, Apt 4C',
              specialCase: "-./#&, ()'"
            },
            {
              name: 'countryId',
              label: 'Country Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a country'
                }
              },
              placeholder: 'Select a Country',
              options: {
                type: 'dynamic',
                endpoint: 'country/search-country',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'stateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a state'
                }
              },
              placeholder: 'Select a state',
              options: {
                type: 'dependent',
                endpoint: 'state/search-state',
                optionLabel: 'nameCode',
                optionValue: 'id',
                parentField: 'countryId',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'cityId',
              label: 'City Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a city'
                }
              },
              placeholder: 'Select a city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: 'stateId',
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'postalCodeId',
              label: 'Postal Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select postal code'
                }
              },
              placeholder: 'Select postal Code',
              options: {
                type: 'dependent',
                endpoint: 'postalCode/search-postalCode',
                parentField: 'cityId',
                payload: {
                  include: { area: { orderBy: { code: 'asc' } } }
                },
                optionLabel: 'code',
                optionValue: 'id',
                responseTransform: (response: any) => {
                  const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                  return areas.sort((a: { code: string }, b: { code: string }) =>
                    a.code.localeCompare(b.code)
                  );
                }
              }
            },
          ]
        },
        {
          group: 'Tax & Registration',
          fields: [
            // {
            //   name: 'gstRegistered',
            //   label: 'Gst Registered',
            //   colClass: 'col-span-3',
            //   config: {
            //     type: 'checkbox',
            //     editable: true
            //   }
            // },
            // {
            //   name: 'panNo',
            //   label: 'PAN No.',
            //   colClass: 'col-span-3',
            //   config: {
            //     type: 'text',
            //     editable: true,
            //     validations: {
            //       required: true,
            //       minlength: 10,
            //       maxlength: 10,
            //       pattern: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
            //     },
            //     errorMessages: {
            //       required: 'Pan No. is required',
            //       pattern: 'PAN number must be in format: ABCDE1234F'
            //     }
            //   },
            //   transformType: 'uppercaseWithNumbers',
            //   placeholder: 'e.g. ABCDE1234F',
            // },
            // {
            //   name: 'gstNo',
            //   label: 'GST No.',
            //   colClass: 'col-span-3',
            //   config: {
            //     type: 'text',
            //     editable: true,
            //     validations: {
            //       required: true,
            //       pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$'
            //     },
            //     errorMessages: {
            //       pattern: 'GST must be in format: 22AAAAA0000A1Z5',
            //       required: 'Gst No. is required',
            //     }
            //   },
            //   placeholder: 'e.g. 22AAAAA0000A1Z5',
            //   transformType: 'uppercaseWithNumbers',
            //   syncConfig: {
            //     sourceFields: ['stateId', 'panNo'],
            //     prefixBuilder: 'gstPrefix'
            //   },
            // },
            // {
            //   name: 'tanNo',
            //   label: 'TAN No',
            //   colClass: 'col-span-3',
            //   config: {
            //     type: 'text',
            //     editable: true,
            //     validations: {
            //       required: true,
            //       pattern: '^[A-Z]{4}[0-9]{5}[A-Z]$',
            //       minlength: 10,
            //       maxlength: 10
            //     },
            //     errorMessages: {
            //       minlength: 'TIN number must be exactly 11 digits',
            //       required: 'Tan No. is required',
            //       maxlength: 'TIN number must be exactly 11 digits'
            //     }
            //   },
            //   placeholder: 'e.g. AAAA99999A',
            //   transformType: 'uppercase'
            // },
            {
              name: 'cin',
              label: 'CIN',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$'
                },
                errorMessages: {
                  required: 'Cin No. is required',
                  pattern: 'CIN must be in format: L12345MH2020PLC123456'
                }
              },
              // showWhen: { field: 'gstRegistered', value: true },
              placeholder: 'e.g. L12345MH2020PLC123456',
              transformType: 'uppercaseWithNumbers'
            },
            {
              name: 'gstDetail',
              label: 'GST Details',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one packing material is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'address1',
                      label: 'Address',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {

                        editable: true,
                        validations: {
                          required: true,
                          pattern: '^[a-zA-Z0-9\\s,.\'#\\-\\/]{5,100}$'
                        },
                        errorMessages: {
                          required: 'Address is required',
                          pattern: 'Address must be 5-100 characters and contain valid characters only'
                        }
                      },
                      placeholder: 'e.g. 123 Main St, Apt 4B',
                      specialCase: "-./#&, ()'"
                    },
                    {
                      name: 'address2',
                      label: 'Address 2',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {

                        editable: true,
                        validations: {
                          pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                        },
                        errorMessages: {
                          pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                        }
                      },
                      placeholder: 'e.g. 12 Main St, Apt 4C',
                      specialCase: "-./#&, ()'"
                    },
                    {
                      name: 'stateId',
                      label: 'State Name',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {

                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Please select a state'
                        }
                      },
                      placeholder: 'Select a State',
                      options: {
                        type: 'dynamic',
                        endpoint: 'state/search-state',
                        optionLabel: 'nameCode',
                        // parentField: 'countryId',
                        optionValue: 'id',
                        payload: {
                          sortBy: 'nameCode',
                          sortOrder: 'asc'
                        }
                      }
                    },
                    {
                      name: 'gstNo',
                      label: 'GST No.',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {

                        editable: true,
                        validations: {
                          pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$'
                        },
                        errorMessages: {
                          pattern: 'GST must be in format: 22AAAAA0000A1Z5'
                        }
                      },
                      placeholder: 'e.g. 22AAAAA0000A1Z5',
                      transformType: 'uppercaseWithNumbers',
                      syncConfig: {
                        sourceFields: ['stateId', 'panNo'],
                        prefixBuilder: 'gstPrefix'
                      },
                    },


                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },
            {
              name: 'customerAddress',
              label: 'Customer Addresses',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one packing material is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'addressTypeId',
                      label: 'Address Type',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Address type  is required'
                        }
                      },
                      placeholder: 'Select Address type ',
                      options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        payload: { filters: { codeType: 'Address Type' }, sortBy: 'codeValue', sortOrder: 'asc' },
                        optionLabel: 'codeValue',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'address1',
                      label: 'Address',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {

                        editable: true,
                        validations: {
                          required: true,
                          pattern: '^[a-zA-Z0-9\\s,.\'#\\-\\/]{5,100}$'
                        },
                        errorMessages: {
                          required: 'Address is required',
                          pattern: 'Address must be 5-100 characters and contain valid characters only'
                        }
                      },
                      placeholder: 'e.g. 123 Main St, Apt 4B',
                      specialCase: "-./#&, ()'"
                    },
                    {
                      name: 'address2',
                      label: 'Address 2',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {

                        editable: true,
                        validations: {
                          pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                        },
                        errorMessages: {
                          pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                        }
                      },
                      placeholder: 'e.g. 12 Main St, Apt 4C',
                      specialCase: "-./#&, ()'"
                    },
                    {
                      name: 'countryId',
                      label: 'Country Code',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {

                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Please select a country'
                        }
                      },
                      placeholder: 'Select a Country',
                      options: {
                        type: 'dynamic',
                        endpoint: 'country/search-country',
                        optionLabel: 'nameCode',
                        payload: {
                          sortBy: 'nameCode',
                          sortOrder: 'asc'
                        },
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'stateId',
                      label: 'State Name',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {

                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Please select a state'
                        }
                      },
                      placeholder: 'Select a State',
                      options: {
                        type: 'dependent',
                        endpoint: 'state/search-state',
                        optionLabel: 'nameCode',
                        optionValue: 'id',
                        parentField: 'countryId',
                        payload: {
                          sortBy: 'nameCode',
                          sortOrder: 'asc'
                        }
                      }
                    },
                    {
                      name: 'cityId',
                      label: 'City Name',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {

                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Please select a city'
                        }
                      },
                      placeholder: 'Select a city',
                      options: {
                        type: 'dependent',
                        endpoint: 'city/search-city',
                        parentField: 'stateId', // <-- Add this line!
                        optionLabel: 'name',
                        optionValue: 'id',
                        payload: {
                          sortBy: 'name',
                          sortOrder: 'asc'
                        }
                      }
                    },
                    {
                      name: 'postalCodeId',
                      label: 'Postal Code',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {

                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Please select postal code'
                        }
                      },
                      placeholder: 'Select postal Code',
                      options: {
                        type: 'dependent',
                        endpoint: 'postalCode/search-postalCode',
                        parentField: 'cityId',
                        payload: {
                          include: { area: { orderBy: { code: 'asc' } } }
                        },
                        optionLabel: 'code',
                        optionValue: 'id',
                        responseTransform: (response: any) => {
                          const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                          return areas.sort((a: { code: string }, b: { code: string }) =>
                            a.code.localeCompare(b.code)
                          );
                        }
                      }
                    },
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },
          ]
        }
      ];
    }
    if (master === 'customerContract') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'contractName',
              label: 'Contract Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-_\\./]+$'
                },
                errorMessages: {
                  required: 'Contract name is required'
                }
              },
              specialCase: `.-_/`,
              placeholder: 'Name'
            },
            {
              name: 'contractDescription',
              label: 'Contract Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-_\\./]+$'
                },
                errorMessages: {
                  required: 'Contract Description is required'
                }
              },
              specialCase: `.-_/`,
              placeholder: 'Contract Description',
            },
            {
              name: 'customerProjectName',
              label: 'Customer Project Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-_\\./]+$'
                },
                errorMessages: {
                  required: 'Customer project name is required'
                }
              },
              specialCase: `.-_/`,
              placeholder: 'Customer Project Name',
            },
            {
              name: 'rfpNumber',
              label: 'RFP Number',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9!@#$%^&*()_+\\-={}\\[\\]|:;"\'<>,.?/~` ]+$'
                },
                errorMessages: {
                  required: 'RFP number is required'
                }
              },
              transformType: 'uppercaseWithNumbers',
              specialCase: `!@#$%^&*()_+-={}[]|:;"'<>,.?/~\` `,
              placeholder: 'RFP Number'
            },
            {
              name: 'rfpDate',
              label: 'RFP Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'RFP date is required'
                }
              },
              transformType: 'none',
              placeholder: 'RFP Date'
            },
            {
              name: 'categoryId',
              label: 'Category',
              colClass: 'col-span-3',
              type: 'select',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Category is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Category' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
              placeholder: 'Select Category',
            },
            {
              name: 'contractStartDate',
              label: 'Contract Start Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Contract start date is required'
                }
              },
              transformType: 'none',
              placeholder: 'Start Date'
            },
            {
              name: 'contractEndDate',
              label: 'Contract End Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Contract end date is required'
                }
              },
              transformType: 'none',
              placeholder: 'End Date'
            },
            {
              name: 'standardContract',
              label: 'Standard Contract',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false,
                validations: {
                  required: false
                }
              }
            },
            {
              name: 'customerId',
              label: 'Customer Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a customer'
                }
              },
              placeholder: 'Select a Customer',
              showWhen: { field: 'standardContract', value: false },
              options: {
                type: 'dynamic',
                endpoint: 'customer/search-customer',
                payload: { page: 1, limit: 50, sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'rateCharts',
              label: 'Rate Charts',
              colClass: 'col-span-3',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one rate chart is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'geoType',
                      label: 'Geo Type',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Geo type is required'
                        }
                      },
                      options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        payload: { filters: { codeType: 'Geo' }, sortBy: 'codeValue', sortOrder: 'asc' },
                        optionLabel: 'codeValue',
                        optionValue: 'codeValue'
                      },
                      placeholder: 'Select geo type',
                      syncKey: 'fromGeoType'
                    },
                    {
                      name: 'fromGeoName',
                      label: 'From Geo Name',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        type: 'select',
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'From geo name is required'
                        }
                      },
                      placeholder: 'Enter from location',
                      options: {
                        type: 'dependent',
                        parentField: 'geoType',
                        // Dynamic endpoints based on geo type selection
                        dynamicEndpoints: {
                          'State': {
                            endpoint: 'state/search-state',
                            optionLabel: 'nameCode',
                            optionValue: 'nameCode',
                            payload: {
                              sortBy: 'nameCode',
                              sortOrder: 'asc'
                            }
                          },
                          'City': {
                            endpoint: 'city/search-city',
                            optionLabel: 'name',
                            optionValue: 'name',
                            payload: {
                              sortBy: 'name',
                              sortOrder: 'asc'
                            }
                          },
                          'Country': {
                            endpoint: 'country/search-country',
                            optionLabel: 'nameCode',
                            optionValue: 'nameCode',
                            payload: {
                              sortBy: 'nameCode',
                              sortOrder: 'asc'
                            }
                          },
                        }
                      },
                    },
                    {
                      name: 'toGeoName',
                      label: 'To Geo Name',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'To geo name is required'
                        }
                      },
                      placeholder: 'Enter to location',
                      options: {
                        type: 'dependent',
                        parentField: 'geoType',
                        // Dynamic endpoints based on geo type selection
                        dynamicEndpoints: {
                          'State': {
                            endpoint: 'state/search-state',
                            optionLabel: 'nameCode',
                            optionValue: 'nameCode',
                            payload: {
                              sortBy: 'nameCode',
                              sortOrder: 'asc'
                            }
                          },
                          'City': {
                            endpoint: 'city/search-city',
                            optionLabel: 'name',
                            optionValue: 'name',
                            payload: {
                              sortBy: 'name',
                              sortOrder: 'asc'
                            }
                          },
                          'Country': {
                            endpoint: 'country/search-country',
                            optionLabel: 'nameCode',
                            optionValue: 'nameCode',
                            payload: {
                              sortBy: 'nameCode',
                              sortOrder: 'asc'
                            }
                          }
                        }
                      },
                    },
                    {
                      name: 'materialTypeId',
                      label: 'Material Type',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Material type is required'
                        }
                      },
                      options: {
                        type: 'dynamic',
                        endpoint: 'material/search-material',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      },
                      placeholder: 'Enter material type'
                    },
                    {
                      name: 'vehicleTypeId',
                      label: 'Vehicle Type',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Vehicle type is required'
                        }
                      },
                      options: {
                        type: 'dynamic',
                        endpoint: 'vehicleType/search-vehicleType',
                        payload: { sortBy: 'vehicleType', sortOrder: 'asc' },
                        optionLabel: 'vehicleType',
                        optionValue: 'id'
                      },
                      placeholder: 'Enter vehicle type'
                    },
                    {
                      name: 'serviceId',
                      label: 'Service',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Service is required'
                        }
                      },
                      options: {
                        type: 'dynamic',
                        endpoint: 'service/search-service',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      },
                      placeholder: 'Select service type'
                    },
                    {
                      name: 'subServiceId',
                      label: 'Sub Service',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      options: {
                        type: 'dependent',
                        parentField: 'serviceId',
                        parentKey: 'serviceMasterId',
                        endpoint: 'subService/search-subService',
                        payload: { sortBy: 'name', sortOrder: 'asc' },
                        optionLabel: 'name',
                        optionValue: 'id'
                      },
                      placeholder: 'Select sub service'
                    },
                    {
                      name: 'freightRate',
                      label: 'Freight Rate',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: {
                        editable: true,
                        validations: {
                          required: true,
                          min: 0
                        },
                        errorMessages: {
                          required: 'Freight rate is required',
                          min: 'Freight rate must be at least 0'
                        }
                      },
                      placeholder: 'Enter freight rate'
                    },
                    {
                      name: 'chargeTypeId',
                      label: 'Charge Type',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'charge type  is required'
                        }
                      },
                      placeholder: 'Select charge type ',
                      options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        payload: { filters: { codeType: 'ChargeType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                        optionLabel: 'codeValue',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'rateBasisCodeId',
                      label: 'Rate Basis',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Rate basis is required'
                        }
                      },
                      options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        payload: { filters: { codeType: 'RateBasisCode' }, sortBy: 'codeValue', sortOrder: 'asc' },
                        optionLabel: 'codeValue',
                        optionValue: 'id'
                      },
                      placeholder: 'Select rate basis',
                    },
                    {
                      name: 'startDate',
                      label: 'Start Date',
                      colClass: 'col-span-3',
                      type: 'date',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Start date is required'
                        }
                      },
                      errorMessages: {
                        inBetweenDateMin: 'Start date must be after contract start date',
                        inBetweenDateMax: 'Start date must be before contract end date'
                      },
                      inBetweenDate: {
                        minField: 'contractStartDate',
                        maxField: 'contractEndDate',
                        context: 'main' // reference main form fields
                      },
                      placeholder: 'Enter start date'
                    },
                    {
                      name: 'endDate',
                      label: 'End Date',
                      colClass: 'col-span-3',
                      type: 'date',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'End date is required'
                        }
                      },
                      errorMessages: {
                        inBetweenDateMin: 'End date must be after contract start date',
                        inBetweenDateMax: 'End date must be before contract end date'
                      },
                      inBetweenDate: {
                        minField: 'contractStartDate',
                        maxField: 'contractEndDate',
                        context: 'main'
                      },
                      placeholder: 'Enter end date'
                    }
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },
            {
              name: 'liabilities',
              label: 'Liabilities',
              colClass: 'col-span-3',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one liability is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'mainClauseCodeId',
                      label: 'Main Clause Code',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Main clause code is required'
                        }
                      },
                      placeholder: 'Select main clause code',
                      options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        payload: { filters: { codeType: 'MainClause' }, sortBy: 'codeValue', sortOrder: 'asc' },
                        optionLabel: 'codeValue',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'subClauseCodeId',
                      label: 'Sub Clause Code',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Sub clause code is required'
                        }
                      },
                      placeholder: 'Select sub clause code',
                      options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        payload: { filters: { codeType: 'SubClause' }, sortBy: 'codeValue', sortOrder: 'asc' },
                        optionLabel: 'codeValue',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'applicable',
                      label: 'Applicable',
                      colClass: 'col-span-1',
                      type: 'checkbox',
                      config: {
                        editable: true,
                        defaultValue: false,
                        validations: {
                          required: false
                        }
                      }
                    },
                    {
                      name: 'rate',
                      label: 'Rate (%)',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: {
                        editable: true,
                        validations: {
                          required: true,
                          min: 0,
                        },
                        errorMessages: {
                          required: 'Rate is required',
                          min: 'Rate must be at least 0%',
                        }
                      },
                      placeholder: 'Enter rate percentage'
                    },
                    {
                      name: 'rateUoMCodeId',
                      label: 'Rate UOM',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Rate UOM is required'
                        }
                      },
                      placeholder: 'Select rate UOM',
                      options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        payload: { filters: { codeType: 'RateUomCode' }, sortBy: 'codeValue', sortOrder: 'asc' },
                        optionLabel: 'codeValue',
                        optionValue: 'id'
                      },
                    },
                    {
                      name: 'clauseDetails',
                      label: 'Clause Details',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true
                      },
                      placeholder: 'Enter clause details'
                    }
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 10,
                  minRows: 0
                }
              }
            },
            {
              name: 'documents',
              label: 'Documents',
              colClass: 'col-span-12',
              config: {
                type: 'file-upload',
                editable: true,
                multipleFiles: true,
                fetchEndpoint: 'contract/details-contract', // Only the path!
                fetchPayload: { include: { attachments: true }, page: 1, limit: 25 },
                allowedFileTypes: ['.pdf', '.jpg', '.png'],
                groupByDocumentType: true,
                showDownload: true,
                showDelete: true,
                viewMode: 'both',
                documentTypeOptionsConfig: {
                  apiUrl: environment.baseUrl + 'quick/search-generalCode',
                  payload: { filters: { codeType: 'Category' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  labelField: 'codeValue',
                  valueField: 'id'
                },
              }
            }
          ]
        }
      ]
    }
    if (master === 'vendor') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'name',
              label: 'Vendor Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s&.,-]+$'
                },
                errorMessages: {
                  required: 'Vendor name is required',
                  pattern: 'Name can contain letters, numbers and basic symbols'
                }
              },
              placeholder: 'e.g. XYZ Logistics',
              transformType: 'capitalize'
            },
            {
              name: 'vendorTypes',
              label: 'Vendor Type',
              colClass: 'col-span-3',
              config: {
                type: 'multi-select',
                mappingIdKey: 'typeId',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Vendor type is required' }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'VendorType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
              placeholder: 'Select Vendor Type'
            },
            {
              name: 'contactPerson',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'User name is required',
                  pattern: 'Name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'mobile',
              label: 'Mobile',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[6-9]\\d{9}$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  required: 'Mobile number is required',
                  pattern: 'Mobile number must start with 6, 7, 8, or 9',
                  minlength: 'Mobile number must be exactly 10 digits',
                  maxlength: 'Mobile number must be exactly 10 digits'
                }
              },
              placeholder: 'e.g. 9876543210',
              transformType: 'numbers-only'
            },
            {
              name: 'email',
              label: 'Email',
              colClass: 'col-span-3',
              config: {
                type: 'email',
                editable: true,
                validations: {
                  required: true,
                  email: true,
                  pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'

                },
                errorMessages: {
                  required: 'Email address is required',
                  email: 'Please enter a valid email address',
                  pattern: 'Please enter a valid email address format'
                }
              },
              placeholder: 'e.g. user@example.com'
            },
            {
              name: 'accountId',
              label: 'Ledger',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'Please select a ledger'
                }
              },
              placeholder: 'Select a ledger',
              options: {
                type: 'dynamic',
                endpoint: 'accountMaster/search-account-master',
                payload: { page: 1, limit: 50, sortBy: 'accountLedgerName', sortOrder: 'asc' },
                optionLabel: 'accountLedgerName',
                optionValue: 'id'
              }
            },
            {
              name: 'paymentTermId',
              label: 'Payment Term',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'Payment term is required'
              },
              placeholder: 'Select Payment Term',
              options: {
                payload: {
                  sortBy: 'name', sortOrder: 'asc'
                },
                type: 'dynamic',
                endpoint: 'paymentTerm/search-paymentTerm',
                optionLabel: 'name',
                optionValue: 'id'
              }
            },
            {
              name: 'isErpIdCreated',
              label: 'Is ERP Id Created',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
          ]
        },
        {
          group: 'Address Details',
          fields: [
            {
              name: 'address1',
              label: 'Address 1',
              colClass: 'col-span-6',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  required: 'Address 1 is required',
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: 'e.g. 12 Main St, Apt 4C',
              specialCase: "./-',;:"
            },
            {
              name: 'address2',
              label: 'Address 2',
              colClass: 'col-span-6',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: 'e.g. 12 Main St, Apt 4C',
              specialCase: "./-',;:"
            },
            {
              name: 'countryId',
              label: 'Country Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a country'
                }
              },
              placeholder: 'Select a Country',
              options: {
                type: 'dynamic',
                endpoint: 'country/search-country',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'stateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a state'
                }
              },
              placeholder: 'Select a state',
              options: {
                type: 'dependent',
                endpoint: 'state/search-state',
                optionLabel: 'nameCode',
                optionValue: 'id',
                parentField: 'countryId',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'cityId',
              label: 'City Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a city'
                }
              },
              placeholder: 'Select a city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: 'stateId',
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'postalCodeId',
              label: 'Postal Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select postal code'
                }
              },
              placeholder: 'Select postal Code',
              options: {
                type: 'dependent',
                endpoint: 'postalCode/search-postalCode',
                parentField: 'cityId',
                payload: {
                  include: { area: { orderBy: { code: 'asc' } } }
                },
                optionLabel: 'code',
                optionValue: 'id',
                responseTransform: (response: any) => {
                  const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                  return areas.sort((a: { code: string }, b: { code: string }) =>
                    a.code.localeCompare(b.code)
                  );
                }
              }
            },
          ]
        },
        {
          group: 'Details',
          fields: [
            {
              name: 'panVerified',
              label: 'PAN Verified',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'panHolderName',
              label: 'PAN Holder Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true
              },
              placeholder: 'e.g. Ravi Kumar',
              transformType: 'capitalize'
            },
            {
              name: 'panNo',
              label: 'PAN Number',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$',
                  required: true
                },
                errorMessages: {
                  pattern: 'Invalid PAN (e.g. ABCDE1234F)',
                  required: 'PAN number is required'
                }
              },
              placeholder: 'e.g. ABCDE1234F',
              transformType: 'uppercaseWithNumbers',
            },
            {
              name: 'tanNo',
              label: 'TAN Number',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Z]{4}[0-9]{5}[A-Z]{1}$',
                  required: true
                },
                errorMessages: {
                  pattern: 'Invalid TAN (e.g. ABCD12345E)',
                  required: 'TAN number is required'
                }
              },
              placeholder: 'e.g. DELH12345F',
              transformType: 'uppercaseWithNumbers'
            },
            {
              name: 'aadharPanLinked',
              label: 'Aadhar-PAN Linked',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            // {
            //   name: 'numberOfVehicles',
            //   label: 'Number of Vehicles',
            //   colClass: 'col-span-3',
            //   config: {
            //     type: 'number',
            //     editable: true,
            //     validations: {
            //       pattern: '^[0-9]+$',
            //       min: 0,
            //     },
            //     errorMessages: {
            //       pattern: 'Enter a valid number',
            //       min: 'Number of vehicles cannot be negative',
            //     }
            //   },
            //   placeholder: 'e.g. 5'
            // },
            {
              name: 'vendorRatingId',
              label: 'Vendor Rating',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'VendorRating' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
              placeholder: 'Select Vendor Rating'
            },
            {
              name: 'tdsApplicable',
              label: 'TDS Applicable',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'bankDetails',
              label: 'Bank Details',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Bank details are mandatory to fill'
                },
                tabular: {
                  columns: [
                    {
                      name: 'bankNameId',
                      label: 'Bank Name',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Bank Name is required'
                        }
                      },
                      placeholder: 'Select bank name',
                      options: {
                        type: 'dynamic',
                        payload: {
                          filters: { codeType: 'BankName' },
                          sortBy: 'codeValue',
                          sortOrder: 'asc'
                        },
                        endpoint: 'quick/search-generalCode',
                        optionLabel: 'codeValue',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'ifscCode',
                      label: 'IFSC Code',
                      type: 'text',
                      validations: {
                        required: true,
                        pattern: '^[A-Z]{4}0[A-Z0-9]{6}$'
                      },
                      errorMessages: {
                        required: 'IFSC code is required',
                        pattern: 'Invalid IFSC Code (e.g. SBIN0001234)'
                      },
                      placeholder: 'e.g. SBIN0001234'
                    },
                    {
                      name: 'accountNumber',
                      label: 'Account Number',
                      type: 'text',
                      validations: {
                        required: true,
                        pattern: '^[0-9]{9,18}$'
                      },
                      errorMessages: {
                        required: 'Account number is required',
                        pattern: 'Account number must be 9–18 digits'
                      },
                      placeholder: 'Enter account number'
                    },
                    {
                      name: 'branchName',
                      label: 'Bank Branch Name',
                      type: 'text',
                      validations: {
                        required: true
                      },
                      errorMessages: {
                        required: 'Branch name is required'
                      },
                      placeholder: 'Enter branch name'
                    }
                  ],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true
                }
              }
            },
            {
              name: 'vendorBranches',
              label: 'Vendor Branches',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                tabular: {
                  columns: [
                    {
                      name: 'branchId',
                      label: 'Branch',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        }
                      },
                      placeholder: 'Select branch',
                      options: {
                        type: 'dynamic',
                        endpoint: 'location/search-location',
                        optionLabel: 'nameCode',
                        payload: {
                          sortBy: 'nameCode',
                          sortOrder: 'asc',
                        },
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'contactPerson',
                      label: 'Contact Person',
                      type: 'text',
                      placeholder: 'e.g. Ravi Kumar'
                    },
                    {
                      name: 'email',
                      label: 'Email',
                      type: 'email',
                      validations: {
                        required: true,
                        pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'

                      },
                      errorMessages: {
                        required: 'Email is required',
                        pattern: 'Invalid email format'
                      },
                      placeholder: 'e.g. ravikumar123@gmail.com'
                    },
                    {
                      name: 'mobile',
                      label: 'Mobile Number',
                      type: 'text',
                      validations: {
                        required: true,
                        pattern: '^[6-9][0-9]{9}$'
                      },
                      errorMessages: {
                        required: 'Mobile number is required',
                        pattern: 'Invalid mobile number (10 digits)'
                      },
                      placeholder: 'e.g. 9988776655'
                    },
                    {
                      name: 'stateId',
                      label: 'State Name',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {

                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Please select a state'
                        }
                      },
                      placeholder: 'Select a State',
                      options: {
                        type: 'dynamic',
                        endpoint: 'state/search-state',
                        optionLabel: 'nameCode',
                        optionValue: 'id',
                        payload: {
                          sortBy: 'nameCode',
                          sortOrder: 'asc'
                        }
                      }
                    },
                    {
                      name: 'gstNo',
                      label: 'GST No.',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$'
                        },
                        errorMessages: {
                          pattern: 'GST must be in format: 22AAAAA0000A1Z5'
                        }
                      },
                      placeholder: 'e.g. 22AAAAA0000A1Z5',
                      transformType: 'uppercaseWithNumbers',
                      syncConfig: {
                        sourceFields: ['stateId', 'panNo'],
                        prefixBuilder: 'gstPrefix'
                      },
                    },
                    {
                      name: 'gstVerified',
                      label: 'GST Verified',
                      colClass: 'col-span-1',
                      type: 'checkbox',
                      config: {
                        editable: true
                      }
                    },
                  ],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true
                }
              }
            }
          ]
        }
      ];
    }
    if (master === 'equipment') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Equipment name is required',
                  pattern: 'Name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'description',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Description is required',
                  pattern: 'Description can only contain letters and spaces'
                }
              },
              placeholder: 'Description',
              transformType: 'capitalize'
            }
          ]
        },

      ]
    }
    if (master === 'consignor-consignee') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Equipment name is required',
                  pattern: 'Name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'customerId',
              label: 'Customer Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a customer'
                }
              },
              placeholder: 'Select a Customer',
              options: {
                type: 'dynamic',
                endpoint: 'customer/search-customer',
                payload: { page: 1, limit: 50, sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'locationName',
              label: 'Location Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Location name is required',
                  pattern: 'Name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'address',
              label: 'Address',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: 'e.g. 12 Main St, Apt 4C',
              specialCase: `./-',;:`,
              transformType: 'Capitalize'
            },
            {
              name: 'stateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a state'
                }
              },
              placeholder: 'Select a State',
              options: {
                type: 'dynamic',
                endpoint: 'state/search-state',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'cityId',
              label: 'City Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a city'
                }
              },
              placeholder: 'Select a city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: 'stateId',
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'postalCodeId',
              label: 'Postal Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select postal code'
                }
              },
              placeholder: 'Select postal Code',
              options: {
                type: 'dependent',
                endpoint: 'postalCode/search-postalCode',
                parentField: 'cityId',
                payload: {
                  include: { area: { orderBy: { code: 'asc' } } }
                },
                optionLabel: 'code',
                optionValue: 'id',
                responseTransform: (response: any) => {
                  const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                  return areas.sort((a: { code: string }, b: { code: string }) =>
                    a.code.localeCompare(b.code)
                  );
                }
              }
            },
            {
              name: 'Geofencing',
              label: 'Geofencing',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select Geofencing'
                }
              },
              options: [
                { label: 'YES', value: 'YES' },
                { label: 'NO', value: 'NO' },
                { label: 'NOT_REQUIRED', value: 'NOT_REQUIRED' }
              ],
              placeholder: 'type'
            },
            {
              name: 'latitude',
              label: 'Latitude',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false
              },
              placeholder: 'Latitude',
              readOnly: true,
              specialCase: '.'
            },
            {
              name: 'longitude',
              label: 'Longitude',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false
              },
              placeholder: 'Longitude',
              readOnly: true,
              specialCase: '.'
            },
            {
              name: 'googleLocation',
              label: 'Google Maps Link',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false
              },
              placeholder: 'Google Maps URL',
              readOnly: true,
              specialCase: `./-',;:`
            }
          ]
        },
        {
          group: 'Contact Person Detail',
          fields: [
            {
              name: 'contactPerson',
              label: 'Contact Person Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Contact person name is required',
                  pattern: 'Name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'phone',
              label: 'Phone',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[6-9]\\d{9}$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  required: 'Phone number is required',
                  pattern: 'Phone number must start with 6, 7, 8, or 9',
                  minlength: 'Phone number must be exactly 10 digits',
                  maxlength: 'Phone number must be exactly 10 digits'
                }
              },
              transformType: 'numbers-only',
              placeholder: 'e.g. 9876543210',
            },
            {
              name: 'email',
              label: 'Email',
              colClass: 'col-span-3',
              config: {
                type: 'email',
                editable: true,
                validations: {
                  required: true,
                  email: true,
                  pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'

                },
                errorMessages: {
                  required: 'Email address is required',
                  email: 'Please enter a valid email address',
                  pattern: 'Please enter a valid email address format'
                }
              },
              placeholder: 'e.g. user@example.com',
            }
          ]
        }
      ]
    }
    if (master === 'payment-terms') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'name',
              label: 'Payment Term Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  required: 'Payment term name is required',
                  pattern: 'Name can only contain letters, numbers, spaces, commas, and hyphens'
                }
              },
              placeholder: 'Enter Payment Term Name',
              transformType: 'capitalWithNumber',
              specialCase: "-./#&, ()'"
            },
            {
              name: 'days',
              label: 'Number of Days',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 0,
                  max: 365
                },
                errorMessages: {
                  required: 'Please enter number of days',
                  min: 'Minimum 0 days',
                  max: 'Maximum 365 days'
                }
              },
              placeholder: 'e.g. 30'
            },
            {
              name: 'description',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()%&]+$'
                },
                errorMessages: {
                  required: 'Description is required',
                  pattern: 'Description can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: 'Enter Description',
              transformType: 'capitalWithNumber',
              specialCase: "-./#&, %()'"
            },
          ]
        }
      ];
    }
    if (master === 'material') {
      return [
        {
          group: 'Material Details',
          fields: [
            {
              name: 'materialName',
              label: 'Material Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s]+$'
                },
                errorMessages: {
                  required: 'Material name is required',
                  pattern: 'Only letters, numbers, and spaces allowed'
                }
              },
              placeholder: 'e.g. Gold Sheet',
              transformType: 'capitalize'
            },
            {
              name: 'Instruction',
              label: ' Instruction',
              colClass: 'col-span-3',
              config: {
                type: 'multi-select',
                mappingIdKey: 'instructionId',
                editable: true,
                validations: {
                },
                errorMessages: {
                  required: 'instruction is required'
                }
              },
              placeholder: 'Select Instruction',
              options: {
                type: 'dynamic',
                endpoint: 'instruction/search-instruction',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'hsnCodeId',
              label: 'HSN/SAC Code',
              placeholder: 'select code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'HSN/SAC code is required',
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'hsnCode/search-hsnCode',
                payload: {
                  sortBy: 'hsnSacCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'hsnSacCode',
                optionValue: 'id'
              }
            },
            {
              name: 'remarks',
              label: 'Remarks',
              colClass: 'col-span-3',
              config: {
                type: 'textarea',
                editable: true,
                validations: {
                  pattern: '^[A-Za-z0-9\\s,\\.\\-]*$'
                },
                errorMessages: {
                  pattern: 'Only letters, numbers, commas, periods, and hyphens allowed'
                }
              },
              placeholder: 'e.g. Lightweight Gold sheet',
              transformType: 'capitalize'
            }
          ]
        }
      ];
    }
    if (master === 'stationary') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'bookName',
              label: 'Book Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-]+$'
                },
                errorMessages: {
                  required: 'Book Name is required',
                  pattern: 'Only alphanumeric characters, spaces, and hyphens allowed'
                }
              },
              transformType: 'alphanumeric',
              placeholder: 'e.g. Customer Bill Book - Branch 101'
            },
            {
              name: 'bookTypeId',
              label: 'Book Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Book Type is required'
                }
              },
              placeholder: 'Select Book Type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'BookType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'bookForId',
              label: 'Book For',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Book For is required'
                }
              },
              placeholder: 'Select Book For',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'BookFor' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'branchId',
              label: 'Branch',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Branch is required'
                }
              },
              placeholder: 'Select Branch',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'partyId',
              label: 'Party',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              placeholder: 'Select Party (optional)',
              options: {
                type: 'dynamic',
                endpoint: 'billingParty/search-billingParty',
                optionLabel: 'name',
                optionValue: 'id',
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'natureId',
              label: 'Nature',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Nature is required'
                }
              },
              placeholder: 'Select Nature',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'BookNature' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            }
          ]
        },
        {
          group: 'Numbering & Format',
          fields: [
            {
              name: 'prefix',
              label: 'Prefix',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Z]{2,10}$'
                },
                errorMessages: {
                  required: 'Prefix is required',
                  pattern: 'Only uppercase letters (2–10) allowed'
                }
              },
              transformType: 'uppercase',
              placeholder: 'e.g. BR101'
            },
            {
              name: 'suffix',
              label: 'Suffix',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Z]{1,5}$'
                },
                errorMessages: {
                  pattern: 'Only uppercase letters (1–5) allowed'
                }
              },
              transformType: 'uppercase',
              placeholder: 'e.g. CB'
            },
            {
              name: 'startNumber',
              label: 'Start Number',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 1
                },
                errorMessages: {
                  required: 'Start Number is required',
                  min: 'Start Number must be at least 1'
                }
              },
              transformType: 'numbers-only',
              placeholder: 'e.g. 1'
            },
            {
              name: 'endNumber',
              label: 'End Number',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 1
                },
                errorMessages: {
                  required: 'End Number is required',
                  min: 'End Number must be at least 1'
                }
              },
              transformType: 'numbers-only',
              placeholder: 'e.g. 100'
            }
          ]
        },
        {
          group: 'Validity Period',
          fields: [
            {
              name: 'startDate',
              label: 'Start Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Start Date is required'
                }
              },
              placeholder: 'Select start date'
            },
            {
              name: 'endDate',
              label: 'End Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'End Date is required'
                }
              },
              placeholder: 'Select end date'
            }
          ]
        },
        {
          group: 'Status',
          fields: [
            {
              name: 'statusId',
              label: 'Status',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Status is required'
                }
              },
              placeholder: 'Select status',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'BookStatus' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            }
          ]
        }
      ];
    }
    if (master === 'service-network') {
      return [
        {
          group: 'Basic Route Details',
          fields: [
            {
              name: 'name',
              label: 'Network Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                template: '{{fromGeoName}} to {{toGeoName}} - {{serviceId}}-{{subServiceId}}',
                validations: { required: true },
                errorMessages: { required: 'Service Name is required' }
              },
              placeholder: 'e.g. Delhi-Mumbai Express'

            },
            {
              name: 'geoType',
              label: 'Geo Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'From geo type is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Geo' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'codeValue'
              },
              placeholder: 'Select geo type',
              syncKey: 'fromGeoType',

            },
            {
              name: 'fromGeoName',
              label: 'From Location ',
              colClass: 'col-span-3',
              config: {
                editable: true,
                type: 'select',
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'From geo name is required'
                },
              },
              syncKey: 'fromGeoName',

              placeholder: 'Enter from location',
              options: {
                type: 'dependent',
                parentField: 'geoType',
                // Dynamic endpoints based on geo type selection
                dynamicEndpoints: {
                  'State': {
                    endpoint: 'state/search-state',
                    optionLabel: 'nameCode',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'City': {
                    endpoint: 'city/search-city',
                    optionLabel: 'name',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'name',
                      sortOrder: 'asc'
                    },
                  },
                  'District': {
                    endpoint: 'district/search-district',
                    optionLabel: 'name',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'name',
                      sortOrder: 'asc'
                    },
                  },
                  'Country': {
                    endpoint: 'country/search-country',
                    optionLabel: 'nameCode',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'Suburb': {
                    endpoint: 'Suburb/search-Suburb',
                    optionLabel: 'nameCode',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'Subzone': {
                    endpoint: 'subzone/search-subZone',
                    optionLabel: 'nameCode',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'Zone': {
                    endpoint: 'zone/search-zone',
                    optionLabel: 'nameCode',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'Region': {
                    endpoint: 'region/search-region',
                    optionLabel: 'nameCode',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'Postalcode': {
                    endpoint: 'postalCode/search-postalCode',
                    responseTransform: (response: any) => {
                      const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                      return areas.sort((a: { code: string }, b: { code: string }) =>
                        a.code.localeCompare(b.code)
                      );
                    },
                    optionLabel: 'code',
                    optionValue: 'id',
                    payload: {
                      include: { area: true }
                    },
                  }
                }
              },
            },
            {
              name: 'toGeoName',
              label: 'To Location ',
              colClass: 'col-span-3',
              cantSame: "fromGeoName",
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'To geo name is required',
                  cantSame: 'from and to location cant be same'
                }
              },

              placeholder: 'Enter to location',
              options: {
                type: 'dependent',
                parentField: 'geoType',
                // Dynamic endpoints based on geo type selection
                dynamicEndpoints: {
                  'State': {
                    endpoint: 'state/search-state',
                    optionLabel: 'nameCode',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    }
                  },
                  'City': {
                    endpoint: 'city/search-city',
                    optionLabel: 'name',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'name',
                      sortOrder: 'asc'
                    }
                  },
                  'District': {
                    endpoint: 'district/search-district',
                    optionLabel: 'name',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'name',
                      sortOrder: 'asc'
                    }
                  },
                  'Country': {
                    endpoint: 'country/search-country',
                    optionLabel: 'nameCode',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    }
                  },
                  'Suburb': {
                    endpoint: 'Suburb/search-Suburb',
                    optionLabel: 'nameCode',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    }
                  },
                  'Subzone': {
                    endpoint: 'subzone/search-subZone',
                    optionLabel: 'nameCode',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    }
                  },
                  'Zone': {
                    endpoint: 'zone/search-zone',
                    optionLabel: 'nameCode',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    }
                  },
                  'Region': {
                    endpoint: 'region/search-region',
                    optionLabel: 'nameCode',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    }
                  },
                  'Postalcode': {
                    endpoint: 'postalCode/search-postalCode',
                    responseTransform: (response: any) => {
                      const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                      return areas.sort((a: { code: string }, b: { code: string }) =>
                        a.code.localeCompare(b.code)
                      );
                    },
                    optionLabel: 'code',
                    optionValue: 'id',
                    payload: {
                      include: { area: true }
                    },
                  }
                }
              },
            },
            {
              name: 'serviceId',
              label: 'Main Service',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Service is required' }
              },
              options: {
                type: 'dynamic',
                endpoint: 'service/search-service',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
              placeholder: 'Select main service'
            },
            {
              name: 'subServiceId',
              label: 'Sub Service',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              options: {
                type: 'dependent',
                endpoint: 'subService/search-subService',
                parentField: 'serviceId',
                parentKey: 'serviceMasterId',
                payload: { sortBy: 'name', sortOrder: 'asc' },
                optionLabel: 'name',
                optionValue: 'id'
              },
              placeholder: 'Select sub service '
            },
            {
              name: 'network',
              label: 'Transport Legs',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'At least one leg is required' },
                tabular: {
                  columns: [
                    {
                      name: 'routeId',
                      label: 'Route',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: { required: true },
                        errorMessages: { required: 'Route is required' }
                      },
                      options: {
                        type: 'dynamic',
                        endpoint: 'transportRoute/search-transport',
                        payload: {
                          sortBy: 'name',
                          sortOrder: 'asc'
                        },
                        optionLabel: 'name',
                        optionValue: 'id',
                        responseKey: 'transports'
                      },
                      placeholder: 'Select route',
                      linkKey: 'route'
                    },
                    {
                      name: 'from',
                      label: 'From  ',
                      colClass: 'col-span-3',
                      type: 'text',
                      linkedTo: 'route',
                      linkedField: 'fromGeoName',
                      config: {
                        editable: false,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'From geo name is required'
                        },
                      },
                      placeholder: 'Enter from location',
                      options: {
                        type: 'dependent',
                        parentField: 'fromGeoType',
                      },
                    },
                    {
                      name: 'to',
                      label: 'To  ',
                      colClass: 'col-span-3',
                      cantSame: "fromGeoName",
                      type: 'text',
                      linkedTo: 'route',
                      linkedField: 'toGeoName',
                      config: {
                        editable: false,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'To geo name is required',
                          cantSame: 'from and to location cant be same'
                        }
                      },
                      placeholder: 'Enter to location',
                      options: {
                        type: 'dependent',
                        parentField: 'fromGeoType',
                      },
                    },
                    {
                      name: 'mode',
                      label: 'Mode of Transport',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Mode of Transport is required'
                        }
                      },
                      placeholder: 'Select Mode of Transport',
                      options: {
                        type: 'dynamic',
                        payload: {
                          filters: { codeType: 'TransportModeId' },
                          sortBy: 'codeValue',
                          sortOrder: 'asc'
                        },
                        endpoint: 'quick/search-generalCode',
                        optionLabel: 'codeValue',
                        optionValue: 'codeValue'
                      }
                    },
                    {
                      name: 'transitTime',
                      label: 'Transit Time (hrs)',
                      type: 'number',
                      placeholder: 'e.g. 5',
                      linkedTo: 'route',
                      linkedField: 't_hrs',
                      config: {
                        editable: false,
                        validations: { required: true, min: 0 },
                        errorMessages: {
                          required: 'Transit time is required',
                          min: 'Must be ≥ 0'
                        }
                      }
                    }
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true
                }
              }
            }
          ]
        }
      ];
    }
    if (master === 'billing-party') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'name',
              label: 'Billing Party Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  required: 'Billing party name is required',
                  pattern: 'Only valid characters are allowed'
                }
              },
              placeholder: 'e.g. Ashish Logistics Pvt Ltd',
              specialCase: "-./#&, ()'",
              transformType: 'capitalize',
            },
            {
              name: 'customerCategory',
              label: 'Customer Category',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Customer category is required' }
              },
              placeholder: 'Select category',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'category' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'codeValue'
              },
            },
            {
              name: 'customerCode',
              label: 'Customer Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Customer code selection is required'
                }
              },
              linkKey: 'customer',
              options: {
                type: 'dynamic',
                endpoint: 'customer/search-customer',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc',
                  page: 1, limit: 500
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
              placeholder: 'Select Customer Code '
            },
            {
              name: 'customerId',
              label: 'customer Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false,
                validations: {
                  required: true,
                  pattern: '^.{2,50}$'
                },
                errorMessages: {
                  required: 'Customer is required',
                  pattern: 'Customer must be between 2 and 50 characters'
                }
              },
              transformType: 'capitalize',
              linkedTo: 'customer',     // Reference the linkKey from itemGroupId field
              linkedField: 'id', // The field from selected object to fill this field
              hidden: true,
              placeholder: 'Auto-filled from item group',
            },
            {
              name: 'customerAccountLedger',
              label: 'Customer Ledger',
              colClass: 'col-span-3',
              config: { type: 'text', editable: true },
              placeholder: 'e.g. Ledger-ASHISH-001',
              transformType: 'capitalize'
            },
            {
              name: 'billingBranchId',
              label: 'Billing Branch',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
              },
              placeholder: 'Select billing branch',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'billingPartyWithhold',
              label: 'Billing Party Withhold',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false
              }
            }
          ]
        },
        {
          group: 'Contact Information',
          fields: [
            {
              name: 'contactPerson',
              label: 'Contact Person',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
              },
              placeholder: 'e.g. Rahul Sharma',
              transformType: 'capitalize'
            },
            {
              name: 'role',
              label: 'Role',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
              },
              placeholder: 'e.g. Manager',
              transformType: 'capitalize'
            },
            {
              name: 'contactEmail',
              label: 'Email',
              colClass: 'col-span-3',
              config: {
                type: 'email',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'

                },
                errorMessages: {
                  required: 'Email is required',
                  pattern: 'Enter a valid email address'
                }
              },
              placeholder: 'e.g. rahul.sharma@example.com'
            },
            {
              name: 'contactPhone',
              label: 'Phone',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^\\+?[0-9\\-\\s]+$'
                },
                errorMessages: {
                  required: 'Phone number is required',
                  pattern: 'Enter a valid phone number'
                }
              },
              placeholder: 'e.g. 9876543210',
              transformType: 'numbers-only',
            }
          ]
        },
        {
          group: 'Address Information',
          fields: [
            {
              name: 'address1',
              label: 'Address Line 1',
              colClass: 'col-span-6',
              config: { type: 'text', editable: true },
              placeholder: 'e.g. 123, Industrial Area'
            },
            {
              name: 'address2',
              label: 'Address Line 2',
              colClass: 'col-span-6',
              config: { type: 'text', editable: true },
              placeholder: 'e.g. Near Logistic Hub',
              specialCase: "-./#&, ()'"
            },
            {
              name: 'countryId',
              label: 'Country Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a country'
                }
              },
              placeholder: 'Select a Country',
              options: {
                type: 'dynamic',
                endpoint: 'country/search-country',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'stateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a state'
                }
              },
              placeholder: 'Select a state',
              options: {
                type: 'dependent',
                endpoint: 'state/search-state',
                optionLabel: 'nameCode',
                optionValue: 'id',
                parentField: 'countryId',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'cityId',
              label: 'City Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a city'
                }
              },
              placeholder: 'Select a city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: 'stateId',
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'postalCodeId',
              label: 'Postal Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select postal code'
                }
              },
              placeholder: 'Select postal Code',
              options: {
                type: 'dependent',
                endpoint: 'postalCode/search-postalCode',
                parentField: 'cityId',
                payload: {
                  include: { area: { orderBy: { code: 'asc' } } }
                },
                optionLabel: 'code',
                optionValue: 'id',
                responseTransform: (response: any) => {
                  const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                  return areas.sort((a: { code: string }, b: { code: string }) =>
                    a.code.localeCompare(b.code)
                  );
                }
              }
            },
          ]
        },
        {
          group: 'Tax Information',
          fields: [
            {
              name: 'gstRegistered',
              label: 'GST Registered',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false
              }
            },
            {
              name: 'gstRate',
              label: 'GST Rate (%)',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: { min: 0 },
                errorMessages: { min: 'GST rate must be positive' }
              },
              placeholder: 'e.g. 18',
              showWhen: { field: 'gstRegistered', value: true }
            },
            {
              name: 'panNo',
              label: 'PAN No.',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  minlength: 10,
                  maxlength: 10,
                  pattern: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
                },
                errorMessages: {
                  pattern: 'PAN number must be in format: ABCDE1234F'
                }
              },
              showWhen: { field: 'gstRegistered', value: true },
              transformType: 'uppercaseWithNumbers',
              placeholder: 'e.g. ABCDE1234F',
            },
            {
              name: 'gstNo',
              label: 'GST No.',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$'
                },
                errorMessages: {
                  pattern: 'GST must be in format: 22AAAAA0000A1Z5'
                }
              },
              placeholder: 'e.g. 22AAAAA0000A1Z5',
              transformType: 'uppercaseWithNumbers',
              syncConfig: {
                sourceFields: ['stateId', 'panNo'],
                prefixBuilder: 'gstPrefix'
              },
              showWhen: { field: 'gstRegistered', value: true }
            },
            {
              name: 'tinNo',
              label: 'TIN No.',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[0-9]{11}$',
                  minlength: 11,
                  maxlength: 11
                },
                errorMessages: {
                  minlength: 'TIN number must be exactly 11 digits',
                  maxlength: 'TIN number must be exactly 11 digits'
                }
              },
              showWhen: { field: 'gstRegistered', value: true },
              placeholder: 'e.g. 98765432190',
              transformType: 'numbers-only'
            }
          ]
        },
        {
          group: 'Billing Configuration',
          fields: [
            {
              name: 'billSeries',
              label: 'Bill Series',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[A-Z0-9\\-]+$'
                },
                errorMessages: {
                  required: 'Bill series is required',
                  pattern: 'Bill series must contain only uppercase letters, numbers, and hyphens'
                }
              },
              transformType: 'uppercase',
              placeholder: 'Enter Bill Series'
            },
            {
              name: 'billFormat',
              label: 'Bill Format',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'Please select a bill format'
                }
              },
              placeholder: 'Select Bill Format',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Bill Cr Format' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'codeValue'
              }
            },
            {
              name: 'creditNoteSeries',
              label: 'Credit Note Series',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[A-Z0-9\\-]+$'
                },
                errorMessages: {
                  required: 'Credit note series is required',
                  pattern: 'Credit note series must contain only uppercase letters, numbers, and hyphens'
                }
              },
              transformType: 'uppercase',
              placeholder: 'Enter Credit Note Series',
              specialCase: '-'
            },
            {
              name: 'debitNoteSeries',
              label: 'Debit Note Series',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[A-Z0-9\\-]+$'
                },
                errorMessages: {
                  required: 'Debit note series is required',
                  pattern: 'Debit note series must contain only uppercase letters, numbers, and hyphens'
                }
              },
              transformType: 'uppercase',
              placeholder: 'Enter Debit Note Series',
              specialCase: '-'
            },
            {
              name: 'crdrFormat',
              label: 'CR/DR Format',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'Please select a CR/DR format'
                }
              },
              placeholder: 'Select CR/DR Format',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Bill Cr Format' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'codeValue'
              }
            }

          ]
        }
      ]
    }
    if (master === 'prefix') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'typeId',
              label: 'Document Type',
              type: 'select',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Please select a prefix type',
                },
              },
              placeholder: 'Select document Type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'DocumentType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
            },
            {
              name: 'prefix',
              label: 'Prefix',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Prefix name is required'
                },
              },
              placeholder: 'Name',
              transformType: 'capitalize',
            },
            {
              name: 'padding',
              label: 'Padding',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 1
                },
                errorMessages: {
                  required: 'Padding is required',
                  min: 'Padding must be at least 1'
                }
              },
              placeholder: 'Enter Padding',
            },
            {
              name: 'suffix',
              label: 'Suffix',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Enter Suffix',
              transformType: 'capitalize',
            },
            {
              name: 'day',
              label: 'Day',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false,
                }
              },
              showWhen: { field: 'julianDate', value: false },
              placeholder: 'Select Day',
              options: [
                { label: 'DD', value: 'DD' }
              ]
            },
            {
              name: 'month',
              label: 'Month',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Select Month',
              showWhen: { field: 'julianDate', value: false },
              options: [
                { label: 'MM', value: 'MM' },
                { label: 'MOM', value: 'MOM' }
              ]
            },
            {
              name: 'year',
              label: 'Year',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Select Year',
              options: [
                { label: 'YYYY', value: 'YYYY' },
                { label: 'YY', value: 'YY' },
              ],
              showWhen: { field: 'julianDate', value: false }
            },
            {
              name: 'julianDate',
              label: 'Julian Date',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
              },
            },
            {
              name: 'startNumber',
              label: 'Start Number',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 1
                },
                errorMessages: {
                  required: 'Start number is required',
                  min: 'Start number must be at least 1'
                }
              },
              placeholder: 'Enter Start Number',
            },
            {
              name: 'endNumber',
              label: 'End Number',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 1
                },
                errorMessages: {
                  required: 'End number is required',
                  min: 'End number must be at least 1'
                }
              },
              placeholder: 'Enter End Number',
            },
            {
              name: 'branch',
              label: 'Branch',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Select a branch code',
            },
          ],
        },
      ];
    }
    if (master === 'vehicle-type') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'vehicleType',
              label: 'Vahicle Type',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-_\\./]+$'
                },
                errorMessages: {
                  required: 'Vehicle type is required',
                  pattern: 'Vehicle type contain only alphabets numbers or hyphen'
                }
              },
              transformType: 'capitalWithNumbers',
              placeholder: 'Enter Vehicle Type',
              specialCase: '- ._/'
            },
            {
              name: 'capacity',
              label: 'Capacity',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Capacity is required'
                }
              },
              placeholder: 'e.g. 4',
              specialCase: '.'
            },
            {
              name: 'uom',
              label: 'UOM',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'UOM is required'
                }
              },
              placeholder: 'Select Uom',
              options: {
                type: 'dynamic',
                endpoint: 'uom/search-uom',
                payload: {
                  filters: { type: { codeValue: 'Weight' } },
                  sortBy: 'options',
                  sortOrder: 'asc'
                },
                optionLabel: 'label',
                optionValue: 'value',
                responseTransform: (response: any) => {
                  const options = response.data?.data?.flatMap((item: any) => item?.options || []) || [];
                  return options
                    .map((option: string) => ({
                      label: option,
                      value: option
                    }))
                    .sort((a: { label: string }, b: { label: string }) =>
                      a.label.localeCompare(b.label)
                    );
                }
              }
            },
            {
              name: 'statusId',
              label: 'Status',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Status is required'
                }
              },
              placeholder: 'Select Status',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Status' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
            },
            {
              name: 'vehicleTypeDesc',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  pattern: 'Description cannot contain numbers or special characters'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Description'
            },
          ]
        }
      ]
    }
    if (master === 'driver') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: "^[A-Za-z\\s]{3,100}$"
                },
                errorMessages: {
                  required: 'Name is required',
                  pattern: 'Name must contain only letters (e.g. Ravi Kumar)'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Name'
            },
            {
              name: 'dateOfBirth',
              label: 'DOB',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                minDate: new Date('1900-01-01'),
                maxDate: new Date(new Date().setFullYear(new Date().getFullYear() - 18)),
                validations: {
                  maxDate: new Date(new Date().setFullYear(new Date().getFullYear() - 18))
                },
                errorMessages: {
                  maxDate: 'You must be at least 18 years old'
                }
              },
              placeholder: 'DOB'
            },
            {
              name: 'mobile',
              label: 'Mobile Number',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: "^[6-9][0-9]{9}$"
                },
                errorMessages: {
                  required: 'Mobile number is required',
                  pattern: 'Enter a valid 10-digit Indian mobile number (e.g. 9876543210)'
                }
              },
              placeholder: 'Enter Mobile Number',
              transformType: 'numbers-only'
            },
            {
              name: 'alternateContact1',
              label: 'Alternate Contact 1',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: "^[6-9][0-9]{9}$"
                },
                errorMessages: {
                  pattern: 'Enter a valid contact number (e.g. 9876543210)'
                }
              },
              placeholder: 'Enter Alternate Contact Number',
              transformType: 'numbers-only'
            },
            {
              name: 'alternateContact2',
              label: 'Alternate Contact 2',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: "^[6-9][0-9]{9}$"
                },
                errorMessages: {
                  pattern: 'Enter a valid contact number (e.g. 9876543210)'
                }
              },
              placeholder: 'Enter Alternate Contact Number',
              transformType: 'numbers-only'
            }
          ]
        },
        {
          group: 'License Details',
          fields: [
            {
              name: 'licenseNumber',
              label: 'License Number',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: "^[A-Z]{2}[0-9]{2}[0-9]{4}[0-9]{7,8}$"
                },
                errorMessages: {
                  required: 'License number is required',
                  pattern: 'Enter a valid license number (e.g. MH1420110062821)'
                }
              },
              placeholder: 'Enter License Number',
              transformType: 'uppercaseWithNumbers'
            },
            {
              name: 'licenseVerified',
              label: 'License Verified',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'licenseTypeId',
              label: 'License Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: false },
                errorMessages: { required: 'Status is required' }
              },
              placeholder: 'Select Status',
              showWhen: { field: 'licenseVerified', value: true },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Vehicle Type' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'licenseIssueDate',
              label: 'License Issue Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: { required: false },
                errorMessages: { required: 'Issue date is required' }
              },
              placeholder: 'Select Issue Date',
              showWhen: { field: 'licenseVerified', value: true }
            },
            {
              name: 'licenseValidTill',
              label: 'License Valid Till',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: { required: false },
                errorMessages: { required: 'Expiry date is required' }
              },
              placeholder: 'Select Expiry Date',
              showWhen: { field: 'licenseVerified', value: true }
            },
            {
              name: 'licenseAuthority',
              label: 'License Authority',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: "^[A-Z]{2}[0-9]{1,2}$"
                },
                errorMessages: {
                  required: 'License authority is required',
                  pattern: 'Enter a valid license authority (e.g. DL02, HR01)'
                }
              },
              placeholder: 'Enter License Authority',
              specialCase: ',',
              transformType: 'uppercaseWithNumbers',
              showWhen: { field: 'licenseVerified', value: true }
            },
            {
              name: 'licenseAddress',
              label: 'License Address',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: "e.g. 123 Main St, Apt 4B",
              specialCase: "-./#&, ()'",
              showWhen: { field: 'licenseVerified', value: true }
            }
          ]
        },
        {
          group: 'Permanent Address Details',
          fields: [
            {
              name: 'permAddressLine1',
              label: 'Permanent Address 1',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: "e.g. 123 Main St, Apt 4B",
              specialCase: "-./#&, ()'"
            },
            {
              name: 'permAddressLine2',
              label: 'Permanent Address 2',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: "e.g. 123 Main St, Apt 4B",
              specialCase: "-./#&, ()'"
            },
            {
              name: 'permCountryId',
              label: 'Permanent Country',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              placeholder: 'Select a Permanent Country',
              options: {
                type: 'dynamic',
                endpoint: 'country/search-country',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'permStateId',
              label: 'State Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
              },
              placeholder: 'Select a Permanent State',
              options: {
                type: 'dependent',
                endpoint: 'state/search-state',
                optionLabel: 'nameCode',
                optionValue: 'id',
                parentField: { field: 'permCountryId', mapTo: 'countryId' },
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'permCityId',
              label: 'City Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              placeholder: 'Select a permanent city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: { field: 'permStateId', mapTo: 'stateId' },
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'permPincodeId',
              label: 'Postal Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
              },
              placeholder: 'Select postal Code',
              options: {
                type: 'dependent',
                endpoint: 'postalCode/search-postalCode',
                parentField: { field: 'permCityId', mapTo: 'cityId' },
                payload: {
                  include: { area: { orderBy: { code: 'asc' } } }
                },
                optionLabel: 'code',
                optionValue: 'id',
                responseTransform: (response: any) => {
                  const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                  return areas.sort((a: { code: string }, b: { code: string }) =>
                    a.code.localeCompare(b.code)
                  );
                }
              }
            },
          ]
        },
        {
          group: 'Temporary Address Details',
          fields: [
            {
              name: 'tempAddressLine1',
              label: 'Temporary Address 1',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: "e.g. 123 Main St, Apt 4B",
              specialCase: "-./#&, ()'"
            },
            {
              name: 'tempAddressLine2',
              label: 'Temporary Address 2',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: "e.g. 123 Main St, Apt 4B",
              specialCase: "-./#&, ()'"
            },
            {
              name: 'tempCountryId',
              label: 'Temporary Country',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              placeholder: 'Select a temporary Country',
              options: {
                type: 'dynamic',
                endpoint: 'country/search-country',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'tempStateId',
              label: 'Temporary State',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
              },
              placeholder: 'Select a Temporary State',
              options: {
                type: 'dependent',
                endpoint: 'state/search-state',
                optionLabel: 'nameCode',
                optionValue: 'id',
                parentField: { field: 'tempCountryId', mapTo: 'countryId' },
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
            },
            {
              name: 'tempCityId',
              label: 'Temporary City',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              placeholder: 'Select a temporary city',
              options: {
                type: 'dependent',
                endpoint: 'city/search-city',
                params: {},
                optionLabel: 'name',
                optionValue: 'id',
                parentField: { field: 'tempStateId', mapTo: 'stateId' },
                payload: {
                  sortBy: 'name',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'tempPincodeId',
              label: 'Postal Code',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
              },
              placeholder: 'Select postal Code',
              options: {
                type: 'dependent',
                endpoint: 'postalCode/search-postalCode',
                parentField: { field: 'tempCityId', mapTo: 'cityId' },
                payload: {
                  include: { area: { orderBy: { code: 'asc' } } }
                },
                optionLabel: 'code',
                optionValue: 'id',
                responseTransform: (response: any) => {
                  const areas = response.data?.data?.flatMap((postalCode: any) => postalCode?.area || []) || [];
                  return areas.sort((a: { code: string }, b: { code: string }) =>
                    a.code.localeCompare(b.code)
                  );
                }
              }
            },
          ]
        },
        {
          group: "Reference Details",
          fields: [
            {
              name: "reference1Name",
              label: "Reference 1 Name",
              colClass: "col-span-3",
              config: {
                type: "text",
                editable: true,
                validations: {
                  pattern: "^[A-Za-z\\s]+$"
                },
                errorMessages: {
                  pattern: "Name cannot contain numbers or special characters"
                }
              },
              transformType: "capitalize",
              placeholder: "Enter Reference 1 Name"
            },
            {
              name: "reference1Contact",
              label: "Reference 1 Contact",
              colClass: "col-span-3",
              config: {
                type: "text",
                editable: true,
                validations: {
                  pattern: "^[6-9]\\d{9}$",
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  pattern: "Mobile number must start with 6, 7, 8, or 9",
                  minlength: "Mobile number must be exactly 10 digits",
                  maxlength: "Mobile number must be exactly 10 digits"
                }
              },
              placeholder: "e.g. 9876543210",
              transformType: "numbers-only"
            },
            {
              name: "reference1Address",
              label: "Reference 1 Address",
              colClass: "col-span-3",
              config: {
                type: "text",
                editable: true,
                validations: {
                  pattern: "^[a-zA-Z0-9\\s,'\\-\\./#()&]+$"
                },
                errorMessages: {
                  pattern: "Address can only contain letters, numbers, spaces, and common punctuation"
                }
              },
              placeholder: "e.g. 123 Main St, Apt 4B",
              specialCase: "-./#&, ()'"
            },
            {
              name: "reference1EmpCode",
              label: "Reference 1 Employee Code",
              colClass: "col-span-3",
              config: {
                type: "text",
                editable: true,
                validations: {
                  pattern: "^[A-Za-z0-9\\-]+$"
                },
                errorMessages: {
                  pattern: "Employee Code can only contain letters, numbers, and hyphens"
                }
              },
              placeholder: "e.g. EMP-12345",
              transformType: "uppercase"
            },
            {
              name: "reference1Relation",
              label: "Reference 1 Relation",
              colClass: "col-span-3",
              config: {
                type: "text",
                editable: true,
                validations: {
                  pattern: "^[A-Za-z\\s]+$"
                },
                errorMessages: {
                  pattern: "Relation cannot contain numbers or special characters"
                }
              },
              placeholder: "e.g. Colleague, Friend, Relative",
              transformType: "capitalize"
            },
            {
              name: "reference2Name",
              label: "Reference 2 Name",
              colClass: "col-span-3",
              config: {
                type: "text",
                editable: true,
                validations: {
                  pattern: "^[A-Za-z\\s]+$"
                },
                errorMessages: {
                  pattern: "Name cannot contain numbers or special characters"
                }
              },
              transformType: "capitalize",
              placeholder: "Enter Reference 2 Name"
            },
            {
              name: "reference2Contact",
              label: "Reference 2 Contact",
              colClass: "col-span-3",
              config: {
                type: "text",
                editable: true,
                validations: {
                  pattern: "^[6-9]\\d{9}$",
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  pattern: "Mobile number must start with 6, 7, 8, or 9",
                  minlength: "Mobile number must be exactly 10 digits",
                  maxlength: "Mobile number must be exactly 10 digits"
                }
              },
              placeholder: "e.g. 9876543210",
              transformType: "numbers-only"
            },
            {
              name: "reference2Address",
              label: "Reference 2 Address",
              colClass: "col-span-3",
              config: {
                type: "text",
                editable: true,
                validations: {
                  pattern: "^[a-zA-Z0-9\\s,'\\-\\./#()&]+$"
                },
                errorMessages: {
                  pattern: "Address can only contain letters, numbers, spaces, and common punctuation"
                }
              },
              placeholder: "e.g. 456 Market Road, Suite 12",
              specialCase: "-./#&, ()'"
            },
            {
              name: "reference2EmpCode",
              label: "Reference 2 Employee Code",
              colClass: "col-span-3",
              config: {
                type: "text",
                editable: true,
                validations: {
                  pattern: "^[A-Za-z0-9\\-]+$"
                },
                errorMessages: {
                  pattern: "Employee Code can only contain letters, numbers, and hyphens"
                }
              },
              placeholder: "e.g. EMP-67890",
              transformType: "uppercase"
            },
            {
              name: "reference2Relation",
              label: "Reference 2 Relation",
              colClass: "col-span-3",
              config: {
                type: "text",
                editable: true,
                validations: {
                  pattern: "^[A-Za-z\\s]+$"
                },
                errorMessages: {
                  pattern: "Relation cannot contain numbers or special characters"
                }
              },
              placeholder: "e.g. Colleague, Friend, Relative",
              transformType: "capitalize"
            },
            {
              name: 'addressProofNo',
              label: 'Address Proof',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Address Proof'
            },

          ]
        },
        {
          group: 'Employment Details',
          fields: [
            {
              name: 'prevCompanyName',
              label: 'Previous Company Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  pattern: 'Previous company name cannot contain numbers'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'prevCompanyContactName',
              label: 'Previous Company Contact Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Za-z\\s\\.]+$'
                },
                errorMessages: {
                  pattern: 'Previous company contact name cannot contain numbers'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name',
              specialCase: '.'
            },
            {
              name: 'prevCompanyContactNumber',
              label: 'Previous Company Contact Number ',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[6-9]\\d{9}$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  pattern: 'Phone number must start with 6, 7, 8, or 9',
                  minlength: 'Phone number must be exactly 10 digits',
                  maxlength: 'Phone number must be exactly 10 digits'
                }
              },
              transformType: 'numbers-only',
              placeholder: 'e.g. 9876543210',
            },
            {
              name: 'prevCompanyAddress',
              label: 'Previous Company Address',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: "e.g. 123 Main St, Apt 4B",
              specialCase: "-./#&, ()'"
            },
            {
              name: 'employmentTypeId',
              label: 'Employment Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: false },
                errorMessages: { required: 'Employment Type is required' }
              },
              placeholder: 'Select Status',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Employment Type' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
          ]
        },
        {
          group: 'Gurantor Details',
          fields: [
            {
              name: 'guarantorName',
              label: 'Gurantor Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  pattern: 'Gurantor name cannot contain numbers or special characters'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Gurantor Name'
            },
            {
              name: 'guarantorContact',
              label: 'Gurantor Contact',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[6-9]\\d{9}$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  pattern: 'Mobile number must start with 6, 7, 8, or 9',
                  minlength: 'Mobile number must be exactly 10 digits',
                  maxlength: 'Mobile number must be exactly 10 digits'
                }
              },
              placeholder: 'e.g. 9876543210',
              transformType: 'numbers-only'
            },
            {
              name: 'guarantorAddress',
              label: 'Gurantor Address',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: "e.g. 123 Main St, Apt 4B",
              specialCase: "-./#&, ()'"
            }
          ]
        },
        {
          group: 'Assignment',
          fields: [
            {
              name: 'statusId',
              label: 'Status',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Status is required' }
              },
              placeholder: 'Select Status',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Status' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'assignedVehicleId',
              label: 'Assigned Vehicle',
              colClass: 'col-span-3',
              config: { type: 'select', editable: true },
              placeholder: 'Select Vehicle',
              validations: { required: true },
              errorMessages: { required: 'Assigned Vehicle is required' },
              options: {
                type: 'dynamic',
                endpoint: 'vehicle/search-vehicle',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            }
          ]
        }
      ]
    }
    if (master === 'vehicle') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'vehicleNumber',
              label: 'Vehicle Number',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{1,4}$'
                },
                errorMessages: {
                  required: 'Vehicle number is required',
                  pattern: 'e.g. DL01AB1234'
                }
              },
              transformType: 'uppercaseWithNumbers',
              placeholder: 'e.g. DL01AB1234',
              specialCase: '-'
            },
            {
              name: 'vehicleStatusId',
              label: 'Vehicle Status',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Vehicle status is required' }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Status' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
              placeholder: 'Select Vehicle Status'
            },
            {
              name: 'registrationDate',
              label: 'Registration Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Registration date required' }
              },
              placeholder: 'Registration Date'
            },
            {
              name: 'ownershipTypeId',
              label: 'Ownership Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Ownership Type is required' }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'OwnershipType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
              placeholder: 'Select Ownership Type'
            },
            {
              name: 'ownerName',
              label: 'Owner Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Owner name is required',
                  pattern: 'Name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'e.g. John Doe'
            },
            {
              name: 'vehicleTypeId',
              label: 'Vehicle Type',
              colClass: 'col-span-3',
              linkKey: 'vehicleType',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Vehicle type is required' }
              },
              options: {
                type: 'dynamic',
                endpoint: 'vehicleType/search-vehicleType',
                optionLabel: 'vehicleType',
                optionValue: 'id',
                payload: { sortBy: 'vehicleType', sortOrder: 'asc' }
              },
              placeholder: 'Select Vehicle Type'
            },
            {
              name: 'baseLocationId',
              label: 'Base Location',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a base location'
                }
              },
              placeholder: 'Select a base location',
              options: {
                type: 'dynamic',
                endpoint: 'shipPoint/search-shipPoint',
                payload: { page: 1, limit: 50, sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'segmentId',
              label: 'Segment',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Segment is required' }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Segment' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
              placeholder: 'e.g. Segment A'
            },
            {
              name: 'fleetTrafficId',
              label: 'Fleet Traffic',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Fleet Traffic is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'fleetTraffic/search-fleetTraffic',
                optionLabel: 'fleetTrafficName',
                payload: { sortBy: 'fleetTrafficName', sortOrder: 'asc' },
                optionValue: 'id'
              },
              placeholder: 'Select Fleet Traffic Name'
            },
            {
              name: 'fleetCoordinator',
              label: 'Fleet Coordinator',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: { pattern: '^[A-Za-z\\s]+$' },
                errorMessages: { pattern: 'Name can only contain letters and spaces' }
              },
              placeholder: 'e.g. John Doe',
              transformType: 'capitalize'
            },
            {
              name: 'capacityRcTon',
              label: 'Capacity (Ton)',
              colClass: 'col-span-3',
              linkedTo: 'vehicleType',
              linkedField: 'capacity',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 0,
                  max: 10000
                },
                errorMessages: {
                  required: 'Capacity is required',
                  min: 'Capacity cannot be negative',
                  max: 'Capacity seems too high'
                }
              },
              placeholder: 'e.g. 10'
            },
            {
              name: 'tareWeightTon',
              label: 'Tare Weight (Ton)',
              colClass: 'col-span-3',
              placeholder: 'e.g. 5',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 0,
                  max: 10000
                },
                errorMessages: {
                  required: 'Tare weight is required',
                  min: 'Tare weight cannot be negative',
                  max: 'Tare weight seems too high'
                }
              }
            },
            {
              name: 'goodsWeightAllowedTon',
              label: 'Goods Weight Allowed (Ton)',
              colClass: 'col-span-3',
              placeholder: 'e.g. 15',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 0,
                  max: 10000
                },
                errorMessages: {
                  required: 'Goods weight allowed is required',
                  min: 'Goods weight allowed cannot be negative',
                  max: 'Goods weight allowed seems too high'
                }
              }
            },
            {
              name: 'grossWeightAllowedTon',
              label: 'Gross Weight Allowed (Ton)',
              colClass: 'col-span-3',
              placeholder: 'e.g. 20',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  max: 10000,
                  required: true
                },
                errorMessages: {
                  required: 'Gross weight allowed is required',
                  min: 'Gross weight allowed cannot be negative',
                  max: 'Gross weight allowed seems too high'
                }
              }
            },
            {
              name: 'dimensions',
              label: 'Dimensions',
              colClass: 'col-span-3',
              placeholder: 'e.g. 6000',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  min: 0,
                  max: 10000
                },
                errorMessages: {
                  min: 'Dimensions cannot be negative',
                  max: 'Dimensions seems too high'
                }
              }
            },
            {
              name: 'totalTyres',
              label: 'Total Tyres',
              colClass: 'col-span-3',
              placeholder: 'e.g. 16',
              config: {
                type: 'number', editable: true,
                validations: {
                  min: 0,
                  max: 500
                },
                errorMessages: {
                  min: 'Total tyres cannot be negative',
                  max: 'Total tyres seems too high'
                }
              }
            },
            {
              name: 'ledgerAccountNumber',
              label: 'Ledger Account Number',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: { pattern: '^[A-Za-z0-9\\s]+$' },
                errorMessages: { pattern: 'Ledger account must be alphanumeric' }
              },
              transformType: 'numbers-only',
              placeholder: 'e.g. 123456789'
            },
            {
              name: 'make',
              label: 'Manufacturer',
              colClass: 'col-span-3',
              config: { type: 'text', editable: true },
              placeholder: 'e.g. Toyota',
              transformType: 'capitalize'
            },
            {
              name: 'modelNumber',
              label: 'Model Number',
              colClass: 'col-span-3',
              config: { type: 'text', editable: true },
              placeholder: 'e.g. Camry',
              transformType: 'capitalize'
            },
            {
              name: 'yearOfManufacturing',
              label: 'Year of Manufacturing',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: { pattern: '^(19|20)\\d{2}$' },
                errorMessages: { pattern: 'Year must be valid (e.g. 2022)' }
              },
              placeholder: 'e.g. 2022',
              transformType: 'numbers-only'
            },
            {
              name: 'chassisNumber',
              label: 'Chassis Number',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Chassis number is required' }
              },
              placeholder: 'Enter Chassis Number',
              transformType: 'uppercaseWithNumbers'
            },
            {
              name: 'engineNumber',
              label: 'Engine Number',
              colClass: 'col-span-3',
              config: { type: 'text', editable: true },
              placeholder: 'Enter Engine Number',
              transformType: 'uppercaseWithNumbers'
            },
            {
              name: 'emissionStandard',
              label: 'Emission Standard',
              colClass: 'col-span-3',
              config: { type: 'text', editable: true },
              placeholder: 'e.g. Euro 6'
            },
            {
              name: 'dealerName',
              label: 'Dealer Name',
              colClass: 'col-span-3',
              config: { type: 'text', editable: true },
              placeholder: 'Enter Dealer Name',
              transformType: 'capitalize'
            },
            {
              name: 'dealerType',
              label: 'Dealer Type',
              colClass: 'col-span-3',
              config: { type: 'text', editable: true },
              placeholder: 'Enter Dealer Type',
              transformType: 'capitalize'
            },
            {
              name: 'purchaseDate',
              label: 'Purchase Date',
              colClass: 'col-span-3',
              config: { type: 'date', editable: true },
              placeholder: 'Select Date'
            },
            {
              name: 'amcUpto',
              label: 'AMC Upto',
              colClass: 'col-span-3',
              config: { type: 'date', editable: true },
              placeholder: 'Select Date'
            },
            {
              name: 'hypothecated',
              label: 'Hypothecated',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true,
                defaultValue: false
              }
            },
            {
              name: 'isAC',
              label: 'AC Available',
              colClass: 'col-span-1',
              config: { type: 'checkbox', editable: true }
            },
            {
              name: 'gpsDevices',
              label: 'GPS Devices',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                tabular: {
                  columns: [
                    {
                      name: 'deviceType',
                      label: 'Device Type',
                      type: 'text',
                      required: true,
                      pattern: '^[A-Za-z0-9\\s-]{2,30}$',
                      errorMessage: 'Device Type should be 2-30 characters, letters/numbers only.',
                      specialCase: '-'
                    },
                    // {
                    //   name: 'gpsVendorCode',
                    //   label: 'Vendor Code',
                    //   type: 'text',
                    //   required: true,
                    //   pattern: '^[A-Z0-9]{3,10}$',
                    //   errorMessage: 'Vendor Code should be 3-10 uppercase letters/numbers.'
                    // },
                    // {
                    //   name: 'gpsVendorName',
                    //   label: 'Vendor Name',
                    //   type: 'text',
                    //   required: true,
                    //   pattern: '^[A-Za-z0-9\\s.&-]{2,50}$',
                    //   errorMessage: 'Vendor Name should be 2-50 characters, letters/numbers allowed.',
                    //   specialCase: '-'
                    // }
                    {
                      name: 'vendorId',
                      label: 'Vendor Name',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {

                        editable: true,
                        validations: { required: true },
                        errorMessages: { required: 'Vendor Name is required' }
                      },
                      options: {
                        type: 'dynamic',
                        endpoint: 'vendor/search-vendor',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      },
                      placeholder: 'Select Vendor Name'
                    }

                  ],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true
                }
              }
            },
            {
              name: 'insurances',
              label: 'Insurance',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                tabular: {
                  columns: [
                    {
                      name: 'insuranceVendorId',
                      label: 'Insurance Vendor',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: { required: true },
                        errorMessages: { required: 'Insurance Vendor is required' }
                      },
                      options: {
                        type: 'dynamic',
                        endpoint: 'vendor/search-vendor',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      },
                      placeholder: 'Select Insurance Vendor'
                    },
                    {
                      name: 'insuranceCompany',
                      label: 'Insurance Company',
                      type: 'text',
                      validations: { required: true, pattern: '^[A-Za-z\\s&.,-]{2,100}$' },
                      errorMessages: {
                        required: 'Insurance company is required',
                        pattern: 'Company name can only contain letters and basic symbols'
                      },
                      placeholder: 'Enter insurance company',
                      transformType: 'capitalize'
                    },
                    {
                      name: 'policyNumber',
                      label: 'Policy Number',
                      type: 'text',
                      validations: { required: true, pattern: '^[A-Za-z0-9-]{5,30}$' },
                      errorMessages: {
                        required: 'Policy number is required',
                        pattern: 'Policy number must be 5–30 characters (letters, numbers, - allowed)'
                      },
                      placeholder: 'e.g. POL12345',
                      transformType: 'uppercaseWithNumbers'
                    },
                    {
                      name: 'validFrom',
                      label: 'Valid From',
                      type: 'date',
                      validations: { required: false },
                      errorMessages: { required: 'Valid From date is required' },
                      placeholder: 'Select start date'
                    },
                    {
                      name: 'validUpto',
                      label: 'Valid Upto',
                      type: 'date',
                      validations: { required: false },
                      errorMessages: { required: 'Valid Upto date is required' },
                      placeholder: 'Select end date'
                    },
                    {
                      name: 'agentCode',
                      label: 'Agent Code',
                      type: 'text',
                      validations: { pattern: '^[A-Za-z0-9-]{3,20}$' },
                      errorMessages: { pattern: 'Agent code must be 3–20 alphanumeric characters' },
                      placeholder: 'Enter agent code (if any)',
                      transformType: 'uppercaseWithNumbers'
                    },
                    {
                      name: 'agentName',
                      label: 'Agent Name',
                      type: 'text',
                      validations: { pattern: '^[A-Za-z\\s]{2,50}$' },
                      errorMessages: { pattern: 'Agent name can only contain letters and spaces' },
                      placeholder: 'Enter agent name (if any)',
                      transformType: 'capitalize'
                    },
                    {
                      name: 'claimStatusId',
                      label: 'Claim Status',
                      type: 'select',
                      validations: { required: false },
                      options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        payload: { filters: { codeType: 'ClaimStatus' }, sortBy: 'codeValue', sortOrder: 'asc' },
                        optionLabel: 'codeValue',
                        optionValue: 'id'
                      },
                      placeholder: 'Select Claim Status'
                    },
                    {
                      name: 'lastClaimDate',
                      label: 'Last Claim Date',
                      type: 'date',
                      validations: {},
                      placeholder: 'Select date'
                    },
                    {
                      name: 'insuranceTypeId',
                      label: 'Insurance Type',
                      type: 'select',
                      validations: { required: true },
                      errorMessages: { required: 'Insurance type is required' },
                      options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        payload: { filters: { codeType: 'Insurance Type' }, sortBy: 'codeValue', sortOrder: 'asc' },
                        optionLabel: 'codeValue',
                        optionValue: 'id'
                      },
                      placeholder: 'Select Insurance Type'
                    }
                  ],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true
                }
              }
            },
            {
              name: 'ownershipHistories',
              label: 'Ownership Histories',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                tabular: {
                  columns: [
                    { name: 'ownerName', label: 'Owner', type: 'text' },
                    { name: 'ownershipStartDate', label: 'Start Date', type: 'date' },
                    { name: 'ownershipEndDate', label: 'End Date', type: 'date' }
                  ],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true
                }
              }
            },
            {
              name: 'preferredCustomers',
              label: 'Preferred Customers',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                tabular: {
                  columns: [
                    {
                      name: 'customerId',
                      label: 'Customer',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: { required: true },
                        errorMessages: { required: 'Customer is required' }
                      },
                      placeholder: 'Select Customer',
                      options: {
                        type: 'dynamic',
                        endpoint: 'customer/search-customer',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      }
                    }
                  ],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true
                }
              }
            }
          ]
        }
      ];
    }
    if (master === 'instruction') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'instructionTypeId',
              label: 'Instruction Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Instruction Type is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'InstructionType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
              placeholder: 'Select Instruction Type'
            },
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Instruction name is required',
                }
              },
              transformType: 'capitalize',
              specialCase: "-./#&, ()'",
              placeholder: 'Instruction Name'
            },
            {
              name: 'description',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Description is required',
                }
              },
              placeholder: 'Description of the instruction',
              transformType: 'capitalizeWithNumbers'
            }
          ]
        }
      ];
    }
    if (master === 'itemGroup') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'itemGroupName',
              label: 'Item Group Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^.{2,100}$'  // Adjust length as needed
                },
                errorMessages: {
                  required: 'Item Group name is required',
                  pattern: 'Item Group name must be between 2 and 100 characters'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Item Group Name'
            },
            {
              name: 'description',
              label: 'Description',
              colClass: 'col-span-6',
              config: {
                type: 'textarea',
                editable: true,
                validations: {
                  maxLength: 500
                },
                errorMessages: {
                  maxLength: 'Description cannot exceed 500 characters'
                }
              },
              placeholder: 'Description of the Item Group',
              transformType: 'capitalize'
            }
          ]
        },
        {
          group: 'Additional Information',
          fields: [
            {
              name: 'departmentId',
              label: 'Department',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Department is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'department/search-department', // ✅ replace with your actual API endpoint
                payload: {
                  sortBy: 'nameCode', // or 'departmentName' depending on your backend schema
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode', // ✅ what the user sees in the dropdown
                optionValue: 'id'    // ✅ what is stored in the form value
              },
              placeholder: 'Select Department'
            }

          ]
        }
      ];
    }
    if (master === 'itemSubGroup') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'itemSubGroupName',
              label: 'Item Sub Group Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^.{2,100}$'
                },
                errorMessages: {
                  required: 'Item Sub Group name is required',
                  pattern: 'Item Sub Group name must be between 2 and 100 characters'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Item Sub Group Name'
            },
            {
              name: 'itemGroupId',
              label: 'Item Group',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Item Group selection is required'
                }
              },
              linkKey: 'itemGroup',
              options: {
                type: 'dynamic',
                endpoint: 'itemGroup/search-itemGroup',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc',
                  include: { department: true }
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
              placeholder: 'Select Item Group'
            },
            {
              name: 'itemGroupDepartment',
              label: 'Department',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false,
                validations: {
                  required: true,
                  pattern: '^.{2,50}$'
                },
                errorMessages: {
                  required: 'Department is required',
                  pattern: 'Department must be between 2 and 50 characters'
                }
              },
              transformType: 'capitalize',
              linkedTo: 'itemGroup',     // Reference the linkKey from itemGroupId field
              linkedField: 'department.name', // The field from selected object to fill this field
              hidden: false,
              placeholder: 'Auto-filled from item group',
            },
            {
              name: 'itemGroupDesc',
              label: 'Item Group Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false,
                required: true,
              },
              placeholder: 'Auto-filled from item group',
              linkedTo: 'itemGroup',
              linkedField: 'description',
              hidden: false
            },
            {
              name: 'ledgerId',
              label: 'Ledger Account',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Ledger Account is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'accountMaster/search-account-master',
                payload: {
                  sortBy: 'accountLedgerName',
                  sortOrder: 'asc'
                },
                optionLabel: 'accountLedgerName',
                optionValue: 'id'
              },
              placeholder: 'Select Ledger Account'
            },


          ]
        }
      ];
    }
    if (master === 'department') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'hodId',
              label: 'HOD',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'Please select a HOD'
                }
              },
              placeholder: 'Select a HOD',
              options: {
                type: 'dynamic',
                endpoint: 'employee/search-employee',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'name',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Department name is required',
                  pattern: 'Department name must contain only letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Department Name'
            },
            {
              name: 'description',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  maxLength: 250
                },
                errorMessages: {
                  maxLength: 'Description cannot exceed 250 characters'
                }
              },
              placeholder: 'Enter Department Description',
              transformType: 'capitalize'
            }
          ]
        }
      ];
    }
    if (master === 'PR') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'prDate',
              label: 'PR Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                minDate: new Date(),
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Purchase Requisition date is required',
                }
              },
              placeholder: 'Select Date'
            },
            {
              name: 'departmentId',
              label: 'Department',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                linkKey: 'itemListId',
              },
              options: {
                type: 'dynamic',
                endpoint: 'department/search-department',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' }
              },
              placeholder: 'Select Department'
            },
            {
              name: 'needDate',
              label: 'Need Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                minDate: new Date(),
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Need date is required'
                }
              },
              placeholder: 'Select Date'
            },
            {
              name: 'priorityId',
              label: 'Select Priority',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Priority is required' }
              },
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Priority' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
              placeholder: 'Select Priority'
            },
            {
              name: 'requiredBranchId',
              label: 'Required Branch',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Required branch is required' }
              },
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' }
              },
              placeholder: 'Select required branch'
            },
            {
              name: 'remarks',
              label: 'Remarks',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9 ]+$'
                },
                errorMessages: {
                  required: 'Remarks are required',
                  pattern: 'Remarks must contain only letters,numbers and spaces'
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'Enter Remarks'
            },
            {
              name: 'itemGroupId',
              label: 'Item Group',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessage: {
                  required: 'Item group id required'
                }
              },
              placeholder: 'e.g., Spare',
              options: {
                type: 'dynamic',
                endpoint: 'itemGroup/search-itemGroup',
                optionLabel: 'nameCode',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionValue: 'id'
              }
            },
            {
              name: 'totalAmount',
              label: 'Total Amount',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: false
              },
              placeholder: 'Total Amount'
            },
            {
              name: 'prDetails',
              label: 'PR Details',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one purchase requisition details is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'itemSubGroupId',
                      label: 'Item Sub Group',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        }
                      },
                      placeholder: 'Select item sub group',
                      options: {
                        type: 'dependent',
                        parentField: 'itemGroupId',
                        endpoint: 'itemSubGroup/search-itemSubGroup',
                        payload: {
                          sortBy: 'nameCode',
                          sortOrder: 'asc'
                        },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'itemId',
                      label: 'Item',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Item code is required'
                        }
                      },
                      placeholder: 'Select an item code',
                      linkKey: 'item',
                      options: {
                        type: 'dependent',
                        parentField: 'itemSubGroupId',
                        endpoint: 'item/search-item',
                        payload: {
                          include: { preferredVendor: { select: { id: true, code: true, name: true } }, },
                          filters: { goodsService: { codeValue: "Goods" } },
                          sortBy: 'nameCode',
                          sortOrder: 'asc'
                        },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      },
                    },
                    {
                      name: 'itemCode',
                      label: 'Item Code',
                      colClass: 'col-span-3',
                      type: 'text',
                      placeholder: 'Auto-filled from item code',
                      linkedTo: 'item', // should match the item dropdown field name
                      linkedField: 'itemCode',
                      hidden: false,
                      config: {
                        editable: false
                      }
                    },
                    {
                      name: 'uom',
                      label: 'UOM',
                      colClass: 'col-span-3',
                      type: 'text',
                      placeholder: 'Auto-filled from item code',
                      linkedTo: 'item', // should match the item dropdown field name
                      linkedField: 'uom',
                      hidden: false,
                      config: {
                        editable: false
                      }
                    },
                    {
                      name: 'preferredVendorId',
                      label: 'Preferred Vendor',
                      colClass: 'col-span-3',
                      type: 'text',
                      placeholder: 'Auto-filled from item code',
                      linkedTo: 'item', // should match the item dropdown field name
                      linkedField: 'preferredVendorId',
                      hidden: true,
                      config: {
                        editable: false
                      }
                    },
                    {
                      name: 'qty',
                      label: 'Quantity',
                      type: 'number',
                      validations: {
                        required: true,
                        min: 1
                      },
                      errorMessages: {
                        required: 'Quantity is required',
                        min: 'Quantity must be at least 1',
                      },
                      placeholder: 'Enter qty'
                    },
                    {
                      name: 'estimatedCost',
                      label: 'Estimated Cost Per Unit',
                      type: 'number',
                      validations: { required: true, min: 1, pattern: '^[0-9]+(\\.[0-9]{1,2})?$' },
                      errorMessages: { required: 'Estimated cost is required', pattern: 'Enter a valid amount (up to 2 decimal places)', min: 'Estimated cost must be at least 1' },
                      placeholder: 'Enter Estimated Cost'
                    },
                    {
                      name: 'totalEstimatedCost',
                      label: 'Total Estimated Cost',
                      type: 'number',
                      config: { editable: false },
                      placeholder: 'Auto-calculated'
                    },
                    {
                      name: 'specifications',
                      label: 'Specification',
                      type: 'text',
                      validations: { required: false },
                      placeholder: 'Enter specification',
                      transformType: 'capitalizeWithNumbers'
                    },
                    {
                      name: 'justification',
                      label: 'Justification',
                      type: 'text',
                      validations: { required: false },
                      placeholder: 'Enter justification',
                      transformType: 'capitalizeWithNumbers'
                    },
                    {
                      name: 'remarks',
                      label: 'Remarks',
                      type: 'text',
                      validations: { required: false },
                      placeholder: 'Enter remarks',
                      transformType: 'capitalizeWithNumbers'
                    }
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },
          ]
        }
      ]
    }
    if (master === 'rfq') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'rfqDate',
              label: 'RFQ Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                minDate: new Date(),
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'RFQ Date is required'
                }
              },
              placeholder: 'RFQ Date'
            },
            {
              name: 'departmentId',
              label: 'Department',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'Delivery location is required'
              },
              placeholder: 'Select Department',
              options: {
                type: 'dynamic',
                endpoint: 'department/search-department',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' }
              },
            },
            {
              name: 'itemGroupId',
              label: 'Item Group',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessage: {
                  required: 'Item group id required'
                }
              },
              placeholder: 'e.g., Spare',
              options: {
                type: 'dynamic',
                endpoint: 'itemGroup/search-itemGroup',
                optionLabel: 'nameCode',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionValue: 'id'
              }
            },
            {
              name: 'deliveryLocationId',
              label: 'Delivery Location',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'Delivery location is required'
              },
              placeholder: 'Select Delivery Location',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' }
              },
            },
            {
              name: 'lastResponseDate',
              label: 'Last Response Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                minDate: new Date(),
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Last Response Date is required'
                }
              },
              placeholder: 'Last Response Date'
            },
            {
              name: 'rfqItem',
              label: 'RFQ Items Details',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one purchase requisition details is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'itemSubGroupId',
                      label: 'Item Sub Group',

                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        }
                      },
                      placeholder: 'Select item sub group',
                      options: {
                        type: 'dependent',
                        parentField: 'itemGroupId',
                        endpoint: 'itemSubGroup/search-itemSubGroup',
                        payload: {
                          sortBy: 'nameCode',
                          sortOrder: 'asc'
                        },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'itemId',
                      unique: true,
                      label: 'Item',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Item name is required'
                        }
                      },
                      placeholder: 'Select an item',
                      linkKey: 'item', // 🔑 This identifies related fields
                      options: {
                        type: 'dependent',
                        parentField: 'itemSubGroupId',
                        endpoint: 'item/search-item',
                        payload: {
                          filters: { goodsService: { codeValue: "Goods" } },
                          sortBy: 'nameCode',
                          sortOrder: 'asc'
                        },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      },
                    },
                    {
                      name: 'itemCode',
                      label: 'Item Code',
                      colClass: 'col-span-3',
                      type: 'text',
                      placeholder: 'Auto-filled from item code',
                      linkedTo: 'item',
                      linkedField: 'itemCode',
                      hidden: false,
                      config: {
                        editable: false
                      }
                    },
                    {
                      name: 'uom',
                      label: 'UOM',
                      colClass: 'col-span-3',
                      type: 'text',
                      placeholder: 'Auto-filled from item code',
                      linkedTo: 'item',
                      linkedField: 'uom',
                      hidden: false,
                      config: {
                        editable: false
                      }
                    },
                    {
                      name: 'itemDescription',
                      label: 'Description',
                      colClass: 'col-span-3',
                      type: 'text',
                      linkedTo: 'item',
                      linkedField: 'description',
                      config: {
                        validations: { required: true },
                        errorMessages: { required: 'Item description is required' },
                        editable: true
                      },
                      placeholder: 'Enter description',
                      transFormType: 'capitalize'
                    },
                    {
                      name: 'quantity',
                      label: 'Quantity',
                      colClass: 'col-span-3',
                      type: 'number',
                      validations: { required: true, min: 1 },
                      errorMessages: { required: 'Quantity is required', min: 'Quantity must be at least 1' },
                      placeholder: 'Enter qty'
                    },
                    {
                      name: 'expectedDeliveryDate',
                      label: 'Expected Delivery Date',
                      colClass: 'col-span-3',
                      type: 'date',
                      minDate: new Date(),
                      validations: { required: true },
                      errorMessages: { required: 'Expected Delivery Date is required' },
                      placeholder: 'Enter date'
                    },
                    {
                      name: 'specifications',
                      label: 'Specification',
                      colClass: 'col-span-3',
                      type: 'text',
                      validations: { required: false },
                      placeholder: 'Enter specification',
                      transFormType: 'capitalizeWithNumbers'
                    },
                    {
                      name: 'remarks',
                      label: 'Remarks',
                      colClass: 'col-span-3',
                      type: 'text',
                      validations: { required: false },
                      placeholder: 'Enter remarks',
                      transFormType: 'capitalizeWithNumbers'
                    },
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },
            {
              name: 'rfqSupplier',
              label: 'RFQ Supplier Details',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one purchase requisition details is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'vendorId',
                      label: 'Vendor',
                      colClass: 'col-span-3',
                      unique: true,
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                        errorMessages: {
                          required: 'Vendor code is required'
                        }
                      },
                      placeholder: 'Select an vendor code',
                      linkKey: 'vendor',
                      options: {
                        type: 'dynamic',
                        endpoint: 'vendor/search-vendor',
                        optionLabel: 'nameCode',
                        optionValue: 'id',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc', filters: {} }
                      },
                    },
                    {
                      name: 'vendorCode',
                      label: 'Vendor Code',
                      colClass: 'col-span-3',
                      type: 'text',
                      placeholder: 'Auto-filled from vendor code',
                      linkedTo: 'vendor',
                      linkedField: 'code',
                      hidden: true,
                      config: {
                        editable: false
                      }
                    },
                    {
                      name: 'vendorName',
                      label: 'Vendor Name',
                      colClass: 'col-span-3',
                      type: 'text',
                      placeholder: 'Auto-filled from vendor code',
                      linkedTo: 'vendor',
                      linkedField: 'name',
                      hidden: false,
                      config: {
                        editable: false
                      }
                    },
                    {
                      name: 'vendorAddress',
                      label: 'Vendor Address',
                      colClass: 'col-span-3',
                      type: 'text',
                      placeholder: 'Auto-filled from vendor code',
                      hidden: false,
                      linkedTo: 'vendor',
                      linkedField: 'address1',
                      config: {
                        editable: false
                      }
                    },
                    {
                      name: 'rfqSupplierName',
                      label: 'Contact Person Name',
                      type: 'text',
                      validations: {
                        required: true
                      },
                      errorMessages: { required: 'Contact name is required' },
                      placeholder: 'Enter contact name'
                    },
                    {
                      name: 'rfqSupplierPhone',
                      label: 'Contact Person Phone No',
                      type: 'text',
                      config: {
                        type: 'text',
                        editable: true,
                        validations: {
                          required: true,
                          pattern: '^[6-9]\\d{9}$',
                          minlength: 10,
                          maxlength: 10
                        },
                        errorMessages: {
                          required: 'Phone number is required',
                          pattern: 'Phone number must start with 6, 7, 8, or 9',
                          minlength: 'Phone number must be exactly 10 digits',
                          maxlength: 'Phone number must be exactly 10 digits'
                        }
                      },
                      transformType: 'numbers-only',
                      placeholder: 'e.g. 9876543210',
                    },
                    {
                      name: 'rfqSupplierEmail',
                      label: 'Contact Person Email',
                      type: 'email',
                      validations: {
                        required: true,
                        pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'

                      },
                      errorMessages: {
                        required: 'Email is required',
                        pattern: 'Invalid email format'
                      },
                      placeholder: 'Enter email address'
                    },
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            }
          ]
        },
        {
          group: 'Contact Person Details',
          fields: [
            {
              name: 'rfqContactName',
              label: 'Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Name is required',
                  pattern: 'Name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Name'
            },
            {
              name: 'rfqContactEmail',
              label: 'Email',
              colClass: 'col-span-3',
              config: {
                type: 'email',
                editable: true,
                validations: {
                  required: true,
                  email: true,
                  pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'

                },
                errorMessages: {
                  required: 'Email address is required',
                  email: 'Please enter a valid email address',
                  pattern: 'Please enter a valid email address format'
                }
              },
              placeholder: 'e.g. user@example.com',
            },
            {
              name: 'rfqContactPhone',
              label: 'Mobile',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[6-9]\\d{9}$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  required: 'Mobile number is required',
                  pattern: 'Mobile number must start with 6, 7, 8, or 9',
                  minlength: 'Mobile number must be exactly 10 digits',
                  maxlength: 'Mobile number must be exactly 10 digits'
                }
              },
              placeholder: 'e.g. 9876543210',
              transformType: 'numbers-only'
            }
          ]
        }
      ]
    }
    if (master === 'istnDispatch') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'fromLocationId',
              label: 'From Location',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'From location is required'
                }
              },
              placeholder: 'Select from location',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'toLocationId',
              label: 'To Location',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'To location is required'
                }
              },
              placeholder: 'Select to location',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'istnId',
              label: 'ISTN',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'ISTN is required'
                }
              },
              placeholder: 'Select ISTN',
              options: {
                type: 'dynamic',
                endpoint: 'internalStockTransfer/search-internalStockTransfer',
                payload: { sortBy: 'stnNo', sortOrder: 'asc' },
                optionLabel: 'stnNo',
                optionValue: 'id'
              }
            },
            {
              name: 'statusId',
              label: 'Status',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Status is required'
                }
              },
              placeholder: 'Select status',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'status' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            }
          ]
        },
        {
          group: 'Dates & Remarks',
          fields: [
            {
              name: 'stockTransferDate',
              label: 'Stock Transfer Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Stock transfer date is required'
                }
              },
              placeholder: 'Select date',
            },
            {
              name: 'dispatchDate',
              label: 'Dispatch Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: { required: true, }
              },
              placeholder: 'Select date',
            },
            {
              name: 'receiveDate',
              label: 'Receive Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {}
              },
              placeholder: 'Select date',
            },
            {
              name: 'reason',
              label: 'Reason',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Reason is required'
                }
              },
              placeholder: 'Enter reason for transfer'
            },
            {
              name: 'remarks',
              label: 'Remarks',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true
              },
              placeholder: 'Enter any remarks'
            },
            {
              name: 'ISTNDispatchDetail',
              label: 'Dispatch Items',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                tabular: {
                  columns: [
                    {
                      name: 'itemCode',
                      label: 'Item Code',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: { required: true },
                        errorMessages: {
                          required: 'Item code is required'
                        }
                      },
                      linkKey: 'itemCode',
                      placeholder: 'Select item code',
                      options: {
                        type: 'dynamic',
                        endpoint: 'item/search-item',
                        optionLabel: 'nameCode',
                        optionValue: 'itemCode',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' }
                      }
                    },
                    {
                      name: 'itemId',
                      label: 'Item id',
                      colClass: 'col-span-3',
                      type: 'text',
                      placeholder: 'Auto-filled from item code',
                      linkedTo: 'itemCode',        // 🔗 Link to itemCode via linkKey
                      linkedField: 'id', // The key from the selected object to use
                      hidden: true, // Hide this field from UI
                      config: {
                        editable: false
                      }
                    },
                    {
                      name: 'description',
                      label: 'Description',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {

                        editable: true,
                        validations: {
                          maxLength: 500
                        },
                        errorMessages: {
                          maxLength: 'Maximum 500 characters allowed'
                        }
                      },
                      placeholder: 'Enter Service Description'
                    },
                    {
                      name: 'itemGroupId',
                      label: 'Item Group',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: { required: true },
                        errorMessages: {
                          required: 'Item group is required'
                        }
                      },
                      placeholder: 'Select item group',
                      options: {
                        type: 'dynamic',
                        endpoint: 'itemGroup/search-itemGroup',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'itemSubGroupId',
                      label: 'Item Sub Group',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: { required: true },
                        errorMessages: {
                          required: 'Item sub group is required'
                        }
                      },
                      placeholder: 'Select item sub group',
                      options: {
                        type: 'dynamic',
                        endpoint: 'itemSubGroup/search-itemSubGroup',
                        payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'requestedQty',
                      label: 'Requested Quantity',
                      type: 'number',
                      validations: { required: true, min: 1 },
                      errorMessages: { required: 'Requested quantity is required' },
                      placeholder: 'Enter requested quantity'
                    },
                    {
                      name: 'dispatchedQty',
                      label: 'Dispatched Quantity',
                      type: 'number',
                      validations: { min: 0 },
                      errorMessages: { min: 'Dispatched quantity must be at least 0' },
                      placeholder: 'Enter dispatched quantity'
                    },
                    {
                      name: 'receivedQty',
                      label: 'Received Quantity',
                      type: 'number',
                      validations: { min: 0 },
                      errorMessages: { min: 'Received quantity must be at least 0' },
                      placeholder: 'Enter received quantity'
                    },
                    {
                      name: 'stockQty',
                      label: 'Stock Quantity',
                      type: 'number',
                      validations: { min: 0, required: true, },
                      errorMessages: { min: 'Stock quantity must be at least 0' },
                      placeholder: 'Enter Stock quantity'
                    },
                    {
                      name: 'uomId',
                      label: 'Unit of Measure',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: { required: true },
                        errorMessages: {
                          required: 'UOM is required'
                        }
                      },
                      placeholder: 'Select UOM',
                      options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        payload: { filters: { codeType: 'UOM' }, sortBy: 'codeValue', sortOrder: 'asc' },
                        optionLabel: 'codeValue',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'stockStatusId',
                      label: 'Stock Status',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: { required: true },
                        errorMessages: {
                          required: 'Stock status is required'
                        }
                      },
                      placeholder: 'Select stock status',
                      options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        payload: { filters: { codeType: 'Status' }, sortBy: 'codeValue', sortOrder: 'asc' },
                        optionLabel: 'codeValue',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'remarks',
                      label: 'Remarks',
                      type: 'text',
                      placeholder: 'Enter remarks'
                    }
                  ],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0,
                  defaultData: []
                }
              }
            }
          ]
        }
      ];
    }
    if (master === 'account-head') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'headName',
              label: 'Head Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Head name is required',
                  pattern: 'Head name cannot contain numbers or special characters'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Head Name'
            },
            {
              name: 'prefix',
              label: 'Prefix',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Prefix name is required',
                  pattern: 'Prefix cannot contain numbers or special characters'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Prefix'
            }
          ]
        }
      ]
    }
    if (master === 'account-group') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'accountHeadId',
              label: 'Account Head',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Account Head is required'
                }
              },
              placeholder: 'Select Account Head',
              options: {
                type: 'dynamic',
                endpoint: 'accountHead/search-account-head',
                payload: { sortBy: 'headName', sortOrder: 'asc' },
                optionLabel: 'headName',
                optionValue: 'id'
              }
            },
            {
              name: 'groupCode',
              label: 'Group Code',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9-]+$'
                },
                errorMessages: {
                  required: 'Group code is required',
                  pattern: 'Group code must be exactly 3 uppercase letters, a hyphen, and 3 digits (e.g., AST-001)'
                }
              },
              transformType: 'uppercase',
              placeholder: 'code',
              specialCase: '-'
            },
            {
              name: 'groupName',
              label: 'Group Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Group name is required',
                  pattern: 'Group name cannot contain numbers or special characters'
                }
              },
              placeholder: 'Enter Group Name',
              transformType: 'capitalize'
            }
          ]
        }
      ]
    }
    if (master === 'account-sub-group') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'accountHeadId',
              label: 'Account Head',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select an account head'
                }
              },
              placeholder: 'Select an Account Head',
              options: {
                type: 'dynamic',
                endpoint: 'accountHead/search-account-head',
                optionLabel: 'headName',
                optionValue: 'id',
                payload: { sortBy: 'headName', sortOrder: 'asc' }
              }
            },
            {
              name: 'accountGroupId',
              label: 'Account Group',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                },
                errorMessages: {
                  required: 'Please select an account group'
                }
              },
              placeholder: 'Select an Account Group',
              options: {
                type: 'dependent',
                endpoint: 'accountGroup/search-account-group',
                payload: { sortBy: 'groupName', sortOrder: 'asc' },
                optionLabel: 'groupName',
                optionValue: 'id',
                parentField: 'accountHeadId',
              }
            },
            {
              name: 'subGroupName',
              label: 'Sub Group Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Sub Group name is required',
                  pattern: 'Sub Group name cannot contain numbers or special characters'
                }
              },
              placeholder: 'Enter Sub Group Name',
              transformType: 'capitalize'
            }
          ]
        }
      ]
    }
    if (master === 'account') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'accountHeadId',
              label: 'Account Head',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select an account head'
                }
              },
              placeholder: 'Select an Account Head',
              options: {
                type: 'dynamic',
                endpoint: 'accountHead/search-account-head',
                optionLabel: 'headName',
                optionValue: 'id',
                payload: { sortBy: 'headName', sortOrder: 'asc' }
              }
            },
            {
              name: 'accountGroupId',
              label: 'Account Group',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                },
                errorMessages: {
                  required: 'Please select an account group'
                }
              },
              placeholder: 'Select an Account Group',
              options: {
                type: 'dependent',
                endpoint: 'accountGroup/search-account-group',
                payload: { sortBy: 'groupName', sortOrder: 'asc' },
                optionLabel: 'groupName',
                optionValue: 'id',
                parentField: 'accountHeadId',
              }
            },
            {
              name: 'accountSubGroupId',
              label: 'Account Sub Group',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Account Sub Group is required'
                }
              },
              placeholder: 'Select Account Sub Group',
              options: {
                type: 'dependent',
                endpoint: 'accountSubGroup/search-account-sub-group',
                payload: { sortBy: 'subGroupName', sortOrder: 'asc' },
                optionLabel: 'subGroupName',
                optionValue: 'id',
                parentField: 'accountGroupId',
              }
            },
            {
              name: 'branchId',
              label: 'Branch',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Branch is required'
                }
              },
              placeholder: 'Select Branch',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' }
              }
            },
            {
              name: 'tallyAccountName',
              label: 'Tally Account Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Tally account name is required',
                  pattern: 'Tally account name cannot contain numbers or special characters'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Tally Account Name'
            },

            {
              name: 'accountName',
              label: 'Account Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Account name is required',
                  pattern: 'Account name cannot contain numbers or special characters'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Account Name'
            },
            {
              name: 'accountLedgerName',
              label: 'Account Ledger Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s-]+$'
                },
                errorMessages: {
                  required: 'Account ledger name is required',
                  pattern: 'Account ledger name can only contain letters, spaces, and hyphens'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Account Ledger Name',
              specialCase: '-'

            },
            {
              name: 'accountLedgerGroup1Id',
              label: 'Account Group 1',
              colClass: 'col-span-3',
              cantSame: ['accountGroupId', 'accountLedgerGroup2Id', 'accountLedgerGroup3Id', 'accountLedgerGroup4Id'],
              config: {
                type: 'select',
                editable: true,
                validations: {
                },
                errorMessages: {
                  required: 'Please select an account group 1',
                  cantSame: 'This group has already been selected Please select a different group'
                }
              },
              placeholder: 'Select an Account Group 1',
              options: {
                type: 'dependent',
                endpoint: 'accountGroup/search-account-group',
                payload: { sortBy: 'groupName', sortOrder: 'asc' },
                optionLabel: 'groupName',
                optionValue: 'id',
                parentField: 'accountHeadId',
              }
            },
            {
              name: 'accountLedgerGroup2Id',
              label: 'Account Group 2',
              colClass: 'col-span-3',
              cantSame: ['accountGroupId', 'accountLedgerGroup1Id', 'accountLedgerGroup3Id', 'accountLedgerGroup4Id'],
              config: {
                type: 'select',
                editable: true,
                validations: {

                },
                errorMessages: {
                  required: 'Please select an account group 2',
                  cantSame: 'This group has already been selected Please select a different group'
                }
              },
              placeholder: 'Select an Account Group 2',
              options: {
                type: 'dependent',
                endpoint: 'accountGroup/search-account-group',
                payload: { sortBy: 'groupName', sortOrder: 'asc' },
                optionLabel: 'groupName',
                optionValue: 'id',
                parentField: 'accountHeadId',
              }
            },
            {
              name: 'accountLedgerGroup3Id',
              label: 'Account Group 3',
              colClass: 'col-span-3',
              cantSame: ['accountGroupId', 'accountLedgerGroup1Id', 'accountLedgerGroup2Id', 'accountLedgerGroup4Id'],
              config: {
                type: 'select',
                editable: true,
                validations: {
                },
                errorMessages: {
                  required: 'Please select an account group 3',
                  cantSame: 'This group has already been selected Please select a different group'
                }
              },
              placeholder: 'Select an Account Group 3',
              options: {
                type: 'dependent',
                endpoint: 'accountGroup/search-account-group',
                payload: { sortBy: 'groupName', sortOrder: 'asc' },
                optionLabel: 'groupName',
                optionValue: 'id',
                parentField: 'accountHeadId',
              }
            },
            {
              name: 'accountLedgerGroup4Id',
              label: 'Account Group 4',
              colClass: 'col-span-3',
              cantSame: ['accountGroupId', 'accountLedgerGroup1Id', 'accountLedgerGroup2Id', 'accountLedgerGroup3Id'],
              config: {
                type: 'select',
                editable: true,
                validations: {

                },
                errorMessages: {
                  required: 'Please select an account group 4',
                  cantSame: 'This group has already been selected Please select a different group'
                }
              },
              placeholder: 'Select an Account Group 4',
              options: {
                type: 'dependent',
                endpoint: 'accountGroup/search-account-group',
                payload: { sortBy: 'groupName', sortOrder: 'asc' },
                optionLabel: 'groupName',
                optionValue: 'id',
                parentField: 'accountHeadId',
              }
            },
            {
              name: 'accountLedger',
              label: 'Account Ledger',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s-]+$'
                },
                errorMessages: {
                  required: 'Account ledger is required',
                  pattern: 'Account ledger must be an alphabetic value'
                }
              },
              transformType: 'alphanumeric',
              placeholder: 'Enter Account Ledger',
              specialCase: '-'
            }
          ]
        }
      ]
    }
    if (master === 'store') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'storeName',
              label: 'Store Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-,]+$'
                },
                errorMessages: {
                  required: 'Store name is required',
                  pattern: 'Store name can only contain letters, spaces, hyphens, commas'
                }
              },
              placeholder: 'Enter Store Name',
              specialCase: ',/-_'
            },
            {
              name: 'locationId',
              label: 'Branch',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Branch is required'
                }
              },
              placeholder: 'Select Branch',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' }
              }
            },
            {
              name: 'contactPersonId',
              label: 'Contact Person',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select contact person'
                }
              },
              placeholder: 'Select Contact Person',
              options: {
                type: 'dynamic',
                endpoint: 'user/search-user',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' }
              }
            },
            {
              name: 'purpose',
              label: 'Purpose',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z\\s]+$'
                },
                errorMessages: {
                  required: 'Purpose is required',
                  pattern: 'Purpose cannot contain numbers or special characters'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Purpose'
            }
          ]
        }
      ]
    }
    if (master === 'workEngine') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'documentTypeId',
              label: 'Document Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Document Type is required'
                }
              },
              placeholder: 'Select Document Type',
              options: {
                type: 'dynamic',
                payload: { filters: { codeType: 'DocumentType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                endpoint: 'quick/search-generalCode',
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'levelId',
              label: 'Level',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Level is required'
                }
              },
              placeholder: 'Select Level',
              options: {
                type: 'dynamic',
                payload: { filters: { codeType: 'Level' }, sortBy: 'codeValue', sortOrder: 'asc' },
                endpoint: 'quick/search-generalCode',
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'fromValue',
              label: 'From Value',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 0
                },
                errorMessages: {
                  required: 'From Value is required',
                  min: 'Value cannot be negative'
                }
              },
              placeholder: 'Enter From Value'
            },
            {
              name: 'toValue',
              label: 'To Value',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true,
                  min: 0
                },
                errorMessages: {
                  required: 'To Value is required',
                  min: 'Value cannot be negative'
                }
              },
              placeholder: 'Enter To Value'
            },
            {
              name: 'departmentId',
              label: 'Department',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Department is required'
                }
              },
              placeholder: 'Select Department',
              options: {
                type: 'dynamic',
                endpoint: 'department/search-department',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' }
              }
            },
            {
              name: 'roleId',
              label: 'Role',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Role is required'
                }
              },
              placeholder: 'Select Role',
              options: {
                type: 'dynamic',
                endpoint: 'role/search-role',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' }
              }
            }
          ]
        }
      ]
    }
    if (master === 'po') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'poDate',
              label: 'PO Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                minDate: new Date(),
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'PO Date is required'
                }
              },
              placeholder: 'PO Date'
            },
            {
              name: 'branchId',
              label: 'Branch',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'Delivery location is required'
              },
              placeholder: 'Select Delivery Location',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' }
              },
            },
            {
              name: 'deliveryStoreId',
              label: 'Delivery Store',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'Store is required'
              },
              placeholder: 'Select Delivery Store',
              options: {
                type: 'dependent',
                parentField: { field: 'branchId', mapTo: 'locationId' },
                endpoint: 'store/search-store',
                optionLabel: 'storeName',
                optionValue: 'id',
                payload: { sortBy: 'storeName', sortOrder: 'asc' }
              },
            },
            {
              name: 'vendorId',
              label: 'Vendor',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Vendor selection is required'
                }
              },
              linkKey: 'vendor',
              options: {
                type: 'dynamic',
                endpoint: 'vendor/search-vendor',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
              placeholder: 'Select Vendor'
            },
            {
              name: 'vendorCode',
              label: 'Vendor Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false
              },
              transformType: 'capitalize',
              linkedTo: 'vendor',     // Reference the linkKey from vendorId field
              linkedField: 'name', // The field from selected object to fill this field
              hidden: false,
              placeholder: 'Auto-filled from vendor',
            },
            {
              name: 'vendoraddress',
              label: 'Vendor Address',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: { required: true, pattern: '^[A-Za-z0-9\\s\\-,/\.#]+$' },
                errorMessages: {
                  required: 'Vendor address is required',
                }
              },
              specialCase: ',.-#/\\ ',
              transformType: 'capitalizeWithNumbers',
              linkedTo: 'vendor',
              linkedField: 'address1',
              hidden: false,
              placeholder: 'Auto-filled from vendor',
            },
            {
              name: 'itemGroupId',
              label: 'Item Group',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Item group is required'
                }
              },
              placeholder: 'e.g., Spare',
              options: {
                type: 'dynamic',
                endpoint: 'itemGroup/search-itemGroup',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode', sortOrder: 'asc'
                }
              }
            },
            {
              name: 'itemNatureId',
              label: 'Item Nature',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'Item nature is required'
              },
              placeholder: 'Select Item Nature',
              options: {
                payload: {
                  filters: { codeType: 'GoodsService' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'expectedDeliveryDate',
              label: 'Expected Delivery Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                minDate: new Date(),
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Expected Delivery Date is required'
                }
              },
              placeholder: 'Expected Delivery Date'
            },
            {
              name: 'actualDeliveryDate',
              label: 'Actual Delivery Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                minDate: new Date(),
                validations: {
                  required: false
                }
              },
              placeholder: 'Actual Delivery Date'
            },
            {
              name: 'paymentTermId',
              label: 'Payment Term',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'Payment term is required'
              },
              placeholder: 'Select Payment Term',
              options: {
                payload: {
                  sortBy: 'name', sortOrder: 'asc'
                },
                type: 'dynamic',
                endpoint: 'paymentTerm/search-paymentTerm',
                optionLabel: 'name',
                optionValue: 'id'
              }
            },
            {
              name: 'poAmount',
              label: 'PO Amount',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: false,
              },
              placeholder: 'Amount Will be auto-calculated',
              validations: {
                required: false,
                pattern: '^[0-9]+(\\.[0-9]{1,2})?$',
              },
              specialCase: '.'
            },
            {
              name: 'paymentModeId',
              label: 'Payment Mode',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'Payment mode is required'
              },
              placeholder: 'Select Payment Mode',
              options: {
                payload: {
                  filters: { codeType: 'Payment Mode' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'deliveryModeId',
              label: 'Delivery Mode',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'Delivery mode is required'
              },
              placeholder: 'Select Delivery Mode',
              options: {
                payload: {
                  filters: { codeType: 'Delivery Mode' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'poPaymentStatusId',
              label: 'PO Payment Status',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'PO Payment Status is required'
              },
              placeholder: 'Select PO Payment Status',
              options: {
                payload: {
                  filters: { codeType: 'PO Payment Status' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'remarks',
              label: 'Remarks',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
              },
              validations: {
                required: false,
                maxLength: 500
              },
              errorMessages: {
                maxLength: 'Remarks cannot exceed 500 characters'
              },
              placeholder: 'Enter Remarks',
              transformType: 'capitalize'
            },
            {
              name: 'PODetails',
              label: 'PO Details',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one purchase order details is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'srNumber',
                      label: 'Sr. No.',
                      colClass: 'col-span-3',
                      type: 'number',
                      placeholder: 'Enter Sr No',
                      hidden: true
                    },
                    {
                      name: 'itemSubGroupId',
                      label: 'Item Sub Group',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        }
                      },
                      placeholder: 'Select item sub group',
                      options: {
                        type: 'dependent',
                        parentField: 'itemGroupId',
                        endpoint: 'itemSubGroup/search-itemSubGroup',
                        payload: {
                          sortBy: 'nameCode',
                          sortOrder: 'asc'
                        },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'itemId',
                      label: 'Item',
                      colClass: 'col-span-3',
                      unique: true,
                      type: 'select',
                      config: {
                        editable: true,
                        validations: { required: true },
                        errorMessages: { required: 'Item code is required' }
                      },
                      placeholder: 'Select an item',
                      linkKey: 'item',
                      options: {
                        type: 'dependent',
                        parentField: 'itemSubGroupId',
                        endpoint: 'item/search-item',
                        payload: { include: { hsnSacCode: { select: { hsnSacCode: true, gstRate: true } } }, sortBy: 'nameCode', sortOrder: 'asc' },
                        optionLabel: 'nameCode',
                        optionValue: 'id'
                      }
                    },
                    {
                      name: 'itemCode',
                      label: 'Item Code',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: { editable: false },
                      placeholder: 'Auto-filled from item code',
                      linkedTo: 'item',
                      linkedField: 'itemCode',
                      hidden: true
                    },
                    {
                      name: 'itemName',
                      label: 'Item Name',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: { editable: false },
                      placeholder: 'Auto-filled from item code',
                      linkedTo: 'item',
                      linkedField: 'itemName',
                      hidden: true
                    },
                    {
                      name: 'Uom',
                      label: 'UOM',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: { editable: false },
                      placeholder: 'Auto-filled from item code',
                      linkedTo: 'item',
                      linkedField: 'uom'
                    },
                    {
                      name: 'hsnCode',
                      label: 'HSN Code',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: { editable: false, validations: { required: false }, errorMessages: { required: 'HSN Code is required' } },
                      placeholder: 'Auto-filled from item code',
                      linkedTo: 'item',
                      linkedField: 'hsnSacCode.hsnSacCode'
                    },
                    {
                      name: 'orderedQuantity',
                      label: 'Ordered Quantity',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: { editable: true, validations: { required: true, min: 1 }, errorMessages: { required: 'Ordered quantity is required', min: 'Quantity must be at least 1' } },
                      placeholder: 'Enter ordered quantity'
                    },
                    {
                      name: 'make',
                      label: 'Manufacturer',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: { editable: true },
                      placeholder: 'Enter manufacturer'
                    },
                    {
                      name: 'unitRate',
                      label: 'Unit Rate',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: { editable: true, validations: { required: true, min: 1 }, errorMessages: { required: 'Unit rate is required', min: 'Unit rate must be at least 1' } },
                      placeholder: 'Enter unit rate'
                    },
                    {
                      name: 'amountWithoutTax',
                      label: 'Amount Without Tax',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: { editable: false, validations: { min: 0 }, errorMessages: { min: 'Amount cannot be negative' } },
                      placeholder: 'Enter Amount Without Tax'
                    },
                    {
                      name: 'taxRate',
                      label: 'Tax Rate',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: { editable: false, validations: { required: false } },
                      placeholder: 'Auto-filled from item code',
                      linkedTo: 'item',
                      linkedField: 'hsnSacCode.gstRate'
                    },
                    {
                      name: 'igst',
                      label: 'IGST Amount',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: { editable: false, validations: { min: 0 }, errorMessages: { min: 'IGST cannot be negative' } },
                      placeholder: 'Enter IGST'
                    },
                    {
                      name: 'cgst',
                      label: 'CGST Amount',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: { editable: false, validations: { min: 0 }, errorMessages: { min: 'CGST cannot be negative' } },
                      placeholder: 'Enter CGST'
                    },
                    {
                      name: 'sgst',
                      label: 'SGST Amount',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: { editable: false, validations: { min: 0 }, errorMessages: { min: 'SGST cannot be negative' } },
                      placeholder: 'Enter SGST'
                    },
                    {
                      name: 'totalAmount',
                      label: 'Total Amount',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: { editable: false, validations: { min: 0 }, errorMessages: { min: 'Total amount cannot be negative' } },
                      placeholder: 'Enter Total Amount'
                    }
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },
          ]
        }
      ]
    }
    if (master === 'baytransfer') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'hubName',
              label: 'Hub Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
              },
              placeholder: 'Enter Hub Name',
              validations: {
                required: true,
                pattern: '^[A-Za-z\\s]+$'
              },
              errorMessages: {
                required: 'Hub Name is required',
                pattern: 'Hub Name can only contain letters and spaces'
              },
              transformType: 'capitalize'
            },
            {
              name: 'branchId',
              label: 'Branch',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Branch selection is required'
                }
              },
              linkKey: 'branchId',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
              placeholder: 'Select Branch'
            },
            {
              name: 'locationName',
              label: 'Location Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Location Name is required',
                }
              },
              transformType: 'capitalize',
              linkedTo: 'branchId',     // Reference the linkKey from branchId field
              linkedField: 'branchName', // The field from selected object to fill this field
              hidden: false,
              placeholder: 'Auto-filled from branch',
            },
          ]
        }
      ]
    }
    if (master === 'onHand') {
      return [
        {
          group: 'Item Information',
          fields: [
            {
              name: 'itemId',
              label: 'Item id',
              colClass: 'col-span-3',
              config: {
                type: 'text',
              },
              placeholder: 'Auto-filled from item code',
              linkedTo: 'itemCode',        // 🔗 Link to itemCode via linkKey
              linkedField: 'id', // The key from the selected object to use
              hide: true, // Hide this field from UI

            },
            {
              name: 'itemCode',
              label: 'Item Code',
              colClass: 'col-span-3',

              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: {
                  required: 'Item code is required'
                }
              },
              linkKey: 'itemCode',
              placeholder: 'Select item code',
              options: {
                type: 'dynamic',
                endpoint: 'item/search-item',
                payload: { "include": { "itemGroup": true, "itemSubGroup": true }, sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'itemCode'
              }
            },
            {
              name: 'itemGroupName',
              label: 'Item Group',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false,
                validations: { required: true },
                errorMessages: {
                  required: 'Item group is required'
                }
              },
              placeholder: 'Auto-fill from Item',
              linkedTo: 'itemCode',
              linkedField: 'itemGroup.itemGroupName',

            },
            {
              name: 'itemSubGroupName',
              label: 'Item Sub Group',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false,
                validations: { required: true },
                errorMessages: {
                  required: 'Item sub group is required'
                }
              },
              placeholder: 'Auto-fill from Item',
              linkedTo: 'itemCode',
              linkedField: 'itemSubGroup.itemSubGroupName',

            },

            {
              name: 'uom',
              label: 'UOM',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'UOM is required'
                }
              },
              placeholder: 'Auto-fill from Item',
              linkedTo: 'itemCode',
              linkedField: 'uom',

            },
            {
              name: 'locationId',
              label: 'Location',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'Location is required'
              },
              placeholder: 'Select Location',
              options: {
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                type: 'dynamic',
                endpoint: 'location/search-location',
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'stockQty',
              label: 'Stock Quantity',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true
              },
              placeholder: 'Enter Stock Quantity',
              validations: {
                required: true,
                min: 0,
                pattern: '^[0-9]+(\\.[0-9]{1,2})?$'
              },
              errorMessages: {
                required: 'Stock quantity is required',
                min: 'Stock quantity cannot be negative',
                pattern: 'Stock quantity must be a valid number with up to two decimal places'
              }
            },

            {
              name: 'inventoryStatusId',
              label: 'Inventory Status',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'Inventory status is required'
              },
              placeholder: 'Select Inventory Status',
              options: {
                payload: {
                  filters: { codeType: 'InventoryStatus' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'stockStatusId',
              label: 'Stock Status',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true
              },
              validations: {
                required: true
              },
              errorMessages: {
                required: 'Stock status is required'
              },
              placeholder: 'Select Stock Status',
              options: {
                payload: {
                  filters: { codeType: 'StockStatus' },
                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            }
          ]
        }
      ]
    }
    if (master === 'trip') {
      return [
        {
          group: 'Trip Information',
          fields: [
            {
              name: 'tripNumber',
              label: 'Trip Number',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please enter a trip number'
                }
              },
              placeholder: 'Enter trip number',
              transformType: 'uppercase',
              specialCase: '-'
            },
            {
              name: 'fromBranchId',
              label: 'From Branch',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a source branch'
                }
              },
              placeholder: 'Select from branch',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                payload: {

                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'toBranchId',
              label: 'To Branch',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a destination branch'
                }
              },
              placeholder: 'Select to branch',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                payload: {

                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'startDate',
              label: 'Start Date & Time',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a start date and time'
                }
              },
              placeholder: 'Select start date and time'
            },
            {
              name: 'endDate',
              label: 'End Date & Time',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select an end date and time'
                }
              },
              placeholder: 'Select end date and time'
            },
            {
              name: 'statusId',
              label: 'Trip Status',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a status'
                }
              },
              placeholder: 'Select status',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: {
                  filters: { codeType: 'TripStatus' },

                  sortBy: 'codeValue',
                  sortOrder: 'asc'
                },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
            {
              name: 'driverId',
              label: 'Driver',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a driver'
                }
              },
              placeholder: 'Select driver',
              options: {
                type: 'dynamic',
                endpoint: 'driverMaster/search-driverMaster',
                payload: {

                  sortBy: 'name',
                  sortOrder: 'asc'
                },
                optionLabel: 'name',
                optionValue: 'id'
              }
            },
            {
              name: 'vehicleId',
              label: 'Vehicle',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a vehicle'
                }
              },
              placeholder: 'Select vehicle',
              options: {
                type: 'dynamic',
                endpoint: 'vehicle/search-vehicle',
                payload: {

                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            }
          ]
        }
      ];
    }
    if (master === 'oda') {
      return [
        {
          group: 'System Information',
          fields: [
            {
              name: 'zoneTypeId',
              label: 'Zone Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a zone type'
                }
              },
              placeholder: 'Select a zone Type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'ZoneType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
            },
            {
              name: 'geoType',
              label: 'Geo Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a geo type'
                }
              },
              placeholder: 'Select a Geo Type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Geo' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'codeValue'
              },
            },
            {
              name: 'odaName',
              label: 'ODA Name',
              colClass: 'col-span-3',
              config: {
                editable: true,
                type: 'select',
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'ODA Name is required'
                },
              },
              syncKey: 'odaName',
              placeholder: 'Based on selected Geo Type',
              options: {
                type: 'dependent',
                parentField: 'geoType',
                // Dynamic endpoints based on geo type selection
                dynamicEndpoints: {
                  'State': {
                    endpoint: 'state/search-state',
                    optionLabel: 'nameCode',
                    optionValue: 'nameCode',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'City': {
                    endpoint: 'city/search-city',
                    optionLabel: 'name',
                    optionValue: 'name',
                    payload: {
                      sortBy: 'name',
                      sortOrder: 'asc'
                    },
                  },
                  'Country': {
                    endpoint: 'country/search-country',
                    optionLabel: 'nameCode',
                    optionValue: 'nameCode',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  },
                  'ShipPoint': {
                    endpoint: 'shipPoint/search-shipPoint',
                    optionLabel: 'nameCode',
                    optionValue: 'nameCode',
                    payload: {
                      sortBy: 'nameCode',
                      sortOrder: 'asc'
                    },
                  }
                }
              },
            },
            {
              name: 'pricingType',
              label: 'Pricing Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
              },
              options: {
                type: 'static',
                data: [
                  { label: 'PERCENTAGE', value: 'PERCENTAGE' },
                  { label: 'FIXED', value: 'FIXED' },
                  { label: 'BASE_RATE', value: 'BASE_RATE' }
                ],
                optionLabel: 'label',
                optionValue: 'value'
              },
              placeholder: 'Select Type'
            },
            {
              name: 'chargeValue',
              label: 'Charge Value',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: { min: 0, required: true },
                errorMessages: { min: 'Charge Type must be positive', required: 'Charge is required' }
              },
              placeholder: 'e.g. 18',
            },
            {
              name: 'additionalDays',
              label: 'Additional Days',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: { min: 0, required: true },
                errorMessages: { min: 'Additional Days must be positive', required: 'Additional Days is required' }
              },
              placeholder: 'e.g. 18',
            },
            {
              name: 'isServiceable',
              label: 'Is Serviceable',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'requiresApproval',
              label: 'Requires Approval',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            }
          ]
        },

      ]
    }

    if (master === 'codeType') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'key',
              label: 'Code Type',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,

                },
                errorMessages: {
                  required: 'Type is required',
                  pattern: 'Type must be exactly 2 uppercase letters'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Type'
            },
            {
              name: 'description',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Description is required',
                  pattern: 'Description cannot contain numbers'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter Description'
            }

          ]
        }
      ];
    }
    if (master === 'fleet Traffic') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'branchId',
              label: 'Branch',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a branch'
                }
              },
              placeholder: 'Select branch',
              options: {
                type: 'dynamic',
                endpoint: 'location/search-location',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc',
                  filters: { branchTypeId: "ee469e29-aff8-4fda-8103-bf070734173b" }
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'fleetTrafficName',
              label: 'Fleet Traffic Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z ]+$'
                },
                errorMessages: {
                  required: 'Fleet traffic name is required',
                  pattern: 'Fleet traffic name can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter fleet traffic name'
            },
            {
              name: 'fleetSupervisor',
              label: 'Fleet Supervisor',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z ]+$'
                },
                errorMessages: {
                  required: 'Fleet supervisor is required',
                  pattern: 'Fleet supervisor can only contain letters and spaces'
                }
              },
              transformType: 'capitalize',
              placeholder: 'Enter fleet supervisor'
            },
            {
              name: 'email',
              label: 'Email',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$'
                },
                errorMessages: {
                  required: 'Email is required',
                  pattern: 'Please enter a valid email address'
                }
              },
              transformType: 'none',
              placeholder: 'Enter email'
            }
          ]
        }
      ]
    }
    if (master === 'HSN Code') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'hsnSacCode',
              label: 'HSN/SAC Code',
              placeholder: 'e.g., 12345678',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^\\d{8}$'
                },
                errorMessages: {
                  required: 'HSN/SAC code is required',
                  pattern: 'HSN/SAC code must be exactly 8 digits'
                }
              }
            },
            {
              name: 'gstRate',
              label: 'GST Rate (%)',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: { min: 0, required: true },
                errorMessages: { min: 'GST rate must be positive', required: 'GST rate is required' }
              },
              placeholder: 'e.g. 18',
            },
            {
              name: 'description',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[A-Za-z0-9\\s\\-_\\./]+$'
                },
                errorMessages: {
                  pattern: 'Description can only contain letters, spaces, hyphens, underscores, and dots'
                }
              },
              placeholder: 'Enter Description',
              specialCase: './-_'
            }
          ]
        }
      ]
    }

    if (master === 'employee') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'firstName',
              label: 'First Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-_\\./]+$'
                },
                errorMessages: {
                  required: 'First name is required',
                  pattern: 'First name can only contain letters, spaces, hyphens, underscores, and dots'
                }
              },
              placeholder: 'Enter First Name',
              specialCase: './-_',
              transformType: 'capitalWithNumber'
            },
            {
              name: 'middleName',
              label: 'Middle Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[A-Za-z0-9\\s\\-_\\./]+$'
                },
                errorMessages: {
                  pattern: 'Middle name can only contain letters, spaces, hyphens, underscores, and dots'
                }
              },
              placeholder: 'Enter Middle Name',
              specialCase: './-_',
              transformType: 'capitalWithNumber'
            },
            {
              name: 'lastName',
              label: 'Last Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-_\\./]+$'
                },
                errorMessages: {
                  required: 'Last name is required',
                  pattern: 'Last name can only contain letters, spaces, hyphens, underscores, and dots'
                }
              },
              placeholder: 'Enter Last Name',
              specialCase: './-_',
              transformType: 'capitalWithNumber'
            },
            {
              name: 'fullName',
              label: 'Full Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: false
              },
              placeholder: 'Auto-generated full name',
              responseTransform: (row: any) => {
                const first = row.firstName ? String(row.firstName).trim() : '';
                const middle = row.middleName ? String(row.middleName).trim() : '';
                const last = row.lastName ? String(row.lastName).trim() : '';
                if (first && last && middle) return `${first} ${middle} ${last}`;
                if (first && last) return `${first} ${last}`;
                if (first) return first;
                if (last) return last;
                return '';
              }
            },
            {
              name: 'email',
              label: 'Email',
              colClass: 'col-span-3',
              config: {
                type: 'email',
                editable: true,
                validations: {
                  required: true,
                  email: true,
                  pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'
                },
                errorMessages: {
                  required: 'Email address is required',
                  email: 'Please enter a valid email address',
                  pattern: 'Please enter a valid email address format'
                }
              },
              placeholder: 'e.g. example@email.com',
            },
            {
              name: 'phoneNumber',
              label: 'Phone No.',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[6-9]\\d{9}$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  required: 'Mobile number is required',
                  pattern: 'Mobile number must start with 6, 7, 8, or 9',
                  minlength: 'Mobile number must be exactly 10 digits',
                  maxlength: 'Mobile number must be exactly 10 digits'
                }
              },
              placeholder: 'e.g. 9876543210',
              transformType: 'numbers-only'
            },
            {
              name: 'departmentId',
              label: 'Department',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: { required: true },
                errorMessages: { required: 'Please select a department' }
              },
              options: {
                type: 'dynamic',
                endpoint: 'department/search-department',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' }
              },
              placeholder: 'Select Department'
            },
            {
              name: 'roleId',
              label: 'Role Name',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a role'
                }
              },
              placeholder: 'Select a role',
              options: {
                type: 'dynamic',
                endpoint: 'role/search-role',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
            },
            {
              name: 'dob',
              label: 'DOB',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                minDate: new Date('1900-01-01'),
                maxDate: new Date(new Date().setFullYear(new Date().getFullYear() - 18)),
                validations: {
                  required: true,
                  maxDate: new Date(new Date().setFullYear(new Date().getFullYear() - 18))
                },
                errorMessages: {
                  required: 'Date of Birth is required',
                  maxDate: 'You must be at least 18 years old'
                }
              },
              placeholder: 'Age must be at least 18 years',
            },
            {
              name: 'doj',
              label: 'Date Of Joining',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Date of Joining is required'
                }
              },
              placeholder: 'Date of joining',
            },
            {
              name: 'designationId',
              label: 'Designation',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Designation is required'
                }
              },
              placeholder: 'Select Designation',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Designation' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
          ]
        }
      ]
    }
    {
      if (master === 'dailyFuelRate') {
        return [
          {
            group: 'Basic Information',
            fields: [
              {
                name: 'Date',
                label: 'Date',
                colClass: 'col-span-3',
                config: {
                  type: 'date',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Date is required'
                  }
                },
                placeholder: 'Select Date'
              },
              {
                name: 'fuelCompanyId',
                label: 'Fuel Company',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: false
                  }
                },
                placeholder: 'Select fuel company',
                options: {
                  type: 'dynamic',
                  endpoint: 'vendor/search-vendor',
                  payload: {
                    sortBy: 'nameCode',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                }
              },
              {
                name: 'cityId',
                label: 'City',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Please select a city'
                  }
                },
                placeholder: 'Select a city',
                options: {
                  type: 'dynamic',
                  endpoint: 'city/search-city',
                  params: {},
                  optionLabel: 'name',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'name',
                    sortOrder: 'asc'
                  }
                }
              },
              {
                name: 'fuelTypeId',
                label: 'Fuel Type',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Please select a fuel type'
                  }
                },
                placeholder: 'Select a fuel type',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  params: {},
                  optionLabel: 'codeValue',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'codeValue',
                    sortOrder: 'asc',
                    filters: { codeType: 'Fuel Type' }
                  }
                }
              },
              {
                name: 'ratePerLitre',
                label: 'Rate Per Litre',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: true,
                  validations: {
                    min: 0,
                    pattern: '^\\d*(\\.\\d+)?$'
                  },
                  errorMessages: {
                    min: 'Rate per litre must be at least 0',
                    pattern: 'Rate per litre must be a valid number'
                  }
                },
                placeholder: 'e.g. 12.5',
                specialCase: '.'
              },
            ]
          }
        ]
      }
    }
    if (master === 'tripAdvanceBudgetMatrix') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'effectiveDateFrom',
              label: 'Effective Date From',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Date is required'
                }
              },
              placeholder: 'Select Date'
            },
            {
              name: 'effectiveDateTo',
              label: 'Effective Date To',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Date is required'
                }
              },
              placeholder: 'Select Date'
            },
            {
              name: 'vehicleIdentifier',
              label: 'Vehicle Identifier Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select type'
                }
              },
              options: [
                { label: 'Vehicle Number', value: 'VEHICLE_NUMBER' },
                { label: 'Vehicle Type', value: 'VEHICLE_TYPE' }
              ],
              placeholder: 'type'
            },
            {
              name: 'vehicleNumber',
              label: 'Vehicle Number',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                  pattern: '^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{1,4}$'
                },
                errorMessages: {
                  required: 'Vehicle number is required',
                  pattern: 'e.g. DL01AB1234'
                }
              },
              transformType: 'uppercaseWithNumbers',
              placeholder: 'e.g. DL01AB1234',
              specialCase: '-',
              showWhen: { field: 'vehicleIdentifier', value: 'VEHICLE_NUMBER' }
            },
            {
              name: 'vehicleTypeId',
              label: 'Vehicle Type',
              colClass: 'col-span-3',
              config: {
                editable: true,
                type: 'select',
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'Vehicle type is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'vehicleType/search-vehicleType',
                payload: { sortBy: 'vehicleType', sortOrder: 'asc' },
                optionLabel: 'vehicleType',
                optionValue: 'id'
              },
              placeholder: 'Enter vehicle type',
              showWhen: { field: 'vehicleIdentifier', value: 'VEHICLE_TYPE' }
            },
            {
              name: 'serviceTypeId',
              label: 'Service Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a service type'
                }
              },
              placeholder: 'Select a service type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                params: {},
                optionLabel: 'codeValue',
                optionValue: 'id',
                payload: {
                  sortBy: 'codeValue',
                  sortOrder: 'asc',
                  filters: { codeType: 'ServiceType' }
                }
              }
            },
            {
              name: 'fromZoneId',
              label: 'From Zone',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Zone is required',
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'zone/search-zone',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
              placeholder: 'Select Zone'
            },
            {
              name: 'toZoneId',
              label: 'To Zone',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Zone is required',
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'zone/search-zone',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
              placeholder: 'Select Zone'
            },
            {
              name: 'grWtFrom',
              label: 'Gross Weight From',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d*(\\.\\d+)?$',
                  required: true
                },
                errorMessages: {
                  min: 'Gross Weight From must be at least 0',
                  pattern: 'Gross Weight From must be a valid number',
                  required: 'Gross Weight From is required'
                }
              },
              placeholder: 'e.g. 12.5',
              specialCase: '.'
            },
            {
              name: 'grWtTo',
              label: 'Gross Weight To',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d*(\\.\\d+)?$',
                  required: true
                },
                errorMessages: {
                  min: 'Gross Weight To must be at least 0',
                  pattern: 'Gross Weight To must be a valid number',
                  required: 'Gross Weight To is required'
                }
              },
              placeholder: 'e.g. 12.5',
              specialCase: '.'
            },
            {
              name: 'fuelAvgKmPerLtr',
              label: 'Fuel Average Km Per Litre',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d*(\\.\\d+)?$',
                  required: true
                },
                errorMessages: {
                  min: 'Fuel Average Km Per Litre must be at least 0',
                  pattern: 'Fuel Average Km Per Litre must be a valid number',
                  required: 'Fuel Average Km Per Litre is required'
                }
              },
              placeholder: 'e.g. 12.5',
              specialCase: '.'
            },
            {
              name: 'cashPerKm',
              label: 'Cash Per Km',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  required: true,
                  min: 0,
                  pattern: '^\\d*(\\.\\d+)?$'
                },
                errorMessages: {
                  required: 'Cash Per Km is required',
                  min: 'Cash Per Km must be at least 0',
                  pattern: 'Cash Per Km must be a valid number'
                }
              },
              placeholder: 'e.g. 12.5',
              specialCase: '.'
            },
            {
              name: 'additionalFuelAvgKmPerLtr',
              label: 'Additional Fuel Average Km Per Litre',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  min: 0,
                  pattern: '^\\d*(\\.\\d+)?$'
                },
                errorMessages: {
                  min: 'Additional Fuel Average Km Per Litre must be at least 0',
                  pattern: 'Additional Fuel Average Km Per Litre must be a valid number'
                }
              },
              placeholder: 'e.g. 12.5',
              specialCase: '.'
            },
            {
              name: 'remarks',
              label: 'Remark',
              placeholder: 'Enter Remark',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  pattern: '^[A-Za-z0-9\\s.,\\-]*$'
                },
                errorMessages: {
                  pattern: 'Remark can only contain letters, numbers, spaces, dots, commas, and hyphens'
                }
              },
              specialCase: ".,-",
              transformType: 'capitalize'
            },
          ]
        }
      ]
    }
    if (master === 'carrier') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'name',
              label: 'Carrier Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Carrier name is required',
                }
              },
              transformType: 'capitalizeWithNumber',
              placeholder: 'Enter Carrier Name'
            },
            {
              name: 'carrierTypeId',
              label: 'Carrier Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a carrier type'
                }
              },
              placeholder: 'Select a carrier type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                params: {},
                optionLabel: 'codeValue',
                optionValue: 'id',
                payload: {
                  sortBy: 'codeValue',
                  sortOrder: 'asc',
                  filters: { codeType: 'Carrier Type' }
                }
              }
            }
          ]
        },
        {
          group: 'Contact Information',
          fields: [
            {
              name: 'contactPerson',
              label: 'Contact Person Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[A-Za-z0-9\\s\\-_\\./]+$'
                },
                errorMessages: {
                  required: 'Contact person name is required',
                  pattern: 'Contact person name can only contain letters, spaces, hyphens, underscores, and dots'
                }
              },
              placeholder: 'Enter Contact Person Name',
              transformType: 'capitalizeWithNumbers',
              specialCase: './-_'
            },
            {
              name: 'phone',
              label: 'Phone',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[6-9]\\d{9}$',
                  minlength: 10,
                  maxlength: 10
                },
                errorMessages: {
                  required: 'Phone number is required',
                  pattern: 'Phone number must start with 6, 7, 8, or 9',
                  minlength: 'Phone number must be exactly 10 digits',
                  maxlength: 'Phone number must be exactly 10 digits'
                }
              },
              transformType: 'numbers-only',
              placeholder: 'e.g. 9876543210',
            },
            {
              name: 'email',
              label: 'Email',
              colClass: 'col-span-3',
              config: {
                type: 'email',
                editable: true,
                validations: {
                  required: true,
                  email: true,
                  pattern: '^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$'
                },
                errorMessages: {
                  required: 'Email address is required',
                  email: 'Please enter a valid email address',
                  pattern: 'Please enter a valid email address format'
                }
              },
              placeholder: 'e.g. example@email.com',
            },
            {
              name: 'address',
              label: 'Address',
              colClass: 'col-span-6',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                  pattern: '^[a-zA-Z0-9\\s,\'\\-\\./#()&]+$'
                },
                errorMessages: {
                  pattern: 'Address can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              placeholder: "e.g. 123 Main St, Apt 4B",
              specialCase: "-./#&, ()'"
            }
          ]
        }
      ]
    }

    if (master === 'schedule') {
      return [
        {
          group: 'Transport Details',
          fields: [
            {
              name: 'transportModeId',
              label: 'Transport Mode',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a transport mode'
                }
              },
              placeholder: 'Select a transport mode',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                params: {},
                optionLabel: 'codeValue',
                optionValue: 'id',
                payload: {
                  sortBy: 'codeValue',
                  sortOrder: 'asc',
                  filters: { codeType: 'TransportModeId' }
                }
              }
            },
            {
              name: 'carrierId',
              label: 'Carrier',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a carrier'
                }
              },
              placeholder: 'Select a carrier',
              options: {
                type: 'dependent',
                parentField: { field: 'transportModeId', otherField: 'codeValue', mapTo: 'vendorTypes.some.type.codeValue.equals' },
                endpoint: 'vendor/search-vendor',
                params: {},
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  include: { vendorTypes: { include: { type: { select: { codeValue: true } } } } },
                  sortBy: 'nameCode',
                  sortOrder: 'asc',
                }
              }
            },
            {
              name: 'scheduleTypeId',
              label: 'Schedule Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a schedule type'
                }
              },
              placeholder: 'Select a schedule type',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                params: {},
                optionLabel: 'codeValue',
                optionValue: 'id',
                payload: {
                  sortBy: 'codeValue',
                  sortOrder: 'asc',
                  filters: { codeType: 'Schedule Type' }
                }
              }
            },
            {
              name: 'vehicleTypeId',
              label: 'Vehicle Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a vehicle type'
                }
              },
              placeholder: 'Select a vehicle type',
              options: {
                type: 'dynamic',
                endpoint: 'vehicleType/search-vehicleType',
                params: {},
                optionLabel: 'vehicleType',
                optionValue: 'id',
                payload: {
                  sortBy: 'vehicleType',
                  sortOrder: 'asc',
                }
              }
            },
            {
              name: 'vendorId',
              label: 'Vendor',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a vendor'
                }
              },
              placeholder: 'Select a Vendor',
              options: {
                type: 'dynamic',
                endpoint: 'vendor/search-vendor',
                payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              },
            },
            {
              name: 'preferred',
              label: 'Preferred',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'remarks',
              label: 'Remarks',
              colClass: 'col-span-6',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false
                }
              },
              placeholder: 'Enter Remarks',
              transformType: 'capitalizeWithNumbers',
              specialCase: ".,-'/()&"
            }
          ]
        },
        {
          group: 'Capacity Information',
          fields: [
            {
              name: 'capacity',
              label: 'Capacity',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  required: true,
                  min: 0,
                  pattern: '^\\d*(\\.\\d+)?$'
                },
                errorMessages: {
                  min: 'Capacity must be at least 0',
                  required: 'Capacity is required',
                  pattern: 'Capacity must be a valid number'
                }
              },
              placeholder: 'e.g. 12.5',
              specialCase: '.'
            },
            {
              name: 'capacityAvailable',
              label: 'Capacity Available',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  required: true,
                  min: 0,
                  pattern: '^\\d*(\\.\\d+)?$'
                },
                errorMessages: {
                  min: 'Capacity Available must be at least 0',
                  pattern: 'Capacity Available must be a valid number',
                  required: 'Capacity Available is required'
                }
              },
              placeholder: 'e.g. 12.5',
              specialCase: '.'
            },
            {
              name: 'bookedCapacity',
              label: 'Booked Capacity',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  required: true,
                  min: 0,
                  pattern: '^\\d*(\\.\\d+)?$'
                },
                errorMessages: {
                  min: 'Booked Capacity must be at least 0',
                  pattern: 'Booked Capacity must be a valid number',
                  required: 'Booked Capacity is required'
                }
              },
              placeholder: 'e.g. 12.5',
              specialCase: '.'
            },
            {
              name: 'bookedRate',
              label: 'Booked Rate',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  required: true,
                  min: 0,
                  pattern: '^\\d*(\\.\\d+)?$'
                },
                errorMessages: {
                  min: 'Booked Rate must be at least 0',
                  pattern: 'Booked Rate must be a valid number',
                  required: 'Booked Rate is required'
                }
              },
              placeholder: 'e.g. 12.5',
              specialCase: '.'
            }
          ]
        },
        {
          group: 'Schedule Days',
          fields: [
            {
              name: 'monday',
              label: 'Monday',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'tuesday',
              label: 'Tuesday',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'wednesday',
              label: 'Wednesday',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'thursday',
              label: 'Thursday',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'friday',
              label: 'Friday',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'saturday',
              label: 'Saturday',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'sunday',
              label: 'Sunday',
              colClass: 'col-span-1',
              config: {
                type: 'checkbox',
                editable: true
              }
            }
          ]
        },
        {
          group: 'Route & Timing',
          fields: [
            {
              name: 'fromShipPointId',
              label: 'From ShipPoint',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a from ship point'
                }
              },
              placeholder: 'Select a from ship point',
              options: {
                type: 'dynamic',
                endpoint: 'shipPoint/search-shipPoint',
                payload: { page: 1, limit: 50, sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'departureTime',
              label: 'Departure Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                minDate: new Date(),
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Departure Date is required'
                }
              },
              placeholder: 'Departure Date'
            },
            {
              name: 'toShipPointId',
              label: 'To ShipPoint',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select a to ship point'
                }
              },
              placeholder: 'Select a to ship point',
              options: {
                type: 'dynamic',
                endpoint: 'shipPoint/search-shipPoint',
                payload: { page: 1, limit: 50, sortBy: 'nameCode', sortOrder: 'asc' },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'arrivalTime',
              label: 'Arrival Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                minDate: new Date(),
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Arrival Date is required'
                }
              },
              placeholder: 'Arrival Date'
            },
            {
              name: 'transitTimeHours',
              label: 'Transit Time (Hours)',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Transit Time is required'
                },
              },
              placeholder: 'Enter Transit Time in Hours'
            }
          ]
        }
      ]
    }
    if (master === 'application') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'applicationName',
              label: 'Application Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Application name is required'
                }
              },
              specialCase: '.,;-_/:"()',
              transformType: 'capitalizeWithNumbers',
              placeholder: 'Enter Application Name'
            },
            {
              name: 'applicationDevURL',
              label: 'Development URL',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                },
                errorMessages: {
                  required: 'Development URL is required',
                }
              },
              transformType: 'lowercase',
              placeholder: 'e.g. https://dev.tms.com',
              specialCase: ':/.-'
            },
            {
              name: 'applicationStagingURL',
              label: 'Staging URL',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                },
                errorMessages: {
                  required: 'Staging URL is required',
                }
              },
              transformType: 'lowercase',
              placeholder: 'e.g. https://staging.tms.com',
              specialCase: ':/.-'
            },
            {
              name: 'applicationProdURL',
              label: 'Production URL',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                },
                errorMessages: {
                  required: 'Production URL is required',
                }
              },
              transformType: 'lowercase',
              placeholder: 'e.g. https://tms.com',
              specialCase: ':/.-'
            },
            {
              name: 'technologyFrontEnd',
              label: 'Frontend Technology',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                },
                errorMessages: {
                  required: 'Frontend technology is required',
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'e.g. React',
              specialCase: '-._:"'
            },
            {
              name: 'technologyBackEnd',
              label: 'Backend Technology',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                },
                errorMessages: {
                  required: 'Backend technology is required',
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'e.g. Node.js',
              specialCase: '-/_:".'
            },
            {
              name: 'technologyDatabase',
              label: 'Database Technology',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'e.g. PostgreSQL',
              specialCase: '-.'
            },
            {
              name: 'contactPerson',
              label: 'Contact Person',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              transformType: 'capitalizeWithNumbers',
              specialCase: '-_/ .',
              placeholder: 'e.g. Ashish Kumar'
            }
          ]
        }
      ]
    }
    if (master === 'sub-process') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'departmentId',
              label: 'Concern Department',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Concern department is required',
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'department/search-department',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'select department'
            },
            {
              name: 'processId',
              label: 'Process',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                }, errorMessages: {
                  required: 'Process is required',
                }
              },
              options: {
                type: 'dependent',
                parentField: 'departmentId',
                endpoint: 'process/search-process',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'select process'
            },
            {
              name: 'subProcessId',
              label: 'Sub Process',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Sub Process is required',
                }
              },
              options: {
                type: 'dependent',
                endpoint: 'sub-Process/search-sub-Process',
                parentField: 'processId',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'e.g. User Creation'
            },
            {
              name: 'applicationId',
              label: 'Application',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false
                }
              },
              placeholder: 'Select an application',
              options: {
                type: 'dynamic',
                endpoint: 'applicationMaster/search-applicationMaster',
                optionLabel: 'applicationName',
                optionValue: 'id',
                payload: {
                  sortBy: 'applicationName',
                  sortOrder: 'asc'
                }
              }
            },
            {
              name: 'L1SupportPersonId',
              label: 'L1 Support Person',
              colClass: 'col-span-3',
              cantSame: ['L2SupportPersonId', 'L3SupportPersonId'],
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'L1 support person is required',
                  cantSame: 'L1 Support Person cannot be the same as L2 or L3 Support Person'
                }
              },
              options: {
                type: 'dependent',
                endpoint: 'user/search-user',
                parentField: 'departmentId',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'select L1 Support Person',
            },
            {
              name: 'L2SupportPersonId',
              label: 'L2 Support Person',
              colClass: 'col-span-3',
              cantSame: ['L1SupportPersonId', 'L3SupportPersonId'],
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false,
                },
                errorMessages: {
                  cantSame: 'L2 Support Person cannot be the same as L1 or L3 Support Person'
                }
              },
              options: {
                type: 'dependent',
                endpoint: 'user/search-user',
                parentField: 'departmentId',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'e.g. Support2'
            },
            {
              name: 'L3SupportPersonId',
              label: 'L3 Support Person',
              cantSame: ['L2SupportPersonId', 'L1SupportPersonId'],
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false,
                },
                errorMessages: {
                  cantSame: 'L3 Support Person cannot be the same as L1 or L2 Support Person'
                }
              },
              options: {
                type: 'dependent',
                endpoint: 'user/search-user',
                parentField: 'departmentId',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'e.g. Support3'
            },
            {
              name: 'L1ResolutionTime',
              label: 'L1 Resolution Time (Hours)',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                step: 'any',
                validations: {
                  required: true,
                  min: 0,
                },
                errorMessages: {
                  required: 'L1 resolution time is required',
                  min: 'L1 resolution time must be at least 0',
                }
              },
              transformType: 'numbers-only',
              specialCase: '.',
              placeholder: 'e.g. 2'
            },
            {
              name: 'L2ResolutionTime',
              label: 'L2 Resolution Time (Hours)',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  required: false,
                  min: 0,
                },
                errorMessages: {
                  min: 'L2 resolution time must be at least 0',
                }
              },
              specialCasse: '.',
              transformType: 'numbers-only',
              placeholder: 'e.g. 4'
            },
            {
              name: 'L3ResolutionTime',
              label: 'L3 Resolution Time (Hours)',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  required: false,
                  min: 0,
                },
                errorMessages: {
                  min: 'L3 resolution time must be at least 0',
                }
              },
              specialCase: '.',
              transformType: 'numbers-only',
              placeholder: 'e.g. 8'
            },
            {
              name: 'remarks',
              label: 'Remarks',
              colClass: 'col-span-6',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                },
                errorMessages: {
                  pattern: 'Remarks can only contain letters, numbers, spaces, and common punctuation'
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'e.g. Urgent tickets only',
              specialCase: "-.,'/()"
            }
          ]
        }
      ]
    }
    if (master === 'status') {
      return [
        {
          group: 'Status Information',
          fields: [
            {
              name: 'docTypeId',
              label: 'Document Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Document Type is required'
                }
              },
              placeholder: 'e.g. APPL',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'DocumentType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
            },
            {
              name: 'currentStatusId',
              label: 'Current Status',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Current Status is required'
                }
              },
              placeholder: 'e.g. APPL',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Status' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              },
            },
            {
              name: 'nextStatusIds',
              label: 'Next Status',
              colClass: 'col-span-3',
              cantSame: 'currentStatusId',
              config: {
                type: 'multi-select',
                mappingIdKey: 'nextStatusId',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Next Status is required',
                  cantSame: 'Next Status cannot be the same as Current Status'
                }
              },
              placeholder: 'Select next status',
              options: {
                type: 'dynamic',
                endpoint: 'quick/search-generalCode',
                payload: { filters: { codeType: 'Status' }, sortBy: 'codeValue', sortOrder: 'asc' },
                optionLabel: 'codeValue',
                optionValue: 'id'
              }
            },
          ]
        }
      ]
    }
    if (master === 'api') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'moduleName',
              label: 'Module Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Module name is required',
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'Enter Module Name',
              specialCase: '- /.:\|#$%"&'
            },
            {
              name: 'description',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Description is required'
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'Enter Description',
              specialCase: '- /.:\|#$%"&'
            },
            {
              name: 'version',
              label: 'Version',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Version is required',
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'Enter Version',
              specialCase: '- /.:\|#$%"&'
            },
            {
              name: 'baseUrl',
              label: 'Base URL',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                },
                errorMessages: {
                  required: 'Base URL is required',
                }
              },
              transformType: 'lowercase',
              placeholder: 'e.g. https://dev.tms.com',
              specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
            },
            {
              name: 'icon',
              label: 'Icon',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                },
                errorMessages: {
                  required: 'Icon is required',
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'e.g. ticket-icon.svg',
              specialCase: ':/[]{}><.,=+-_.-'
            },
            {
              name: 'displayOrder',
              label: 'Display Order',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Enter Display Order'
            },
            {
              name: 'isActive',
              label: 'Is Active',
              colClass: 'col-span-1',
              defaultValue: false,
              config: {
                type: 'checkbox',
                editable: true
              }
            },
            {
              name: 'apis',
              label: 'API Details',
              colClass: 'col-span-12',
              config: {
                type: 'tabular',
                editable: true,
                validations: {
                  required: false
                },
                errorMessages: {
                  required: 'At least one API detail is required'
                },
                tabular: {
                  columns: [
                    {
                      name: 'apiName',
                      label: 'API Name',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        }
                      },
                      placeholder: 'Enter API Name',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'apiCode',
                      label: 'API Code',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        }
                      },
                      placeholder: 'Enter API Code',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'apiUrl',
                      label: 'API URL',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        }
                      },
                      placeholder: 'Enter API URL',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'fullUrl',
                      label: 'Full URL',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'e.g. https://api.example.com/api/v1/ticket/add-ticket',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'method',
                      label: 'Method',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        },
                      },
                      options: {
                        type: 'static',
                        data: [
                          { label: 'GET', value: 'GET' },
                          { label: 'POST', value: 'POST' },
                          { label: 'PUT', value: 'PUT' },
                          { label: 'DELETE', value: 'DELETE' },
                          { label: 'PATCH', value: 'PATCH' },
                          { label: 'HEAD', value: 'HEAD' },
                          { label: 'OPTIONS', value: 'OPTIONS' }
                        ],
                        optionLabel: 'label',
                        optionValue: 'value'
                      },
                      placeholder: 'Select Method'
                    },
                    {
                      name: 'requestType',
                      label: 'Request Type',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        }
                      },
                      options: {
                        type: 'static',
                        data: [
                          { label: 'JSON', value: 'JSON' },
                          { label: 'Form Data', value: 'FORM_DATA' },
                          { label: 'URL Encoded', value: 'URL_ENCODED' },
                          { label: 'XML', value: 'XML' },
                          { label: 'Text', value: 'TEXT' },
                          { label: 'Binary', value: 'BINARY' }
                        ],
                        optionLabel: 'label',
                        optionValue: 'value'
                      },
                      placeholder: 'Select Request Type'
                    },
                    {
                      name: 'responseType',
                      label: 'Response Type',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        type: 'static',
                        editable: true,
                        validations: {
                          required: true
                        }
                      },
                      options: {
                        type: 'static',
                        data: [
                          { label: 'JSON', value: 'JSON' },
                          { label: 'XML', value: 'XML' },
                          { label: 'Text', value: 'TEXT' },
                          { label: 'HTML', value: 'HTML' },
                          { label: 'Binary', value: 'BINARY' }
                        ],
                        optionLabel: 'label',
                        optionValue: 'value'
                      },
                      placeholder: 'Select Response Type'
                    },
                    {
                      name: 'category',
                      label: 'Category',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: true
                        }
                      },
                      errorMessages: {
                        required: 'Category is required'
                      },
                      placeholder: 'e.g. CRUD, Report, Integration',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'description',
                      label: 'Description',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                      },
                      placeholder: 'Enter Description',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'authType',
                      label: 'Auth Type',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      options: {
                        type: 'static',
                        data: [
                          { label: 'Bearer', value: 'BEARER' },
                          { label: 'Basic', value: 'BASIC' },
                          { label: 'API Key', value: 'API_KEY' },
                          { label: 'OAuth2', value: 'OAUTH2' },
                          { label: 'JWT', value: 'JWT' },
                          { label: 'None', value: 'NONE' }
                        ],
                        optionLabel: 'label',
                        optionValue: 'value'
                      },
                      placeholder: 'Select Auth Type'
                    },
                    {
                      name: 'requestSchema',
                      label: 'Request Schema',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `',
                      placeholder: 'Enter JSON schema or example'
                    },
                    {
                      name: 'responseSchema',
                      label: 'Response Schema',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'Enter JSON schema or example',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'requestExample',
                      label: 'Request Example',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'Sample request payload',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'responseExample',
                      label: 'Response Example',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'Sample response payload',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'requiredHeaders',
                      label: 'Required Headers',
                      colClass: 'col-span-3',
                      type: 'text',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'JSON array of required headers'
                    },
                    {
                      name: 'optionalHeaders',
                      label: 'Optional Headers',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'JSON array of optional headers',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'pathParams',
                      label: 'Path Parameters',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'JSON array of path parameters',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'queryParams',
                      label: 'Query Parameters',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'JSON array of query parameters',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'swaggerPath',
                      label: 'Swagger Path',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'Enter Swagger path',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"<>,.?/~`'
                    },
                    {
                      name: 'documentationUrl',
                      label: 'Documentation URL',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'Enter documentation URL',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'tags',
                      label: 'Tags',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'JSON array of tags',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'rateLimit',
                      label: 'Rate Limit (req/min)',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'Requests per minute'
                    },
                    {
                      name: 'rateLimitWindow',
                      label: 'Rate Limit Window (sec)',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'Window in seconds'
                    },
                    {
                      name: 'replacedBy',
                      label: 'Replaced By',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'API ID that replaces this',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'version',
                      label: 'API Version',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'e.g. v1, v2',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'avgResponseTime',
                      label: 'Avg Response Time (ms)',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'Average response time'
                    },
                    {
                      name: 'maxResponseTime',
                      label: 'Max Response Time (ms)',
                      colClass: 'col-span-3',
                      type: 'number',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'Max acceptable response time'
                    },
                    {
                      name: 'testUrl',
                      label: 'Test URL',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'Enter test URL',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'testToken',
                      label: 'Test Token',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'Enter test token',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'testStatus',
                      label: 'Test Status',
                      colClass: 'col-span-3',
                      type: 'select',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      options: {
                        type: 'static',
                        data: [
                          { label: 'Passed', value: 'PASSED' },
                          { label: 'Failed', value: 'FAILED' },
                          { label: 'Pending', value: 'PENDING' },
                          { label: 'Skipped', value: 'SKIPPED' }
                        ],
                        optionLabel: 'label',
                        optionValue: 'value'
                      },
                      placeholder: 'Select test status'
                    },
                    {
                      name: 'allowedRoles',
                      label: 'Allowed Roles',
                      colClass: 'col-span-3',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'JSON array of roles',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'remarks',
                      label: 'Remarks',
                      colClass: 'col-span-6',
                      type: 'text',
                      config: {
                        editable: true,
                        validations: {
                          required: false
                        }
                      },
                      placeholder: 'Additional remarks',
                      specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                    },
                    {
                      name: 'requiresAuth',
                      label: 'Requires Auth',
                      colClass: 'col-span-1',
                      type: 'checkbox',
                      defaultValue: true,
                      config: {
                        editable: true
                      }
                    },
                    {
                      name: 'tokenRequired',
                      label: 'Token Required',
                      colClass: 'col-span-1',
                      type: 'checkbox',
                      defaultValue: true,
                      config: {
                        editable: true
                      }
                    },
                    {
                      name: 'isDeprecated',
                      label: 'Is Deprecated',
                      colClass: 'col-span-1',
                      type: 'checkbox',
                      defaultValue: false,
                      config: {
                        editable: true
                      }
                    },
                    {
                      name: 'isPublic',
                      label: 'Is Public',
                      colClass: 'col-span-1',
                      type: 'checkbox',
                      defaultValue: false,
                      config: {
                        editable: true
                      }
                    }
                  ],
                  defaultData: [],
                  allowAdd: true,
                  allowEdit: true,
                  allowDelete: true,
                  allowView: true,
                  maxRows: 20,
                  minRows: 0
                }
              }
            },
          ]
        }
      ]
    }
    if (master === 'problem-type') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'departmentId',
              label: 'Department',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Department is required',
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'department/search-department',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'select department'
            },
            {
              name: 'processId',
              label: 'Process',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Process is required',
                }
              },
              options: {
                type: 'dependent',
                parentField: 'departmentId',
                endpoint: 'process/search-process',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'select process'
            },
            {
              name: 'subProcessId',
              label: 'Sub Process',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Sub process is required',
                }
              },
              options: {
                type: 'dependent',
                endpoint: 'sub-Process/search-sub-Process',
                parentField: 'processId',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'e.g. User Creation'
            },
            {
              name: 'name',
              label: 'Problem Type',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Problem Type is required'
                }
              },
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,;-_/:"()',
              placeholder: 'Problem Type'
            },
            {
              name: 'detail',
              label: 'Problem Details',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Problem Details is required',
                }
              },
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,;-_/:"()',
              placeholder: 'Problem Details'
            },
            {
              name: 'summary',
              label: 'Summary',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Summary is required'
                }
              },
              transformType: 'capitalizeWithNumbers',
              placeholder: 'Summary',
              specialCase: '.,;-_/:"()'
            }
          ]
        }
      ]
    }
    if (master === 'vehicle-event') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'eventDate',
              label: 'Event Date',
              colClass: 'col-span-3',
              config: {
                type: 'date',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Event Date is required'
                }
              },
              placeholder: 'Select event date'
            },
            {
              name: 'vehicleId',
              label: 'Vehicle',
              colClass: 'col-span-3',
              config: { type: 'select', editable: true },
              placeholder: 'Select Vehicle',
              validations: { required: true },
              errorMessages: { required: 'Vehicle is required' },
              options: {
                type: 'dynamic',
                endpoint: 'vehicle/search-vehicle',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'eventId',
              label: 'Event',
              colClass: 'col-span-3',
              config: { type: 'select', editable: true },
              placeholder: 'Select Event',
              validations: { required: true },
              errorMessages: { required: 'Event is required' },
              options: {
                type: 'dynamic',
                endpoint: 'event/search-event',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'subEventId',
              label: 'Sub Event',
              colClass: 'col-span-3',
              config: { type: 'select', editable: true },
              placeholder: 'Select Sub Event',
              validations: { required: true },
              errorMessages: { required: 'Sub Event is required' },
              options: {
                type: 'dependent',
                parentField: 'eventId',
                endpoint: 'subEvent/search-subEvent',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            }
          ]
        }
      ]
    }
    if (master === 'transaction') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'processId',
              label: 'Process',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Process is required',
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'process/search-process',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'select process'
            },
            {
              name: 'subProcessId',
              label: 'Sub Process',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Sub process is required',
                }
              },
              options: {
                type: 'dependent',
                endpoint: 'sub-Process/search-sub-Process',
                parentField: 'processId',
                optionLabel: 'nameCode',
                optionValue: 'id',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'e.g. User Creation'
            },
            {
              name: 'transaction',
              label: 'Transaction',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Transaction is required',
                }
              },
              placeholder: 'Transaction',
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,;-_/:"()'
            },
            {
              name: 'trxAction',
              label: 'Transaction Action',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true,
                },
                errorMessages: {
                  required: 'Transaction Action is required',
                  pattern: 'Transaction Action cannot contain numbers'
                }
              },
              placeholder: 'Transaction Action',
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,;-_/:"()'
            },
            {
              name: 'description',
              label: 'Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Description',
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,;-_/:"()'
            },
            {
              name: 'creditAccountName',
              label: 'Credit Account Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Credit Account Name',
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,;-_/:"()'
            },
            {
              name: 'creditAccountId',
              label: 'Credit Account',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false,
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'accountMaster/search-account-master',
                optionLabel: 'accountLedgerName',
                optionValue: 'id',
                payload: {
                  sortBy: 'accountLedgerName',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'select credit account'
            },
            {
              name: 'creditAccountDescription',
              label: 'Credit Account Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Credit Account Description',
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,; -_/:"()'
            },
            {
              name: 'debitAccountName',
              label: 'Debit Account Name',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Debit Account Name',
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,;-_/ :"()'
            },
            {
              name: 'debitAccountId',
              label: 'Debit Account',
              colClass: 'col-span-3',
              cantSame: 'creditAccountId',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: false,
                },
                errorMessages: {
                  cantSame: 'Debit Account cannot be the same as Credit Account'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'accountMaster/search-account-master',
                optionLabel: 'accountLedgerName',
                optionValue: 'id',
                payload: {
                  sortBy: 'accountLedgerName',
                  sortOrder: 'asc'
                }
              },
              placeholder: 'select debit account'
            },
            {
              name: 'debitAccountDescription',
              label: 'Debit Account Description',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Debit Account Description',
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,;-_/:"()'
            },
            {
              name: 'narration',
              label: 'Narration',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Narration',
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,;-_ <>?\|[!@#$%^&*]]{}/:"()'
            },
            {
              name: 'validation',
              label: 'Validation',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Validation',
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,;-_ <>?\|[!@#$%^&*]]{}/:"()'
            },
            {
              name: 'valuationrule',
              label: 'Valuation Rule',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Valuation Rule',
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,;-_ <>?\|[!@#$%^&*]]{}/:"()'
            },
            {
              name: 'remarks',
              label: 'Remarks',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: false,
                }
              },
              placeholder: 'Remarks',
              transformType: 'capitalizeWithNumbers',
              specialCase: '.,;-_ <>?\|[!@#$%^&*]]{}/:"()'
            }

          ]
        }
      ]
    }
    if (master === 'mapping') {
      return [
        {
          group: 'Basic Information',
          fields: [
            {
              name: 'organizationType',
              label: 'Organization Type',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Please select an Organization Type'
                }
              },
              placeholder: 'Select an Organization Type',
              options: {
                type: 'static',
                data: [{ label: 'Vendor', value: 'VENDOR' },
                { label: 'Customer', value: 'CUSTOMER' }],
                optionLabel: 'label',
                optionValue: 'value'
              }
            },
            {
              name: 'customerId',
              label: 'Customer',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                }
              },
              placeholder: 'Select Customer',
              showWhen: { field: 'organizationType', value: 'CUSTOMER' },
              options: {
                type: 'dynamic',
                endpoint: 'customer/search-customer',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'vendorId',
              label: 'Vendor',
              colClass: 'col-span-3',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                }
              },
              placeholder: 'Select Vendor',
              showWhen: { field: 'organizationType', value: 'VENDOR' },
              options: {
                type: 'dynamic',
                endpoint: 'vendor/search-vendor',
                payload: {
                  sortBy: 'nameCode',
                  sortOrder: 'asc'
                },
                optionLabel: 'nameCode',
                optionValue: 'id'
              }
            },
            {
              name: 'vehicleTypeId',
              label: 'Vehicle Type',
              colClass: 'col-span-3',
              linkKey: 'vehicleTypeId',
              config: {
                type: 'select',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'Vehicle type is required'
                }
              },
              options: {
                type: 'dynamic',
                endpoint: 'vehicleType/search-vehicleType',
                payload: { sortBy: 'vehicleType', sortOrder: 'asc' },
                optionLabel: 'vehicleType',
                optionValue: 'id'
              },
              placeholder: 'Enter vehicle type'
            },
            {
              name: 'uom',
              label: 'UOM',
              colClass: 'col-span-3',
              linkedTo: 'vehicleTypeId',
              linkedField: 'uom',
              config: {
                type: 'text',
                editable: false,
                validations: {
                  required: false
                }
              },
              placeholder: 'Auto-fill from vehicle type'
            },
            {
              name: 'userType',
              label: 'User Uom',
              colClass: 'col-span-3',
              config: {
                type: 'text',
                editable: true,
                validations: {
                  required: true
                },
                errorMessages: {
                  required: 'User Uom is required'
                }
              },
              placeholder: 'Enter user uom',
              transformType: 'uppercase',
              specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
            },
            {
              name: 'capacity',
              label: 'Capacity',
              placeholder: 'Auto-fill from vehicle type',
              colClass: 'col-span-3',
              linkedTo: 'vehicleTypeId',
              linkedField: 'capacity',
              config: {
                type: 'number',
                editable: false,
                required: true,
                validations: {
                  reqssuired: false
                }
              },
              specialCase: '.'
            },
            {
              name: 'userTypeCapacity',
              label: 'User Uom Capacity',
              colClass: 'col-span-3',
              config: {
                type: 'number',
                step: 'any',
                editable: true,
                validations: {
                  required: false
                }
              },
              placeholder: 'e.g. 12.5'
            },
          ]
        }
      ]
    }
    // Add more master configs as needed
    return [];

  }
}