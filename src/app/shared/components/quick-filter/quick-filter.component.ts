import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';

export interface QuickFilterOption {
  label: string;
  value: any;
}

@Component({
  selector: 'app-quick-filter',
  standalone: true,
  imports: [CommonModule, ButtonModule],
  templateUrl: './quick-filter.component.html',
  styleUrl: './quick-filter.component.scss'
})
export class QuickFilterComponent implements OnChanges {

  @Input() options: QuickFilterOption[] = [];
  @Input() activeValue: any = null;
  @Output() filterChange = new EventEmitter<any>();

  selected: any = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['activeValue']) {
      this.selected = this.activeValue;
    }
  }

  select(option: QuickFilterOption): void {
    // Clicking the already-active pill → reset to "All"
    if (this.selected === option.value && option.value !== null) {
      this.selected = null;
      this.filterChange.emit(null);
      return;
    }
    this.selected = option.value;
    this.filterChange.emit(option.value);
  }

  isActive(option: QuickFilterOption): boolean {
    return this.selected === option.value;
  }
}