import { QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';

export const MASTER_REGISTRY: Record<string, any[]> = {
    skill: [
        {
            group: 'Basic Information',
            fields: [
                {
                    name: 'skillSetId',
                    label: 'Skill Set',
                    colClass: 'col-span-6',
                    config: {
                        type: 'select',
                        editable: true,
                        validations: { required: true },
                        errorMessages: { required: 'Skill Set is required' }
                    },
                    placeholder: 'Select a Skill Set',
                    options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        optionLabel: 'codeValue',
                        optionValue: 'id',
                        payload: {}
                    }
                },
                {
                    name: 'workGroupId',
                    label: 'Work Group',
                    colClass: 'col-span-6',
                    config: {
                        type: 'select',
                        editable: true,
                        validations: { required: true },
                        errorMessages: { required: 'Work Group is required' }
                    },
                    placeholder: 'Select a Work Group',
                    options: {
                        type: 'dynamic',
                        endpoint: 'quick/search-generalCode',
                        optionLabel: 'codeValue',
                        optionValue: 'id',
                        payload: {}
                    }
                },
                {
                    name: 'skillDescription',
                    label: 'Skill Description',
                    colClass: 'col-span-12',
                    config: {
                        type: 'text',
                        editable: true,
                        validations: { required: true },
                        errorMessages: { required: 'Skill Description is required' }
                    },
                    placeholder: 'Enter Skill Description'
                }
            ]
        }
    ]
};
