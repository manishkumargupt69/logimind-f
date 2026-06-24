import { ApiClientService } from '@/core/api/api-client.service';
import { PROCESS_LEVEL_ENDPOINTS } from '@/apiEndPoint';

export function loadHubSupervisorRole(
  apiClient: ApiClientService,
  callback: (roleName: string) => void
): void {
  const payload = {
    page: 1,
    limit: 1,
    sortBy: 'createdAt',
    sortOrder: 'desc',
    filters: {
      parameterName: 'Fleet-Maintenance-Supervisor-Role'
    }
  };
  apiClient.post<any>(PROCESS_LEVEL_ENDPOINTS.GET_ALL, payload).subscribe({
    next: (res) => {
      const processLevelData = res?.data?.data || [];
      const role = processLevelData[0]?.parameterValue;
      if (role) {
        callback(role);
      }
    },
    error: (err) => {
      console.error('Failed to load dynamic Hub Supervisor role:', err);
    }
  });
}
