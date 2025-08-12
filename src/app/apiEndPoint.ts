export const LOGIN_ENDPOINTS = {
    LOGIN : `auth/login`,
    GENERATE_OTP:`public/otpgenerate`,
    OTP_VERIFY :`public/verify-otp`,
    NEW_PASSWORD :`public/forgot-password`,
    UPDATE_USER_PROFILE:'user/update-user',
    GET_USER_PROFILE_DEATILS:'user/details-user',
    PROFILE_PIC_GET:'user/signed-url?path=',
    SWITCH_ROLE: 'auth/switch-role'
}

export const LOGOUT_ENDPOINTS = {
    LOGOUT : `auth/logout`
}

export const REGION_ENDPOINTS = {
    ADD: `region/add-region`,
    GET_ALL: `region/search-region`,
    UPDATE: `region/update-region`,
    DELETE: `region/delete-region`,
    GET_DETAIL:`region/deatils-region`
};

export const COUNTRY_ENDPOINTS = {
    ADD: `country/add-country`,
    GET_ALL: `country/search-country`,
    UPDATE: `country/update-country`,
    DELETE: `country/delete-country`,
    GET_DETAIL:`country/deatils-country`
};

export const STATE_ENDPOINTS = {
    ADD: `state/add-state`,
    GET_ALL: `state/search-state`,
    UPDATE: `state/update-state`,
    DELETE: `state/delete-state`,
    GET_DETAIL:`state/deatils-state`
};

export const DISTRICT_ENDPOINTS = {
    ADD: `district/add-district`,
    GET_ALL: `district/search-district`,
    UPDATE: `district/update-district`,
    DELETE: `district/delete-district`,
    GET_DETAIL:`district/deatils-district`
};

export const CITY_ENDPOINTS = {
    ADD: `city/add-city`,
    GET_ALL: `city/search-city`,
    UPDATE: `city/update-city`,
    DELETE: `city/delete-city`,
    GET_DETAIL:`city/deatils-city`
};

export const ZONE_ENDPOINTS = {
    ADD: `zone/add-zone`,
    GET_ALL: `zone/search-zone`,
    UPDATE: `zone/update-zone`,
    DELETE: `zone/delete-zone`,
    GET_DETAIL:`zone/deatils-zone`
};

export const SUB_ZONE_ENDPOINTS = {
    ADD: `subzone/add-subzone`,
    GET_ALL: `subzone/search-subzone`,
    UPDATE: `subzone/update-subzone`,
    DELETE: `subzone/delete-subzone`,
    GET_DETAIL:`subzone/deatils-subzone`
};

export const SUBURB_ENDPOINTS = {
    ADD: `suburb/add-suburb`,
    GET_ALL: `suburb/search-suburb`,
    UPDATE: `suburb/update-suburb`,
    DELETE: `suburb/delete-suburb`,
    GET_DETAIL:`suburb/deatils-suburb`
};

export const POSTALCODE_ENDPOINTS = {
    ADD: `postalCode/add-postalCode`,
    GET_ALL: `postalCode/search-postalCode`,
    UPDATE: `postalCode/update-postalCode`,
    DELETE: `postalCode/delete-postalCode`,
    GET_DETAIL:`postalCode/deatils-postalCode`
};

export const ROLE_ENDPOINTS = {
    ADD: `role/add-role`,
    GET_ROLE_COMPONENT_MAP: `roleComponent/search-roleComponent`,
    SAVE_ROLE_COMPONENT_MAP: `roleComponent/save-roleComponent`,
    GET_ALL: `role/search-role`,
    UPDATE: `role/update-role`,
    DELETE: `role/delete-role`,
    GET_DETAIL:`role/deatils-role`
};

export const USER_ROLE_ENDPOINTS = {
    ADD: `userRole/add-userRole`,
    GET_ALL: `userRole/search-userRole`,
    UPDATE: `userRole/update-userRole`,
    DELETE: `userRole/delete-userRole`,
    GET_DETAIL:`userRole/deatils-userRole`
};

export const ROLE_COMPONENT_ENDPOINTS = {
    ADD: `roleComponent/add-roleComponent`,
    GET_ALL: `roleComponent/search-roleComponent`,
    UPDATE: `roleComponent/update-roleComponent`,
    DELETE: `roleComponent/delete-roleComponent`,
    GET_DETAIL:`roleComponent/deatils-roleComponent`
};

export const COMPONENT_ENDPOINTS = {
    ADD: `component/add-component`,
    GET_ALL: `component/search-component`,
    UPDATE: `component/update-component`,
    DELETE: `component/delete-component`,
    GET_DETAIL:`component/deatils-component`
};

export const SYSTEM_LEVEL_ENDPOINTS = {
    ADD: `systemLevel/add-systemLevel`,
    GET_ALL: `systemLevel/search-systemLevel`,
    UPDATE: `systemLevel/update-systemLevel`,
    DELETE: `systemLevel/delete-systemLevel`,
    GET_DETAIL:`systemLevel/deatils-systemLevel`
};

export const PROCESS_LEVEL_ENDPOINTS = {
    ADD: `processLevel/add-processLevel`,
    GET_ALL: `processLevel/search-processLevel`,
    UPDATE: `processLevel/update-processLevel`,
    DELETE: `processLevel/delete-processLevel`,
    GET_DETAIL:`processLevel/deatils-processLevel`
};

export const QUICK_CODE_ENDPOINTS = {
    ADD: `quick/add-generalCode`,
    GET_ALL: `quick/search-generalCode`,
    UPDATE: `quick/update-generalCode`,
    DELETE: `quick/delete-generalCode`,
    GET_DETAIL:`quick/deatils-generalCode`
};

export const CLIENT_ENDPOINTS = {
    ADD: `client/addClient`,
    GET_ALL: `client/search-client`,
    UPDATE: `client/update-client`,
    DELETE: `client/delete-client`,
    GET_DETAIL:`client/deatils-client`
};

export const COMPANY_ENDPOINTS = {
    ADD: `company/add-company`,
    GET_ALL: `company/search-company`,
    UPDATE: `company/update-company`,
    DELETE: `company/delete-company`,
    GET_DETAIL:`company/deatils-company`
};

export const LOCATION_ENDPOINTS = {
    ADD: `location/add-location`,
    GET_ALL: `location/search-location`,
    UPDATE: `location/update-location`,
    DELETE: `location/delete-location`,
    GET_DETAIL:`location/deatils-location`
};

export const CUSTOMER_ENDPOINTS = {
    ADD: `customer/add-customer`,
    GET_ALL: `customer/search-customer`,
    UPDATE: `customer/update-customer`,
    DELETE: `customer/delete-customer`,
    GET_DETAIL:`customer/deatils-customer`
};

export const EQUIPMENT_ENDPOINTS = {
    ADD: `equipment/add-equipment`,
    GET_ALL: `equipment/search-equipment`,
    UPDATE: `equipment/update-equipment`,
    DELETE: `equipment/delete-equipment`,
    GET_DETAIL:`equipment/deatils-equipment`
};

export const USER_ENDPOINTS = {
    ADD: `user/add-user`,
    GET_ALL: `user/search-user`,
    UPDATE: `user/update-user`,
    DELETE: `user/delete-user`,
    GET_DETAIL:`user/deatils-user`
};

export const VENDOR_ENDPOINTS = {
    ADD: `vendor/add-vendor`,
    GET_ALL: `vendor/search-vendor`,
    UPDATE: `vendor/update-vendor`,
    DELETE: `vendor/delete-vendor`,
    GET_DETAIL:`vendor/deatils-vendor`
};

export const TRANSPORT_ROUTE_ENDPOINTS = {
    ADD: `transportRoute/add-transport`,
    GET_ALL: `transportRoute/search-transport`,
    UPDATE: `transportRoute/update-transport`,
    DELETE: `transportRoute/delete-transport`,
    GET_DETAIL:`transportRoute/deatils-transport`
};

export const SERVICE_NETWORK_ENDPOINTS = {
    ADD: `serviceNetwork/add-serviceNetwork`,
    GET_ALL: `serviceNetwork/search-serviceNetwork`,
    UPDATE: `serviceNetwork/update-serviceNetwork`,
    DELETE: `serviceNetwork/delete-serviceNetwork`,
    GET_DETAIL:`serviceNetwork/deatils-serviceNetwork`
};

export const SHIP_POINT_ENDPOINTS = {
    ADD: `shipPoint/add-shipPoint`,
    GET_ALL: `shipPoint/search-shipPoint`,
    UPDATE: `shipPoint/update-shipPoint`,
    DELETE: `shipPoint/delete-shipPoint`,
    GET_DETAIL:`shipPoint/deatils-shipPoint`
};

export const ARTICLE_ENDPOINTS = {
    ADD: `article/add-article`,
    GET_ALL: `article/search-article`,
    UPDATE: `article/update-article`,
    DELETE: `article/delete-article`,
    GET_DETAIL:`article/deatils-article`
};

export const ITEM_ENDPOINTS = {
    ADD: `item/add-item`,
    GET_ALL: `item/search-item`,
    UPDATE: `item/update-item`,
    DELETE: `item/delete-item`,
    GET_DETAIL:`item/deatils-item`
};

export const PACKING_MATERIAL_ENDPOINTS = {
    ADD: `packingMaterial/add-packing`,
    GET_ALL: `packingMaterial/search-packing`,
    UPDATE: `packingMaterial/update-packing`,
    DELETE: `packingMaterial/delete-packing`,
    GET_DETAIL:`packingMaterial/deatils-packing`
};

export const OEM_ENDPOINTS = {
    ADD: `oem/add-oem`,
    GET_ALL: `oem/search-oem`,
    UPDATE: `oem/update-oem`,
    DELETE: `oem/delete-oem`,
    GET_DETAIL:`oem/deatils-oem`
};

export const JOB_ENDPOINTS = {
    ADD: `job/add-job`,
    GET_ALL: `job/search-job`,
    UPDATE: `job/update-job`,
    DELETE: `job/delete-job`,
    GET_DETAIL:`job/deatils-job`
};

export const GHU_ENDPOINTS = {
    ADD: `GHU/add-GHU`,
    GET_ALL: `GHU/search-GHU`,
    UPDATE: `GHU/update-GHU`,
    DELETE: `GHU/delete-GHU`,
    GET_DETAIL:`GHU/deatils-GHU`
};

export const CUS_GHU_MAP_ENDPOINTS = {
    ADD: `cusGHUMap/add-cusGHUMap`,
    GET_ALL: `cusGHUMap/search-cusGHUMap`,
    UPDATE: `cusGHUMap/update-cusGHUMap`,
    DELETE: `cusGHUMap/delete-cusGHUMap`,
    GET_DETAIL:`cusGHUMap/deatils-cusGHUMap`
};

export const TRANSLATION_ENDPOINTS = {
    ADD: `translation/add-translation`,
    GET_ALL: `translation/search-translation`,
    UPDATE: `translation/update-translation`,
    DELETE: `translation/delete-translation`,
    GET_DETAIL:`translation/deatils-translation`
};

export const NOTIFICATION_ENDPOINTS = {
    ADD: `notification/add-notification`,
    GET_ALL: `notification/search-notification`,
    UPDATE: `notification/update-notification`,
    DELETE: `notification/delete-notification`,
    GET_DETAIL:`notification/deatils-notification`
};

export const LANGUAGE_ENDPOINTS = {
    ADD: `language/add-language`,
    GET_ALL: `language/search-language`,
    UPDATE: `language/update-language`,
    DELETE: `language/delete-language`,
    GET_DETAIL:`language/deatils-language`
 }

export const FINANCIAL_YEAR ={
    ADD: `financialYear/add-financialYear`,
    GET_ALL: `financialYear/search-financialYear`,
    UPDATE: `financialYear/update-financialYear`,
    DELETE: `financialYear/delete-financialYear`,
    GET_DETAIL:`financialYear/deatils-financialYear`
}

export const CHANGE_AUDIT_LOG ={
    GET_ALL: `changeAudit/search-changeAudit`
}

export const DEFAULT_COMPONENT_ENDPOINTS = {
    ADD: `componentDefaultPermission/add-defaultPermission`,
    GET_ALL: `componentDefaultPermission/search-defaultPermission`,
    UPDATE: `componentDefaultPermission/update-defaultPermission`,
    DELETE: `componentDefaultPermission/delete-defaultPermission`,
    GET_DETAIL:`componentDefaultPermission/details-defaultPermission`
}

export const CUSTOMER_CONTRACT_ENDPOINTS = {
    ADD: `contract/add-contract`,
    GET_ALL: `contract/search-contract`,
    UPDATE: `contract/update-contract`,
    DELETE: `contract/delete-contract`,
    GET_DETAIL:`contract/deatils-contract`
};