import { SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

/**
 * Column definitions for Vehicle table using dot-notation keys based on Vehicle Master response
 */
export const VEHICLE_COLUMNS: SortableFilterColumn[] = [
    {
        key: 'vehicleNumber',
        header: 'Vehicle Number',
        sortable: true,
        filterable: true,
        minWidth: '140px'
    },
    {
        key: 'vehicleType.vehicleType',
        header: 'Vehicle Type',
        sortable: true,
        filterable: true,
        minWidth: '150px'
    },
    {
        key: 'ownershipType',
        header: 'Ownership',
        sortable: true,
        filterable: true,
        minWidth: '110px'
    },
    {
        key: 'vehicleStatus.codeValue',
        header: 'Status',
        sortable: true,
        filterable: true,
        minWidth: '100px'
    },
    {
        key: 'segment.codeValue',
        header: 'Segment',
        sortable: true,
        filterable: true,
        minWidth: '100px'
    },
    {
        key: 'fleetTraffic.fleetTrafficName',
        header: 'Fleet Traffic',
        sortable: true,
        filterable: true,
        minWidth: '140px'
    },
    {
        key: 'make.nameCode',
        header: 'Make',
        sortable: true,
        filterable: true,
        minWidth: '140px'
    },
    {
        key: 'model.modelName',
        header: 'Model',
        sortable: true,
        filterable: true,
        minWidth: '140px'
    },
    {
        key: 'capacityRcTon',
        header: 'Capacity (RC Ton)',
        sortable: true,
        filterable: true,
        minWidth: '120px',
        align: 'right'
    },
    {
        key: 'chassisNumber',
        header: 'Chassis Number',
        sortable: true,
        filterable: true,
        minWidth: '130px'
    },
    {
        key: 'controllingLocation.nameCode',
        header: 'Controlling Location',
        sortable: true,
        filterable: true,
        minWidth: '150px'
    }
];

/**
 * Column definitions for Driver table using dot-notation keys based on Driver Master response
 */
export const DRIVER_COLUMNS: SortableFilterColumn[] = [
    {
        key: 'code',
        header: 'Driver Code',
        sortable: true,
        filterable: true,
        minWidth: '120px'
    },
    {
        key: 'name',
        header: 'Driver Name',
        sortable: true,
        filterable: true,
        minWidth: '150px'
    },
    {
        key: 'mobile',
        header: 'Mobile',
        sortable: true,
        filterable: true,
        minWidth: '120px'
    },
    {
        key: 'licenseNumber',
        header: 'License Number',
        sortable: true,
        filterable: true,
        minWidth: '140px'
    },
    {
        key: 'licenseType.codeValue',
        header: 'License Type',
        sortable: true,
        filterable: true,
        minWidth: '110px'
    },
    {
        key: 'status.codeValue',
        header: 'Status',
        sortable: true,
        filterable: true,
        minWidth: '100px'
    },
    {
        key: 'permCity.name',
        header: 'City',
        sortable: true,
        filterable: true,
        minWidth: '120px'
    },
    {
        key: 'permState.name',
        header: 'State',
        sortable: true,
        filterable: true,
        minWidth: '120px'
    },
    {
        key: 'licenseValidTill',
        header: 'License Valid Till',
        sortable: true,
        filterable: true,
        minWidth: '130px',
        getValue: (row) => {
            if (!row?.licenseValidTill) return '—';
            const d = new Date(row.licenseValidTill);
            return isNaN(d.getTime()) ? String(row.licenseValidTill) : d.toISOString().slice(0, 10);
        }
    }
];

/**
 * Column definitions for Handler table using dot-notation keys based on Item Master response
 */
export const HANDLER_COLUMNS: SortableFilterColumn[] = [
    {
        key: 'itemCode',
        header: 'Item Code',
        sortable: true,
        filterable: true,
        minWidth: '120px'
    },
    {
        key: 'itemName',
        header: 'Item Name',
        sortable: true,
        filterable: true,
        minWidth: '160px'
    },
    {
        key: 'itemType.codeValue',
        header: 'Item Type',
        sortable: true,
        filterable: true,
        minWidth: '130px'
    },
    {
        key: 'itemGroup.nameCode',
        header: 'Item Group',
        sortable: true,
        filterable: true,
        minWidth: '150px'
    },
    {
        key: 'itemSubGroup.nameCode',
        header: 'Item Sub Group',
        sortable: true,
        filterable: true,
        minWidth: '150px'
    },
    {
        key: 'purpose.codeValue',
        header: 'Purpose',
        sortable: true,
        filterable: true,
        minWidth: '140px'
    },
    {
        key: 'make.nameCode',
        header: 'Make',
        sortable: true,
        filterable: true,
        minWidth: '140px'
    },
    {
        key: 'uom',
        header: 'UOM',
        sortable: true,
        filterable: true,
        minWidth: '90px'
    },
    {
        key: 'goodsService.codeValue',
        header: 'Goods / Service',
        sortable: true,
        filterable: true,
        minWidth: '120px'
    }
];

/**
 * Column definitions for Equipment table using dot-notation keys based on Item Master response
 */
export const EQUIPMENT_COLUMNS: SortableFilterColumn[] = [
    {
        key: 'itemCode',
        header: 'Equipment Code',
        sortable: true,
        filterable: true,
        minWidth: '130px'
    },
    {
        key: 'itemName',
        header: 'Equipment Name',
        sortable: true,
        filterable: true,
        minWidth: '160px'
    },
    {
        key: 'itemType.codeValue',
        header: 'Equipment Type',
        sortable: true,
        filterable: true,
        minWidth: '130px'
    },
    {
        key: 'itemGroup.nameCode',
        header: 'Group',
        sortable: true,
        filterable: true,
        minWidth: '150px'
    },
    {
        key: 'itemSubGroup.nameCode',
        header: 'Sub Group',
        sortable: true,
        filterable: true,
        minWidth: '150px'
    },
    {
        key: 'purpose.codeValue',
        header: 'Purpose',
        sortable: true,
        filterable: true,
        minWidth: '140px'
    },
    {
        key: 'make.nameCode',
        header: 'Make',
        sortable: true,
        filterable: true,
        minWidth: '140px'
    },
    {
        key: 'uom',
        header: 'UOM',
        sortable: true,
        filterable: true,
        minWidth: '90px'
    }
];

/**
 * Column definitions for GHU table using dot-notation keys based on GHU Master response
 */
export const GHU_COLUMNS: SortableFilterColumn[] = [
    {
        key: 'code',
        header: 'GHU Code',
        sortable: true,
        filterable: true,
        minWidth: '110px'
    },
    {
        key: 'ghuCode.nameCode',
        header: 'GHU Item',
        sortable: true,
        filterable: true,
        minWidth: '160px'
    },
    {
        key: 'description',
        header: 'Description',
        sortable: true,
        filterable: true,
        minWidth: '150px'
    },
    {
        key: 'materialType.codeValue',
        header: 'Material Type',
        sortable: true,
        filterable: true,
        minWidth: '120px'
    },
    {
        key: 'size',
        header: 'Size',
        sortable: true,
        filterable: true,
        minWidth: '90px'
    },
    {
        key: 'equipment',
        header: 'Assigned Equipment',
        sortable: true,
        filterable: true,
        minWidth: '150px',
        getValue: (row) => row?.equipment?.[0]?.equipment?.nameCode || '—'
    },
    {
        key: 'reUsable',
        header: 'Reusable',
        sortable: true,
        filterable: true,
        minWidth: '90px',
        getValue: (row) => (row?.reUsable ? 'Yes' : 'No')
    }
];
