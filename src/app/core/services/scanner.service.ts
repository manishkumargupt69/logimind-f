import { Injectable, OnDestroy } from '@angular/core';
import { Subject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ScannerService implements OnDestroy {
  private scanSubject = new Subject<string>();
  private buffer = '';
  private isScanning = false;
  // Increased to 500ms to allow manual keyboard testing. For strict scanner-only, use 50-100ms.
  private readonly TIMEOUT_MS = 500;
  private lastKeyTime = 0;
  
  private keydownListener: (e: KeyboardEvent) => void;

  constructor() {
    this.keydownListener = this.onKeydown.bind(this);
  }

  start(): void {
    if (this.isScanning) return;
    this.isScanning = true;
    this.buffer = '';
    this.lastKeyTime = 0;
    // Use capture phase to catch before other inputs
    window.addEventListener('keydown', this.keydownListener, true);
  }

  stop(): void {
    if (!this.isScanning) return;
    this.isScanning = false;
    this.buffer = '';
    window.removeEventListener('keydown', this.keydownListener, true);
  }

  isActive(): boolean {
    return this.isScanning;
  }

  getScanObservable(): Observable<string> {
    return this.scanSubject.asObservable();
  }

  private onKeydown(e: KeyboardEvent): void {
    // Ignore modifier keys
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;

    const currentTime = new Date().getTime();
    const timeDiff = currentTime - this.lastKeyTime;

    if (e.key === 'Enter') {
      if (this.buffer.length > 0) {
        // Emit the buffered scan
        this.scanSubject.next(this.buffer);
        this.buffer = '';
        this.lastKeyTime = 0;
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    if (this.lastKeyTime === 0 || timeDiff < this.TIMEOUT_MS) {
      if (e.key.length === 1) { // Normal character
        this.buffer += e.key;
        this.lastKeyTime = currentTime;
      }
    } else {
      // Too slow, probably human typing
      if (e.key.length === 1) {
        this.buffer = e.key;
        this.lastKeyTime = currentTime;
      } else {
        this.buffer = '';
        this.lastKeyTime = 0;
      }
    }
  }

  ngOnDestroy(): void {
    this.stop();
    this.scanSubject.complete();
  }
}
