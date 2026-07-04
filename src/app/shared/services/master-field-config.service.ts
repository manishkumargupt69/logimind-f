import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environment/environment';
import { TranslationService } from '@/core/i18n/translation.service';
import { PRODUCT_MODEL_ENDPOINTS, PROCESS_LEVEL_ENDPOINTS, USER_ENDPOINTS, OEM_PRODUCT_ENDPOINTS } from '@/apiEndPoint';


@Injectable({ providedIn: 'root' })
export class MasterFieldConfigService {
  private translation = inject(TranslationService);

  getFields(master: string) {
    switch (master) {
      case 'country': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'code',
                label: 'label.code',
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
                transformType: 'allUppercase',
                placeholder: 'placeholder.name'
              },
              {
                name: 'name',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Country name is required',
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              }
            ]
          },
          {
            group: 'group.additionalInformation',
            fields: [
              {
                name: 'currency',
                label: 'label.currency',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                    pattern: '^[A-Z]{3}$'
                  },
                  errorMessages: {
                    required: 'Currency is required',
                    pattern: 'Currency must be exactly 3 uppercase letters'
                  }
                },
                transformType: 'allUppercase',
                placeholder: 'e.g. USD'
              },
              {
                name: 'callingCode',
                label: 'label.callingCode',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                    pattern: '^\\+\\d{1,3}$'
                  },
                  errorMessages: {
                    required: 'Calling code is required',
                    pattern: 'Calling code must start with + followed by 1-3 digits'
                  }
                },
                placeholder: 'e.g. +91',
                specialCase: '+'
              },
              {

                name: 'maxMobileLength',
                label: 'label.maxMobileLength',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    required: true,
                    pattern: '^(?:[7-9]|1[0-5])$'
                  },
                  errorMessages: {
                    required: 'Max mobile length is required',
                    pattern: 'Enter a number between 7 and 15'
                  }
                },
                placeholder: 'Enter max mobile length',
                specialCase: 'numbers-only'

              },
              {
                name: 'continent',
                label: 'label.continent',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Continent is required',
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Continent',
              },
              {
                name: 'timezone',
                label: 'label.timezone',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Timezone is required'
                  }
                },
                placeholder: 'e.g. Asia/Kolkata',
                specialCase: '/-.:()+_'
              }
            ]
          }
        ];
      }
      case 'state': {
        return [
          {
            group: 'Basic Information',
            fields: [
              {
                name: 'code',
                label: 'label.code',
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
                transformType: 'allUppercase',
                placeholder: 'e.g., DL for Delhi'
              },
              {
                name: 'stateCode',
                label: 'label.stateCode',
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
                specialCase: 'numbers-only',
                placeholder: 'e.g., 07 for Delhi'
              },
              {
                name: 'name',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'State name is required'
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter State Name'
              },
              {
                name: 'countryId',
                label: 'label.countryCode',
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
      case 'activityMaster': {
        return [
          {
            group: 'Basic Information',
            fields: [
              {
                name: 'name',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Name is required'
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Name'
              },
              {
                name: 'sequence',
                label: 'label.sequence',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    pattern: '^[0-9]+$'
                  },
                  errorMessages: {
                    pattern: 'Secquence must be a positive number'
                  }
                },
                placeholder: 'e.g. 4'
              },
              {
                name: 'mandatory',
                label: 'label.mandatory',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false
                }
              },
              {
                name: 'repeat',
                label: 'label.repeat',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false
                }
              },
              {
                name: 'multiUser',
                label: 'label.multiUser',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false
                }
              },
              {
                name: 'taskActions',
                label: 'label.actions',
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
                        label: 'label.actionType',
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
                        label: 'label.actionText',
                        colClass: 'col-span-3',
                        unique: false,
                        type: 'text',
                        validations: { required: true },
                        errorMessages: { required: 'Action text is required' },
                        placeholder: 'Enter action text',
                      },
                      {
                        name: 'mandatory',
                        label: 'label.mandatory',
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
                label: 'label.instructions',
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
                        label: 'label.instruction',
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
                            // filters: { InstructionType: { codeValue: 'Delivery' } },
                            // select: { id: true, nameCode: true, description: true, name: true }
                          },
                          optionValue: 'id'
                        }
                      },
                      {
                        name: 'remarks',
                        label: 'label.remarks',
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
      case 'city': {
        return [
          {
            group: 'Basic Information',
            fields: [
              {
                name: 'countryId',
                label: 'label.countryCode',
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
                label: 'label.stateName',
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
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'City name is required',
                  }
                },
                placeholder: 'Name',
                transformType: 'firstLetterUpper'
              }
            ]
          }
        ]
      }
      case 'postalCode': {
        return [
          {
            group: 'Basic Information',
            fields: [
              {
                name: 'countryId',
                label: 'label.countryCode',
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
                label: 'label.stateName',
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
                label: 'label.cityName',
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
                name: 'area',
                label: 'label.postalCodeArea',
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
                        label: 'label.code',
                        colClass: 'col-span-3',
                        unique: true,
                        type: 'text',
                        validations: { required: true, pattern: '^\\d{6}$' },
                        errorMessages: { required: 'Postal code is required', pattern: 'Postal code must be exactly 6 digits' },
                        placeholder: 'Enter postal code'
                      },
                      {
                        name: 'name',
                        label: 'label.cityArea',
                        colClass: 'col-span-3',
                        unique: true,
                        type: 'text',
                        validations: { required: true },
                        errorMessages: { required: 'City area is required' },
                        placeholder: 'Enter city area',
                        transformType: 'allUppercase',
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
      case 'suburb': {
        return [
          {
            group: 'Basic Information',
            fields: [
              {
                name: 'countryId',
                label: 'label.countryCode',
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
                label: 'label.stateName',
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
                label: 'label.cityName',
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
                label: 'label.postalCode',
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
                  searchPayloadKey: 'area.code',
                  isSearchPayloadkeyArray: true,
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
                label: 'label.code',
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
                transformType: 'allUppercase',
                placeholder: 'e.g., DL for Delhi'
              },
              {
                name: 'name',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Suburb name is required'
                  }
                },
                placeholder: 'Enter Suburb Name',
                transformType: 'firstLetterUpper'
              },
            ]
          }
        ]
      }
      case 'region': {
        return [
          {
            group: 'Basic Information',
            fields: [
              {
                name: 'code',
                label: 'label.code',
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
                transformType: 'allUppercase',
                placeholder: 'e.g., DL for Delhi'
              },
              {
                name: 'name',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Region name is required'
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'geoType',
                label: 'label.geoType',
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
                label: 'label.fromGeoName',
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
                      searchPayloadKey: 'area.code',
                      isSearchPayloadkeyArray: true,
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
      case 'zone': {
        return [
          {
            group: 'Basic Information',
            fields: [
              {
                name: 'typeId',
                label: 'label.zoneType',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Zone type is required'
                  }
                },
                placeholder: 'Select a Zone Type',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: { filters: { codeType: 'ZoneType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
              },
              {
                name: 'code',
                label: 'label.code',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Zone code is required'
                  }
                },
                transformType: 'allUppercase',
                placeholder: 'e.g., DL for Delhi'
              },
              {
                name: 'name',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Zone name is required'
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'geoType',
                label: 'label.geoType',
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
                label: 'label.fromGeoName',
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
                      searchPayloadKey: 'area.code',
                      isSearchPayloadkeyArray: true,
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
      case 'subzone': {
        return [
          {
            group: 'Basic Information',
            fields: [
              {
                name: 'type',
                label: 'label.type',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Sub Zone name is required'
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'code',
                label: 'label.code',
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
                transformType: 'allUppercase',
                placeholder: 'e.g., DL for Delhi'
              },
              {
                name: 'name',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Sub Zone name is required'
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'geoType',
                label: 'label.geoType',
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
                label: 'label.fromGeoName',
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
                      searchPayloadKey: 'area.code',
                      isSearchPayloadkeyArray: true,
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
      case 'client': {
        return [
          {
            group: 'Basic Information',
            fields: [
              {
                name: 'name',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Client name is required',
                  }
                },
                specialCase: '.,:;<>{}[]\|`~!@#$%^&*()_-+=\/',
                transformType: 'firstLetterUpper',
                placeholder: 'Name',
              },
              {
                name: 'displayName',
                label: 'label.displayName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Display Name',
                specialCase: '.,:;<>{}[]\|`~!@#$%^&*()_-+=\/'
              },
              {
                name: 'mobile',
                label: 'label.mobile',
                colClass: 'col-span-3',
                config: {
                  type: 'mobile',
                  editable: true,
                  countryControlName: 'countryId',
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Mobile number is required',
                  }
                },
                placeholder: 'e.g. 9876543210',
                specialCase: 'numbers-only'
              },
              {
                name: 'email',
                label: 'label.email',
                colClass: 'col-span-3',
                config: {
                  type: 'email',
                  editable: true,
                  validations: {
                    required: true,
                    email: true,
                  },
                  errorMessages: {
                    required: 'Email address is required',
                    email: 'Please enter a valid email address',
                  }
                },
                placeholder: 'e.g. example@email.com',
              },
              {
                name: 'employeeCount',
                label: 'label.employeeCount',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    pattern: '^[0-9]+$',
                    min: 0,
                  },
                  errorMessages: {
                    pattern: 'Employee count must be a positive number',
                    min: 'Employee count must be at least 0'
                  }
                },
                placeholder: 'e.g. 4'
              }
            ]
          },
          {
            group: 'group.addressInformation',
            fields: [
              {
                name: 'address1',
                label: 'label.address1',
                colClass: 'col-span-6',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Address line 1 is required',
                  }
                },
                placeholder: "e.g. 123 Main St, Apt 4B",
              },
              {
                name: 'address2',
                label: 'label.address2',
                colClass: 'col-span-6',
                config: {
                  type: 'text',
                  editable: true
                },
                placeholder: 'e.g. 12 Main St, Apt 4C',
                specialCase: "-./#&,.,:;<>{}[]\|`~!@#$%^&*()_-+=\/ ()'"
              },
              {
                name: 'stateId',
                label: 'label.stateName',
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
                label: 'label.cityName',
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
            group: 'group.taxInformation',
            fields: [
              {
                name: 'panNo',
                label: 'label.panNo',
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
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric',
                placeholder: 'e.g. ABCDE1234F',
              },
              {
                name: 'gstNo',
                label: 'label.gstNo',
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
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric',
                syncConfig: {
                  sourceFields: ['stateId', 'panNo'],
                  prefixBuilder: 'gstPrefix'
                },
              },
              {
                name: 'tanNo',
                label: 'label.tanNo',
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
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric',
                placeholder: 'e.g. ABCD12345E',
              }
            ]
          }
        ]
      }
      case 'company': {
        return [
          {
            group: 'Basic Information',
            fields: [
              {
                name: 'name',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Company name is required'
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'legalName',
                label: 'label.displayName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Legal name is required'
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Name',
              },
              {
                name: 'phone',
                label: 'label.phone',
                colClass: 'col-span-3',
                config: {
                  type: 'mobile',
                  editable: true,
                  countryControlName: 'countryId',
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Phone number is required'
                  }
                },
                specialCase: 'numbers-only',
                placeholder: 'e.g. 9876543210',
              },
              {
                name: 'email',
                label: 'label.email',
                colClass: 'col-span-3',
                config: {
                  type: 'email',
                  editable: true,
                  validations: {
                    required: true,
                    email: true,

                  },
                  errorMessages: {
                    required: 'Email address is required',
                    email: 'Please enter a valid email address'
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
                label: 'label.address',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Address is required',
                  }
                },
                placeholder: 'e.g. 123 Main St, Apt 4B',
              },
              {
                name: 'address2',
                label: 'label.address2',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                },
                placeholder: 'e.g. 12 Main St, Apt 4C',
              },
              {
                name: 'stateId',
                label: 'label.stateName',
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
                label: 'label.cityName',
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
                label: 'label.postalCode',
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
                  searchPayloadKey: 'area.code',
                  isSearchPayloadkeyArray: true,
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
                label: 'label.panNo',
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
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric',
                placeholder: 'e.g. ABCDE1234F',
              },
              // {
              //   name: 'gstNo',
              //   label: 'GST No',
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
                label: 'label.tanNo',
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
                transformType: 'allUppercase'
              },
              {
                name: 'CIN',
                label: 'label.cin',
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
                transformType: 'allUppercase'
              },
              {
                name: 'gstDetail',
                label: 'label.gstDetails',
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
                        label: 'label.address',
                        colClass: 'col-span-3',
                        type: 'text',
                        config: {

                          editable: true,
                          validations: {
                            required: true,
                          },
                          errorMessages: {
                            required: 'Address is required',
                          }
                        },
                        placeholder: 'e.g. 123 Main St, Apt 4B',
                        specialCase: "-./#&, ()'"
                      },
                      {
                        name: 'address2',
                        label: 'label.address2',
                        colClass: 'col-span-3',
                        type: 'text',
                        config: {
                          editable: true
                        },
                        placeholder: 'e.g. 12 Main St, Apt 4C',
                        specialCase: "-./#&, ()'"
                      },
                      {
                        name: 'stateId',
                        label: 'label.stateName',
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
                        label: 'label.gstNo',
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
                        transformType: 'allUppercase',
                        specialCase: 'alpha-numeric',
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
      case 'quickCode': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'codeType',
                label: 'label.codeType',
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
                label: 'label.codeValue',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Code value is required'
                  }
                },
                transformType: 'capitalizeWithNumbers',
                placeholder: 'Enter Code Value'
              },
              {
                name: 'moduleName',
                label: 'label.moduleName',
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
              },
              {
                name: 'description',
                label: 'label.description',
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
                placeholder: 'Enter Description'
              }
            ]
          },

        ]
      }
      case 'financialYear': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'code',
                label: 'label.code',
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
                label: 'label.label',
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
                label: 'label.startDate',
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
                label: 'label.endDate',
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
      case 'language': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'name',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Language name is required'
                  }
                },
                placeholder: 'e.g. HINDI',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'code',
                label: 'label.code',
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
                label: 'label.nativeName',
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
      case 'processLevel': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'processScope',
                label: 'label.processScope',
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
                  data: [{ label: 'Company', value: 'Company' },
                  { label: 'Module', value: 'Module' }],
                  optionLabel: 'label',
                  optionValue: 'value'
                }
              },
              {
                name: 'parentId',
                label: 'label.moduleName',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Module is required',
                  }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'component/search-component',
                  optionLabel: 'moduleName',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'moduleName',
                    sortOrder: 'asc',
                    filters: { componentType: 'Module' }
                  }
                },
                placeholder: 'select module'
              },
              {
                name: 'subModuleId',
                label: 'label.subModule',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Sub module is required',
                  }
                },
                options: {
                  type: 'dependent',
                  endpoint: 'component/search-component',
                  parentField: 'parentId',
                  optionLabel: 'componentName',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'componentName',
                    sortOrder: 'asc',
                    filters: { componentType: 'Sub-Module' }
                  }
                },
                placeholder: 'Select SubModule'
              },
              {
                name: 'parameterName',
                label: 'label.parameterName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Parameter name is required',
                  }
                },
                placeholder: 'Enter Parameter Name',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'parameterValue',
                label: 'label.parameterValue',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Parameter is required',
                  }
                },
                placeholder: 'Enter Parameter Value',
                transformType: 'capitalizeWithNumbers'
              },
              {
                name: 'impact',
                label: 'label.impact',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,

                  },
                  errorMessages: {
                    required: 'Impact is required',
                  }
                },
                placeholder: 'Impact',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'remark',
                label: 'label.remarks',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: false,
                  },
                  errorMessages: {
                    required: 'Remark is required',
                  }
                },
                placeholder: 'Remark',
                transformType: 'firstLetterUpper'
              }
            ]
          },

        ]
      }
      case 'roleBasedDataSecurity': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'processId',
                label: 'label.process',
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
                  endpoint: 'component/search-component',
                  optionLabel: 'componentName',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'componentName',
                    sortOrder: 'asc',
                    filters: {
                      componentType: 'Module'
                    }
                  }
                },
                placeholder: 'select process'
              },
              {
                name: 'subProcessId',
                label: 'label.subProcess',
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
                  endpoint: 'component/search-component',
                  optionLabel: 'componentName',
                  optionValue: 'id',
                  parentField: { field: 'processId', mapTo: 'parentId' },
                  payload: {
                    sortBy: 'componentName',
                    sortOrder: 'asc',
                    filters: {
                      componentType: 'Sub-Module'
                    }
                  }
                },
                placeholder: 'Select Sub Process'
              },
              {
                name: 'roleIds',
                label: 'label.roles',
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
                label: 'label.fields',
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
      case 'systemLevel': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'level',
                label: 'label.systemLevel',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Level is required',
                  }
                },
                placeholder: 'Level',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'parameterName',
                label: 'label.parameterName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Parameter name is required',
                  }
                },
                placeholder: 'Parameter Name',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'parameterValue',
                label: 'label.parameterValue',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Parameter value is required'
                  }
                },
                placeholder: 'Enter Parameter Value'
              },
              {
                name: 'impact',
                label: 'label.impact',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Impact is required'
                  }
                },
                placeholder: 'Enter Impact',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'remark',
                label: 'label.remarks',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Remark is required'
                  }
                },
                placeholder: 'Enter Remark',
                transformType: 'firstLetterUpper'
              }
            ]
          },

        ]
      }
      case 'component': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'componentType',
                label: 'label.componentType',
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
                label: 'label.moduleName',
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
                transformType: 'firstLetterUpper',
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
                label: 'label.componentName',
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
                  removeParentFieldFromPayload: true
                }
              },
              {
                name: 'orderNo',
                label: 'label.orderNumber',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Order Number is required'
                  }
                },
                placeholder: 'Enter Order Number',
                specialCase: 'numbers-only'

              },
              {
                name: 'parentId',
                label: 'label.parentId',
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
                label: 'label.routerPath',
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
                label: 'label.iconClass',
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
                label: 'label.description',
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
                placeholder: 'Enter Description',
              },
              {
                name: 'mobile',
                label: 'label.mobile',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false
                }
              },
              {
                name: 'mobileRouteLink',
                label: 'label.mobileRouterPath',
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
              },
              {
                name: 'mobileIcon',
                label: 'label.mobileIconClass',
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
                label: 'label.web',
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
      case 'role': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'roleName',
                label: 'label.roleName',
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
                label: 'label.admin',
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
      case 'roleComponent': {
        return [
          {
            group: 'group.roleComponentInformation',
            fields: [
              {
                name: 'roleId',
                label: 'label.roleName',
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
                label: 'label.componentName',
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
      case 'article': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'articleCategoryId',
                label: 'label.category',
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
                placeholder: 'Select category',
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
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Name is required'
                  }
                },
                placeholder: 'Enter name',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'articleLocationId',
                label: 'label.location',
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
                label: 'label.weightKg',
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
                placeholder: 'eg- 12.5'
              },
              {
                name: 'pieces',
                label: 'label.pieces',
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
                placeholder: 'eg- 1'
              },
              {
                name: 'skills',
                label: 'label.skills',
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
                label: 'label.remarks',
                placeholder: 'Enter Remark',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true
                },
                transformType: 'capitalizeWithNumbers'
              },
              {
                name: 'articleDescription',
                label: 'label.description',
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
            group: 'group.dimension',
            fields: [
              {
                name: 'dimensionLength',
                label: 'label.length',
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
                placeholder: 'eg- 60'
              },
              {
                name: 'dimensionWidth',
                label: 'label.width',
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
                placeholder: 'eg- 40',
                specialCase: 'regex:[0-9.]'
              },
              {
                name: 'dimensionHeight',
                label: 'label.height',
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
                placeholder: 'eg- 35'
              },
              {
                name: 'dimensionUom',
                label: 'label.dimensionUnit',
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
                    sortOrder: 'asc',
                    select: {
                      "id": true,
                      "typeId": true,
                      "description": true,
                      "type": { select: { codeType: true, id: true } },
                      "options": true,
                      "optionDetails": true
                    }
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }

              },
            ]
          },
          {
            group: 'group.volume',
            fields: [
              {
                name: 'volumeWithoutPacking',
                label: 'label.volumeWithoutPacking',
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
                placeholder: 'eg- 0.08'
              },
              {
                name: 'volumeWithPacking',
                label: 'label.volumeWithPacking',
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
                placeholder: 'eg- 0.1'
              },
              {
                name: 'volumeUom',
                label: 'label.volumeUnit',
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
                    sortOrder: 'asc',
                    select: {
                      "id": true,
                      "typeId": true,
                      "description": true,
                      "type": { select: { codeType: true, id: true } },
                      "options": true,
                      "optionDetails": true
                    }
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }

              }
            ]
          },
          {
            group: 'group.otherInformation',
            fields: [
              {
                name: 'deinstallationRequired',
                label: 'label.deinstallationRequired',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false  // Default to not required
                }
              },
              {
                name: 'installationRequired',
                label: 'label.installationRequired',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false  // Default to not required
                }
              },
              {
                name: 'isActive',
                label: 'label.isActive',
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
                label: 'label.cratingRequired',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false  // Default to not required
                }
              },
              {
                name: 'deinstallationEffortHrs',
                label: 'label.deinstallationEffortHrs',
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
                placeholder: 'eg 0',
                showWhen: { field: 'deinstallationRequired', value: true }
              },
              {
                name: 'deinstallationCost',
                label: 'label.deinstallationCost',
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
                label: 'label.installationCostPerUnit',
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
                label: 'label.installationEffortHrs',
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
                label: 'label.packingMaterials',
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
                        label: 'label.item',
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
                            sortOrder: 'asc',
                            select: {
                              id: true,
                              nameCode: true,
                              weightuom: true
                            }
                          },
                          optionLabel: 'nameCode',
                          optionValue: 'id'
                        },
                      },
                      {
                        name: 'requiredUom',
                        label: 'label.requiredUom',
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
                        label: 'label.stockedUom',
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
                            sortOrder: 'asc',
                            select: {
                              "id": true,
                              "typeId": true,
                              "description": true,
                              "type": { select: { codeType: true, id: true } },
                              "options": true,
                              "optionDetails": true
                            }
                          },
                          optionLabel: 'label',
                          optionValue: 'value',
                          responseTransform: (response: any) =>
                            (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                              .map((o: any) => ({
                                label: o.aliasName || o.value,
                                value: o.value
                              })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                        }
                      },
                      {
                        name: 'stockedQty',
                        label: 'label.stockedQty',
                        type: 'number',
                        validations: { required: true, min: 0 },
                        errorMessages: { required: 'Stocked quantity is required' },
                        placeholder: 'Enter stocked quantity'
                      },
                      {
                        name: 'stockedToRequiredRatio',
                        label: 'label.stockedToRequiredRatio',
                        type: 'number',
                        validations: { required: true, min: 0 },
                        errorMessages: { required: 'Ratio is required' },
                        placeholder: 'Enter ratio'
                      },
                      {
                        name: 'remarks',
                        label: 'label.remarks',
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
      case 'item': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'goodsServiceId',
                label: 'label.itemNature',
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
                placeholder: 'placeholder.itemNature',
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
                label: 'label.itemGroup',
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
                placeholder: 'placeholder.itemGroup',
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
                label: 'label.itemSubGroup',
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
                placeholder: 'placeholder.itemSubGroup',
                options: {
                  type: 'dependent',
                  endpoint: 'itemSubGroup/search-itemSubGroup',
                  optionLabel: 'nameCode',
                  optionValue: 'id',
                  parentField: 'itemGroupId',
                  payload: {
                    filters: {
                      itemSubGroupName: { not: 'Tyre' }
                    },
                    sortBy: 'nameCode',
                    sortOrder: 'asc',
                    select: {
                      itemSubGroupName: true,
                      nameCode: true,
                      id: true
                    }
                  }
                }
              },
              {
                name: 'purposeId',
                label: 'label.purpose',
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
                placeholder: 'placeholder.purpose',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'ItemPurpose' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'itemTypeId',
                label: 'label.itemType',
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
                placeholder: 'placeholder.itemType',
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
                name: 'itemCode',
                label: 'label.itemCode',
                placeholder: 'placeholder.enterCode',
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
                transformType: 'allUppercase',
                specialCase: '- '
              },
              {
                name: 'itemName',
                label: 'label.itemName',
                placeholder: 'placeholder.enterName',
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
                name: 'description',
                label: 'label.description',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: false,
                  },
                  errorMessages: {
                    required: 'Description is required',
                  }
                },
                placeholder: 'placeholder.enterDescription',
                transformType: 'capitalizeWithNumbers',
              },
              {
                name: 'uom',
                label: 'label.uom',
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
                placeholder: 'placeholder.selectUom',
                options: {
                  type: 'dynamic',
                  endpoint: 'uom/search-uom',
                  payload: {
                    filters: { type: { codeValue: 'Inventory' } },
                    "select": {
                      "id": true,
                      "typeId": true,
                      "description": true,
                      "type": { select: { codeType: true, id: true } },
                      "options": true,
                      "optionDetails": true
                    },
                    sortBy: 'options',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }
              },
              {
                name: 'makeId',
                label: 'label.oem',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Select an OEM'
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
                name: 'productId',
                label: 'label.product',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Select a model number'
                  }
                },
                options: {
                  type: 'dependent',
                  parentField: { field: 'makeId', mapTo: 'oemId' },
                  endpoint: OEM_PRODUCT_ENDPOINTS.GET_ALL,
                  optionLabel: 'label',
                  optionValue: 'value',
                  searchPayloadKey: 'product.codeValue',
                  searchPayloadType: 'array',
                  payload: {
                    select: {
                      productId: true,
                      product: { select: { codeValue: true, id: true } },
                      nameCode: true,
                      id: true
                    },
                    filters: { product: { codeValue: { not: 'Tyre' } } },
                    sortBy: 'product.codeValue',
                    sortOrder: 'asc'
                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    return data.map((item: any) => ({
                      label: item?.product?.codeValue || '',
                      value: item?.product?.id || ''
                    }));
                  }
                },
                placeholder: 'Select a model number'
              },
              {
                name: 'modelId',
                label: 'label.modelNo',
                colClass: 'col-span-3',
                linkKey: 'model',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Select a model number'
                  }
                },
                options: {
                  type: 'dependent',
                  parentField: 'productId',
                  endpoint: PRODUCT_MODEL_ENDPOINTS.GET_ALL,
                  optionLabel: 'modelName',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'modelName',
                    sortOrder: 'asc',
                    select: { emissionStandardId: true, capacityTon: true, tareWeightTon: true, grossWeightTon: true, modelName: true, id: true, makeId: true, noOfTyresWithoutStephne: true, noOfStephne: true }
                  }
                },
                placeholder: 'Select a model number'
              },
              {
                name: 'partModel',
                label: 'label.partModel',
                placeholder: 'e.g., PMX-220',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: false,
                  }
                },
                transformType: 'allUppercase',
                specialCase: '- '
              },

              {
                name: 'accountId',
                label: 'label.ledgerAccount',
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
              {
                name: 'weightuom',
                label: 'label.weightUom',
                colClass: 'col-span-3',
                showWhen: { field: 'goodsServiceId', value: 'Goods', matchByLabel: true },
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
                    "select": {
                      "id": true,
                      "typeId": true,
                      "description": true,
                      "type": { select: { codeType: true, id: true } },
                      "options": true,

                    },
                    sortBy: 'options',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }
              },
              {
                name: 'weightKg',
                label: 'label.weight',
                colClass: 'col-span-3',
                showWhen: { field: 'goodsServiceId', value: 'Goods', matchByLabel: true },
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
                label: 'label.volumeUom',
                colClass: 'col-span-3',
                showWhen: { field: 'goodsServiceId', value: 'Goods', matchByLabel: true },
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
                    sortOrder: 'asc',
                    "select": {
                      "id": true,
                      "typeId": true,
                      "description": true,
                      "type": { select: { codeType: true, id: true } },
                      "options": true

                    },
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }
              },
              {
                name: 'volume',
                label: 'label.volume',
                colClass: 'col-span-3',
                showWhen: { field: 'goodsServiceId', value: 'Goods', matchByLabel: true },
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
                placeholder: 'eg 12',
                specialCase: '.'
              },
              {
                name: 'ghu',
                label: 'label.ghu',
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
                label: 'label.serialNo',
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
            group: 'group.maintenanceDetail',
            // item-master
            fields: [
              {
                name: 'workGroupId',
                label: 'label.workGroup',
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
                  endpoint: 'itemWorkGroup/search-itemWorkGroup',
                  searchPayloadKey: 'description',
                  payload: {
                    sortBy: 'description',
                    sortOrder: 'asc',
                    select: {
                      id: true,
                      description: true,
                      itemWorkGroup: {
                        select: { id: true, codeValue: true }
                      }
                    }
                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    if (Array.isArray(data)) {
                      data.forEach((item: any) => {
                        item.displayLabel = item.itemWorkGroup?.codeValue || item.description || '';
                      });
                    }
                    return data;
                  },
                  optionLabel: 'displayLabel',
                  optionValue: 'id'
                }
              },
              {
                name: 'workSubGroupId',
                label: 'label.workSubGroup',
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
                  type: 'dependent',
                  parentField: { field: 'workGroupId', mapTo: 'itemWorkGroupMasterId' },
                  endpoint: 'itemWorkSubGroup/search-itemWorkSubGroup',
                  searchPayloadKey: 'itemWorkSubGroup.codeValue',
                  searchPayloadType: 'array',
                  payload: {
                    page: 0,
                    limit: 50,
                    select: {
                      id: true,
                      itemWorkSubGroup: {
                        select: {
                          id: true,
                          codeValue: true
                        }
                      }
                    },

                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    if (Array.isArray(data)) {
                      data.forEach((item: any) => {
                        item.codeValue = item.itemWorkSubGroup?.codeValue || '';
                      });
                    }
                    return data;
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'usedInItemCodeId',
                label: 'label.usedInItemCode',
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
                label: 'label.defaultFitmentPos',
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
                transformType: 'firstLetterUpper',
                placeholder: 'e.g., Front Left'
              },
              {
                name: 'afterUseId',
                label: 'label.afterUse',
                placeholder: 'Select After Use',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: false
                  },
                  errorMessages: {
                    pattern: 'After use can only contain letters and spaces'
                  }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'ItemAfterUse' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'expectedLife',
                label: 'label.expectedLife',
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
              {
                name: 'metalTypeId',
                label: 'label.metalType',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'MetalType' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
                placeholder: 'Select Metal Type'
              },
              {
                name: 'barCodePrint',
                label: 'label.barCodePrint',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false }
                },
                options: {
                  type: 'static',
                  data: [
                    { label: 'Single', value: 'SINGLE' },
                    { label: 'Multiple', value: 'MULTIPLE' }
                  ]
                },
                placeholder: 'Select Barcode Print Type'
              },
              {
                name: 'inWardUnit',
                label: 'label.inWardUnit',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false }
                },
                placeholder: 'Select Inward Unit',
                options: {
                  type: 'dynamic',
                  endpoint: 'uom/search-uom',
                  payload: {
                    filters: { type: { codeValue: 'Inventory' } },
                    select: {
                      id: true,
                      typeId: true,
                      description: true,
                      type: { select: { codeType: true, id: true } },
                      options: true,
                      optionDetails: true
                    },
                    sortBy: 'options',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }
              },
              {
                name: 'outWardUnit',
                label: 'label.outWardUnit',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false }
                },
                placeholder: 'Select Outward Unit',
                options: {
                  type: 'dynamic',
                  endpoint: 'uom/search-uom',
                  payload: {
                    filters: { type: { codeValue: 'Inventory' } },
                    select: {
                      id: true,
                      typeId: true,
                      description: true,
                      type: { select: { codeType: true, id: true } },
                      options: true,
                      optionDetails: true
                    },
                    sortBy: 'options',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }
              },
              {
                name: 'MRP',
                label: 'label.mrp',
                placeholder: 'e.g., 999.99',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: true,
                  validations: {
                    min: 0,
                    pattern: '^\\d+(\\.\\d{1,2})?$'
                  },
                  errorMessages: {
                    min: 'MRP must be at least 0',
                    pattern: 'MRP must be a valid number with up to 2 decimal places'
                  }
                }
              },
              {
                name: 'openingRate',
                label: 'label.openingRate',
                placeholder: 'e.g., 500.00',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: true,
                  validations: {
                    min: 0,
                    pattern: '^\\d+(\\.\\d{1,2})?$'
                  },
                  errorMessages: {
                    min: 'Opening rate must be at least 0',
                    pattern: 'Opening rate must be a valid number with up to 2 decimal places'
                  }
                }
              },
              {
                name: 'discount',
                label: 'label.discount',
                placeholder: 'e.g., 10',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: true,
                  validations: {
                    min: 0,
                    max: 100,
                    pattern: '^\\d+(\\.\\d{1,2})?$'
                  },
                  errorMessages: {
                    min: 'Discount must be at least 0',
                    max: 'Discount cannot exceed 100',
                    pattern: 'Discount must be a valid number'
                  }
                }
              },
              {
                name: 'deadStockDays',
                label: 'label.deadStockDays',
                placeholder: 'e.g., 30',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    min: 0,
                    pattern: '^\\d+$'
                  },
                  errorMessages: {
                    min: 'Dead stock days must be at least 0',
                    pattern: 'Dead stock days must be a valid number'
                  }
                }
              },
              {
                name: 'used',
                label: 'label.used',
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
            group: 'group.classificationDetails',
            fields: [
              {
                name: 'hsnSacCodeId',
                label: 'label.hsnSacCode',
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
                    sortOrder: 'asc',
                    "select": {
                      "id": true,
                      "hsnSacCode": true,
                      "description": true
                    }
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  searchPayloadKey: 'hsnSacCode',
                  responseTransform: (response: any) => {
                    const options = response.data?.data?.flatMap((item: any) => item || {}) || [];
                    return options.map((option: any) => ({
                      label: `${option.hsnSacCode} (${option.description})`,
                      value: option.id
                    }));
                  }
                }
              },
              {
                name: 'invTracking',
                label: 'label.invTracking',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false
                }
              },
              {
                name: 'invTrackingMethodId',
                label: 'label.inventoryTracking',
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
                    filters: { codeType: 'ItemInvTrackingMethod' },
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
            group: 'group.inventoryDetails',
            fields: [
              {
                name: 'fsnCategoryId',
                label: 'label.fsnCategory',
                colClass: 'col-span-3',
                showWhen: { field: 'goodsServiceId', value: 'Goods', matchByLabel: true },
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
                    filters: { codeType: 'ItemFSNCategory' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'minStockLevel',
                label: 'label.minStockLevel',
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
                label: 'label.maxStockLevel',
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
                label: 'label.reorderLevel',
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
                label: 'label.reorderQty',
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
                label: 'label.leadTime',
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
                label: 'label.defaultLocation',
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
                transformType: 'firstLetterUpper',
                specialCase: '-'
              },
              {
                name: 'safetyStock',
                label: 'label.safetyStock',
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
            group: 'group.pricingAndCosting',
            fields: [
              {
                name: 'purchasePrice',
                label: 'label.purchasePrice',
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
                label: 'label.preferredVendor',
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
                    sortOrder: 'asc',
                    include: { status: { select: { codeValue: true } } },
                    filters: { 'status': { 'codeValue': 'Approved' } }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'         // Or 'vendorId' if that matches better
                }
              },
              {
                name: 'vendorPartCode',
                label: 'label.vendorPartCode',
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
                label: 'label.vendorLeadTime',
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
                label: 'label.moq',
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
                label: 'label.warrantyPeriod',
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
            group: 'group.assetInformation',
            fields: [
              {
                name: 'isFixedAsset',
                label: 'label.isFixedAsset',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'assetCodePrefix',
                label: 'label.assetCodePrefix',
                placeholder: 'e.g., AST',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Asset code prefix is required'
                  }
                },
                showWhen: { field: 'isFixedAsset', value: true }
              },
              {
                name: 'assetTypeId',
                label: 'label.assetType',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: false
                  }
                },
                placeholder: 'e.g., Capital Asset',
                showWhen: { field: 'isFixedAsset', value: true },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'ItemAssetType' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'assetId',
                label: 'label.asset',
                colClass: 'col-span-3',
                placeholder: 'e.g., AST-1001',
                showWhen: { field: 'isFixedAsset', value: true },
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
                label: 'label.depreciationMethod',
                placeholder: 'Select Depreciation Method',
                showWhen: { field: 'isFixedAsset', value: true },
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
                  payload: { filters: { codeType: 'ItemFADepreciationMethod' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
              }
            ]
          }
        ];
      }
      case 'ghu': {
        return [
          {
            group: 'Basic Information',
            fields: [
              {
                name: 'ghuCodeId',
                label: 'label.ghu',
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
                  payload: {
                    sortBy: 'nameCode', sortOrder: 'asc', filters: { ghu: true },
                    select: {
                      id: true,
                      nameCode: true,
                      volume: true,
                      volumeUom: true,
                      weightKg: true,
                      weightuom: true
                    }
                  }
                }
              },
              {
                name: 'size',
                label: 'label.size',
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
                    sortOrder: 'asc',
                    select: {
                      "id": true,
                      "typeId": true,
                      "description": true,
                      "type": { select: { codeType: true, id: true } },
                      "options": true,
                      "optionDetails": true
                    }
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }
              },
              {
                name: 'reUsable',
                label: 'label.reusable',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'materialTypeId',
                label: 'label.material',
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
                  payload: { filters: { codeType: 'ItemMaterialType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'description',
                label: 'label.description',
                placeholder: "e.g., Plastic Container - Large",
                colClass: 'col-span-3',
                transformType: 'firstLetterUpper',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Description is required'
                  },
                }
              },
              {
                name: 'checkWeightConstraints',
                label: 'label.checkWeightConstraints',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false  // Default to checking weight constraints
                }
              },
              {
                name: 'checkVolumeConstraints',
                label: 'label.checkVolumeConstraints',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'equipment',
                label: 'label.handlingEquipments',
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
                        label: 'label.equipment',
                        unique: true,
                        placeholder: 'Select Equipment',
                        type: 'select',
                        validations: { required: true },
                        errorMessages: { required: 'Equipment is required' },
                        options: {
                          type: 'dynamic',
                          endpoint: 'item/search-item',
                          optionLabel: 'nameCode',
                          optionValue: 'id',
                          payload: { filters: { itemType: { codeValue: 'Equipment' } }, sortBy: 'nameCode', sortOrder: 'asc' }
                        }
                      },
                      {
                        name: 'quantity',
                        label: 'label.quantity',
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
                        label: 'label.instruction',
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
                label: 'label.tripIncompatibility',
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
                        label: 'label.ghu',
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
                        label: 'label.description',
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
            group: 'group.weight',
            fields: [
              {
                name: 'tareWeight',
                label: 'label.tareWeight',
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
                label: 'label.maxWeight',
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
                label: 'label.weightUOM',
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
            group: 'group.volume',
            fields: [
              {
                name: 'internalVolume',
                label: 'label.internalVolume',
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
                label: 'label.externalVolume',
                placeholder: 'e.g., 5.5',
                colClass: 'col-span-3',
                linkedTo: 'item',
                linkedField: 'volume',
                config: {
                  type: 'number',
                  editable: true,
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
            group: 'group.externalDimension',
            fields: [
              {
                name: 'externalLength',
                label: 'label.externalLength',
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
                label: 'label.externalWidth',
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
                label: 'label.externalHeight',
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
                label: 'label.externalUom',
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
            group: 'group.internalDimension',
            fields: [
              {
                name: 'internalLength',
                label: 'label.internalLength',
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
                label: 'label.internalWidth',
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
                label: 'label.internalHeight',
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
                label: 'label.internalUom',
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
      case 'cusGhuMap': {
        return [
          {
            name: 'customerGHUCode',
            label: 'label.code',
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
            transformType: 'firstLetterUpper'
          },
          {
            name: 'customerGHUDescription',
            label: 'label.description',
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
            transformType: 'firstLetterUpper'
          },
          {
            name: 'status',
            label: 'label.status',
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
            label: 'label.code',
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
            label: 'label.customerName',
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
            label: 'label.customerCode',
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
            label: 'label.remarks',
            placeholder: 'Remarks',
            colClass: 'col-span-3',
            config: {
              type: 'textarea',
              editable: true,
              validations: {
              },
              errorMessages: {
              }
            },
            transformType: 'firstLetterUpper',
          }
        ]
      }
      case 'defaultComponent': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'action',
                label: 'label.action',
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
                label: 'label.componentName',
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
      case 'branch': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'branchCode',
                label: 'label.code',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                },
                transformType: 'allUppercase',
                placeholder: 'Enter Branch Code',
              },
              {
                name: 'branchName',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Branch name is required',
                  }
                },
                placeholder: 'Enter Branch Name',
                transformType: 'capitalizeWithNumbers',
              },
              {
                name: 'branchStatusId',
                label: 'label.status',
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
                name: 'branchTypes',
                label: 'label.type',
                colClass: 'col-span-3',
                config: {
                  type: 'multi-select',
                  mappingIdKey: 'typeId',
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
                label: 'label.openDate',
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
                name: 'branchManagerId',
                label: 'label.manager',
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
              },
              {
                name: 'offeredService',
                label: 'label.offeredService',
                colClass: 'col-span-3',
                config: {
                  type: 'multi-select',
                  mappingIdKey: 'serviceId',
                  editable: true,
                  validations: {
                    required: false
                  },
                  errorMessages: {
                    required: ''
                  }
                },
                placeholder: 'Select Offered Service',
                options: {
                  type: 'dynamic',
                  endpoint: 'item/search-item',
                  payload: {
                    sortBy: 'nameCode',
                    sortOrder: 'asc',
                    filters: { goodsService: { codeValue: 'Services' } },
                    include: { goodsService: { select: { codeValue: true } } }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                }
              }
            ]
          },
          {
            group: 'group.addressInformation',
            fields: [
              {
                name: 'branchAddress1',
                label: 'label.address1',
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
                label: 'label.address2',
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
                label: 'label.stateName',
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
                label: 'label.cityName',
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
                label: 'label.postalCode',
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
                  searchPayloadKey: 'area.code',
                  isSearchPayloadkeyArray: true,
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
            group: 'group.geographicalInformation',
            fields: [
              {
                name: 'latitude',
                label: 'label.latitude',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: false,
                  validations: {
                    pattern: '^\\d*(\\.\\d+)?$'
                  },
                  errorMessages: {
                    pattern: 'Latitude must be a valid number'
                  }
                },
                placeholder: 'Autofilled from location',
                specialCase: '.'
              },
              {
                name: 'longitude',
                label: 'label.longitude',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: false,
                  validations: {
                    pattern: '^\\d*(\\.\\d+)?$'
                  },
                  errorMessages: {
                    pattern: 'Longitude must be a valid number'
                  }
                },
                placeholder: 'Autofilled from location',
                specialCase: '.'
              },
              {
                name: 'zoneId',
                label: 'label.zone',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: false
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
            group: 'group.contactInformation',
            fields: [
              {
                name: 'contactPerson',
                label: 'label.name',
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
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Contact Person Name'
              },
              {
                name: 'contactPhone',
                label: 'label.phone',
                colClass: 'col-span-3',
                config: {
                  type: 'mobile',
                  countryControlName: 'countryId',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Phone number is required'
                  }
                },
                specialCase: 'numbers-only',
                placeholder: 'e.g. 9876543210',
              },
              {
                name: 'contactEmail',
                label: 'label.email',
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
          //    
          //         },
          //         errorMessages: {
          //           required: 'Bill series is required',
          //       
          //         }
          //       },
          //       transformType: 'allUppercase',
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
          //       transformType: 'allUppercase',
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
          //       transformType: 'allUppercase',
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
      case 'ship-point': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'name',
                label: 'label.name',
                colClass: 'sm',
                config: {
                  type: 'text',
                  editable: false,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Name is required',
                  }
                },
                readOnly: true,
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Name'
              },
              {
                name: 'typeId',
                label: 'label.type',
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
                label: 'label.name',
                colClass: 'col-span-3',
                showWhen: { noneOf: [{ field: 'typeId', value: 'Consignor-Consignee', matchByLabel: true }, { field: 'typeId', value: '' }] },
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: false,
                  },
                  errorMessages: {
                    required: 'Name is required',
                  }
                },
                readOnly: false,
                transformType: 'capitalizeWithNumbers',
                placeholder: 'Enter Name'
              },
              {
                name: 'consigneeType',
                label: 'label.consigneeType',
                colClass: 'col-span-3',
                showWhen: { field: 'typeId', value: 'Consignor-Consignee', matchByLabel: true },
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
                label: 'label.dealerName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: false
                  }
                },
                transformType: 'capitalizeWithNumbers',
                placeholder: 'Enter Dealer Name',
                showWhen: { field: 'consigneeType', value: 'DEALER', matchByLabel: true }
              },
              {
                name: 'customerId',
                label: 'label.customerName',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: false
                  }
                },
                placeholder: 'Select Customer Name',
                showWhen: { field: 'typeId', value: 'Consignor-Consignee', matchByLabel: true },
                options: {
                  type: 'dynamic',
                  endpoint: 'customer/search-customer',
                  payload: { sortBy: 'nameCode', sortOrder: 'asc', select: { nameCode: true, id: true, name: true } },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                }
              }
            ]
          },
          {
            group: 'group.addressInformation',
            fields: [
              {
                name: 'address1',
                label: 'label.address1',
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
                label: 'label.address2',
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
                label: 'label.locationName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Location name is required',
                    pattern: 'Name can only contain letters and spaces'
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'stateId',
                label: 'label.stateName',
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
                label: 'label.cityName',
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
                label: 'label.postalCode',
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
                  searchPayloadKey: 'area.code',
                  isSearchPayloadkeyArray: true,//object, array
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
                label: 'label.geofencingStatus',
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
            group: 'group.geographicInformation',
            fields: [
              {
                name: 'latitude',
                label: 'label.latitude',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: false,
                  validations: {
                    pattern: '^\\d*(\\.\\d+)?$'
                  },
                  errorMessages: {
                    pattern: 'Latitude must be a valid number'
                  }
                },
                placeholder: 'Autofilled from location',
                specialCase: '.'
              },
              {
                name: 'longitude',
                label: 'label.longitude',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: false,
                  validations: {
                    pattern: '^\\d*(\\.\\d+)?$'
                  },
                  errorMessages: {
                    pattern: 'Longitude must be a valid number'
                  }
                },
                placeholder: 'Autofilled from location',
                specialCase: '.'
              },
              {
                name: 'googleLocation',
                label: 'label.googleMapsLink',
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
            group: 'group.contactInformation',
            fields: [
              {
                name: 'contactPerson',
                label: 'label.name',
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
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Contact Person Name'
              },
              {
                name: 'contactPhone',
                label: 'label.phone',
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
                specialCase: 'numbers-only',
                placeholder: 'e.g. 9876543210',
              },
              {
                name: 'contactEmail',
                label: 'label.email',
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
      case 'customer': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'autoCodeGenerated',
                label: 'label.autoCodeGenerated',
                colClass: 'col-span-1',
                defaultValue: true,
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: true
                }
              },
              {
                name: 'code',
                label: 'label.code',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Code is required',
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'e.g. CODE-101',
                specialCase: '-',
                showWhen: { field: 'autoCodeGenerated', value: false }
              },
              {
                name: 'name',
                label: 'label.name',
                colClass: 'col-span-4',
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
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'mobile',
                label: 'label.mobile',
                colClass: 'col-span-3',
                config: {
                  type: 'mobile',
                  editable: true,
                  countryControlName: 'countryId',
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Mobile number is required'
                  }
                },
                placeholder: 'e.g. 9876543210',
                specialCase: 'numbers-only'
              },
              {
                name: 'email',
                label: 'label.email',
                colClass: 'col-span-3',
                config: {
                  type: 'email',
                  editable: true,
                  validations: {
                    required: true,
                    email: true,
                  },
                  errorMessages: {
                    required: 'Email address is required',
                    email: 'Please enter a valid email address',
                  }
                },
                placeholder: 'e.g. example@email.com',
              },
              {
                name: 'companyTypeId',
                label: 'label.companyType',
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
                  payload: { filters: { codeType: 'CompanyIncorporationType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'customerGroupId',
                label: 'label.customerGroup',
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
                  endpoint: 'customerGroup/search-customerGroup',
                  payload: { sortBy: 'customerGroup', sortOrder: 'asc' },
                  optionLabel: 'customerGroup',
                  optionValue: 'id'
                },
                placeholder: 'Select customer group',
              },
              {
                name: 'categoryId',
                label: 'label.category',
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
                  payload: { filters: { codeType: 'CustPayCategory' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
                placeholder: 'Select Category',
              },
              {
                name: 'panNo',
                label: 'label.panNo',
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
                    required: 'Pan No is required',
                    pattern: 'PAN number must be in format: ABCDE1234F'
                  }
                },
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric',
                placeholder: 'e.g. ABCDE1234F',
              },
              {
                name: 'tanNo',
                label: 'label.tanNo',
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
                    required: 'Tan No is required',
                    maxlength: 'TIN number must be exactly 11 digits'
                  }
                },
                placeholder: 'e.g. AAAA99999A',
                transformType: 'allUppercase'
              },
              {
                name: 'LOBId',
                label: 'label.lob',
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
                  payload: { filters: { codeType: 'CustomerLOB' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
                placeholder: 'Select LOB',
              },
              {
                name: 'salesPersonId',
                label: 'label.salesPerson',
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
                label: 'label.accountManager',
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
                label: 'label.website',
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
                label: 'label.clientVendorCode',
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
                label: 'label.clientVendorRating',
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
                label: 'label.customerApiKey',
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
                label: 'label.creditLimit',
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
              // New Tabular Field Configuration
              {
                name: 'contacts',
                label: 'label.contactDetails',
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
                        label: 'label.name',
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
                        label: 'label.phone',
                        type: 'text',
                        unique: true,
                        config: {
                          type: 'text',
                          editable: true,
                          validations: {
                            required: true,
                            minlength: 10,
                            maxlength: 10,
                            pattern: '^[6-9]\\d{9}$'
                          },
                          errorMessages: {
                            required: 'Phone number is required',
                            minlength: 'Phone number must be exactly 10 digits',
                            maxlength: 'Phone number must be exactly 10 digits',
                            pattern: 'Phone number must start with 6, 7, 8, or 9'
                          }
                        },
                        specialCase: 'numbers-only',
                        placeholder: 'e.g. 9876543210',
                      },
                      {
                        name: 'email',
                        label: 'label.email',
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
                        label: 'label.designation',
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
            group: 'group.addressInformation',
            fields: [
              {
                name: 'address1',
                label: 'label.address1',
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
                label: 'label.address2',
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
                label: 'label.countryCode',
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
                label: 'label.stateName',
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
                label: 'label.cityName',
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
                label: 'label.postalCode',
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
                  searchPayloadKey: 'area.code',
                  isSearchPayloadkeyArray: true,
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
            group: 'group.taxInformation',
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
              //   transformType: 'allUppercase'
              // },
              {
                name: 'cin',
                label: 'label.cin',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                    pattern: '^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$'
                  },
                  errorMessages: {
                    required: 'Cin No is required',
                    pattern: 'CIN must be in format: L12345MH2020PLC123456'
                  }
                },
                // showWhen: { field: 'gstRegistered', value: true },
                placeholder: 'e.g. L12345MH2020PLC123456',
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric'
              },
              {
                name: 'gstDetail',
                label: 'label.gstDetails',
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
                        label: 'label.address1',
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
                        label: 'label.address2',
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
                        label: 'label.stateName',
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
                        label: 'label.gstNo',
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
                        transformType: 'allUppercase',
                        specialCase: 'alpha-numeric',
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
                label: 'label.customer',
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
                        label: 'label.addressType',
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
                          payload: { filters: { codeType: 'AddressType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                          optionLabel: 'codeValue',
                          optionValue: 'id'
                        }
                      },
                      {
                        name: 'address1',
                        label: 'label.address1',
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
                        label: 'label.address2',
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
                        label: 'label.countryCode',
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
                        label: 'label.stateName',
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
                        label: 'label.cityName',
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
                        label: 'label.postalCode',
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
                          searchPayloadKey: 'area.code',
                          isSearchPayloadkeyArray: true,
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
          },
          {
            group: 'group.configurationParameters',
            fields: [
              {
                name: 'grRequired',
                label: 'label.grRequired',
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
                label: 'label.rateOnFirstGr',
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
                label: 'label.billingDateManual',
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
                label: 'label.blacklisted',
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
                label: 'label.supplementaryBillWithoutMainBill',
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
                label: 'label.isRateChartLocked',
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
                label: 'label.showCNSAddInBR',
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
                name: 'orderBreakAllowed',
                label: 'label.orderBreakAllowed',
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
                name: 'multiCNAllowed',
                label: 'label.multiCNAllowed',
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
                name: 'CNBreakAllowed',
                label: 'label.CNBreakAllowed',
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
            ]
          }
        ];
      }
      case 'customerContract': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'contractName',
                label: 'label.name',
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
                label: 'label.description',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                  }
                },
                specialCase: `.-_/`,
                placeholder: 'Contract Description',
              },
              {
                name: 'customerProjectName',
                label: 'label.customerProjectName',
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
                label: 'label.rfpNumber',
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
                transformType: 'allUppercase',
                specialCase: `!@#$%^&*()_+-={}[]|:;"'<>,.?/~\` `,
                placeholder: 'RFP Number'
              },
              {
                name: 'rfpDate',
                label: 'label.rfpDate',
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
                label: 'label.category',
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
                label: 'label.contractStartDate',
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
                label: 'label.contractEndDate',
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
                label: 'label.standardContract',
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
                label: 'label.customerName',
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
                label: 'label.rateCharts',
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
                        label: 'label.geoType',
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
                        label: 'label.fromGeoName',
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
                        label: 'label.toGeoName',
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
                        label: 'label.materialType',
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
                        label: 'label.vehicleType',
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
                        label: 'label.service',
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
                        label: 'label.subService',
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
                        label: 'label.freightRate',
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
                        label: 'label.chargeType',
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
                        label: 'label.rateBasis',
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
                        label: 'label.startDate',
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
                        label: 'label.endDate',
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
                label: 'label.liabilities',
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
                        label: 'label.mainClauseCode',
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
                        label: 'label.subClauseCode',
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
                        label: 'label.applicable',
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
                        label: 'label.rate',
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
                        label: 'label.rateUom',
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
                        label: 'label.clauseDetails',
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
                label: 'label.documents',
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
                    apiUrl: environment.baseUrls.api + 'quick/search-generalCode',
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
      case 'vendor': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'autoCodeGenerated',
                label: 'label.autoCodeGenerated',
                colClass: 'col-span-1',
                defaultValue: true,
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: true
                }
              },
              {
                name: 'code',
                label: 'label.code',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Code is required',
                  }
                },
                transformType: 'allUppercase',
                placeholder: 'e.g. CODE-101',
                specialCase: '-',
                showWhen: { field: 'autoCodeGenerated', value: false }
              },
              {
                name: 'name',
                label: 'label.name',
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
                transformType: 'firstLetterUpper'
              },
              {
                name: 'vendorTypes',
                label: 'label.vendorTypes',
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
                label: 'label.contactPerson',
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
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'mobile',
                label: 'label.mobile',
                colClass: 'col-span-3',
                config: {
                  type: 'mobile',
                  editable: true,
                  countryControlName: 'countryId',
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Mobile number is required'
                  }
                },
                placeholder: 'e.g. 9876543210',
                specialCase: 'numbers-only'
              },
              {
                name: 'email',
                label: 'label.email',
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
                label: 'label.ledger',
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
                label: 'label.paymentTerm',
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
                name: 'associatedBranches',
                label: 'label.associatedBranch',
                colClass: 'col-span-3',
                config: {
                  type: 'multi-select',
                  mappingIdKey: 'branchId',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Associated branch is required'
                  }
                },
                placeholder: 'Select associated branch',
                options: {
                  payload: {
                    sortBy: 'nameCode', sortOrder: 'asc'
                  },
                  type: 'dynamic',
                  endpoint: 'location/search-location',
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                }
              },
              {
                name: 'teamPassword',
                label: 'label.teamPassword',
                colClass: 'col-span-3',
                config: {
                  type: 'password',
                  editable: true,
                  validations: {
                    required: false
                  },
                  errorMessages: {
                    required: 'Team password is required'
                  }
                },
                placeholder: 'Enter team password'
              }
            ]
          },
          {
            group: 'group.addressInformation',
            fields: [
              {
                name: 'address1',
                label: 'label.address1',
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
                label: 'label.address2',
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
                label: 'label.countryCode',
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
                label: 'label.stateName',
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
                label: 'label.cityName',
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
                label: 'label.postalCode',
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
                  searchPayloadKey: 'area.code',
                  isSearchPayloadkeyArray: true,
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
            group: 'group.details',
            fields: [
              {
                name: 'panVerified',
                label: 'label.panVerified',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'panHolderName',
                label: 'label.panHolderName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true
                },
                placeholder: 'e.g. Ravi Kumar',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'panNo',
                label: 'label.panNo',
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
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric'
              },
              {
                name: 'tanNo',
                label: 'label.tanNo',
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
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric'
              },
              {
                name: 'aadharPanLinked',
                label: 'label.aadharPanLinked',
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
                label: 'label.vendorRating',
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
                label: 'label.tdsApplicable',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'bankDetails',
                label: 'label.bankDetails',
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
                        label: 'label.bankName',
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
                            filters: { codeType: 'Bank' },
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
                        label: 'label.ifscCode',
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
                        label: 'label.accountNo',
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
                        label: 'label.branchName',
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
                label: 'label.vendorBranches',
                colClass: 'col-span-12',
                config: {
                  type: 'tabular',
                  editable: true,
                  tabular: {
                    columns: [
                      {
                        name: 'branchName',
                        label: 'label.branch',
                        colClass: 'col-span-3',
                        type: 'text',
                        config: {
                          editable: true,
                          validations: {
                            required: true
                          }
                        },
                        placeholder: 'Select branch'
                      },
                      {
                        name: 'contactPerson',
                        label: 'label.contactPerson',
                        type: 'text',
                        placeholder: 'e.g. Ravi Kumar'
                      },
                      {
                        name: 'email',
                        label: 'label.email',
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
                        label: 'label.mobile',
                        type: 'text',
                        validations: {
                          required: true,
                          minlength: 10,
                          maxlength: 10,
                          pattern: '^[6-9]\\d{9}$'
                        },
                        errorMessages: {
                          required: 'Mobile number is required',
                          minlength: 'Phone number must be exactly 10 digits',
                          maxlength: 'Phone number must be exactly 10 digits',
                          pattern: 'Phone number must start with 6, 7, 8, or 9'
                        },
                        placeholder: 'eg-9988776655'
                      },
                      {
                        name: 'stateId',
                        label: 'label.stateName',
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
                        label: 'label.gstNo',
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
                        transformType: 'allUppercase',
                        specialCase: 'alpha-numeric',
                        syncConfig: {
                          sourceFields: ['stateId', 'panNo'],
                          prefixBuilder: 'gstPrefix'
                        },
                      },
                      {
                        name: 'gstVerified',
                        label: 'label.gstVerified',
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
      case 'equipment': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'name',
                label: 'label.name',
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
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'description',
                label: 'label.description',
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
                placeholder: 'Description',
                transformType: 'firstLetterUpper'
              }
            ]
          },

        ]
      }
      case 'consignor-consignee': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'name',
                label: 'label.name',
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
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'customerId',
                label: 'label.customerName',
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
                label: 'label.locationName',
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
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'address',
                label: 'label.address',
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
                label: 'label.stateName',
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
                label: 'label.cityName',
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
                label: 'label.postalCode',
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
                  searchPayloadKey: 'area.code',
                  isSearchPayloadkeyArray: true,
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
                label: 'label.geofencing',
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
                label: 'label.latitude',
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
                label: 'label.longitude',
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
                label: 'label.googleMapsLink',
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
            group: 'group.contactPersonDetails',
            fields: [
              {
                name: 'contactPerson',
                label: 'label.name',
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
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'phone',
                label: 'label.phone',
                colClass: 'col-span-3',
                config: {
                  type: 'mobile',
                  countryControlName: 'countryId',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Phone number is required'
                  }
                },
                specialCase: 'numbers-only',
                placeholder: 'e.g. 9876543210',
              },
              {
                name: 'email',
                label: 'label.email',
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
      case 'payment-terms': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'name',
                label: 'label.name',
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
                transformType: 'firstLetterUpper',
                specialCase: "-./#&, ()'"
              },
              {
                name: 'days',
                label: 'label.noOfDays',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    required: true,
                    max: 365
                  },
                  errorMessages: {
                    required: 'Please enter number of days',
                    max: 'Maximum 365 days'
                  }
                },
                placeholder: 'e.g. 30'
              },
              {
                name: 'description',
                label: 'label.description',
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
                placeholder: 'Enter Description',
                transformType: 'firstLetterUpper',
                specialCase: "-./#&, %()'"
              },
            ]
          }
        ];
      }
      case 'material': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'materialName',
                label: 'label.name',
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
                transformType: 'firstLetterUpper'
              },
              {
                name: 'Instruction',
                label: 'label.instruction',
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
                label: 'label.hsnSacCode',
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
                name: 'materialGroupId',
                label: 'label.materialGroup',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Material Group is required'
                  }
                },
                placeholder: 'Select Material Group',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: { filters: { codeType: 'MaterialGroup' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'remarks',
                label: 'label.remarks',
                colClass: 'col-span-3',
                config: {
                  type: 'textarea',
                  editable: true,
                  validations: {
                  },
                  errorMessages: {
                  }
                },
                placeholder: 'e.g. Lightweight Gold sheet',
                transformType: 'firstLetterUpper'
              }
            ]
          }
        ];
      }
      case 'stationary': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'bookName',
                label: 'label.bookName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Book Name is required',
                  }
                },
                placeholder: 'e.g. Customer Bill Book - Branch 101',
              },
              {
                name: 'bookTypeId',
                label: 'label.bookType',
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
                  payload: { filters: { codeType: 'DocumentType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'bookForId',
                label: 'label.issueTo',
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
                  payload: { filters: { codeType: 'BookIssueTo' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'vendorId',
                label: 'label.vendor',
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
                options: {
                  type: 'dynamic',
                  endpoint: 'vendor/search-vendor',
                  payload: {
                    sortBy: 'nameCode', sortOrder: 'asc',
                    include: { status: { select: { codeValue: true } } },
                    filters: { 'status': { 'codeValue': 'Approved' } }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                },
                placeholder: 'Select Vendor',
                showWhen: { field: 'bookForId', value: 'Vendor', matchByLabel: true }
              },
              {
                name: 'customerId',
                label: 'label.customer',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Customer selection is required'
                  }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'customer/search-customer',
                  payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                },
                placeholder: 'Select Customer',
                showWhen: {
                  field: 'bookForId',
                  value: 'Customer',
                  matchByLabel: true
                }
              },
              {
                name: 'partyId',
                label: 'label.party',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Party selection is required'
                  }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'billingParty/search-billingParty',
                  payload: { sortBy: 'name', sortOrder: 'asc' },
                  optionLabel: 'name',
                  optionValue: 'id'
                },
                placeholder: 'Select Party',
                showWhen: {
                  field: 'bookForId',
                  value: 'Party',
                  matchByLabel: true
                }
              },
              {
                name: 'branchId',
                label: 'label.branch',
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
                name: 'natureId',
                label: 'label.nature',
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
              },
              {
                name: 'statusId',
                label: 'label.status',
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
          },
          {
            group: 'group.numberingDetails',
            fields: [
              {
                name: 'prefix',
                label: 'label.prefix',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Prefix is required',
                  }
                },
                transformType: 'allUppercase',
                placeholder: 'e.g. BR101',
                specialCase: '-./?,.<,>_";:\|]'
              },
              {
                name: 'suffix',
                label: 'label.suffix',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true
                },
                transformType: 'allUppercase',
                placeholder: 'e.g. CB',
                specialCase: '-./?,.<,>_";:\|]'
              },
              {
                name: 'startNumber',
                label: 'label.startNumber',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Start Number is required',
                  }
                },
                specialCase: 'numbers-only',
                placeholder: 'e.g. 1'
              },
              {
                name: 'endNumber',
                label: 'label.endNumber',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'End Number is required',
                  }
                },
                specialCase: 'numbers-only',
                placeholder: 'e.g. 100'
              }
            ]
          },
          {
            group: 'group.validityPeriod',
            fields: [
              {
                name: 'startDate',
                label: 'label.startDate',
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
                label: 'label.endDate',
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
          }
        ];
      }
      case 'billing-party': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'name',
                label: 'label.name',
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
                transformType: 'firstLetterUpper',
              },
              {
                name: 'customerId',
                label: 'label.customer',
                colClass: 'col-span-3',
                linkKey: 'customer',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Customer selection is required'
                  }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'customer/search-customer',
                  payload: {
                    sortBy: 'nameCode',
                    sortOrder: 'asc',
                    page: 1, limit: 500,
                    select: {
                      id: true, nameCode: true, categoryId: true,
                      category: { select: { codeValue: true } }
                    }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                },
                placeholder: 'Select Customer '
              },
              {
                name: 'customerCategory',
                label: 'label.customerCategory',
                colClass: 'col-span-3',
                linkedTo: 'customer',
                linkedField: 'category.codeValue',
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
                  payload: { filters: { codeType: 'CustPayCategory' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'codeValue'
                },
              },
              {
                name: 'customerAccountLedger',
                label: 'label.customerLedger',
                colClass: 'col-span-3',
                config: { type: 'text', editable: true },
                placeholder: 'e.g. Ledger-ASHISH-001',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'billingBranchId',
                label: 'label.billingBranch',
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
                label: 'label.billingPartyWithhold',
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
            group: 'group.contactInformation',
            fields: [
              {
                name: 'contactPerson',
                label: 'label.contactPerson',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                },
                placeholder: 'e.g. Rahul Sharma',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'role',
                label: 'label.role',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                },
                placeholder: 'e.g. Manager',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'contactEmail',
                label: 'label.email',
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
                label: 'label.phone',
                colClass: 'col-span-3',
                config: {
                  type: 'mobile',
                  countryControlName: 'countryId',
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
                specialCase: 'numbers-only',
              }
            ]
          },
          {
            group: 'group.addressInformation',
            fields: [
              {
                name: 'address1',
                label: 'label.address1',
                colClass: 'col-span-6',
                config: { type: 'text', editable: true },
                placeholder: 'e.g. 123, Industrial Area'
              },
              {
                name: 'address2',
                label: 'label.address2',
                colClass: 'col-span-6',
                config: { type: 'text', editable: true },
                placeholder: 'e.g. Near Logistic Hub',
                specialCase: "-./#&, ()'"
              },
              {
                name: 'countryId',
                label: 'label.countryCode',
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
                label: 'label.stateName',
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
                label: 'label.cityName',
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
                label: 'label.postalCode',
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
                  searchPayloadKey: 'area.code',
                  isSearchPayloadkeyArray: true,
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
            group: 'group.taxInformation',
            fields: [
              {
                name: 'gstRegistered',
                label: 'label.gstRegistered',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false
                }
              },
              {
                name: 'gstRate',
                label: 'label.gstRate',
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
                label: 'label.panNo',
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
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric',
                placeholder: 'e.g. ABCDE1234F',
              },
              {
                name: 'gstNo',
                label: 'label.gstNo',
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
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric',
                syncConfig: {
                  sourceFields: ['stateId', 'panNo'],
                  prefixBuilder: 'gstPrefix'
                },
                showWhen: { field: 'gstRegistered', value: true }
              },
              {
                name: 'tinNo',
                label: 'label.tinNo',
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
                specialCase: 'numbers-only'
              }
            ]
          },
          {
            group: 'group.billingConfiguration',
            fields: [
              {
                name: 'billSeries',
                label: 'label.billSeries',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: false,
                  },
                  errorMessages: {
                    required: 'Bill series is required',
                  }
                },
                transformType: 'allUppercase',
                placeholder: 'Enter Bill Series'
              },
              {
                name: 'billFormat',
                label: 'label.billFormat',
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
                label: 'label.creditNoteSeries',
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
                transformType: 'allUppercase',
                placeholder: 'Enter Credit Note Series',
                specialCase: '-'
              },
              {
                name: 'debitNoteSeries',
                label: 'label.debitNoteSeries',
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
                transformType: 'allUppercase',
                placeholder: 'Enter Debit Note Series',
                specialCase: '-'
              },
              {
                name: 'crdrFormat',
                label: 'label.crdrFormat',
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
      case 'prefix': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'typeId',
                label: 'label.documentType',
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
                label: 'label.prefix',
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
                transformType: 'firstLetterUpper',
              },
              {
                name: 'padding',
                label: 'label.padding',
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
                label: 'label.suffix',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: false,
                  }
                },
                placeholder: 'Enter Suffix',
                transformType: 'firstLetterUpper',
              },
              {
                name: 'day',
                label: 'label.day',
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
                label: 'label.month',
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
                label: 'label.year',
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
                label: 'label.julianDate',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                },
              },
              {
                name: 'startNumber',
                label: 'label.startNumber',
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
                label: 'label.endNumber',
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
                label: 'label.branch',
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
      case 'vehicle-type': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'vehicleType',
                label: 'label.vehicleType',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.thisFieldRequired'
                  }
                },
                transformType: 'capitalWithNumbers',
                placeholder: 'placeholder.enterVehicleType',
                specialCase: '- ._/'
              },
              {
                name: 'vehicleCategoryId',
                label: 'label.vehicleCategory',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.thisFieldRequired'
                  }
                },
                placeholder: 'placeholder.selectVehicleCategory',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: { filters: { codeType: 'VehicleCategory' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'bodyTypeId',
                label: 'label.bodyType',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.thisFieldRequired'
                  }
                },
                placeholder: 'placeholder.selectBodyType',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: { filters: { codeType: 'BodyType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'length',
                label: 'label.length',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.thisFieldRequired'
                  }
                },
                placeholder: 'placeholder.enterLength',
                specialCase: '.'
              },
              {
                name: 'lengthUom',
                label: 'label.uom',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.thisFieldRequired'
                  }
                },
                placeholder: 'placeholder.selectUom',
                options: {
                  type: 'dynamic',
                  endpoint: 'uom/search-uom',
                  payload: {
                    filters: { type: { codeValue: 'Distance' } },
                    select: {
                      "id": true,
                      "typeId": true,
                      "description": true,
                      "type": { select: { codeType: true, id: true } },
                      "options": true,
                      "optionDetails": true
                    },
                    sortBy: 'options',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }
              },
              {
                name: 'capacity',
                label: 'label.capacity',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.thisFieldRequired'
                  }
                },
                placeholder: 'placeholder.enterCapacity',
                specialCase: '.'
              },
              {
                name: 'capacityUom',
                label: 'label.uom',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.thisFieldRequired'
                  }
                },
                placeholder: 'placeholder.selectUom',
                options: {
                  type: 'dynamic',
                  endpoint: 'uom/search-uom',
                  payload: {
                    filters: { type: { codeValue: 'Weight' } },
                    select: {
                      "id": true,
                      "typeId": true,
                      "description": true,
                      "type": { select: { codeType: true, id: true } },
                      "options": true,
                      "optionDetails": true
                    },
                    sortBy: 'options',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }
              },
              {
                name: 'vehicleTypeDesc',
                label: 'label.description',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: false,
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Description'
              },
            ]
          }
        ]
      }
      case 'vehicle': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'vehicleTypeId',
                label: 'label.vehicleType',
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
                  payload: { sortBy: 'vehicleType', sortOrder: 'asc', select: { id: true, vehicleType: true, capacity: true } }
                },
                placeholder: 'Select Vehicle Type'
              },
              {
                name: 'makeId',
                label: 'label.make',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Please select an Manufacturer'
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
                name: 'modelId',
                label: 'label.modelNo',
                colClass: 'col-span-3',
                linkKey: 'model',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Please select a model number'
                  }
                },
                options: {
                  type: 'dependent',
                  parentField: 'makeId',
                  endpoint: 'productModel/search-productModel',
                  optionLabel: 'modelName',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'modelName',
                    sortOrder: 'asc',
                    select: { emissionStandardId: true, capacityTon: true, tareWeightTon: true, grossWeightTon: true, modelName: true, id: true, makeId: true, totalTyres: true, noOfTyresWithoutStephne: true, noOfStephne: true }
                  }
                },
                placeholder: 'Select a model number'
              },
              {
                name: 'vehicleNumber',
                label: 'label.vehicleNumber',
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
                transformType: 'allUppercase',
                placeholder: 'e.g. DL01AB1234',
                specialCase: 'alpha-numeric'
              },
              {
                name: 'registrationDate',
                label: 'label.registrationDate',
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
                name: 'ownershipType',
                label: 'label.ownershipType',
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
                  payload: {
                    filters: { codeType: 'OwnershipType' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'codeValue'
                },
                placeholder: 'Select Ownership Type'
              },
              {
                name: 'vendorId',
                label: 'label.vendor',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Vendor selection is required' }
                },
                placeholder: 'Based on selected Ownership Type',
                options: {
                  type: 'dependent',
                  parentField: 'ownershipType',
                  // removeParentFieldFromPayload: true,
                  dynamicEndpoints: {
                    'Dedicated': {
                      endpoint: 'vendor/search-vendor',
                      optionLabel: 'nameCode',
                      optionValue: 'id',
                      payload: {
                        sortBy: 'nameCode',
                        sortOrder: 'asc',
                        include: {
                          vendorTypes: {
                            include: { type: { select: { codeValue: true } } }
                          },
                          status: {
                            select: { codeValue: true }
                          }
                        },
                        filters: {
                          vendorTypes: {
                            some: { type: { codeValue: 'Dedicated' } }
                          },
                          status: {
                            codeValue: 'Approved'
                          }
                        }
                      }
                    },
                    'Market': {
                      endpoint: 'vendor/search-vendor',
                      optionLabel: 'nameCode',
                      optionValue: 'id',
                      payload: {
                        sortBy: 'nameCode',
                        sortOrder: 'asc',
                        include: {
                          vendorTypes: {
                            include: { type: { select: { codeValue: true } } }
                          },
                          status: {
                            select: { codeValue: true }
                          }
                        },
                        filters: {
                          vendorTypes: {
                            some: { type: { codeValue: 'Transporter' } }
                          },
                          status: {
                            codeValue: 'Approved'
                          }
                        }
                      }
                    }
                  }
                },
                showWhen: {
                  field: 'ownershipType',
                  value: ['Dedicated', 'Market']
                }
              },
              {
                name: 'companyId',
                label: 'label.company',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: false,
                  validations: { required: true },
                  errorMessages: { required: 'Company selection is required' }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'company/search-company',
                  payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                },
                placeholder: 'Select Company',
                showWhen: {
                  field: 'ownershipType',
                  value: 'Own'
                }
              },
              {
                name: 'controllingLocationId',
                label: 'label.fleetHub',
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
                  endpoint: 'location/search-location',
                  payload: {
                    page: 1, limit: 50, sortBy: 'nameCode', sortOrder: 'asc',
                    include: { branchTypes: { select: { type: { select: { codeValue: true } } } } },
                    filters: { branchTypes: { some: { type: { codeValue: 'FleetHub' } } } }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                }
              },
              {
                name: 'segmentId',
                label: 'label.segment',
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
                  payload: { filters: { codeType: 'VehicleSegment' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
                placeholder: 'e.g. Segment A'
              },
              {
                name: 'fleetTrafficId',
                label: 'label.fleetTraffic',
                colClass: 'col-span-3',
                linkKey: 'fleetTraffic',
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
                  payload: { sortBy: 'fleetTrafficName', sortOrder: 'asc', select: { fleetSupervisor: true, fleetTrafficName: true, id: true } },
                  optionValue: 'id'
                },
                placeholder: 'Select Fleet Traffic Name'
              },
              {
                name: 'fleetSupervisor',
                label: 'label.fleetSupervisor',
                linkedTo: 'fleetTraffic',
                linkedField: 'fleetSupervisor.nameCode',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: false,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Fleet Supervisor is required'
                  }
                },
                placeholder: 'e.g. John Doe',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'capacityRcTon',
                label: 'label.capacity',
                colClass: 'col-span-3',
                linkedTo: 'model',
                linkedField: 'capacityTon',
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
                    required: 'Capacity is required',
                    min: 'Capacity cannot be negative',
                  }
                },
                placeholder: 'eg- 12.5'
              },
              {
                name: 'tareWeightTon',
                label: 'label.tareWeight',
                colClass: 'col-span-3',
                linkedTo: 'model',
                linkedField: 'tareWeightTon',
                placeholder: 'e.g. 5',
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
                    required: 'Tare weight is required',
                    min: 'Tare weight cannot be negative',
                    pattern: 'Tare weight must be a valid number'
                  }
                }
              },
              {
                name: 'goodsWeightAllowedTon',
                label: 'label.goodsWeightAllowed',
                colClass: 'col-span-3',
                placeholder: 'e.g. 15',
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
                    required: 'Goods weight allowed is required',
                    min: 'Goods weight allowed cannot be negative',
                    pattern: 'Goods weight allowed must be a valid number'
                  }
                }
              },
              {
                name: 'grossWeightAllowedTon',
                label: 'label.grossWeightAllowed',
                colClass: 'col-span-3',
                placeholder: 'e.g. 20',
                config: {
                  type: 'number',
                  editable: false,
                  step: 'any',
                  validations: {
                    min: 0,
                    required: true,
                    pattern: '^\\d*(\\.\\d+)?$'
                  },
                  errorMessages: {
                    required: 'Gross weight allowed is required',
                    min: 'Gross weight allowed cannot be negative',
                    pattern: 'Gross weight allowed must be a valid number'
                  }
                }
              },
              {
                name: 'dimensions',
                label: 'label.dimensions',
                colClass: 'col-span-3',
                placeholder: 'e.g. 6000',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: true,
                  validations: {
                    min: 0,
                    pattern: '^\\d*(\\.\\d+)?$'
                  },
                  errorMessages: {
                    min: 'Dimensions cannot be negative',
                    pattern: 'Dimensions must be a valid number'
                  }
                }
              },
              {
                name: 'totalTyres',
                label: 'label.totalTyres',
                colClass: 'col-span-3',
                placeholder: 'e.g. 16',
                linkedTo: 'model',
                linkedField: 'totalTyres',
                config: {
                  type: 'number', editable: false,
                  validations: {
                    min: 0
                  },
                  errorMessages: {
                    min: 'Total tyres cannot be negative'
                  }
                }
              },
              {
                name: 'ledgerAccountNumber',
                label: 'label.ledgerAccountNumber',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Ledger account number is required' }
                },
                specialCase: '',
                placeholder: 'e.g. 123456789'
              },
              {
                name: 'yearOfManufacturing',
                label: 'label.yearOfManufacturing',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: { pattern: '^(19|20)\\d{2}$' },
                  errorMessages: { pattern: 'Year must be valid (e.g. 2022)' }
                },
                placeholder: 'e.g. 2022',
                specialCase: 'numbers-only'
              },
              {
                name: 'chassisNumber',
                label: 'label.chassisNumber',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Chassis number is required' }
                },
                placeholder: 'Enter Chassis Number',
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric'
              },
              {
                name: 'engineNumber',
                label: 'label.engineNumber',
                colClass: 'col-span-3',
                config: { type: 'text', editable: true },
                placeholder: 'Enter Engine Number',
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric'
              },
              {
                name: 'emissionStandardId',
                label: 'label.emissionStandard',
                linkedTo: 'model',
                linkedField: 'emissionStandardId',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Emission Standard is required' }
                },
                placeholder: 'Select Emission Standard',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'EmissionStandard' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'dealerTypeId',
                label: 'label.dealerType',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  validations: { required: false }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: { filters: { codeType: 'DealerType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
                placeholder: 'Select Claim Status'
              },
              {
                name: 'dealerNameId',
                label: 'label.dealerName',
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
                  endpoint: 'vendor/search-vendor',
                  optionLabel: 'nameCode',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'nameCode',
                    sortOrder: 'asc',
                    filters: {
                      status: { codeValue: 'Approved' },
                      vendorTypes: {
                        some: { type: { codeValue: 'Dealer' } }
                      }
                    }
                  }
                },
                placeholder: 'Select a dealer',
              },
              {
                name: 'purchaseDate',
                label: 'label.purchaseDate',
                colClass: 'col-span-3',
                config: { type: 'date', editable: true },
                placeholder: 'Select Date'
              },
              {
                name: 'amcUpto',
                label: 'label.amcUpto',
                colClass: 'col-span-3',
                config: { type: 'date', editable: true },
                placeholder: 'Select Date'
              },
              {
                name: 'initialKm',
                label: 'label.initialKM',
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
                    min: 'Initial kilometer must be at least 0',
                    pattern: 'Initial kilometer must be a valid number'
                  }
                },
                placeholder: 'Initial KM',
                specialCase: '.'
              },
              {
                name: 'initialKmDate',
                label: 'label.initialKmDate',
                colClass: 'col-span-3',
                config: { type: 'date', editable: true },
                placeholder: 'Select Date'
              },
              {
                name: 'hypothecated',
                label: 'label.hypothecated',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false
                }
              },
              {
                name: 'hythothecatedBank',
                label: 'label.hythothecatedBank',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: { filters: { codeType: 'Bank' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
                placeholder: 'Select Hypothecated Bank',
                showWhen: { field: 'hypothecated', value: true }
              },
              {
                name: 'isAC',
                label: 'label.isAC',
                colClass: 'col-span-1',
                config: { type: 'checkbox', editable: true }
              },
              {
                name: 'tyres',
                label: 'label.tyres',
                colClass: 'col-span-12',
                showWhen: { field: 'ownershipType', value: 'Own' },
                config: {
                  type: 'tabular',
                  editable: true,
                  tabular: {
                    columns: [
                      {
                        name: 'tyreNumber',
                        label: 'label.tyreNumber',
                        type: 'text',
                        validations: { required: true },
                        errorMessages: {
                          required: 'Tyre Number is required'
                        },
                        placeholder: 'Enter Tyre Number',
                        transformType: 'allUppercase'
                      },
                      {
                        name: 'tyreItemId',
                        label: 'label.tyreItem',
                        linkKey: 'oem',
                        type: 'select',
                        validations: { required: true },
                        errorMessages: {
                          required: 'Tyre Item is required'
                        },
                        options: {
                          type: 'dynamic',
                          endpoint: 'item/search-item',
                          payload: {
                            select: {
                              itemSubGroup: { select: { itemSubGroupName: true } },
                              id: true, nameCode: true
                            },
                            filters: { itemSubGroup: { itemSubGroupName: 'Tyre' } },
                            sortBy: 'nameCode',
                            sortOrder: 'asc'
                          },
                          optionLabel: 'nameCode',
                          optionValue: 'id'
                        },
                        placeholder: 'Select Tyre Item'
                      },
                      {
                        name: 'make',
                        label: 'label.make',
                        linkedTo: 'item',
                        linkedField: 'oem.name',
                        type: 'text',
                        placeholder: 'Enter Make'
                      },
                      {
                        name: 'model',
                        label: 'label.model',
                        type: 'text',
                        placeholder: 'Enter Model'
                      },
                      {
                        name: 'size',
                        label: 'label.size',
                        type: 'text',
                        placeholder: 'Enter Size'
                      },
                      {
                        name: 'purchaseDate',
                        label: 'label.purchaseDate',
                        type: 'date',
                        placeholder: 'Select Purchase Date'
                      },
                      {
                        name: 'purchaseBillNo',
                        label: 'label.purchaseBillNo',
                        type: 'text',
                        placeholder: 'Enter Purchase Bill No.'
                      },
                      {
                        name: 'purchaseCost',
                        label: 'label.purchaseCost',
                        type: 'number',
                        placeholder: 'Enter Purchase Cost'
                      },
                      {
                        name: 'currentCost',
                        label: 'label.currentCost',
                        type: 'number',
                        placeholder: 'Enter Current Cost'
                      },
                      {
                        name: 'vendorId',
                        label: 'label.vendor',
                        type: 'select',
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
                        name: 'wheelPositionId',
                        label: 'label.tyrePosition',
                        type: 'select',
                        options: {
                          type: 'dynamic',
                          endpoint: 'quick/search-generalCode',
                          payload: {
                            filters: {
                              codeType: 'TyreWheelPosition'
                            },
                            sortBy: 'codeValue',
                            sortOrder: 'asc'
                          },
                          optionLabel: 'codeValue',
                          optionValue: 'id'
                        },
                        placeholder: 'Select Wheel Position'
                      }
                    ],
                    allowAdd: true,
                    allowEdit: true,
                    allowDelete: true
                  }
                }
              },
              {
                name: 'gpsDevices',
                label: 'label.gpsDevices',
                colClass: 'col-span-12',
                config: {
                  type: 'tabular',
                  editable: true,
                  tabular: {
                    columns: [
                      {
                        name: 'deviceTypeId',
                        label: 'label.deviceType',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          validations: { required: true },
                          errorMessages: { required: 'Device Type is required' }
                        },
                        options: {
                          type: 'dynamic',
                          endpoint: 'quick/search-generalCode',
                          payload: {
                            sortBy: 'codeValue', sortOrder: 'asc',
                            filters: { codeType: 'GPSDeviceType' }
                          },
                          optionLabel: 'codeValue',
                          optionValue: 'id'
                        },
                        placeholder: 'Select Device Type'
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
                        label: 'label.vendorName',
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
                          payload: {
                            sortBy: 'nameCode', sortOrder: 'asc',
                            include: { status: { select: { codeValue: true } } },
                            filters: { 'status': { 'codeValue': 'Approved' } }
                          },
                          optionLabel: 'nameCode',
                          optionValue: 'id'
                        },
                        placeholder: 'Select Vendor Name'
                      },
                      {
                        name: 'imeiNumber',
                        label: 'label.imeiNumber',
                        colClass: 'col-span-3',
                        type: 'text',
                        config: {
                          validations: { required: true },
                          errorMessages: { required: 'IMEI Number is required' }
                        }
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
                label: 'label.insurance',
                colClass: 'col-span-12',
                config: {
                  type: 'tabular',
                  editable: true,
                  tabular: {
                    columns: [
                      {
                        name: 'insuranceVendorId',
                        label: 'label.insuranceVendor',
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
                          payload: {
                            sortBy: 'nameCode', sortOrder: 'asc',
                            include: { status: { select: { codeValue: true } } },
                            filters: {
                              'status': { 'codeValue': 'Approved' },
                              vendorTypes: { some: { type: { codeValue: 'Insurance' } } }
                            }
                          },
                          optionLabel: 'nameCode',
                          optionValue: 'id'
                        },
                        placeholder: 'Select Insurance Vendor'
                      },
                      {
                        name: 'insuranceCompanyId',
                        label: 'label.insuranceCompany',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          validations: { required: true },
                          errorMessages: { required: 'Insurance Company is required' }
                        },
                        options: {
                          type: 'dynamic',
                          endpoint: 'vendor/search-vendor',
                          payload: {
                            sortBy: 'nameCode', sortOrder: 'asc',
                            include: { status: { select: { codeValue: true } } },
                            filters: {
                              'status': { 'codeValue': 'Approved' },
                              vendorTypes: { some: { type: { codeValue: 'Insurance' } } }
                            }
                          },
                          optionLabel: 'nameCode',
                          optionValue: 'id'
                        },
                        placeholder: 'Select Insurance Company'
                      },
                      {
                        name: 'policyNumber',
                        label: 'label.policyNumber',
                        type: 'text',
                        validations: { required: true, pattern: '^[A-Za-z0-9-]{5,30}$' },
                        errorMessages: {
                          required: 'Policy number is required',
                          pattern: 'Policy number must be 5–30 characters (letters, numbers, - allowed)'
                        },
                        placeholder: 'e.g. POL12345',
                        transformType: 'allUppercase',
                        specialCase: '-'
                      },
                      {
                        name: 'validFrom',
                        label: 'label.validFrom',
                        type: 'date',
                        validations: { required: false },
                        errorMessages: { required: 'Valid From date is required' },
                        placeholder: 'Select start date'
                      },
                      {
                        name: 'validUpto',
                        label: 'label.validUpto',
                        type: 'date',
                        validations: { required: false },
                        errorMessages: { required: 'Valid Upto date is required' },
                        placeholder: 'Select end date'
                      },
                      {
                        name: 'agentId',
                        label: 'label.agent',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          validations: { required: true },
                          errorMessages: { required: 'Insurance Company is required' }
                        },
                        options: {
                          type: 'dynamic',
                          endpoint: 'vendor/search-vendor',
                          payload: {
                            sortBy: 'nameCode', sortOrder: 'asc',
                            include: { status: { select: { codeValue: true } } },
                            filters: {
                              'status': { 'codeValue': 'Approved' },
                              vendorTypes: { some: { type: { codeValue: 'Insurance' } } }
                            }
                          },
                          optionLabel: 'nameCode',
                          optionValue: 'id'
                        },
                        placeholder: 'Select Insurance Agent'
                      },
                      {
                        name: 'claimStatusId',
                        label: 'label.claimStatus',
                        type: 'select',
                        validations: { required: false },
                        options: {
                          type: 'dynamic',
                          endpoint: 'quick/search-generalCode',
                          payload: { filters: { codeType: 'VehicleClaimStatus' }, sortBy: 'codeValue', sortOrder: 'asc' },
                          optionLabel: 'codeValue',
                          optionValue: 'id'
                        },
                        placeholder: 'Select Claim Status'
                      },
                      {
                        name: 'lastClaimDate',
                        label: 'label.lastClaimDate',
                        type: 'date',
                        validations: {},
                        placeholder: 'Select date'
                      },
                      {
                        name: 'insuranceTypeId',
                        label: 'label.insuranceType',
                        type: 'select',
                        validations: { required: true },
                        errorMessages: { required: 'Insurance type is required' },
                        options: {
                          type: 'dynamic',
                          endpoint: 'quick/search-generalCode',
                          payload: { filters: { codeType: 'InsuranceType' }, sortBy: 'codeValue', sortOrder: 'asc' },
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
                label: 'label.ownershipHistories',
                colClass: 'col-span-12',
                config: {
                  type: 'tabular',
                  editable: true,
                  tabular: {
                    columns: [
                      { name: 'ownerName', label: 'label.owner', type: 'text' },
                      { name: 'ownershipStartDate', label: 'label.startDate', type: 'date' },
                      { name: 'ownershipEndDate', label: 'label.endDate', type: 'date' }
                    ],
                    allowAdd: true,
                    allowEdit: true,
                    allowDelete: true
                  }
                }
              },
              {
                name: 'preferredCustomers',
                label: 'label.preferredCustomers',
                colClass: 'col-span-12',
                config: {
                  type: 'tabular',
                  editable: true,
                  tabular: {
                    columns: [
                      {
                        name: 'customerId',
                        label: 'label.customer',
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
              },
              {
                name: 'documents',
                label: 'label.documents',
                colClass: 'col-span-12',
                config: {
                  type: 'file-upload',
                  editable: true,
                  multipleFiles: true,
                  fetchEndpoint: 'quick/details-generalCode', // Only the path!
                  fetchPayload: { include: { attachments: true }, page: 1, limit: 25 },
                  allowedFileTypes: ['.pdf', '.jpg', '.png'],
                  groupByDocumentType: true,
                  showDownload: true,
                  showDelete: true,
                  viewMode: 'both',
                  documentTypeOptionsConfig: {
                    apiUrl: environment.baseUrls.api + 'quick/search-generalCode',
                    payload: { filters: { codeType: 'DocumentType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                    labelField: 'codeValue',
                    valueField: 'id'
                  },
                }
              }
            ]
          }
        ];
      }
      case 'instruction': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'instructionTypeId',
                label: 'label.instructionType',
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
                label: 'label.name',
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
                transformType: 'firstLetterUpper',
                placeholder: 'Instruction Name'
              },
              {
                name: 'description',
                label: 'label.description',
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
      case 'department': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'hodId',
                label: 'label.hod',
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
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Department name is required'
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Department Name'
              },
              {
                name: 'description',
                label: 'label.description',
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
                transformType: 'firstLetterUpper'
              }
            ]
          }
        ];
      }
      case 'PR': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'prDate',
                label: 'label.date',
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
                label: 'label.department',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true }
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
                label: 'label.needDate',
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
                label: 'label.priority',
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
                label: 'label.requiredBranch',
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
                label: 'label.remarks',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Remarks are required',
                  }
                },
                transformType: 'capitalizeWithNumbers',
                placeholder: 'Enter Remarks'
              },
              {
                name: 'itemGroupId',
                label: 'label.itemGroup',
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
                label: 'label.totalAmount',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: false
                },
                placeholder: 'Total Amount'
              },
              {
                name: 'prDetails',
                label: 'label.prDetails',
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
                        label: 'label.itemSubGroup',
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
                        label: 'label.item',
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
                            select: {
                              id: true, nameCode: true, itemCode: true, uom: true,
                              preferredVendorId: true, preferredVendor: { select: { id: true, code: true, name: true } },
                            },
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
                        label: 'label.itemCode',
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
                        label: 'label.uom',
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
                        label: 'label.preferredVendor',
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
                        label: 'label.quantity',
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
                        label: 'label.estimatedCostPerUnit',
                        type: 'number',
                        validations: { required: true, min: 1, pattern: '^[0-9]+(\\.[0-9]{1,2})?$' },
                        errorMessages: { required: 'Estimated cost is required', pattern: 'Enter a valid amount (up to 2 decimal places)', min: 'Estimated cost must be at least 1' },
                        placeholder: 'Enter Estimated Cost'
                      },
                      {
                        name: 'totalEstimatedCost',
                        label: 'label.totalEstimatedCost',
                        type: 'number',
                        config: { editable: false },
                        placeholder: 'Auto-calculated'
                      },
                      {
                        name: 'specifications',
                        label: 'label.specification',
                        type: 'text',
                        validations: { required: false },
                        placeholder: 'Enter specification',
                        transformType: 'capitalizeWithNumbers'
                      },
                      {
                        name: 'justification',
                        label: 'label.justification',
                        type: 'text',
                        validations: { required: false },
                        placeholder: 'Enter justification',
                        transformType: 'capitalizeWithNumbers'
                      },
                      {
                        name: 'remarks',
                        label: 'label.remarks',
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
      case 'rfq': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'rfqDate',
                label: 'label.rfqDate',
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
                label: 'label.department',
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
                label: 'label.itemGroup',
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
                label: 'label.deliveryLocation',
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
                label: 'label.lastResponseDate',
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
                label: 'label.rfqItemsDetails',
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
                        label: 'label.itemSubGroup',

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
                        label: 'label.item',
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
                            select: {
                              id: true, nameCode: true, itemCode: true, description: true,
                              uom: true, goodsService: { select: { codeValue: true } }
                            },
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
                        label: 'label.itemCode',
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
                        label: 'label.uom',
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
                        label: 'label.description',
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
                        transFormType: 'firstLetterUpper'
                      },
                      {
                        name: 'quantity',
                        label: 'label.quantity',
                        colClass: 'col-span-3',
                        type: 'number',
                        validations: { required: true, min: 1 },
                        errorMessages: { required: 'Quantity is required', min: 'Quantity must be at least 1' },
                        placeholder: 'Enter qty'
                      },
                      {
                        name: 'expectedDeliveryDate',
                        label: 'label.expectedDeliveryDate',
                        colClass: 'col-span-3',
                        type: 'date',
                        minDate: new Date(),
                        validations: { required: true },
                        errorMessages: { required: 'Expected Delivery Date is required' },
                        placeholder: 'Enter date'
                      },
                      {
                        name: 'specifications',
                        label: 'label.specifications',
                        colClass: 'col-span-3',
                        type: 'text',
                        validations: { required: false },
                        placeholder: 'Enter specification',
                        transFormType: 'capitalizeWithNumbers'
                      },
                      {
                        name: 'remarks',
                        label: 'label.remarks',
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
                label: 'label.rfqSupplierDetails',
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
                        label: 'label.vendor',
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
                          payload: {
                            sortBy: 'nameCode', sortOrder: 'asc',
                            select: { id: true, nameCode: true, code: true, name: true, address1: true, status: { select: { codeValue: true } } },
                            filters: { 'status': { 'codeValue': 'Approved' } }
                          }
                        },
                      },
                      {
                        name: 'vendorCode',
                        label: 'label.vendorCode',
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
                        label: 'label.name',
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
                        label: 'label.address',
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
                        label: 'label.contactPersonName',
                        type: 'text',
                        validations: {
                          required: true
                        },
                        errorMessages: { required: 'Contact name is required' },
                        placeholder: 'Enter contact name'
                      },
                      {
                        name: 'rfqSupplierPhone',
                        label: 'label.contactPersonPhone',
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
                        specialCase: 'numbers-only',
                        placeholder: 'e.g. 9876543210',
                      },
                      {
                        name: 'rfqSupplierEmail',
                        label: 'label.contactPersonEmail',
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
            group: 'group.contactPersonDetails',
            fields: [
              {
                name: 'rfqContactName',
                label: 'label.name',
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
                transformType: 'firstLetterUpper',
                placeholder: 'Name'
              },
              {
                name: 'rfqContactEmail',
                label: 'label.email',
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
                label: 'label.mobile',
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
                specialCase: 'numbers-only'
              }
            ]
          }
        ]
      }
      case 'account-head': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'headName',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Head name is required',
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Head Name'
              },
              {
                name: 'prefix',
                label: 'label.prefix',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Prefix name is required',
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Prefix'
              },
              {
                name: 'accountStatementId',
                label: 'label.statement',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Statement is required'
                  }
                },
                placeholder: 'Select Statement',
                options: {
                  type: 'dynamic',
                  payload: { filters: { codeType: 'Statement' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  endpoint: 'quick/search-generalCode',
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
            ]
          }
        ]
      }
      case 'account-group': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'accountHeadId',
                label: 'label.accountHead',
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
                label: 'label.code',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Group code is required',
                    pattern: 'Group code must be exactly 3uppercase letters, a hyphen, and 3 digits (e.g., AST-001)'
                  }
                },
                transformType: 'allUppercase',
                placeholder: 'code',
                specialCase: '-'
              },
              {
                name: 'groupName',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Group name is required',
                  }
                },
                placeholder: 'Enter Group Name',
                transformType: 'firstLetterUpper'
              }
            ]
          }
        ]
      }
      case 'account-sub-group': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'accountHeadId',
                label: 'label.accountHead',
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
                label: 'label.accountGroup',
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
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Sub Group name is required',
                  }
                },
                placeholder: 'Enter Sub Group Name',
                transformType: 'firstLetterUpper'
              }
            ]
          }
        ]
      }
      case 'account': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'accountHeadId',
                label: 'label.accountHead',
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
                label: 'label.accountGroup',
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
                label: 'label.accountSubGroup',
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
                label: 'label.branch',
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
                label: 'label.tallyAccountName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Tally account name is required',
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Tally Account Name'
              },

              {
                name: 'accountName',
                label: 'label.accountName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Account name is required',
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Account Name'
              },
              {
                name: 'accountLedgerName',
                label: 'label.accountLedgerName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Account ledger name is required',
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Account Ledger Name'
              },
              {
                name: 'accountLedgerGroup1Id',
                label: 'label.accountGroup1',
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
                label: 'label.accountGroup2',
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
                label: 'label.accountGroup3',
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
                label: 'label.accountGroup4',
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
              }
            ]
          }
        ]
      }
      case 'store': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'storeName',
                label: 'label.name',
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
                label: 'label.branch',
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
                label: 'label.contactPerson',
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
                label: 'label.purpose',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Purpose is required',
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Purpose'
              }
            ]
          }
        ]
      }
      case 'workEngine': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'documentTypeId',
                label: 'label.documentType',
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
                label: 'label.level',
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
                  payload: { filters: { codeType: 'WorkFlowLevel' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  endpoint: 'quick/search-generalCode',
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'fromValue',
                label: 'label.fromValue',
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
                label: 'label.toValue',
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
                label: 'label.department',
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
                label: 'label.role',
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
      case 'po': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'poDate',
                label: 'label.date',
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
                label: 'label.branch',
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
                  payload: { sortBy: 'nameCode', sortOrder: 'asc', select: { stateId: true, id: true, nameCode: true, branchName: true, branchCode: true } }
                },
              },
              {
                name: 'deliveryStoreId',
                label: 'label.deliveryStore',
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
                label: 'label.vendor',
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
                  payload: {
                    sortBy: 'nameCode', sortOrder: 'asc',
                    select: { id: true, nameCode: true, name: true, address1: true, stateId: true, status: { select: { codeValue: true } } },
                    filters: { 'status': { 'codeValue': 'Approved' } }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                },
                placeholder: 'Select Vendor'
              },
              {
                name: 'vendorCode',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: false
                },
                transformType: 'firstLetterUpper',
                linkedTo: 'vendor',     // Reference the linkKey from vendorId field
                linkedField: 'name', // The field from selected object to fill this field
                hidden: false,
                placeholder: 'Auto-filled from vendor',
              },
              {
                name: 'vendoraddress',
                label: 'label.address',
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
                label: 'label.itemGroup',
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
                label: 'label.itemNature',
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
                label: 'label.expectedDeliveryDate',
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
                label: 'label.actualDeliveryDate',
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
                label: 'label.paymentTerm',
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
                label: 'label.totalAmount',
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
                label: 'label.paymentMode',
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
                    filters: { codeType: 'PaymentMode' },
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
                label: 'label.deliveryMode',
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
                    filters: { codeType: 'PODeliveryMode' },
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
                label: 'label.paymentStatus',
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
                    filters: { codeType: 'PaymentStatus' },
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
                label: 'label.remarks',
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
                transformType: 'firstLetterUpper'
              },
              {
                name: 'PODetails',
                label: 'label.poDetails',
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
                        label: 'label.srNo',
                        colClass: 'col-span-3',
                        type: 'number',
                        placeholder: 'Enter Sr No',
                        hidden: true
                      },
                      {
                        name: 'itemSubGroupId',
                        label: 'label.itemSubGroup',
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
                        label: 'label.item',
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
                          payload: {
                            select: {
                              id: true, nameCode: true, itemCode: true, itemName: true, uom: true,
                              hsnSacCode: { select: { hsnSacCode: true, gstRate: true } }
                            }, sortBy: 'nameCode', sortOrder: 'asc'
                          },
                          optionLabel: 'nameCode',
                          optionValue: 'id'
                        }
                      },
                      {
                        name: 'itemCode',
                        label: 'label.itemCode',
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
                        label: 'label.itemName',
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
                        label: 'label.uom',
                        colClass: 'col-span-3',
                        type: 'text',
                        config: { editable: false },
                        placeholder: 'Auto-filled from item code',
                        linkedTo: 'item',
                        linkedField: 'uom'
                      },
                      {
                        name: 'hsnCode',
                        label: 'label.hsnSacCode',
                        colClass: 'col-span-3',
                        type: 'text',
                        config: { editable: false, validations: { required: false }, errorMessages: { required: 'HSN Code is required' } },
                        placeholder: 'Auto-filled from item code',
                        linkedTo: 'item',
                        linkedField: 'hsnSacCode.hsnSacCode'
                      },
                      {
                        name: 'orderedQuantity',
                        label: 'label.orderedQuantity',
                        colClass: 'col-span-3',
                        type: 'number',
                        config: { editable: true, validations: { required: true, min: 1 }, errorMessages: { required: 'Ordered quantity is required', min: 'Quantity must be at least 1' } },
                        placeholder: 'Enter ordered quantity'
                      },
                      {
                        name: 'make',
                        label: 'label.make',
                        colClass: 'col-span-3',
                        type: 'text',
                        config: { editable: true },
                        placeholder: 'Enter manufacturer'
                      },
                      {
                        name: 'unitRate',
                        label: 'label.unitRate',
                        colClass: 'col-span-3',
                        type: 'number',
                        config: { editable: true, validations: { required: true, min: 1 }, errorMessages: { required: 'Unit rate is required', min: 'Unit rate must be at least 1' } },
                        placeholder: 'Enter unit rate'
                      },
                      {
                        name: 'amountWithoutTax',
                        label: 'label.amountWithoutTax',
                        colClass: 'col-span-3',
                        type: 'number',
                        config: { editable: false, validations: { min: 0 }, errorMessages: { min: 'Amount cannot be negative' } },
                        placeholder: 'Enter Amount Without Tax'
                      },
                      {
                        name: 'taxRate',
                        label: 'label.taxRate',
                        colClass: 'col-span-3',
                        type: 'text',
                        config: { editable: false, validations: { required: false } },
                        placeholder: 'Auto-filled from item code',
                        linkedTo: 'item',
                        linkedField: 'hsnSacCode.gstRate'
                      },
                      {
                        name: 'igst',
                        label: 'label.igstAmount',
                        colClass: 'col-span-3',
                        type: 'number',
                        config: { editable: false, validations: { min: 0 }, errorMessages: { min: 'IGST cannot be negative' } },
                        placeholder: 'Enter IGST'
                      },
                      {
                        name: 'cgst',
                        label: 'label.cgstAmount',
                        colClass: 'col-span-3',
                        type: 'number',
                        config: { editable: false, validations: { min: 0 }, errorMessages: { min: 'CGST cannot be negative' } },
                        placeholder: 'Enter CGST'
                      },
                      {
                        name: 'sgst',
                        label: 'label.sgstAmount',
                        colClass: 'col-span-3',
                        type: 'number',
                        config: { editable: false, validations: { min: 0 }, errorMessages: { min: 'SGST cannot be negative' } },
                        placeholder: 'Enter SGST'
                      },
                      {
                        name: 'totalAmount',
                        label: 'label.totalAmount',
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
      // if (master === 'baytransfer') {
      //   return [
      //     {
      //       group: 'group.basicInformation',
      //       fields: [
      //         {
      //           name: 'hubName',
      //           label: 'Hub Name',
      //           colClass: 'col-span-3',
      //           config: {
      //             type: 'text',
      //             editable: true,
      //           },
      //           placeholder: 'Enter Hub Name',
      //           validations: {
      //             required: true,
      //             pattern: '^[A-Za-z\\s]+$'
      //           },
      //           errorMessages: {
      //             required: 'Hub Name is required',
      //             pattern: 'Hub Name can only contain letters and spaces'
      //           },
      //           transformType: 'firstLetterUpper'
      //         },
      //         {
      //           name: 'branchId',
      //           label: 'Branch',
      //           colClass: 'col-span-3',
      //           config: {
      //             type: 'select',
      //             editable: true,
      //             validations: {
      //               required: true
      //             },
      //             errorMessages: {
      //               required: 'Branch selection is required'
      //             }
      //           },
      //           linkKey: 'branchId',
      //           options: {
      //             type: 'dynamic',
      //             endpoint: 'location/search-location',
      //             payload: { sortBy: 'nameCode', sortOrder: 'asc' },
      //             optionLabel: 'nameCode',
      //             optionValue: 'id'
      //           },
      //           placeholder: 'Select Branch'
      //         },
      //         {
      //           name: 'locationName',
      //           label: 'Location Name',
      //           colClass: 'col-span-3',
      //           config: {
      //             type: 'text',
      //             editable: false,
      //             validations: {
      //               required: true,
      //             },
      //             errorMessages: {
      //               required: 'Location Name is required',
      //             }
      //           },
      //           transformType: 'firstLetterUpper',
      //           linkedTo: 'branchId',     // Reference the linkKey from branchId field
      //           linkedField: 'branchName', // The field from selected object to fill this field
      //           hidden: false,
      //           placeholder: 'Auto-filled from branch',
      //         },
      //       ]
      //     }
      //   ]
      // }
      case 'onHand': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'itemId',
                label: 'label.item',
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
                label: 'label.itemCode',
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
                  payload: {
                    select: {
                      id: true, nameCode: true, itemCode: true, itemName: true, uom: true,
                      itemGroup: { select: { id: true, itemGroupName: true } },
                      itemSubGroup: { select: { id: true, itemSubGroupName: true } }
                    }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'itemCode'
                }
              },
              {
                name: 'itemGroupName',
                label: 'label.itemGroup',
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
                label: 'label.itemSubGroup',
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
                label: 'label.uom',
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
                label: 'label.location',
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
                label: 'label.stockQuantity',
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
                label: 'label.inventoryStatus',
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
                label: 'label.stockStatus',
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
      case 'trip': {
        return [
          {
            group: 'group.basicInformation',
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
                transformType: 'allUppercase',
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

                    sortBy: 'vehicleNumber',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'vehicleNumber',
                  optionValue: 'id'
                }
              }
            ]
          }
        ];
      }
      case 'oda': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'zoneTypeId',
                label: 'label.zoneType',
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
                name: 'pricingType',
                label: 'label.pricingType',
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
                label: 'label.chargeValue',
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
                label: 'label.additionalDays',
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
                label: 'label.isServiceable',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'requiresApproval',
                label: 'label.requiresApproval',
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

      case 'codeType': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'key',
                label: 'label.codeType',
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
                transformType: 'firstLetterUpper',
                placeholder: 'Type'
              },
              {
                name: 'description',
                label: 'label.description',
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
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Description'
              }

            ]
          }
        ];
      }
      case 'fleetTraffic': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'branchId',
                label: 'label.branch',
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
                    sortOrder: 'asc'
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                }
              },
              {
                name: 'fleetTrafficName',
                label: 'label.name',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Fleet traffic name is required'
                  }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter fleet traffic name'
              },
              {
                name: 'fleetSupervisorId',
                label: 'label.fleetSupervisor',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Fleet supervisor is required'
                  }
                },
                placeholder: 'Select a fleet supervisor',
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
                name: 'email',
                label: 'label.email',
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
                name: 'fleetTypeId',
                label: 'label.fleetType',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Please select a fleet type'
                  }
                },
                placeholder: 'Select a fleet type',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  params: {},
                  optionLabel: 'codeValue',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'codeValue',
                    sortOrder: 'asc',
                    filters: { codeType: 'FleetType' }
                  }
                }
              }
            ]
          }
        ]
      }
      case 'HSN Code': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'hsnSacCode',
                label: 'label.hsnSacCode',
                placeholder: 'e.g., 12345678',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'HSN/SAC code is required'
                  }
                }
              },
              {
                name: 'gstRate',
                label: 'label.gstRate',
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
                label: 'label.description',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: false,
                  },
                  errorMessages: {
                  }
                },
                placeholder: 'Enter Description',
                specialCase: './-_'
              }
            ]
          }
        ]
      }

      case 'employee': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'autoCodeGenerated',
                label: 'label.autoCodeGenerated',
                colClass: 'col-span-1',
                defaultValue: true,
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: true
                }
              },
              {
                name: 'employeeCode',
                label: 'label.code',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Code is required',
                  }
                },
                transformType: 'allUppercase',
                placeholder: 'e.g. CODE-101',
                specialCase: '-',
                showWhen: { field: 'autoCodeGenerated', value: false }
              },
              {
                name: 'firstName',
                label: 'label.firstName',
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
                transformType: 'firstLetterUpper'
              },
              {
                name: 'middleName',
                label: 'label.middleName',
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
                transformType: 'firstLetterUpper'
              },
              {
                name: 'lastName',
                label: 'label.lastName',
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
                transformType: 'firstLetterUpper'
              },
              {
                name: 'fullName',
                label: 'label.fullName',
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
                label: 'label.email',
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
                label: 'label.phone',
                colClass: 'col-span-3',
                config: {
                  type: 'mobile',
                  countryControlName: 'countryId',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Mobile number is required'
                  }
                },
                placeholder: 'e.g. 9876543210',
                specialCase: 'numbers-only'
              },
              {
                name: 'departmentId',
                label: 'label.department',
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
                label: 'label.role',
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
                label: 'label.dob',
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
                label: 'label.doj',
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
                label: 'label.designation',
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
                  payload: { filters: { codeType: 'EMPDesignation' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
            ]
          }
        ]
      }
      case 'dailyFuelRate': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'Date',
                label: 'label.date',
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
                label: 'label.company',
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
                    sortOrder: 'asc',
                    include: { status: { select: { codeValue: true } } },
                    filters: { 'status': { 'codeValue': 'Approved' } }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                }
              },
              {
                name: 'cityId',
                label: 'label.city',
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
                label: 'label.type',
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
                    filters: { codeType: 'FuelType' }
                  }
                }
              },
              {
                name: 'ratePerLitre',
                label: 'label.ratePerLitre',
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
      case 'tripAdvanceBudgetMatrix': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'loadStatus',
                label: 'label.loadStatus',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Please select a Load Status'
                  }
                },
                placeholder: 'Select a Load Status',
                options: {
                  type: 'static',
                  data: [{ label: 'Load', value: 'Load' },
                  { label: 'Empty', value: 'Empty' }],
                  optionLabel: 'label',
                  optionValue: 'value'
                }
              },
              {
                name: 'effectiveDateFrom',
                label: 'label.effectiveDateFrom',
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
                label: 'label.effectiveDateTo',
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
                label: 'label.vehicleIdentifierType',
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
                label: 'label.vehicleNumber',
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
                transformType: 'allUppercase',
                placeholder: 'e.g. DL01AB1234',
                specialCase: '-',
                showWhen: { field: 'vehicleIdentifier', value: 'VEHICLE_NUMBER' }
              },
              {
                name: 'vehicleTypeId',
                label: 'label.vehicleType',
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
                name: 'fleetTypeId',
                label: 'label.fleetType',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: false
                  }
                },
                placeholder: 'Select a fleet type',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  params: {},
                  optionLabel: 'codeValue',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'codeValue',
                    sortOrder: 'asc',
                    filters: { codeType: 'FleetType' }
                  }
                }
              },
              {
                name: 'fromZoneId',
                label: 'label.fromZone',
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
                    sortOrder: 'asc',
                    select: { id: true, nameCode: true, typeId: true, type: { select: { id: true, codeValue: true } } },
                    filters: { type: { codeValue: 'Trip Advance' } }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                },
                placeholder: 'Select Zone'
              },
              {
                name: 'toZoneId',
                label: 'label.toZone',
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
                    sortOrder: 'asc',
                    select: { id: true, nameCode: true, typeId: true, type: { select: { id: true, codeValue: true } } },
                    filters: { type: { codeValue: 'Trip Advance' } }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                },
                placeholder: 'Select Zone'
              },
              {
                name: 'grWtFrom',
                label: 'label.grWtFrom',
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
                showWhen: { field: 'loadStatus', value: 'Load' },
                specialCase: '.'
              },
              {
                name: 'grWtTo',
                label: 'label.grWtTo',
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
                showWhen: { field: 'loadStatus', value: 'Load' },
                specialCase: '.'
              },
              {
                name: 'fuelAvgKmPerLtr',
                label: 'label.fuelAvgKmPerLtr',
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
                label: 'label.cashPerKm',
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
                label: 'label.additionalFuelAvgKmPerLtr',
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
                label: 'label.remarks',
                placeholder: 'Enter Remark',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                  },
                  errorMessages: {
                  }
                },
                specialCase: ".,-",
                transformType: 'firstLetterUpper'
              },
            ]
          }
        ]
      }
      case 'carrier': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'name',
                label: 'label.name',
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
                label: 'label.type',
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
            group: 'group.contactInformation',
            fields: [
              {
                name: 'contactPerson',
                label: 'label.contactPersonName',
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
                label: 'label.phone',
                colClass: 'col-span-3',
                config: {
                  type: 'mobile',
                  countryControlName: 'countryId',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Phone number is required'
                  }
                },
                specialCase: 'numbers-only',
                placeholder: 'e.g. 9876543210',
              },
              {
                name: 'email',
                label: 'label.email',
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
                label: 'label.address',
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

      case 'schedule': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'transportModeId',
                label: 'label.transportMode',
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
                    filters: { codeType: 'TransportMode' }
                  }
                }
              },
              {
                name: 'carrierId',
                label: 'label.carrier',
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
                    include: { vendorTypes: { include: { type: { select: { codeValue: true } } } }, status: { select: { codeValue: true } } },
                    filters: { 'status': { 'codeValue': 'Approved' } },
                    sortBy: 'nameCode',
                    sortOrder: 'asc',
                  }
                }
              },
              {
                name: 'scheduleTypeId',
                label: 'label.scheduleType',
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
                    filters: { codeType: 'ScheduleType' }
                  }
                }
              },
              {
                name: 'vehicleTypeId',
                label: 'label.vehicleType',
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
                label: 'label.vendor',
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
                  payload: {
                    sortBy: 'nameCode', sortOrder: 'asc',
                    include: { status: { select: { codeValue: true } } },
                    filters: { 'status': { 'codeValue': 'Approved' } }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                },
              },
              {
                name: 'preferred',
                label: 'label.preferred',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'remarks',
                label: 'label.remarks',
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
            group: 'group.capacityInformation',
            fields: [
              {
                name: 'capacity',
                label: 'label.capacity',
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
                label: 'label.capacityAvailable',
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
                label: 'label.bookedCapacity',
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
            group: 'group.scheduleDays',
            fields: [
              {
                name: 'monday',
                label: 'label.monday',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'tuesday',
                label: 'label.tuesday',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'wednesday',
                label: 'label.wednesday',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'thursday',
                label: 'label.thursday',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'friday',
                label: 'label.friday',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'saturday',
                label: 'label.saturday',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'sunday',
                label: 'label.sunday',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              }
            ]
          },
          {
            group: 'group.routeAndTiming',
            fields: [
              {
                name: 'fromShipPointId',
                label: 'label.fromShipPoint',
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
                label: 'label.departureDate',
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
                label: 'label.toShipPoint',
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
                label: 'label.arrivalDate',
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
                label: 'label.transitTimeHours',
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
      case 'application': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'applicationName',
                label: 'label.name',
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
                label: 'label.developmentURL',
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
                label: 'label.stagingURL',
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
                label: 'label.productionURL',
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
                name: 'supportHeadId',
                label: 'label.supportHead',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Please select a Support Head'
                  }
                },
                placeholder: 'Select a Support Head',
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
                name: 'developmentHeadId',
                label: 'label.developmentHead',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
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
                name: 'technologyFrontEnd',
                label: 'label.frontendTechnology',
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
                label: 'label.backendTechnology',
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
                label: 'label.databaseTechnology',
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
                label: 'label.contactPerson',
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
      case 'sub-process': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'departmentId',
                label: 'label.concernDepartment',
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
                label: 'label.process',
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
                label: 'label.subProcess',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: false,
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
                label: 'label.application',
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
                label: 'label.L1SupportPerson',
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
                label: 'label.L2SupportPerson',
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
                label: 'label.L3SupportPerson',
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
                label: 'label.L1ResolutionTime',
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
                specialCase: 'regex:[0-9.]',
                placeholder: 'e.g. 2'
              },
              {
                name: 'L2ResolutionTime',
                label: 'label.L2ResolutionTime',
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
                specialCase: 'regex:[0-9.]',
                placeholder: 'e.g. 4'
              },
              {
                name: 'L3ResolutionTime',
                label: 'label.L3ResolutionTime',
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
                specialCase: 'regex:[0-9.]',
                placeholder: 'e.g. 8'
              },
              {
                name: 'remarks',
                label: 'label.remarks',
                colClass: 'col-span-6',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: false,
                  },
                  errorMessages: {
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
      case 'status': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'docTypeId',
                label: 'label.documentType',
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
                label: 'label.currentStatus',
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
                label: 'label.nextStatus',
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
      case 'api': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'category',
                label: 'label.category',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Category is required',
                  }
                },
                transformType: 'capitalizeWithNumbers',
                placeholder: 'placeholder.selectCategory',
                specialCase: '- /.:\|#$%"&'
              },
              {
                name: 'moduleCode',
                label: 'Module Code',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                },
                transformType: 'allUppercase',
                placeholder: 'e.g. TRACKING_API',
                specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
              },
              {
                name: 'description',
                label: 'label.description',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                  }
                },
                transformType: 'capitalizeWithNumbers',
                placeholder: 'placeholder.description',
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
                    required: true,
                  }
                },
                transformType: 'lowercase',
                placeholder: 'https://dev.tms.com',
                specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
              },
              {
                name: 'displayOrder',
                label: 'Display Order',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    min: 0
                  },
                  errorMessages: {
                    min: 'Display order must be 0 or greater'
                  }
                },
                placeholder: 'e.g. 1'
              },
              {
                name: 'isSystem',
                label: 'Is System',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false
                }
              },
              {
                name: 'isActive',
                label: 'label.active',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: true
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
                        transformType: 'allUppercase',
                        placeholder: 'e.g. TRACKING_FETCH',
                        specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                      },
                      {
                        name: 'path',
                        label: 'Endpoint Path',
                        colClass: 'col-span-3',
                        type: 'text',
                        config: {
                          editable: true,
                          validations: {
                            required: true
                          }
                        },
                        placeholder: 'e.g. /ticket/add-ticket',
                        specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                      },
                      {
                        name: 'fullUrl',
                        label: 'Full URL',
                        colClass: 'col-span-3',
                        type: 'text',
                        config: {
                          editable: false,
                          validations: {
                            required: false
                          }
                        },
                        placeholder: 'Auto-generated full URL',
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
                        name: 'apiType',
                        label: 'API Type',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          defaultValue: 'OUTBOUND',
                          validations: {
                            required: true
                          }
                        },
                        options: {
                          type: 'static',
                          data: [
                            { label: 'Inbound', value: 'INBOUND' },
                            { label: 'Outbound', value: 'OUTBOUND' }
                          ],
                          optionLabel: 'label',
                          optionValue: 'value'
                        },
                        placeholder: 'Select API Type'
                      },
                      {
                        name: 'providerType',
                        label: 'Provider Type',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          defaultValue: 'CUSTOM',
                        },
                        options: {
                          type: 'static',
                          data: [
                            { label: 'GPS', value: 'GPS' },
                            { label: 'AI', value: 'AI' },
                            { label: 'E-Way Bill', value: 'EWAY_BILL' },
                            { label: 'Custom', value: 'CUSTOM' }
                          ],
                          optionLabel: 'label',
                          optionValue: 'value'
                        },
                        placeholder: 'Select Provider Type'
                      },
                      {
                        name: 'handlerKey',
                        label: 'Handler Key',
                        colClass: 'col-span-3',
                        type: 'text',
                        config: {
                          editable: true,
                        },
                        placeholder: 'Enter Handler Key',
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
                        name: 'authPlacement',
                        label: 'Auth Placement',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          defaultValue: 'HEADER',
                        },
                        options: {
                          type: 'static',
                          data: [
                            { label: 'Header', value: 'HEADER' },
                            { label: 'Query', value: 'QUERY' },
                            { label: 'Body', value: 'BODY' },
                            { label: 'Basic', value: 'BASIC' },
                            { label: 'None', value: 'NONE' }
                          ],
                          optionLabel: 'label',
                          optionValue: 'value'
                        },
                        placeholder: 'Select Auth Placement'
                      },
                      {
                        name: 'requestSample',
                        label: 'Request Sample',
                        colClass: 'col-span-3',
                        type: 'textarea',
                        config: {
                          editable: true,
                          cellViewButton: true,
                        },
                        placeholder: 'Enter request sample JSON'
                      },
                      {
                        name: 'responseSample',
                        label: 'Response Sample',
                        colClass: 'col-span-3',
                        type: 'textarea',
                        config: {
                          editable: true,
                          cellViewButton: true,
                        },
                        placeholder: 'Enter response sample JSON'
                      },
                      {
                        name: 'description',
                        label: 'Description',
                        colClass: 'col-span-3',
                        type: 'textarea',
                        config: {
                          editable: true,
                        },
                        placeholder: 'Enter Description',
                        specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
                      },
                      {
                        name: 'isSchedulable',
                        label: 'Is Schedulable',
                        colClass: 'col-span-1',
                        type: 'checkbox',
                        config: {
                          type: 'checkbox',
                          editable: true,
                          defaultValue: false
                        }
                      },
                      {
                        name: 'allowClientOverride',
                        label: 'Allow Client Override',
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
                    minRows: 1
                  }
                }
              },
            ]
          }
        ]
      }
      case 'problem-type': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'departmentId',
                label: 'label.department',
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
                    sortOrder: 'asc',
                    select: { nameCode: true, id: true }
                  }
                },
                placeholder: 'select department'
              },
              {
                name: 'processId',
                label: 'label.process',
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
                    sortOrder: 'asc',
                    select: { nameCode: true, id: true }
                  }
                },
                placeholder: 'select process'
              },
              {
                name: 'subProcessId',
                label: 'label.subProcess',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: false,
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
                label: 'label.problemType',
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
                label: 'label.problemDetails',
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
                label: 'label.summary',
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
      case 'vehicle-event': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'eventDate',
                label: 'label.eventDate',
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
                label: 'label.vehicle',
                colClass: 'col-span-3',
                config: { type: 'select', editable: true },
                placeholder: 'Select Vehicle',
                validations: { required: true },
                errorMessages: { required: 'Vehicle is required' },
                options: {
                  type: 'dynamic',
                  endpoint: 'vehicle/search-vehicle',
                  payload: {
                    sortBy: 'vehicleNumber',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'vehicleNumber',
                  optionValue: 'id'
                }
              },
              {
                name: 'eventId',
                label: 'label.event',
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
                label: 'label.subEvent',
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
      case 'transaction': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'processId',
                label: 'label.process',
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
                label: 'label.subProcess',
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
                label: 'label.transaction',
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
                label: 'label.trxAction',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Transaction Action is required',
                  }
                },
                placeholder: 'Transaction Action',
                transformType: 'capitalizeWithNumbers',
                specialCase: '.,;-_/:"()'
              },
              {
                name: 'description',
                label: 'label.description',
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
                label: 'label.creditAccountName',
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
                label: 'label.creditAccount',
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
                label: 'label.creditAccountDescription',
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
                label: 'label.debitAccountName',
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
                label: 'label.debitAccount',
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
                label: 'label.debitAccountDescription',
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
                label: 'label.narration',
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
                label: 'label.validation',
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
                label: 'label.valuationRule',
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
                label: 'label.remarks',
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
      case 'mapping': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'organizationType',
                label: 'label.organizationType',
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
                label: 'label.customer',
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
                label: 'label.vendor',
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
                    sortOrder: 'asc',
                    include: { status: { select: { codeValue: true } } },
                    filters: { 'status': { 'codeValue': 'Approved' } }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                }
              },
              {
                name: 'vehicleTypeId',
                label: 'label.vehicleType',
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
                label: 'label.uom',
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
                label: 'label.userType',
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
                transformType: 'allUppercase',
                specialCase: '!@#$%^&*()_+-={}[]|\:;"< > , . ? / ~ `'
              },
              {
                name: 'capacity',
                label: 'label.capacity',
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
                label: 'label.userTypeCapacity',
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
      case 'trailer': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'trailerNumber',
                label: 'label.trailerNumber',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Trailer number is required' }
                },
                transformType: 'allUppercase',
                placeholder: 'e.g. DL01TR1234',
                specialCase: 'alpha-numeric'
              },
              {
                name: 'trailerStatusId',
                label: 'label.trailerStatus',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Trailer status is required' }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'TrailerStatus' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
                placeholder: 'Select Trailer Status'
              },
              {
                name: 'ownershipType',
                label: 'label.ownershipType',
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
                  payload: {
                    filters: { codeType: 'OwnershipType' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'codeValue'
                },
                placeholder: 'Select Ownership Type'
              },
              {
                name: 'ownerName',
                label: 'label.ownerName',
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
                transformType: 'firstLetterUpper',
                placeholder: 'e.g. John Doe'
              },
              {
                name: 'controllingLocationId',
                label: 'label.controllingLocation',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false },
                  errorMessages: {}
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'shipPoint/search-shipPoint',
                  payload: {
                    page: 1,
                    limit: 50,
                    sortBy: 'nameCode',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                },
                placeholder: 'Select Controlling Location'
              },
              {
                name: 'companyId',
                label: 'label.company',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Company selection is required' }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'company/search-company',
                  payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                },
                placeholder: 'Select Company'
              },
              {
                name: 'attachedVehicleId',
                label: 'label.attachedVehicle',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false },
                  errorMessages: {}
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'vehicle/search-vehicle',
                  payload: { sortBy: 'vehicleNumber', sortOrder: 'asc' },
                  optionLabel: 'vehicleNumber',
                  optionValue: 'id'
                },
                placeholder: 'Select Attached Vehicle'
              },
              {
                name: 'segmentId',
                label: 'label.segment',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false },
                  errorMessages: {}
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'VehicleSegment' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
                placeholder: 'Select Segment'
              },
              {
                name: 'chassisNumber',
                label: 'label.chassisNumber',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: false },
                  errorMessages: {}
                },
                placeholder: 'Enter Chassis Number',
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric'
              },
              {
                name: 'purchaseDate',
                label: 'label.purchaseDate',
                colClass: 'col-span-3',
                config: {
                  type: 'date',
                  editable: true
                },
                placeholder: 'Select Purchase Date'
              },
              {
                name: 'totalTyres',
                label: 'label.totalTyres',
                colClass: 'col-span-3',
                placeholder: 'e.g. 8',
                config: {
                  type: 'number',
                  editable: true,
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
                name: 'modelNumber',
                label: 'label.modelNo',
                colClass: 'col-span-3',
                config: { type: 'text', editable: true },
                placeholder: 'e.g. Trailer-X200',
                transformType: 'firstLetterUpper'
              },
              {
                name: 'yearOfManufacturing',
                label: 'label.yearOfManufacturing',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: { pattern: '^(19|20)\\d{2}$' },
                  errorMessages: { pattern: 'Year must be valid (e.g. 2022)' }
                },
                placeholder: 'e.g. 2022',
                specialCase: 'numbers-only'
              },
              {
                name: 'accountLedgerId',
                label: 'label.accountLedger',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false },
                  errorMessages: {}
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'accountMaster/search-account-master',
                  payload: { sortBy: 'accountLedgerName', sortOrder: 'asc' },
                  optionLabel: 'accountLedgerName',
                  optionValue: 'id'
                },
                placeholder: 'Select Account Ledger'
              },
              {
                name: 'hypothecated',
                label: 'label.hypothecated',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false
                }
              },
              {
                name: 'horseHistory',
                label: 'label.horseHistory',
                colClass: 'col-span-12',
                config: {
                  type: 'tabular',
                  editable: true,
                  tabular: {
                    columns: [
                      {
                        name: 'vehicleId',
                        label: 'label.vehicle',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          validations: { required: true },
                          errorMessages: { required: 'Vehicle is required' }
                        },
                        options: {
                          type: 'dynamic',
                          endpoint: 'vehicle/search-vehicle',
                          payload: { sortBy: 'vehicleNumber', sortOrder: 'asc' },
                          optionLabel: 'vehicleNumber',
                          optionValue: 'id'
                        },
                        placeholder: 'Select Vehicle'
                      },
                      {
                        name: 'attachedDate',
                        label: 'label.attachedDate',
                        type: 'date',
                        validations: { required: true },
                        errorMessages: { required: 'Attached date is required' },
                        placeholder: 'Select Attached Date'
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
      case 'driverCounselling': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'counceillingDate',
                label: 'label.counceillingDate',
                colClass: 'col-span-3',
                config: {
                  type: 'date',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Counselling date is required' }
                },
                placeholder: 'Select Counselling Date'
              },
              {
                name: 'driverId',
                label: 'label.driver',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Driver is required' }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'driverMaster/search-driverMaster',
                  payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                },
                placeholder: 'Select Driver'
              },
              {
                name: 'vehicleId',
                label: 'label.vehicle',
                colClass: 'col-span-3',
                linkKey: 'vehicle',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Vehicle is required' }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'vehicle/search-vehicle',
                  payload: {
                    select: {
                      vehicleTypeId: true, vehicleNumber: true, id: true,
                      vehicleType: { select: { vehicleType: true } }
                    },
                    sortBy: 'vehicleNumber', sortOrder: 'asc'
                  },
                  optionLabel: 'vehicleNumber',
                  optionValue: 'id'
                },
                placeholder: 'Select Vehicle'
              },
              {
                name: 'fleetName',
                label: 'label.fleetName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Fleet name is required' }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Fleet Name'
              },
              {
                name: 'segmentName',
                label: 'label.segmentName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Segment name is required' }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Segment Name'
              },
              {
                name: 'vehicleType',
                label: 'label.vehicleType',
                colClass: 'col-span-3',
                linkedTo: 'vehicle',
                linkedField: 'vehicleType.vehicleType',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Vehicle type is required' }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Autofilled from selected vehicle'
              },
              {
                name: 'vehicleAvg1',
                label: 'label.vehicleAvg1',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: true,
                  validations: {
                    required: false,
                    min: 0
                  },
                  errorMessages: {
                    min: 'Vehicle Average 1 cannot be negative'
                  }
                },
                placeholder: 'e.g. 12.50'
              },
              {
                name: 'vehicleAvg2',
                label: 'label.vehicleAvg2',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',          // Float? in Prisma
                  editable: true,
                  validations: {
                    required: false,
                    min: 0
                  },
                  errorMessages: {
                    min: 'Vehicle Average 2 cannot be negative'
                  }
                },
                placeholder: 'e.g. 13.00'
              },
              {
                name: 'vehicleAvg3',
                label: 'label.vehicleAvg3',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',          // Float? in Prisma
                  editable: true,
                  validations: {
                    required: false,
                    min: 0
                  },
                  errorMessages: {
                    min: 'Vehicle Average 3 cannot be negative'
                  }
                },
                placeholder: 'e.g. 11.75'
              },
              {
                name: 'docTypeId',
                label: 'label.documentType',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Document type is required' }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'DriverCounsellingDocType' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
                placeholder: 'Select Document Type'
              },
              {
                name: 'docNumber',
                label: 'label.docNumber',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Document number is required' }
                },
                transformType: 'allUppercase',
                specialCase: 'alpha-numeric',
                placeholder: 'Enter Document Number'
              },
              {
                name: 'dailyKms',
                label: 'label.dailyKms',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: true,
                  validations: {
                    required: false,
                    min: 0
                  },
                  errorMessages: {
                    min: 'Daily KMs cannot be negative'
                  }
                },
                placeholder: 'eg 250.50'
              },
              {
                name: 'driverLedgerBalance',
                label: 'label.driverLedgerBalance',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: true,
                  validations: { required: false },
                  errorMessages: {}
                },
                placeholder: 'e.g. 5000.00'
              },
              {
                name: 'gpsStatus',
                label: 'label.gpsStatus',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: false },
                  errorMessages: {}
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter GPS Status'
              },
              {
                name: 'incidentCategory',
                label: 'label.incidentCategory',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Incident category is required' }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Incident Category'
              },
              {
                name: 'incidentDate',
                label: 'label.incidentDate',
                colClass: 'col-span-3',
                config: {
                  type: 'date',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Incident date is required' }
                },
                placeholder: 'Select Incident Date'
              },
              {
                name: 'incidentRemarks',
                label: 'label.incidentRemarks',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {},
                  errorMessages: {}
                },
                placeholder: 'Enter Incident Remarks (optional)'
              },
              {
                name: 'incidentReportedBy',
                label: 'label.incidentReportedBy',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Incident reported by is required' }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Reporter Name'
              },
              {
                name: 'fleetSupervisorName',
                label: 'label.fleetSupervisorName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Fleet supervisor name is required' }
                },
                transformType: 'firstLetterUpper',
                placeholder: 'Enter Fleet Supervisor Name'
              },
              {
                name: 'fleetSupervisorRemarks',
                label: 'label.fleetSupervisorRemarks',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {},
                  errorMessages: {}
                },
                placeholder: 'Enter Supervisor Remarks (optional)'
              },
              {
                name: 'remarks',
                label: 'label.remarks',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {},
                  errorMessages: {}
                },
                placeholder: 'Enter Remarks (optional)'
              },
              {
                name: 'documents',
                label: 'label.documents',
                colClass: 'col-span-12',
                config: {
                  type: 'file-upload',
                  editable: true,
                  multipleFiles: true,
                  fetchEndpoint: 'quick/details-generalCode', // Only the path!
                  fetchPayload: { include: { attachments: true }, page: 1, limit: 25 },
                  allowedFileTypes: ['.pdf', '.jpg', '.png'],
                  groupByDocumentType: true,
                  showDownload: true,
                  showDelete: true,
                  viewMode: 'both',
                  documentTypeOptionsConfig: {
                    apiUrl: environment.baseUrls.api + 'quick/search-generalCode',
                    payload: { filters: { codeType: 'DocumentType' }, sortBy: 'codeValue', sortOrder: 'asc', select: { id: true, codeValue: true } },
                    labelField: 'codeValue',
                    valueField: 'id'
                  },
                }
              }
            ]
          }
        ];
      }
      case 'autoMailConfig': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'mailType',
                label: 'label.mailType',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Mail type is required' }
                },
                options: {
                  type: 'static',
                  data: [
                    { label: 'Report', value: 'REPORT' },
                    { label: 'Notification', value: 'NOTIFICATION' }
                  ],
                  optionLabel: 'label',
                  optionValue: 'value'
                },
                placeholder: 'Select Mail Type'
              },
              {
                name: 'reportNameId',
                label: 'label.reportName',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {},
                  errorMessages: {}
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'ReportName' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
                placeholder: 'Select Report Name',
                showWhen: {
                  field: 'mailType',
                  value: 'REPORT'
                }
              },
              {
                name: 'roles',
                label: 'label.roles',
                colClass: 'col-span-6',
                config: {
                  type: 'multi-select',
                  mappingIdKey: 'roleId',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'At least one role is required' }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'role/search-role',
                  payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                },
                placeholder: 'Select Roles'
              },
              {
                name: 'frequency',
                label: 'label.frequency',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Frequency is required' }
                },
                options: {
                  type: 'static',
                  data: [
                    { label: 'Daily', value: 'DAILY' },
                    { label: 'Weekly', value: 'WEEKLY' },
                    { label: 'Monthly', value: 'MONTHLY' }
                  ],
                  optionLabel: 'label',
                  optionValue: 'value'
                },
                placeholder: 'Select Frequency'
              },
              {
                name: 'sendTime',
                label: 'label.sendTime',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                    pattern: '^([01]\\d|2[0-3]):([0-5]\\d)$'
                  },
                  errorMessages: {
                    required: 'Send time is required',
                    pattern: 'Time must be in HH:MM format (e.g. 09:30)'
                  }
                },
                placeholder: 'e.g. 09:30'
              },
              {
                name: 'dayOfWeek',
                label: 'label.dayOfWeek',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Day of week is required'
                  }
                },
                options: {
                  type: 'static',
                  data: [
                    { label: 'Sunday', value: 0 },
                    { label: 'Monday', value: 1 },
                    { label: 'Tuesday', value: 2 },
                    { label: 'Wednesday', value: 3 },
                    { label: 'Thursday', value: 4 },
                    { label: 'Friday', value: 5 },
                    { label: 'Saturday', value: 6 }
                  ],
                  optionLabel: 'label',
                  optionValue: 'value'
                },
                placeholder: 'Select Day of Week',
                showWhen: {
                  field: 'frequency',
                  value: 'WEEKLY'
                }
              },
              {
                name: 'dayOfMonth',
                label: 'label.dayOfMonth',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    required: true,
                    min: 1,
                    max: 31
                  },
                  errorMessages: {
                    required: 'Day of month is required',
                    min: 'Day must be at least 1',
                    max: 'Day cannot exceed 31'
                  }
                },
                placeholder: 'e.g. 15',
                specialCase: 'numbers-only',
                showWhen: {
                  field: 'frequency',
                  value: 'MONTHLY'
                }
              }
            ]
          }
        ];
      }

      case 'skill': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'workGroupId',
                label: 'label.workGroup',
                colClass: 'col-span-12 md:col-span-6 lg:col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.thisFieldRequired' }
                },
                placeholder: 'placeholder.selectWorkGroup',
                options: {
                  type: 'dynamic',
                  endpoint: 'itemWorkGroup/search-itemWorkGroup',
                  searchPayloadKey: 'itemWorkGroup.codeValue',
                  payload: {
                    sortBy: 'description',
                    sortOrder: 'asc',
                    select: {
                      id: true,
                      description: true,
                      itemWorkGroup: {
                        select: { id: true, codeValue: true }
                      }
                    }
                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    if (Array.isArray(data)) {
                      data.forEach((item: any) => {
                        item.displayLabel = item.itemWorkGroup?.codeValue || item.description || '';
                      });
                    }
                    return data;
                  },
                  optionLabel: 'displayLabel',
                  optionValue: 'id'
                }
              },
              {
                name: 'details',
                label: 'label.skillDetails',
                colClass: 'col-span-12',
                config: {
                  type: 'tabular',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.thisFieldRequired' },
                  tabular: {
                    columns: [
                      {
                        name: 'workSubGroupId',
                        label: 'label.workSubGroup',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          validations: { required: true },
                          errorMessages: { required: 'errorMessages.thisFieldRequired' }
                        },
                        placeholder: 'placeholder.selectWorkSubGroup',
                        options: {
                          type: 'dependent',
                          // parentField: "workGroupId",
                          parentField: { field: 'workGroupId', mapTo: 'itemWorkGroupMasterId' },
                          // 'itemWorkGroupMasterId',
                          // searchPayloadKey: "itemWorkSubGroup.codeValue",
                          endpoint: 'itemWorkSubGroup/search-itemWorkSubGroup',
                          payload: {
                            page: 0,
                            limit: 100,
                            select: {
                              id: true,
                              itemWorkSubGroup: {
                                select: {
                                  id: true,
                                  codeValue: true
                                }
                              }
                            },

                          },
                          responseTransform: (res: any) => {
                            const data = res?.data?.data || res?.data || res || [];
                            if (Array.isArray(data)) {
                              data.forEach((item: any) => {
                                item.codeValue = item.itemWorkSubGroup?.codeValue || '';
                              });
                            }
                            return data;
                          },
                          optionLabel: 'codeValue',
                          optionValue: 'id'
                        }
                      },
                      {
                        name: 'skillDescription',
                        label: 'label.skillDescription',
                        colClass: 'col-span-4',
                        type: 'text',
                        config: {
                          editable: true,
                          validations: { required: true },
                          errorMessages: { required: 'errorMessages.thisFieldRequired' }
                        },
                        placeholder: 'placeholder.enterSkillDescription'
                      },
                      {
                        name: 'skillSets',
                        label: 'label.skillSet',
                        colClass: 'col-span-5',
                        type: 'multi-select',
                        config: {
                          editable: true,
                          mappingIdKey: 'skillSetId',
                          validations: { required: true },
                          errorMessages: { required: 'errorMessages.thisFieldRequired' }
                        },
                        placeholder: 'placeholder.selectSkillSets',
                        options: {
                          type: 'dynamic',
                          endpoint: 'quick/search-generalCode',
                          payload: {
                            filters: { codeType: 'SkillSet' },
                            sortBy: 'codeValue',
                            sortOrder: 'asc'
                          },
                          optionLabel: 'codeValue',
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


      case 'mechanic': {
        return [
          {
            group: 'group.basicInformation',
            fields: [

              {
                name: 'mechanicTypeId',
                label: 'label.mechanicType',
                colClass: 'col-span-12 md:col-span-6 lg:col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.mechanicTypeRequired'
                  }
                },
                placeholder: 'placeholder.selectMechanicType',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'MechanicType' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc',
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'employeeRoleName',
                hide: true,
                config: {
                  type: 'get',
                  fetchOnLoad: true,
                },
                getData: {
                  endpoint: PROCESS_LEVEL_ENDPOINTS.GET_ALL,
                  payload: {
                    page: 1,
                    limit: 1,
                    sortBy: "createdAt",
                    sortOrder: "desc",
                    filters: {
                      parameterName: "Mechanic_Role"
                    }
                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    const EmployeeRoleName = data[0]?.parameterValue;
                    return EmployeeRoleName;
                  }
                },
              },
              {
                name: 'employeeId',
                label: 'label.employee',
                colClass: 'col-span-12 md:col-span-6 lg:col-span-3',
                linkKey: 'employeeId',
                showWhen: { field: 'mechanicTypeId', value: ['Own', 'OWN', 'own'], matchByLabel: true },
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.employeeRequired'
                  }
                },
                placeholder: 'placeholder.selectEmployee',
                options: {
                  type: 'dependent',
                  endpoint: 'employee/search-employee',
                  parentField: { field: 'employeeRoleName', mapTo: 'user.some.userCompany.some.userRole.some.role.roleName' },
                  payload: {
                    sortBy: 'nameCode',
                    sortOrder: 'asc',
                    select: {
                      id: true,
                      "fullName": true,
                      "nameCode": true,
                      "email": true,
                      "phoneNumber": true,
                    }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                }
              },
              {
                name: 'vendorId',
                label: 'label.vendor',
                colClass: 'col-span-12 md:col-span-6 lg:col-span-3',
                showWhen: { field: 'mechanicTypeId', value: ['Market', 'MARKET', 'market'], matchByLabel: true },
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.vendorRequired'
                  }
                },
                placeholder: 'placeholder.selectVendor',
                options: {
                  type: 'dynamic',
                  endpoint: 'vendor/search-vendor',
                  payload: {
                    sortBy: 'nameCode',
                    sortOrder: 'asc',
                    include: {
                      vendorTeams: true
                    }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                }
              },
              {
                name: 'vendorTeamId',
                label: 'label.vendorTeamMember',
                colClass: 'col-span-12 md:col-span-6 lg:col-span-3',
                linkKey: 'employeeId',
                showWhen: { field: 'mechanicTypeId', value: ['Market', 'MARKET', 'market'], matchByLabel: true },
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.vendorTeamMemberRequired'
                  }
                },
                placeholder: 'placeholder.selectVendorTeamMember',
                options: {
                  type: 'dependent',
                  endpoint: 'vendorTeam/search-vendorTeam',
                  parentField: 'vendorId',
                  payload: {
                    sortBy: 'nameCode',
                    sortOrder: 'asc',
                    select: {
                      "nameCode": true,
                      "id": true,
                      "email": true,
                      "mobile": true
                    }

                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id',
                  responseTransform: (res: any) => {
                    const data = Array.isArray(res) ? res : (res?.data?.data || res?.data || []);
                    return data.map((item: any) => ({
                      ...item,
                      fullName: item.nameCode || item.teamMember,
                      phoneNumber: item.mobile
                    }));
                  }
                }
              },
              {
                name: 'name',
                label: 'label.name',
                colClass: 'col-span-12 md:col-span-6 lg:col-span-3',
                linkedTo: 'employeeId',
                linkedField: 'fullName',
                config: {
                  type: 'text',
                  editable: false,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.nameRequired'
                  }
                },
                placeholder: 'placeholder.enterName'
              },
              {
                name: 'email',
                label: 'label.email',
                colClass: 'col-span-12 md:col-span-6 lg:col-span-3',
                linkedTo: 'employeeId',
                linkedField: 'email',
                config: {
                  type: 'email',
                  editable: false,
                  validations: {
                    // required: true,
                    email: true
                  },
                  errorMessages: {
                    required: 'errorMessages.emailRequired',
                    email: 'errorMessages.emailInvalidFormat'
                  }
                },
                placeholder: 'placeholder.enterEmail'
              },
              {
                name: 'phone',
                label: 'label.phone',
                colClass: 'col-span-12 md:col-span-6 lg:col-span-3',
                linkedTo: 'employeeId',
                linkedField: 'phoneNumber',
                config: {
                  type: 'text',
                  editable: false,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.phoneRequired'
                  }
                },
                placeholder: 'placeholder.enterPhone'
              },
              {
                name: 'workGroupId',
                label: 'label.workGroup',
                colClass: 'col-span-12 md:col-span-6 lg:col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.thisFieldRequired' }
                },
                placeholder: 'placeholder.selectWorkGroup',
                options: {
                  type: 'dynamic',
                  endpoint: 'itemWorkGroup/search-itemWorkGroup',
                  searchPayloadKey: 'itemWorkGroup.codeValue',
                  payload: {
                    sortBy: 'description',
                    sortOrder: 'asc',
                    select: {
                      id: true,
                      description: true,
                      itemWorkGroup: {
                        select: { id: true, codeValue: true }
                      }
                    }
                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    if (Array.isArray(data)) {
                      data.forEach((item: any) => {
                        item.displayLabel = item.itemWorkGroup?.codeValue || item.description || '';
                      });
                    }
                    return data;
                  },
                  optionLabel: 'displayLabel',
                  optionValue: 'id'
                }
              },
              {
                name: 'skillMatrix',
                label: 'label.skillMatrix',
                colClass: 'col-span-12',
                config: {
                  type: 'tabular',
                  editable: true,
                  tabular: {
                    columns: [
                      {
                        name: 'workSubGroupId',
                        label: 'label.workSubGroup',
                        colClass: 'col-span-4',
                        type: 'select',
                        config: {
                          editable: true,
                          validations: { required: true },
                          errorMessages: { required: 'errorMessages.thisFieldRequired' }
                        },
                        placeholder: 'placeholder.selectWorkSubGroup',
                        options: {
                          type: 'dependent',
                          parentField: { field: 'workGroupId', mapTo: 'itemWorkGroupMasterId' },
                          endpoint: 'itemWorkSubGroup/search-itemWorkSubGroup',
                          payload: {
                            page: 0,
                            limit: 100,
                            select: {
                              id: true,
                              itemWorkSubGroup: {
                                select: {
                                  id: true,
                                  codeValue: true
                                }
                              }
                            }
                          },
                          responseTransform: (res: any) => {
                            const data = res?.data?.data || res?.data || res || [];
                            if (Array.isArray(data)) {
                              data.forEach((item: any) => {
                                item.codeValue = item.itemWorkSubGroup?.codeValue || '';
                              });
                            }
                            return data;
                          },
                          optionLabel: 'codeValue',
                          optionValue: 'id'
                        }
                      },
                      {
                        name: 'skillLevelId',
                        label: 'label.skillLevel',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          validations: { required: true },
                          errorMessages: { required: 'errorMessages.thisFieldRequired' }
                        },
                        options: {
                          type: 'dynamic',
                          endpoint: 'quick/search-generalCode',
                          payload: {
                            filters: { codeType: 'SkillLevel' },
                            sortBy: 'codeValue',
                            sortOrder: 'asc'
                          },
                          optionLabel: 'codeValue',
                          optionValue: 'id'
                        },
                        placeholder: 'placeholder.selectSkillLevel'
                      },
                      {
                        name: 'fromDate',
                        label: 'label.fromDate',
                        type: 'date',
                        colClass: 'col-span-2',
                        validations: { required: true },
                        errorMessages: { required: 'errorMessages.thisFieldRequired' },
                        placeholder: 'placeholder.selectFromDate'
                      },
                      {
                        name: 'toDate',
                        label: 'label.toDate',
                        type: 'date',
                        colClass: 'col-span-3',
                        validations: { required: false },
                        errorMessages: { required: 'errorMessages.thisFieldRequired' },
                        placeholder: 'placeholder.selectToDate'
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
      case 'work-item-skill-mapping': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'workGroupId',
                label: 'label.workGroup',
                colClass: 'col-span-12 md:col-span-4',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.thisFieldRequired' }
                },
                placeholder: 'placeholder.selectWorkGroup',
                options: {
                  type: 'dynamic',
                  endpoint: 'itemWorkGroup/search-itemWorkGroup',
                  searchPayloadKey: 'itemWorkGroup.codeValue',
                  payload: {
                    sortBy: 'description',
                    sortOrder: 'asc',
                    select: {
                      id: true,
                      description: true,
                      itemWorkGroup: {
                        select: { id: true, codeValue: true }
                      }
                    }
                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    if (Array.isArray(data)) {
                      data.forEach((item: any) => {
                        item.displayLabel = item.itemWorkGroup?.codeValue || item.description || '';
                      });
                    }
                    return data;
                  },
                  optionLabel: 'displayLabel',
                  optionValue: 'id'
                }
              },
              {
                name: 'maintenanceWorkItems',
                label: 'label.maintenanceWorkItems',
                colClass: 'col-span-12',
                config: {
                  type: 'tabular',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.thisFieldRequired' },
                  tabular: {
                    columns: [
                      {
                        name: 'workSubGroupId',
                        label: 'label.workSubGroup',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          validations: { required: true }
                        },
                        errorMessages: { required: 'errorMessages.thisFieldRequired' },
                        options: {
                          type: 'dependent',
                          parentField: { field: 'workGroupId', mapTo: 'itemWorkGroupMasterId' },
                          endpoint: 'itemWorkSubGroup/search-itemWorkSubGroup',
                          payload: {
                            page: 0,
                            limit: 100,
                            select: {
                              id: true,
                              itemWorkSubGroup: {
                                select: {
                                  id: true,
                                  codeValue: true
                                }
                              }
                            }
                          },
                          responseTransform: (res: any) => {
                            const data = res?.data?.data || res?.data || res || [];
                            if (Array.isArray(data)) {
                              data.forEach((item: any) => {
                                item.codeValue = item.itemWorkSubGroup?.codeValue || '';
                              });
                            }
                            return data;
                          },
                          optionLabel: 'codeValue',
                          optionValue: 'id'
                        },
                        placeholder: 'placeholder.selectWorkSubGroup'
                      },
                      {
                        name: 'workItemId',
                        label: 'label.workItem',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          validations: { required: true }
                        },
                        errorMessages: { required: 'errorMessages.thisFieldRequired' },
                        options: {
                          type: 'dependent',
                          endpoint: 'item/search-item',
                          searchPayloadKey: 'nameCode',
                          parentField: { field: 'workSubGroupId', mapTo: 'workSubGroupId' },
                          payload: {
                            page: 0,
                            limit: 25,
                            sortBy: 'createdAt',
                            sortOrder: 'desc',
                            select: {
                              id: true,
                              nameCode: true,
                              itemId: true,
                              workSubGroupId: true,
                              itemType: {
                                select: {
                                  codeValue: true
                                }
                              }
                            }
                          },
                          optionLabel: 'nameCode',
                          optionValue: 'id'
                        },
                        placeholder: 'placeholder.selectWorkItem'
                      },
                      {
                        name: 'workItemDescription',
                        label: 'label.workItemDescription',
                        colClass: 'col-span-3',
                        type: 'text',
                        config: {
                          editable: true,
                          validations: { required: true }
                        },
                        errorMessages: { required: 'errorMessages.descriptionRequired' },
                        placeholder: 'placeholder.enterWorkItemDescription'
                      },
                      {
                        name: 'skills',
                        label: 'label.skills',
                        colClass: 'col-span-3',
                        type: 'multi-select',
                        config: {
                          editable: true,
                          validations: { required: true }
                        },
                        errorMessages: { required: 'errorMessages.thisFieldRequired' },
                        options: {
                          type: 'dependent',
                          endpoint: 'skillMaster/search-skillMaster',
                          searchPayloadKey: "skillSet.codeValue",
                          parentField: { field: 'workSubGroupId', mapTo: "details.some.workSubGroup.id" },
                          payload: {
                            page: 0,
                            limit: 25,
                            sortBy: 'createdAt',
                            sortOrder: 'desc',
                            select: {
                              id: true,
                              details: {
                                select: {
                                  id: true,
                                  skillSets: {
                                    select: {
                                      skillSet: {
                                        select: {
                                          id: true,
                                          codeType: true,
                                          codeValue: true
                                        }
                                      }
                                    }
                                  }
                                }
                              }
                            }
                          },
                          optionLabel: 'codeValue',
                          optionValue: 'id',
                          responseTransform: (res: any) => {
                            const data = res?.data?.data || res?.data || res || [];
                            let allSkillSets: any[] = [];
                            if (Array.isArray(data)) {
                              data.forEach((item: any) => {
                                if (Array.isArray(item.details)) {
                                  item.details.forEach((d: any) => {
                                    if (Array.isArray(d.skillSets)) {
                                      d.skillSets.forEach((s: any) => {
                                        if (s.skillSet && s.skillSet.id) {
                                          allSkillSets.push(s.skillSet);
                                        }
                                      });
                                    }
                                  });
                                }
                              });
                            }
                            const uniqueSkillSets = Array.from(new Map(allSkillSets.map(item => [item.id, item])).values());
                            return uniqueSkillSets;
                          }
                        },
                        placeholder: 'placeholder.selectSkills'
                      }
                    ],
                    defaultData: [],
                    allowAdd: true,
                    allowEdit: true,
                    allowDelete: true,
                    allowView: true,
                    maxRows: 20,
                    minRows: 1
                  }
                }
              }

            ]
          }
        ];
      }
      case 'preventive-schedule': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'makeId',
                label: 'label.vehicleMake',
                colClass: 'col-span-12 md:col-span-6',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.thisFieldRequired' }
                },
                placeholder: 'placeholder.selectMake',
                options: {
                  type: 'dynamic',
                  endpoint: 'oem/search-oem',
                  optionLabel: 'nameCode',
                  optionValue: 'id',
                  payload: { sortBy: 'nameCode', sortOrder: 'asc' }
                }
              },
              {
                name: 'modelId',
                label: 'label.vehicleModel',
                colClass: 'col-span-12 md:col-span-6',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.thisFieldRequired' }
                },
                placeholder: 'placeholder.selectModel',
                options: {
                  type: 'dependent',
                  parentField: 'makeId',
                  endpoint: PRODUCT_MODEL_ENDPOINTS.GET_ALL,
                  optionLabel: 'modelName',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'modelName',
                    sortOrder: 'asc',
                    select: { id: true, makeId: true, modelName: true }
                  }
                }
              },
              {
                name: 'details',
                label: 'label.scheduleDetails',
                colClass: 'col-span-12',
                config: {
                  type: 'tabular',
                  editable: true,
                  tabular: {
                    groupValidators: [
                      (group: any): any => {
                        const everyRunKmCtrl = group.get('everyRunKm');
                        const periodDaysCtrl = group.get('periodDays');
                        if (!everyRunKmCtrl || !periodDaysCtrl) return null;

                        const everyRunKmVal = everyRunKmCtrl.value;
                        const periodDaysVal = periodDaysCtrl.value;

                        const hasKm = everyRunKmVal !== null && everyRunKmVal !== undefined && everyRunKmVal !== '';
                        const hasPeriod = periodDaysVal !== null && periodDaysVal !== undefined && periodDaysVal !== '';

                        if (!hasKm && !hasPeriod) {
                          if (!everyRunKmCtrl.hasError('atLeastOneRequired')) {
                            const currentErrors = { ...everyRunKmCtrl.errors, atLeastOneRequired: true };
                            everyRunKmCtrl.setErrors(currentErrors);
                          }
                          if (!periodDaysCtrl.hasError('atLeastOneRequired')) {
                            const currentErrors = { ...periodDaysCtrl.errors, atLeastOneRequired: true };
                            periodDaysCtrl.setErrors(currentErrors);
                          }
                          return { atLeastOneRequired: true };
                        } else {
                          if (!hasKm) {
                            everyRunKmCtrl.setValue(0, { emitEvent: false });
                          }
                          if (!hasPeriod) {
                            periodDaysCtrl.setValue(0, { emitEvent: false });
                          }

                          if (everyRunKmCtrl.hasError('atLeastOneRequired')) {
                            const errs = { ...everyRunKmCtrl.errors };
                            delete errs['atLeastOneRequired'];
                            everyRunKmCtrl.setErrors(Object.keys(errs).length ? errs : null);
                          }
                          if (periodDaysCtrl.hasError('atLeastOneRequired')) {
                            const errs = { ...periodDaysCtrl.errors };
                            delete errs['atLeastOneRequired'];
                            periodDaysCtrl.setErrors(Object.keys(errs).length ? errs : null);
                          }
                          return null;
                        }
                      }
                    ],
                    columns: [
                      {
                        name: 'workGroupId',
                        label: 'label.workGroup',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          validations: { required: true },
                          errorMessages: { required: 'errorMessages.thisFieldRequired' }
                        },
                        options: {
                          type: 'dynamic',
                          endpoint: 'itemWorkSubGroup/search-itemWorkSubGroup',
                          searchPayloadKey: "itemWorkSubGroup.codeValue",
                          payload: {
                            page: 0,
                            limit: 25,
                            "select": {
                              "id": true,
                              "itemWorkGroupMasterId": true,
                              "itemWorkSubGroup": {
                                "select": {
                                  "id": true,
                                  "codeType": true,
                                  "codeValue": true
                                }
                              }
                            },
                            filters: {
                              itemWorkGroupMaster: {
                                itemWorkGroup: { codeValue: 'Fleet Maintenance' } // work group value form the sheet provided
                              }
                            }
                          },
                          responseTransform: (res: any) => {
                            const data = res?.data?.data || res?.data || res || [];
                            if (Array.isArray(data)) {
                              data.forEach((item: any) => {
                                item.codeValue = item.itemWorkSubGroup?.codeValue || item.codeValue || '';
                              });
                            }
                            return data;
                          },
                          optionLabel: 'codeValue',
                          optionValue: 'id'
                        },
                        placeholder: 'placeholder.selectWorkGroup'
                      },
                      {
                        name: 'workItemId',
                        label: 'label.workItem',
                        colClass: 'col-span-3',
                        type: 'select',
                        config: {
                          editable: true,
                          validations: { required: true },
                          errorMessages: { required: 'errorMessages.thisFieldRequired' }
                        },
                        options: {
                          type: 'dependent',
                          parentField: { field: 'workGroupId', mapTo: 'workSubGroupId' },
                          endpoint: 'item/search-item',
                          searchPayloadKey: 'nameCode',
                          payload: {
                            page: 0,
                            limit: 25,
                            sortBy: 'createdAt',
                            sortOrder: 'desc',
                            select: {
                              id: true,
                              nameCode: true,
                              itemId: true,
                              workSubGroupId: true,
                              workSubGroup: true,
                              item: true,
                            }
                          },
                          optionLabel: 'nameCode',
                          optionValue: 'id'
                        },
                        placeholder: 'placeholder.selectWorkItem'
                      },
                      {
                        name: 'everyRunKm',
                        label: 'label.everyRunKm',
                        colClass: 'col-span-2',
                        type: 'number',
                        validations: { min: 0 },
                        errorMessages: { min: 'errorMessages.minValidationWithField', atLeastOneRequired: 'errorMessages.atLeastOneRequired' },
                        placeholder: 'placeholder.everyRunKmPlaceholder'
                      },
                      {
                        name: 'periodDays',
                        label: 'label.periodDays',
                        colClass: 'col-span-2',
                        defaultValue: 0,
                        type: 'number',
                        validations: { min: 0, pattern: '^[0-9]+$' },
                        errorMessages: { min: 'errorMessages.minValidationWithField', pattern: 'errorMessages.periodDaysInteger', atLeastOneRequired: 'errorMessages.atLeastOneRequired' },
                        placeholder: 'placeholder.periodDaysPlaceholder'
                      },
                      {
                        name: 'mandatory',
                        label: 'label.mandatory',
                        colClass: 'col-span-2',
                        type: 'checkbox',
                        defaultValue: true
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
      case 'orm': {

        const activeBranchId = localStorage.getItem('selectBranchId') || '';

        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'tripSheetId',
                label: 'label.vehicle',
                colClass: 'col-span-12 md:col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.vehicleRequired' }
                },
                placeholder: 'placeholder.selectVehicle',
                linkKey: 'vehicle',
                options: {
                  type: 'dynamic',
                  endpoint: 'tripSheet/search-tripSheet',
                  searchPayloadKey: "vehicle.vehicleNumber",
                  payload: {
                    sortBy: 'vehicle.vehicleNumber',
                    sortOrder: 'asc',
                    filters: {
                      toDate: null
                    },
                    "include": {
                      "vehicle": {
                        "select": {
                          "currentGPSStatus": {
                            "select": {
                              "address": true
                            }
                          },
                          "id": true,
                          "vehicleNumber": true,
                          "vehicleTypeId": true,
                          "fleetTraffic": {
                            "select": {
                              "fleetSupervisor": {
                                "select": {
                                  "nameCode": true
                                }
                              },
                              "fleetTrafficName": true
                            }
                          },
                          "gpsLastLocation": true,
                          "gpsLastLocationTime": true
                        }
                      },
                      "driver": {
                        "select": {
                          "nameCode": true,
                          "id": true
                        }
                      },
                      "status": {
                        "select": {
                          "codeValue": true
                        }
                      },
                      "trips": {
                        "select": {
                          "id": true,
                          "endDate": true,
                          "startDate": true,
                          "tripNumber": true
                        }
                      }
                    }
                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    const hasActiveTripStr = this.translation.translate('label.hasActiveTrip', ' (Has Active Trip)');
                    const noActiveTripStr = this.translation.translate('label.noActiveTrip', ' (No Active Trip)');
                    return data.map((item: any) => {
                      const activeTrip = item.trips?.find((t: any) => t.endDate === null || t.endDate === undefined);
                      const baseVehicleNum = item.vehicle?.vehicleNumber || item.vehicleNumber || 'Unknown Vehicle';
                      return {
                        ...item,
                        vehicleNumber: baseVehicleNum + (activeTrip ? hasActiveTripStr : noActiveTripStr),
                        tripId: activeTrip ? activeTrip.id : null,
                        tripNumber: activeTrip ? activeTrip.tripNumber : null,
                        fleetSupervisor: {
                          nameCode: item.vehicle?.fleetTraffic?.fleetSupervisor?.nameCode
                        }
                      };
                    });
                  },
                  optionLabel: 'vehicleNumber',
                  optionValue: 'id'
                }
              },
              {
                name: 'supervisorRoleName',
                hide: true,
                config: {
                  type: 'get',
                  fetchOnLoad: true,
                },
                getData: {
                  endpoint: PROCESS_LEVEL_ENDPOINTS.GET_ALL,
                  payload: {
                    page: 1,
                    limit: 1,
                    sortBy: "createdAt",
                    sortOrder: "desc",
                    filters: {
                      parameterName: "Fleet-Maintenance-Supervisor-Role"
                    }
                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    const supervisorName = data[0]?.parameterValue;
                    return supervisorName;
                  }
                },
              },
              {
                name: 'maintenanceSupervisorId',
                label: 'label.maintenanceSupervisor',
                colClass: 'col-span-12 md:col-span-3',
                linkKey: "supervisor",
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.maintenanceSupervisorRequired' }
                },
                placeholder: 'placeholder.selectMaintenanceSupervisor',
                options: {
                  type: 'dependent',
                  parentField: { field: 'supervisorRoleName', mapTo: 'userCompany.some.userRole.some.role.roleName' },
                  endpoint: USER_ENDPOINTS.GET_ALL,
                  payload: {
                    sortBy: 'nameCode',
                    sortOrder: 'asc',
                    "select": {
                      "id": true,
                      "name": true,
                      "nameCode": true
                    },
                    "filters": {
                      "userCompany": {
                        "some": {
                          "userBranch": {
                            "some": {
                              "branchId": activeBranchId
                            }
                          }
                        }
                      }
                    }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                }
              },
              {
                name: 'tripsheetNo',
                label: 'label.tripsheetNo',
                colClass: 'col-span-12 md:col-span-3',
                linkedField: "tripSheetNumber",
                linkedTo: 'vehicle',
                config: {
                  type: 'text',
                  editable: false
                },
                placeholder: 'placeholder.autofilledFromTripSheet'
              },
              {
                name: 'vehicleNumber',
                label: 'label.vehicle',
                colClass: 'col-span-12 md:col-span-3',
                linkedField: 'vehicle.vehicleNumber',
                linkedTo: 'vehicle',
                config: {
                  type: 'text',
                  editable: false
                },
                hide: true,
                placeholder: 'placeholder.autofilledFromTripSheet'
              },
              {
                name: 'vehicleId',
                label: 'label.vehicle',
                colClass: 'col-span-12 md:col-span-3',
                linkedField: 'vehicleId',
                linkedTo: 'vehicle',
                hide: true,
                config: {
                  type: 'text',
                  editable: false
                },
                placeholder: 'placeholder.autofilledFromTripSheet'
              },
              {
                name: 'tripId',
                label: 'label.trip',
                colClass: 'col-span-12 md:col-span-3',
                linkedField: 'tripId',
                linkedTo: 'vehicle',
                hide: true,
                config: {
                  type: 'text',
                  editable: false
                },
                placeholder: 'placeholder.autofilledFromTripSheet'
              },
              {
                name: 'tripNumber',
                label: 'label.trip',
                colClass: 'col-span-12 md:col-span-3',
                linkedField: 'tripNumber',
                linkedTo: 'vehicle',
                // hide: true,
                config: {
                  type: 'text',
                  editable: false
                },
                placeholder: 'placeholder.autofilledFromTripSheet'
              },

              {
                name: 'driverId',
                label: 'label.driver',
                colClass: 'col-span-12 md:col-span-3',
                linkedField: "driverId",
                linkedTo: 'vehicle',
                hide: true,
                config: {
                  type: 'text',
                  editable: false
                },
                placeholder: 'placeholder.autofilledFromTripSheet'
              },
              {
                name: 'driverName',
                label: 'label.driverName',
                colClass: 'col-span-12 md:col-span-4',
                linkedField: "driver.nameCode",
                linkedTo: 'vehicle',
                config: {
                  type: 'text',
                  editable: false
                },
                placeholder: 'placeholder.autofilledFromTripSheet'
              },

              {
                name: 'maintenanceSupervisorName',
                label: 'label.maintenanceSupervisorName',
                colClass: 'col-span-12 md:col-span-4',
                linkedField: "nameCode",
                linkedTo: 'supervisor',
                config: {
                  type: 'text',
                  editable: false
                },
                hide: true,
                placeholder: 'placeholder.autofilledFromMaintenanceSupervisor'
              },
              {
                name: 'fleetTrafficName',
                label: 'label.fleetTraffic',
                colClass: 'col-span-12 md:col-span-4',
                linkedField: "vehicle.fleetTraffic.fleetTrafficName",
                linkedTo: 'vehicle',
                config: {
                  type: 'text',
                  editable: false
                },
                hide: false,
                placeholder: 'placeholder.autofilledFromMaintenanceSupervisor'
              },
              {
                name: 'fleetSupervisorName',
                label: 'label.fleetSupervisor',
                colClass: 'col-span-12 md:col-span-4',
                linkedField: "fleetSupervisor.nameCode",
                linkedTo: 'vehicle',
                config: {
                  type: 'text',
                  editable: false
                },
                hide: false,
                placeholder: 'placeholder.autofilledFromMaintenanceSupervisor'
              },
              {
                name: 'currentGPSLocation',
                label: 'label.currentGPSLocation',
                colClass: 'col-span-12 md:col-span-4',
                linkedField: 'vehicle.gpsLastLocation',
                linkedTo: 'vehicle',
                config: {
                  type: 'text',
                  editable: false
                },
                hide: false,
                placeholder: 'placeholder.autofilledFromTripSheet'
              }
            ]
          },
          {
            group: 'group.ormDetails',
            fields: [
              {
                name: 'ormDate',
                label: 'label.ORMDate',
                colClass: 'col-span-12 md:col-span-4',
                config: {
                  type: 'date',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.ormDateRequired' }
                },
                placeholder: 'placeholder.selectDate'
              },
              {
                name: 'ormTypeId',
                label: 'label.ORMType',
                colClass: 'col-span-12 md:col-span-4',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.ormTypeRequired' }
                },
                placeholder: 'placeholder.selectORMType',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'ORMType' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'workGroupId',
                label: 'label.workGroup',
                colClass: 'col-span-12 md:col-span-4',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.workGroupRequired' }
                },
                placeholder: 'placeholder.selectWorkGroup',
                options: {
                  type: 'dynamic',
                  endpoint: 'itemWorkSubGroup/search-itemWorkSubGroup',
                  searchPayloadKey: 'itemWorkSubGroup.codeValue',
                  payload: {
                    page: 0,
                    limit: 25,
                    select: {
                      id: true,
                      itemWorkGroupMasterId: true,
                      itemWorkSubGroup: {
                        select: {
                          id: true,
                          codeType: true,
                          codeValue: true
                        }
                      }
                    },
                    filters: {
                      itemWorkGroupMaster: {
                        itemWorkGroup: { codeValue: 'Fleet Maintenance' }
                      }
                    }
                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    if (Array.isArray(data)) {
                      data.forEach((item: any) => {
                        item.codeValue = item.itemWorkSubGroup?.codeValue || item.codeValue || '';
                      });
                    }
                    return data;
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'workItemId',
                label: 'label.workItem',
                colClass: 'col-span-12 md:col-span-4',
                config: {
                  type: 'select',
                  editable: true
                },
                placeholder: 'placeholder.selectWorkItem',
                options: {
                  type: 'dependent',
                  parentField: { field: 'workGroupId', mapTo: 'workSubGroupId' },
                  endpoint: 'item/search-item',
                  searchPayloadKey: 'nameCode',
                  payload: {
                    page: 0,
                    limit: 25,
                    sortBy: 'createdAt',
                    sortOrder: 'desc',
                    select: {
                      id: true,
                      nameCode: true,
                      itemId: true,
                      workSubGroupId: true
                    }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'
                }
              },
              {
                name: 'nearestCityId',
                label: 'label.nearestCity',
                colClass: 'col-span-12 md:col-span-4',
                config: {
                  type: 'select',
                  editable: true
                },
                placeholder: 'placeholder.selectNearestCity',
                options: {
                  type: 'dynamic',
                  endpoint: 'city/search-city',
                  optionLabel: 'name',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'name',
                    sortOrder: 'asc'
                  }
                }
              },
              {
                name: 'ormNatureId',
                label: 'label.ORMNature',
                colClass: 'col-span-12 md:col-span-4',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.ormNatureRequired' }
                },
                placeholder: 'placeholder.selectORMNature',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'ORMNature' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'ormPlace',
                label: 'label.ORMPlace',
                colClass: 'col-span-12 md:col-span-4',
                config: {
                  type: 'location-search',
                  editable: true,
                  latField: 'lat',
                  lngField: 'lng',
                  validations: { required: true },
                  errorMessages: { required: 'errorMessages.ormPlaceRequired' }
                },
                placeholder: 'placeholder.searchOrmPlace'
              },
              {
                name: 'lat',
                label: 'label.ormLat',
                colClass: 'col-span-12 md:col-span-4',
                hide: true,
                config: {
                  type: 'text',
                  editable: false
                },
                placeholder: ''
              },
              {
                name: 'lng',
                label: 'label.ormLng',
                colClass: 'col-span-12 md:col-span-4',
                hide: true,
                config: {
                  type: 'text',
                  editable: false
                },
                placeholder: ''
              },
              {
                name: 'approxAmount',
                label: 'label.requestedAmount',
                colClass: 'col-span-12 md:col-span-4',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'errorMessages.approxAmountRequired'
                  }
                },
                placeholder: 'placeholder.approxAmount',

              },
              {
                name: 'driverComments',
                label: 'label.driverComments',
                colClass: 'col-span-12',
                config: {
                  type: 'text',
                  editable: true
                },
                placeholder: 'placeholder.driverComments'
              },
              {
                name: 'fleetSupervisorRemarks',
                label: 'label.fleetSupervisorRemarks',
                colClass: 'col-span-12 md:col-span-6',
                config: {
                  type: 'text',
                  editable: true
                },
                placeholder: 'placeholder.fleetSupervisorRemarks'
              },
              {
                name: 'maintenanceSupervisorRemarks',
                label: 'label.maintenanceSupervisorRemarks',
                colClass: 'col-span-12 md:col-span-6',
                config: {
                  type: 'text',
                  editable: true
                },
                placeholder: 'placeholder.maintenanceSupervisorRemarks'
              },
              {
                name: 'remark',
                label: 'label.remarks',
                colClass: 'col-span-12',
                config: {
                  type: 'textarea',
                  editable: true
                },
                placeholder: 'placeholder.enterRemarks'
              },
              {
                name: 'attachments',                  // The database key for files/attachments
                label: 'label.attachments',
                colClass: 'col-span-12',              // Displays spanning the full width
                config: {
                  type: 'file-upload',               // Activates FileUploadComponent and triggers FormData
                  editable: true,
                  multipleFiles: true,               // Allow uploading multiple files
                  allowedFileTypes: ['.pdf', '.jpg', '.jpeg', '.png'],
                  showDownload: true,
                  showDelete: true,
                  viewMode: 'both',
                  groupByDocumentType: true,
                  documentTypeOptionsConfig: {
                    apiUrl: environment.baseUrls.api + 'documentType/search-documentType',
                    payload: { sortBy: 'createdAt', sortOrder: 'desc', filters: { documentType: { codeValue: { equals: 'ORM' } } } },
                    get mapFn() {
                      const g = globalThis as any;
                      if (!g.__mapPatched) {
                        const origMap = Array.prototype.map;
                        Array.prototype.map = function (cb, thisArg) {
                          Array.prototype.map = origMap;
                          g.__mapPatched = false;
                          if (this && this.length > 0 && Array.isArray(this[0].category)) {
                            return this[0].category.map((c: string) => ({ label: c, value: c }));
                          }
                          return origMap.call(this, cb, thisArg);
                        };
                        g.__mapPatched = true;
                      }
                      return (item: any) => item;
                    }
                  },
                  // Automatically fetches existing attachments when loading in Edit/View modes
                  fetchEndpoint: 'quick/details-generalCode',
                  fetchPayload: { include: { attachments: true }, page: 1, limit: 25 }
                }
              }

              ,
              {
                name: 'parts',
                label: 'label.partsList',
                colClass: 'col-span-12',
                config: {
                  type: 'tabular',
                  editable: true,
                  tabular: {
                    columns: [
                      {
                        name: 'itemGroupId',
                        label: 'label.itemGroup',
                        colClass: 'col-span-4',
                        type: 'select',
                        unique: true,
                        config: {
                          editable: true,
                          validations: { required: true },
                          errorMessages: { required: 'errorMessages.itemGroupRequired' }
                        },
                        options: {
                          type: 'dynamic',
                          endpoint: 'itemGroup/search-itemGroup',
                          payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                          optionLabel: 'nameCode',
                          optionValue: 'id'
                        },
                        placeholder: 'placeholder.selectItemGroup'
                      },
                      {
                        name: 'itemSubGroupId',
                        label: 'label.itemSubGroup',
                        colClass: 'col-span-4',
                        type: 'select',
                        unique: true,
                        config: {
                          editable: true
                        },
                        options: {
                          type: 'dependent',
                          endpoint: 'itemSubGroup/search-itemSubGroup',
                          parentField: 'itemGroupId',
                          payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                          optionLabel: 'nameCode',
                          optionValue: 'id'
                        },
                        placeholder: 'placeholder.selectItemSubGroup'
                      },
                      {
                        name: 'itemId',
                        label: 'label.item',
                        colClass: 'col-span-4',
                        type: 'select',
                        unique: true,
                        config: {
                          editable: true,
                          validations: { required: true },
                          errorMessages: { required: 'errorMessages.itemRequired' }
                        },
                        options: {
                          type: 'dependent',
                          endpoint: 'item/search-item',
                          parentField: 'itemSubGroupId',
                          payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                          optionLabel: 'nameCode',
                          optionValue: 'id'
                        },
                        placeholder: 'placeholder.selectItem'
                      },
                      {
                        name: 'qty',
                        label: 'label.qty',
                        colClass: 'col-span-4',
                        type: 'number',
                        validations: { required: true, min: 1 },
                        errorMessages: {
                          required: 'errorMessages.qtyRequired',
                          min: 'errorMessages.requiredAndGreaterThanZero'
                        },
                        placeholder: 'placeholder.qtyPlaceholder'
                      },
                      {
                        name: 'oldPartsReturnRequired',
                        label: 'label.oldPartsRequired',
                        type: 'checkbox',
                        hidden: false,
                        config: {
                          defaultValue: true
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
      case 'tripExpense': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'vehicleId',
                label: 'label.vehicle',
                colClass: 'col-span-3',
                config: {
                  type: 'lazy-select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Please select a vehicle' }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'vehicle/search-vehicle',
                  optionLabel: 'vehicleNumber',
                  optionValue: 'id',
                  relationName: 'vehicle',
                  payload: { sortBy: 'vehicleNumber', sortOrder: 'asc' }
                },
                placeholder: 'placeholder.selectVehicle'
              },
              {
                name: 'tripNumber',
                label: 'label.tripNumber',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: false
                },
                placeholder: 'placeholder.tripNumber'
              },
              {
                name: 'driverNameCode',
                label: 'label.driverNameAndMobile',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: false
                },
                placeholder: 'placeholder.driverNameAndMobile'
              },
              {
                name: 'fleet',
                label: 'label.fleetTraffic',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: false
                },
                placeholder: 'placeholder.fleetTraffic'
              },
              {
                name: 'segment',
                label: 'label.segment',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: false
                },
                placeholder: 'placeholder.segment'
              }
            ]
          },
          {
            group: 'group.additionalInformation',
            fields: [
              {
                name: 'expenseTypeId',
                label: 'label.expenseType',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Expense type is required' }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'ExpenseType' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
                placeholder: 'placeholder.selectExpenseType'
              },
              {
                name: 'expenseDate',
                label: 'label.expenseDate',
                colClass: 'col-span-3',
                config: {
                  type: 'date',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Expense date is required' }
                },
                placeholder: 'placeholder.selectExpenseDate'
              },
              {
                name: 'expenseAmount',
                label: 'label.expenseAmount',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: { required: true, min: 1 },
                  errorMessages: { required: 'Expense amount is required', min: 'Amount must be greater than zero' }
                },
                placeholder: 'placeholder.enterAmount'
              },
              {
                name: 'remarks',
                label: 'label.remarks',
                colClass: 'col-span-3',
                config: {
                  type: 'textarea',
                  editable: true
                },
                placeholder: 'placeholder.enterRemarks'
              },
              {
                name: 'attachments',
                label: 'label.attachments',
                colClass: 'col-span-12',
                config: {
                  type: 'file-upload',
                  editable: true,
                  multipleFiles: true,
                  allowedFileTypes: ['.pdf', '.jpg', '.jpeg', '.png'],
                  showDownload: true,
                  showDelete: true,
                  viewMode: 'both',
                  groupByDocumentType: true,
                  documentTypeOptionsConfig: {
                    apiUrl: environment.baseUrls.api + 'quick/search-generalCode',
                    payload: { filters: { codeType: 'DocumentType' }, sortBy: 'codeValue', sortOrder: 'asc' },
                    labelField: 'codeValue',
                    valueField: 'id'
                  },
                  fetchEndpoint: 'tripExpense/details-tripExpense',
                  fetchPayload: { include: { attachments: true } }
                }
              }
            ]
          }
        ];
      }
      case 'item-work-group': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'itemWorkGroupId',
                label: 'label.itemWorkGroup',
                colClass: 'col-span-12 md:col-span-6',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Item Work Group is required' }
                },
                placeholder: 'Select Item Work Group',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'itemWorkGroup' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'description',
                label: 'label.description',
                colClass: 'col-span-12 md:col-span-6',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Description is required' }
                },
                placeholder: 'Enter description'
              }
            ]
          }
        ];
      }
      case 'product-model': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'makeId',
                label: 'label.oem',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Please select an manufacturer'
                  }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'oem/search-oem',
                  optionLabel: 'nameCode',
                  optionValue: 'id',
                  payload: {
                    select: { product: { select: { codeValue: true } }, nameCode: true, id: true },
                    sortBy: 'nameCode',
                    sortOrder: 'asc'
                  }
                },
                placeholder: 'Select an manufacturer'
              },
              {
                name: 'productId',
                label: 'label.productName',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Please select product name'
                  }
                },
                options: {
                  type: 'dependent',
                  parentField: { field: 'makeId', mapTo: 'oemId' },
                  endpoint: OEM_PRODUCT_ENDPOINTS.GET_ALL,
                  optionLabel: 'label',
                  optionValue: 'value',
                  searchPayloadKey: 'product.codeValue',
                  searchPayloadType: 'array',
                  payload: {
                    select: {
                      productId: true,
                      product: { select: { codeValue: true, id: true } },
                      nameCode: true,
                      id: true
                    },
                    sortBy: 'product.codeValue',
                    sortOrder: 'asc'
                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    return data.map((item: any) => ({
                      label: item?.product?.codeValue || '',
                      value: item?.product?.id || ''
                    }));
                  }
                },
                placeholder: 'Select a product name'
              },
              {
                name: 'modelName',
                label: 'label.modelName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Model Name is required' }
                },
                placeholder: 'Enter Model Name'
              },
              {
                name: 'tareWeightTon',
                label: 'label.tareWeightTon',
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
                    required: 'Weight is required',
                    min: 'Weight must be at least 0',
                    pattern: 'Weight must be a valid number'
                  }
                },
                placeholder: 'eg- 12.5'
              },
              {
                name: 'capacityTon',
                label: 'label.capacity',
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
                    required: 'Capacity is required',
                    min: 'Capacity must be at least 0',
                    pattern: 'Capacity must be a valid number'
                  }
                },
                placeholder: 'eg- 12.5'
              },
              {
                name: 'grossWeightTon',
                label: 'label.grossWeightTon',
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
                    required: 'Gross weight is required',
                    min: 'Gross weight must be at least 0',
                    pattern: 'Gross weight must be a valid number'
                  }
                },
                placeholder: 'eg 12.5'
              },
              {
                name: 'emissionStandardId',
                label: 'label.emissionStandard',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false },
                  errorMessages: { required: 'Emission Standard is required' }
                },
                placeholder: 'Select Emission Standard',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'EmissionStandard' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'noOfTyresWithoutStephne',
                label: 'label.noOfTyresWithoutStephne',
                colClass: 'col-span-3',
                placeholder: 'e.g. 5',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    required: false,
                    min: 0,
                  },
                  errorMessages: {
                    required: 'Number of tyres is required',
                    min: 'Number of tyres cannot be negative',
                  }
                }
              },
              {
                name: 'noOfStephne',
                label: 'label.noOfStephne',
                colClass: 'col-span-3',
                placeholder: 'e.g. 5',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    required: false,
                    min: 0,
                  },
                  errorMessages: {
                    required: 'Number of Stephne is required',
                    min: 'Number of Stephne cannot be negative',
                  }
                }
              },
              {
                name: 'totalTyres',
                label: 'label.totalTyres',
                colClass: 'col-span-3',
                placeholder: 'e.g. 5',
                config: {
                  type: 'number',
                  editable: false,
                  validations: {
                    required: false,
                    min: 0,
                  },
                  errorMessages: {
                    required: 'Total No of tyres is required',
                    min: 'Total tyres cannot be negative',
                  }
                }
              },
              {
                name: 'nsd',
                label: 'label.nsd',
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
                    required: 'NSD is required',
                    min: 'NSD must be at least 0',
                    pattern: 'NSD must be a valid number'
                  }
                },
                placeholder: 'Enter NSD'
              },
              {
                name: 'size',
                label: 'label.size',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: { required: false }
                },
                placeholder: 'Enter Size'
              },
              {
                name: 'addBlue',
                label: 'label.addBlue',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false
                }
              }
            ]
          }
        ]
      }
      case 'ledgerConfig': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'documentTypeId',
                label: 'label.documentType',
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
                name: 'accountHeadId',
                label: 'label.accountHead',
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
                  payload: { sortBy: 'headName', sortOrder: 'asc', select: { headName: true, id: true } }
                }
              },
              {
                name: 'accountGroupId',
                label: 'label.accountGroup',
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
                  payload: { sortBy: 'groupName', sortOrder: 'asc', select: { groupName: true, id: true, accountHeadId: true } },
                  optionLabel: 'groupName',
                  optionValue: 'id',
                  parentField: 'accountHeadId',
                }
              },
              {
                name: 'accountSubGroupId',
                label: 'label.accountSubGroup',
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
                  payload: { sortBy: 'subGroupName', sortOrder: 'asc', select: { subGroupName: true, id: true, accountHeadId: true, accountGroupId: true } },
                  optionLabel: 'subGroupName',
                  optionValue: 'id',
                  parentField: 'accountGroupId',
                }
              },
            ]
          }
        ]
      }
      case 'customerGroup': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'customerGroup',
                label: 'label.customerGroup',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Customer Group is required'
                  }
                },
                transformType: 'capitalizeWithNumbers',
                placeholder: 'Enter Customer Group'
              },
              {
                name: 'description',
                label: 'label.description',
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
                placeholder: 'Enter Description'
              }
            ]
          },

        ]
      }
      case 'happay-master': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'userId',
                label: 'label.userId',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                    pattern: '^[a-zA-Z0-9]+$'
                  },
                  errorMessages: {
                    required: 'User ID is required',
                    pattern: 'User ID can contain only letters and numbers'
                  }
                },
                placeholder: 'placeholder.enterUserId'
              },
              {
                name: 'firstName',
                label: 'label.firstName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                    pattern: '^[A-Za-z ]+$'
                  },
                  errorMessages: {
                    required: 'First name is required',
                    pattern: 'First name can contain only alphabets'
                  }
                },
                placeholder: 'placeholder.enterFirstName'
              },
              {
                name: 'middleName',
                label: 'label.middleName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    pattern: '^[A-Za-z ]*$'
                  },
                  errorMessages: {
                    pattern: 'Middle name can contain only alphabets'
                  }
                },
                placeholder: 'placeholder.enterMiddleName'
              },
              {
                name: 'lastName',
                label: 'label.lastName',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                    pattern: '^[A-Za-z ]+$'
                  },
                  errorMessages: {
                    required: 'Last name is required',
                    pattern: 'Last name can contain only alphabets'
                  }
                },
                placeholder: 'placeholder.enterLastName'
              },
              {
                name: 'emailId',
                label: 'label.email',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                    email: true
                  },
                  errorMessages: {
                    required: 'Email is required',
                    email: 'Please enter a valid email address'
                  }
                },
                placeholder: 'placeholder.enterEmail'
              },
              {
                name: 'mobileNumber',
                label: 'label.mobile',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                    pattern: '^[0-9]{10}$'
                  },
                  errorMessages: {
                    required: 'Mobile number is required',
                    pattern: 'Mobile number must be exactly 10 digits'
                  }
                },
                specialCase: 'numbers-only',
                placeholder: 'placeholder.enterMobile'
              },
              {
                name: 'walletId',
                label: 'label.walletId',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    pattern: '^[a-zA-Z0-9]+$'
                  },
                  errorMessages: {
                    pattern: 'Wallet ID can contain only letters and numbers'
                  }
                },
                placeholder: 'placeholder.enterWalletId'
              },
              {
                name: 'balance',
                label: 'label.balance',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    pattern: '^[0-9]+(\.[0-9]{1,2})?$'
                  },
                  errorMessages: {
                    pattern: 'Balance must be a valid amount'
                  }
                },
                specialCase: 'numbers-only',
                placeholder: 'placeholder.enterBalance'
              },
              {
                name: 'walletType',
                label: 'label.walletType',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true
                },
                placeholder: 'placeholder.selectWalletType'
              },
              {
                name: 'ifsc',
                label: 'label.ifscCode',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    pattern: '^[A-Z]{4}0[A-Z0-9]{6}$'
                  },
                  errorMessages: {
                    pattern: 'IFSC code must be in format ABCD0123456'
                  }
                },
                placeholder: 'placeholder.enterIfsc'
              },
              {
                name: 'bankAccountNumber',
                label: 'label.bankAccountNumber',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    pattern: '^[0-9]{9,18}$'
                  },
                  errorMessages: {
                    pattern: 'Bank account number must be between 9 and 18 digits'
                  }
                },
                specialCase: 'numbers-only',
                placeholder: 'placeholder.enterBankAccount'
              },
              {
                name: 'userCardKitId',
                label: 'label.userCardKitId',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    pattern: '^[a-zA-Z0-9]+$'
                  },
                  errorMessages: {
                    pattern: 'Card Kit ID can contain only letters and numbers'
                  }
                },
                placeholder: 'placeholder.enterCardKitId'
              },
              {
                name: 'vehicleNo',
                label: 'label.vehicleNumber',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    pattern: '^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{1,4}$'
                  },
                  errorMessages: {
                    pattern: 'Enter a valid vehicle number (e.g., UP16AB1234)'
                  }
                },
                placeholder: 'placeholder.enterVehicleNumber'
              },
              {
                name: 'phoneNumber',
                label: 'label.phone',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    pattern: '^[0-9]{10}$'
                  },
                  errorMessages: {
                    pattern: 'Phone number must be exactly 10 digits'
                  }
                },
                specialCase: 'numbers-only',
                placeholder: 'placeholder.enterPhone'
              }
            ]
          }
        ];
      }
      case 'tyre-item': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'goodsServiceId',
                label: 'label.itemNature',
                colClass: 'col-span-3',
                hide: true,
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
                    filters: { codeType: 'GoodsService', codeValue: 'Goods' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id',
                  autoSelectFirst: true
                }
              },
              {
                name: 'itemGroupId',
                label: 'label.itemGroup',
                colClass: 'col-span-3',
                hide: true,
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessage: { required: 'Item group id required' }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'itemGroup/search-itemGroup',
                  optionLabel: 'itemGroupName',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'itemGroupName',
                    sortOrder: 'asc',
                    filters: { itemGroupName: { equals: 'Fleet Maintenance' } }
                  },
                  autoSelectFirst: true
                }
              },
              {
                name: 'itemSubGroupId',
                label: 'label.itemSubGroup',
                colClass: 'col-span-3',
                hide: true,
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessage: { required: 'Item sub group is required' }
                },
                options: {
                  type: 'dependent',
                  endpoint: 'itemSubGroup/search-itemSubGroup',
                  optionLabel: 'itemSubGroupName',
                  optionValue: 'id',
                  parentField: 'itemGroupId',
                  payload: {
                    sortBy: 'itemSubGroupName',
                    sortOrder: 'asc',
                    filters: { itemSubGroupName: { equals: 'Tyre' } }
                  },
                  autoSelectFirst: true
                }
              },
              {
                name: 'itemCode',
                label: 'label.itemCode',
                placeholder: 'Autofilled From Info',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: false,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Item code is required',
                  }
                }
              },
              {
                name: 'itemName',
                label: 'label.itemName',
                placeholder: 'Autofilled From Info',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: false,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Item name is required',
                  }
                }
              },
              {
                name: 'description',
                label: 'label.description',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: false,
                  },
                  errorMessages: {
                    required: 'Description is required',
                  }
                },
                placeholder: 'Enter Description',
                transformType: 'capitalizeWithNumbers',
              },
              {
                name: 'makeId',
                label: 'label.make',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Please select an Manufacturer'
                  }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'oem/search-oem',
                  optionLabel: 'nameCode',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'nameCode',
                    sortOrder: 'asc',
                    select: { nameCode: true, id: true },
                  }
                },
                placeholder: 'Select an OEM'
              },
              {
                name: 'productId',
                label: 'label.product',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Select a model number'
                  }
                },
                options: {
                  type: 'dependent',
                  parentField: { field: 'makeId', mapTo: 'oemId' },
                  endpoint: OEM_PRODUCT_ENDPOINTS.GET_ALL,
                  optionLabel: 'label',
                  optionValue: 'value',
                  searchPayloadKey: 'product.codeValue',
                  searchPayloadType: 'array',
                  payload: {
                    select: {
                      productId: true,
                      product: { select: { codeValue: true, id: true } },
                      nameCode: true,
                      id: true
                    },
                    filters: { product: { codeValue: 'Tyre' } },
                    sortBy: 'product.codeValue',
                    sortOrder: 'asc'
                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    return data.map((item: any) => ({
                      label: item?.product?.codeValue || '',
                      value: item?.product?.id || ''
                    }));
                  }
                },
                placeholder: 'Select a model number'
              },
              {
                name: 'modelId',
                label: 'label.modelNo',
                colClass: 'col-span-3',
                linkKey: 'model',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: true
                  },
                  errorMessages: {
                    required: 'Please select a model number'
                  }
                },
                options: {
                  type: 'dependent',
                  parentField: 'productId',
                  endpoint: PRODUCT_MODEL_ENDPOINTS.GET_ALL,
                  optionLabel: 'modelName',
                  optionValue: 'id',
                  payload: {
                    sortBy: 'modelName',
                    sortOrder: 'asc',
                    select: { emissionStandardId: true, capacityTon: true, tareWeightTon: true, grossWeightTon: true, modelName: true, id: true, makeId: true, noOfTyresWithoutStephne: true, noOfStephne: true, size: true }
                  }
                },
                placeholder: 'Select a model number'
              },
              {
                name: 'uom',
                label: 'label.uom',
                colClass: 'col-span-3',
                hide: false,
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
                autoSelectFirst: true,
                options: {
                  type: 'static',
                  data: [{ label: 'Each', value: 'Each' }],
                  optionLabel: 'label',
                  optionValue: 'value'
                }
              },
              {
                name: 'itemTypeId',
                label: 'label.itemType',
                colClass: 'col-span-3',
                hide: true,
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
                    filters: { codeType: 'ItemType', codeValue: 'Tyre' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id',
                  autoSelectFirst: true
                }
              },
              {
                name: 'purposeId',
                label: 'label.purpose',
                colClass: 'col-span-3',
                hide: true,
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
                    filters: { codeType: 'ItemPurpose', codeValue: 'Maintenance' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id',
                  autoSelectFirst: true
                }
              },
              {
                name: 'partModel',
                label: 'label.partModel',
                placeholder: 'e.g., PMX-220',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: false,
                  }
                },
                transformType: 'allUppercase',
                specialCase: '- '
              },
              {
                name: 'weightuom',
                label: 'label.weightUom',
                colClass: 'col-span-3',
                showWhen: { field: 'goodsServiceId', value: 'Goods', matchByLabel: true },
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
                    "select": {
                      "id": true,
                      "typeId": true,
                      "description": true,
                      "type": { select: { codeType: true, id: true } },
                      "options": true,

                    },
                    sortBy: 'options',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }
              },
              {
                name: 'weightKg',
                label: 'label.weight',
                colClass: 'col-span-3',
                showWhen: { field: 'goodsServiceId', value: 'Goods', matchByLabel: true },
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
                label: 'label.volumeUom',
                colClass: 'col-span-3',
                showWhen: { field: 'goodsServiceId', value: 'Goods', matchByLabel: true },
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
                    sortOrder: 'asc',
                    "select": {
                      "id": true,
                      "typeId": true,
                      "description": true,
                      "type": { select: { codeType: true, id: true } },
                      "options": true

                    },
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }
              },
              {
                name: 'volume',
                label: 'label.volume',
                colClass: 'col-span-3',
                showWhen: { field: 'goodsServiceId', value: 'Goods', matchByLabel: true },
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
                placeholder: 'eg 12',
                specialCase: '.'
              },
              {
                name: 'accountId',
                label: 'label.ledgerAccount',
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
              {
                name: 'ghu',
                label: 'label.ghu',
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
                label: 'label.serialNo',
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
            group: 'group.maintenanceDetail',
            fields: [
              {
                name: 'workGroupId',
                label: 'label.workGroup',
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
                  endpoint: 'itemWorkGroup/search-itemWorkGroup',
                  searchPayloadKey: 'description',
                  payload: {
                    sortBy: 'description',
                    sortOrder: 'asc',
                    select: {
                      id: true,
                      description: true,
                      itemWorkGroup: {
                        select: { id: true, codeValue: true }
                      }
                    }
                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    if (Array.isArray(data)) {
                      data.forEach((item: any) => {
                        item.displayLabel = item.itemWorkGroup?.codeValue || item.description || '';
                      });
                    }
                    return data;
                  },
                  optionLabel: 'displayLabel',
                  optionValue: 'id'
                }
              },
              {
                name: 'workSubGroupId',
                label: 'label.workSubGroup',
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
                  type: 'dependent',
                  parentField: { field: 'workGroupId', mapTo: 'itemWorkGroupMasterId' },
                  endpoint: 'itemWorkSubGroup/search-itemWorkSubGroup',
                  searchPayloadKey: 'itemWorkSubGroup.codeValue',
                  searchPayloadType: 'array',
                  payload: {
                    page: 0,
                    limit: 50,
                    select: {
                      id: true,
                      itemWorkSubGroup: {
                        select: {
                          id: true,
                          codeValue: true
                        }
                      }
                    },

                  },
                  responseTransform: (res: any) => {
                    const data = res?.data?.data || res?.data || res || [];
                    if (Array.isArray(data)) {
                      data.forEach((item: any) => {
                        item.codeValue = item.itemWorkSubGroup?.codeValue || '';
                      });
                    }
                    return data;
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'usedInItemCodeId',
                label: 'label.usedInItemCode',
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
                label: 'label.defaultFitmentPos',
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
                transformType: 'firstLetterUpper',
                placeholder: 'e.g., Front Left'
              },
              {
                name: 'afterUseId',
                label: 'label.afterUse',
                placeholder: 'Select After Use',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: false
                  },
                  errorMessages: {
                    pattern: 'After use can only contain letters and spaces'
                  }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'ItemAfterUse' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'expectedLife',
                label: 'label.expectedLife',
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
              {
                name: 'metalTypeId',
                label: 'label.metalType',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false }
                },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'MetalType' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
                placeholder: 'Select Metal Type'
              },
              {
                name: 'barCodePrint',
                label: 'label.barCodePrint',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false }
                },
                options: {
                  type: 'static',
                  data: [
                    { label: 'Single', value: 'SINGLE' },
                    { label: 'Multiple', value: 'MULTIPLE' }
                  ]
                },
                placeholder: 'Select Barcode Print Type'
              },
              {
                name: 'inWardUnit',
                label: 'label.inWardUnit',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false }
                },
                placeholder: 'Select Inward Unit',
                options: {
                  type: 'dynamic',
                  endpoint: 'uom/search-uom',
                  payload: {
                    filters: { type: { codeValue: 'Inventory' } },
                    select: {
                      id: true,
                      typeId: true,
                      description: true,
                      type: { select: { codeType: true, id: true } },
                      options: true,
                      optionDetails: true
                    },
                    sortBy: 'options',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }
              },
              {
                name: 'outWardUnit',
                label: 'label.outWardUnit',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: false }
                },
                placeholder: 'Select Outward Unit',
                options: {
                  type: 'dynamic',
                  endpoint: 'uom/search-uom',
                  payload: {
                    filters: { type: { codeValue: 'Inventory' } },
                    select: {
                      id: true,
                      typeId: true,
                      description: true,
                      type: { select: { codeType: true, id: true } },
                      options: true,
                      optionDetails: true
                    },
                    sortBy: 'options',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) =>
                    (response.data?.data?.flatMap((i: any) => i.optionDetails || []) || [])
                      .map((o: any) => ({
                        label: o.aliasName || o.value,
                        value: o.value
                      })).sort((a: any, b: any) => a.label.localeCompare(b.label))
                }
              },
              {
                name: 'MRP',
                label: 'label.mrp',
                placeholder: 'e.g., 999.99',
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
                    min: 'MRP must be at least 0',
                    pattern: 'MRP must be a valid number with up to 2 decimal places'
                  }
                }
              },
              {
                name: 'openingRate',
                label: 'label.openingRate',
                placeholder: 'e.g. 21.1',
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
                    min: 'Opening rate must be at least 0',
                  }
                }
              },
              {
                name: 'discount',
                label: 'label.discount',
                placeholder: 'e.g., 10',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: true,
                  validations: {
                    min: 0,
                    max: 100,
                    pattern: '^\\d+(\\.\\d{1,2})?$'
                  },
                  errorMessages: {
                    min: 'Discount must be at least 0',
                    max: 'Discount cannot exceed 100',
                    pattern: 'Discount must be a valid number'
                  }
                }
              },
              {
                name: 'deadStockDays',
                label: 'label.deadStockDays',
                placeholder: 'e.g., 30',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  editable: true,
                  validations: {
                    min: 0,
                    pattern: '^\\d+$'
                  },
                  errorMessages: {
                    min: 'Dead stock days must be at least 0',
                    pattern: 'Dead stock days must be a valid number'
                  }
                }
              },
              {
                name: 'used',
                label: 'label.used',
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
            group: 'group.classificationDetails',
            fields: [
              {
                name: 'hsnSacCodeId',
                label: 'label.hsnSacCode',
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
                    sortOrder: 'asc',
                    "select": {
                      "id": true,
                      "hsnSacCode": true,
                      "description": true
                    }
                  },
                  optionLabel: 'label',
                  optionValue: 'value',
                  responseTransform: (response: any) => {
                    const options = response.data?.data?.flatMap((item: any) => item || {}) || [];
                    return options.map((option: any) => ({
                      label: `${option.hsnSacCode} (${option.description})`,
                      value: option.id
                    }));
                  }
                }
              },
              {
                name: 'invTracking',
                label: 'label.invTracking',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true,
                  defaultValue: false
                }
              },
              {
                name: 'invTrackingMethodId',
                label: 'label.inventoryTracking',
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
                    filters: { codeType: 'ItemInvTrackingMethod' },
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
            group: 'group.inventoryDetails',
            fields: [
              {
                name: 'fsnCategoryId',
                label: 'label.fsnCategory',
                colClass: 'col-span-3',
                showWhen: { field: 'goodsServiceId', value: 'Goods', matchByLabel: true },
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
                    filters: { codeType: 'ItemFSNCategory' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'minStockLevel',
                label: 'label.minStockLevel',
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
                label: 'label.maxStockLevel',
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
                label: 'label.reorderLevel',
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
                label: 'label.reorderQty',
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
                label: 'label.leadTime',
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
                label: 'label.defaultLocation',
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
                transformType: 'firstLetterUpper',
                specialCase: '-'
              },
              {
                name: 'safetyStock',
                label: 'label.safetyStock',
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
            group: 'group.pricingAndCosting',
            fields: [
              {
                name: 'purchasePrice',
                label: 'label.purchasePrice',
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
                label: 'label.preferredVendor',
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
                    sortOrder: 'asc',
                    include: { status: { select: { codeValue: true } } },
                    filters: { 'status': { 'codeValue': 'Approved' } }
                  },
                  optionLabel: 'nameCode',
                  optionValue: 'id'         // Or 'vendorId' if that matches better
                }
              },
              {
                name: 'vendorPartCode',
                label: 'label.vendorPartCode',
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
                label: 'label.vendorLeadTime',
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
                label: 'label.moq',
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
                label: 'label.warrantyPeriod',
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
            group: 'group.assetInformation',
            fields: [
              {
                name: 'isFixedAsset',
                label: 'label.isFixedAsset',
                colClass: 'col-span-1',
                config: {
                  type: 'checkbox',
                  editable: true
                }
              },
              {
                name: 'assetCodePrefix',
                label: 'label.assetCodePrefix',
                placeholder: 'e.g., AST',
                colClass: 'col-span-3',
                config: {
                  type: 'text',
                  editable: true,
                  validations: {
                    required: true,
                  },
                  errorMessages: {
                    required: 'Asset code prefix is required'
                  }
                },
                showWhen: { field: 'isFixedAsset', value: true }
              },
              {
                name: 'assetTypeId',
                label: 'label.assetType',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: {
                    required: false
                  }
                },
                placeholder: 'e.g., Capital Asset',
                showWhen: { field: 'isFixedAsset', value: true },
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  payload: {
                    filters: { codeType: 'ItemAssetType' },
                    sortBy: 'codeValue',
                    sortOrder: 'asc'
                  },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                }
              },
              {
                name: 'assetId',
                label: 'label.asset',
                colClass: 'col-span-3',
                placeholder: 'e.g., AST-1001',
                showWhen: { field: 'isFixedAsset', value: true },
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
                label: 'label.depreciationMethod',
                placeholder: 'Select Depreciation Method',
                showWhen: { field: 'isFixedAsset', value: true },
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
                  payload: { filters: { codeType: 'ItemFADepreciationMethod' }, sortBy: 'codeValue', sortOrder: 'asc' },
                  optionLabel: 'codeValue',
                  optionValue: 'id'
                },
              }
            ]
          }
        ];
      }
      case 'slaMaster': {
        return [
          {
            group: 'group.basicInformation',
            fields: [
              {
                name: 'slaCategoryId',
                label: 'label.slaCategory',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'SLA Category is required' }
                },
                placeholder: 'Select SLA Category',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  optionLabel: 'codeValue',
                  optionValue: 'id',
                  payload: { filters: { codeType: 'SLACategory' }, sortBy: 'codeValue', sortOrder: 'asc' }
                }
              },
              {
                name: 'serviceLevelId',
                label: 'label.serviceLevel',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'Service Level is required' }
                },
                placeholder: 'Select Service Level',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  optionLabel: 'codeValue',
                  optionValue: 'id',
                  payload: { filters: { codeType: 'ServiceLevel' }, sortBy: 'codeValue', sortOrder: 'asc' }
                }
              },
              {
                name: 'KPIId',
                label: 'label.kpi',
                colClass: 'col-span-3',
                config: {
                  type: 'select',
                  editable: true,
                  validations: { required: true },
                  errorMessages: { required: 'KPI is required' }
                },
                placeholder: 'Select KPI',
                options: {
                  type: 'dynamic',
                  endpoint: 'quick/search-generalCode',
                  optionLabel: 'codeValue',
                  optionValue: 'id',
                  payload: { filters: { codeType: 'KPI' }, sortBy: 'codeValue', sortOrder: 'asc' }
                }
              },
              {
                name: 'target',
                label: 'label.target',
                colClass: 'col-span-3',
                config: {
                  type: 'number',
                  step: 'any',
                  editable: true,
                  validations: {
                    required: false,
                    min: 0,
                    max: 100,
                    pattern: '^\\d*(\\.\\d+)?$'
                  },
                  errorMessages: {
                    required: 'Target is required',
                    min: 'Target must be at least 0',
                    max: 'Target cannot exceed 100',
                    pattern: 'Target must be a valid number'
                  }
                },
                placeholder: 'e.g. 95.5',
                specialCase: '.'
              }
            ]
          }
        ];
      }
      default: return [];

    }
  }
}
