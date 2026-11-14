import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { MECHANIC_JOBS_REASSIGN_TRANSFER, MASTER_MECHANIC } from '@/apiEndPoint';

export interface GetMechanicTasksPayload {
  mechanicId: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface BulkReassignMechanicPayload {
  assignmentIds: string[];
  newMechanicId: string;
  remarks?: string;
}

export interface BackendMechanicTask {
  assignmentId: string;
  mechanicId: string;
  mechanicName?: string;
  mechanicType?: string;
  assignmentStatus?: string;
  startDate?: string | null;
  holdDate?: string | null;
  assignedAt?: string;
  jobSheetId: string;
  jobSheetNumber: string;
  vehicleNumber: string;
  vehicleInDate?: string;
  jobSheetDate?: string;
  jobSheetStatus?: string;
  branchName?: string;
  locationName?: string;
  workItemId: string;
  workItemName: string;
  workItemCode?: string;
  workSubGroupId?: string;
  workSubGroupName?: string | null;
  preventiveMaintenanceId?: string;
  workStatus?: string;
  isReassignable?: boolean;
}

export interface MechanicTasksApiResponse {
  status: string;
  message: string;
  data: {
    tasks: BackendMechanicTask[];
    total: number;
    page: number;
    limit: number;
  };
}

@Injectable({
  providedIn: 'root'
})
export class MechanicJobsReassignService {
  private apiClient = inject(ApiClientService);

  getMechanicTasks(payload: GetMechanicTasksPayload): Observable<MechanicTasksApiResponse> {
    return this.apiClient.post<MechanicTasksApiResponse>(
      MECHANIC_JOBS_REASSIGN_TRANSFER.GET_ALL_MECHNAIC_TASKS,
      payload
    );
  }

  bulkReassignMechanic(payload: BulkReassignMechanicPayload): Observable<any> {
    return this.apiClient.post<any>(
      MECHANIC_JOBS_REASSIGN_TRANSFER.TRANSFER_MECHNAIC_TASKS,
      payload
    );
  }

  getAllMechanics(payload: any = {}): Observable<any> {
    return this.apiClient.post<any>(MASTER_MECHANIC.GET_ALL, payload);
  }
}
