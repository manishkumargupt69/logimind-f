import { Injectable, inject } from '@angular/core';
import { ApiClientService } from '@/core/api/api-client.service';

@Injectable({
  providedIn: 'root'
})
export class SupportTicketService {
  private readonly apiClient = inject(ApiClientService);
}
