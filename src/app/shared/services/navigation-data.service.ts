import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class NavigationDataService {
    data: any = null;

    setData(data: any) {
        console.log('[NavigationDataService] setData called with:', data);
        this.data = data;
    }

    getData() {
        const temp = this.data;
        console.log('[NavigationDataService] getData called, returning:', temp);
        this.data = null; // Clear after reading to avoid stale data
        return temp;
    }
}
