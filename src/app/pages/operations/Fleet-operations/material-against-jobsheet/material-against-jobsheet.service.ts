import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { MATERIAL_AGAINST_JOBSHEET_ENDPOINTS, ON_HAND_INVENTORY_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class MaterialAgainstJobsheetService {
  private readonly apiClient = inject(ApiClientService);

  getMaterialAgainstJobsheetList(payload: any): Observable<any> {
    return this.apiClient.post<any>(MATERIAL_AGAINST_JOBSHEET_ENDPOINTS.GET_ALL, payload);
  }

  getMaterialAgainstJobsheetDetail(id: string, payload: any = {}): Observable<any> {
    return this.apiClient.post<any>(`${MATERIAL_AGAINST_JOBSHEET_ENDPOINTS.GET_DETAIL}/${id}`, payload);
  }

  issueMaterial(payload: { materialAgainstJsId: string; issueQty: number; remarks: string; serialNos?: string[] }): Observable<any> {
    return this.apiClient.post<any>(MATERIAL_AGAINST_JOBSHEET_ENDPOINTS.ISSUE_MATERIAL, payload);
  }

  returnMaterial(payload: { materialAgainstJsId: string; returnedQty: number; remarks: string; serialNos?: string[] }): Observable<any> {
    return this.apiClient.post<any>(MATERIAL_AGAINST_JOBSHEET_ENDPOINTS.RETURN_MATERIAL, payload);
  }

  consumeMaterial(payload: { jobSheetId: string; materials: Array<{ materialRequestId: string; consumedQty: number }> }): Observable<any> {
    return this.apiClient.post<any>(MATERIAL_AGAINST_JOBSHEET_ENDPOINTS.CONSUME_MATERIAL, payload);
  }

  getOnHandQty(
    locationId: string,
    storeId: string,
    itemId: string,
    itemSubGroupId?: string,
    inventoryStatus?: any,
    stockStatus?: any
  ): Observable<any> {
    const filters: any = {};
    if (locationId) filters.locationId = locationId;
    if (storeId) filters.storeId = storeId;
    if (itemId) filters.itemId = itemId;
    if (itemSubGroupId) filters.itemSubGroupId = itemSubGroupId;

    if (stockStatus) {
      if (typeof stockStatus === 'object' && stockStatus.nameCode) {
        filters.stockStatus = { nameCode: stockStatus.nameCode };
      } else if (typeof stockStatus === 'string') {
        filters.stockStatus = { nameCode: stockStatus };
      } else {
        filters.stockStatus = stockStatus;
      }
    } else {
      filters.stockStatus = { nameCode: 'Available (AVL)' };
    }

    if (inventoryStatus) {
      if (typeof inventoryStatus === 'object' && inventoryStatus.nameCode) {
        filters.inventoryStatus = { nameCode: inventoryStatus.nameCode };
      } else if (typeof inventoryStatus === 'string') {
        filters.inventoryStatus = { nameCode: inventoryStatus };
      } else {
        filters.inventoryStatus = inventoryStatus;
      }
    } else {
      filters.inventoryStatus = { nameCode: 'New (NEW)' };
    }

    return this.apiClient.post<any>(ON_HAND_INVENTORY_ENDPOINTS.GET_ALL, {
      page: 1,
      limit: 25,
      sortBy: 'locationId',
      sortOrder: 'desc',
      select: {
        id: true,
        item: {
          select: {
            nameCode: true,
            id: true,
            itemId: true,
            serialNumber: true
          }
        },
        stockQty: true,
        uom: true,
        stockStatus: {
          select: {
            id: true,
            nameCode: true
          }
        },
        inventoryStatus: {
          select: {
            nameCode: true
          }
        }
      },
      filters
    });
  }
}
