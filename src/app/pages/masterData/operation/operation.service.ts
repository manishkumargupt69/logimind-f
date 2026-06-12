import { Injectable, inject } from '@angular/core';
import { ApiClientService } from '@/core/api/api-client.service';

@Injectable({
  providedIn: 'root'
})
export class OperationService {
  private readonly apiClient = inject(ApiClientService);
}
