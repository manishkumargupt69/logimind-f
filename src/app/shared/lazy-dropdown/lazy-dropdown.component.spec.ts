import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { LazyDropdownComponent } from './lazy-dropdown.component';
import { ApiClientService } from '@/core/api/api-client.service';

@Component({
  standalone: true,
  imports: [LazyDropdownComponent],
  template: `
    <div style="width: 300px; overflow-x: auto;">
      <table style="width: 100%; border-collapse: separate; border-spacing: 0;">
        <thead>
          <tr>
            <th style="min-width: 150px;">Category</th>
            <th style="min-width: 150px;">Qty</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <app-lazy-dropdown
                optionLabel="name"
                optionValue="id"
                [items]="items"
                [value]="selectedId"
                (valueChange)="selectedId = $event">
              </app-lazy-dropdown>
            </td>
            <td>1</td>
          </tr>
        </tbody>
      </table>
    </div>
  `
})
class TableHostComponent {
  items = [
    { id: '1', name: 'Short' },
    { id: '2', name: 'Very Long Option Name That Should Not Extend The Table Cell Width When Selected Inside Any Table' }
  ];
  selectedId: string | null = null;
}

describe('LazyDropdownComponent', () => {
  let component: LazyDropdownComponent;
  let fixture: ComponentFixture<LazyDropdownComponent>;
  let mockApiClient: any;

  beforeEach(async () => {
    mockApiClient = {
      post: jasmine.createSpy('post').and.returnValue(of({ data: { data: [], totalRecords: 0 } }))
    };

    await TestBed.configureTestingModule({
      imports: [LazyDropdownComponent],
      providers: [
        { provide: ApiClientService, useValue: mockApiClient }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LazyDropdownComponent);
    component = fixture.componentInstance;
    component.optionLabel = 'name';
    component.optionValue = 'id';
    component.placeholder = 'Select an option';
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should treat empty string as empty value (placeholder visible, no clear icon)', () => {
    component.writeValue('');
    fixture.detectChanges();

    expect(component.value).toBeNull();
    expect(component.selectedOption).toBeNull();
    expect(component.hasDisplayValue).toBeFalse();

    const triggerEl = fixture.nativeElement.querySelector('.lazy-dropdown-value');
    expect(triggerEl.textContent.trim()).toBe('Select an option');
    expect(triggerEl.classList.contains('placeholder')).toBeTrue();

    const clearIcon = fixture.nativeElement.querySelector('.clear-icon');
    expect(clearIcon).toBeNull();
  });

  it('should treat null and undefined as empty values', () => {
    component.writeValue(null);
    fixture.detectChanges();
    expect(component.selectedOption).toBeNull();
    expect(component.hasDisplayValue).toBeFalse();

    component.writeValue(undefined);
    fixture.detectChanges();
    expect(component.selectedOption).toBeNull();
    expect(component.hasDisplayValue).toBeFalse();
  });

  it('should show display value and clear icon when valid option is selected', () => {
    component.selectOption({ id: 'opt1', name: 'Option One' });
    fixture.detectChanges();

    expect(component.value).toBe('opt1');
    expect(component.hasDisplayValue).toBeTrue();
    expect(component.getSelectedLabel()).toBe('Option One');

    const triggerEl = fixture.nativeElement.querySelector('.lazy-dropdown-value');
    expect(triggerEl.textContent.trim()).toBe('Option One');
    expect(triggerEl.classList.contains('placeholder')).toBeFalse();

    const clearIcon = fixture.nativeElement.querySelector('.clear-icon');
    expect(clearIcon).not.toBeNull();
  });

  it('should restore placeholder and hide clear icon on clearSelection', () => {
    component.selectOption({ id: 'opt1', name: 'Option One' });
    fixture.detectChanges();

    const event = new MouseEvent('click');
    component.clearSelection(event);
    fixture.detectChanges();

    expect(component.value).toBeNull();
    expect(component.selectedOption).toBeNull();
    expect(component.hasDisplayValue).toBeFalse();

    const triggerEl = fixture.nativeElement.querySelector('.lazy-dropdown-value');
    expect(triggerEl.textContent.trim()).toBe('Select an option');
    expect(triggerEl.classList.contains('placeholder')).toBeTrue();

    const clearIcon = fixture.nativeElement.querySelector('.clear-icon');
    expect(clearIcon).toBeNull();
  });

  it('should scroll value horizontally on mouse wheel when overflowing without showing scrollbar', () => {
    const valueEl = fixture.nativeElement.querySelector('.lazy-dropdown-value') as HTMLElement;
    const triggerEl = fixture.nativeElement.querySelector('.lazy-dropdown-trigger') as HTMLElement;

    const computed = getComputedStyle(valueEl);
    expect(computed.overflowX).toBe('auto');
    expect(computed.scrollbarWidth === 'none' || computed.scrollbarWidth === '').toBeTrue();

    let scrollLeftVal = 0;
    Object.defineProperty(valueEl, 'scrollWidth', { value: 300, configurable: true });
    Object.defineProperty(valueEl, 'clientWidth', { value: 100, configurable: true });
    Object.defineProperty(valueEl, 'scrollLeft', {
      get: () => scrollLeftVal,
      set: (v: number) => { scrollLeftVal = v; },
      configurable: true
    });

    const wheelEvent = new WheelEvent('wheel', { deltaY: 40, cancelable: true, bubbles: true });
    const stopSpy = spyOn(wheelEvent, 'stopPropagation').and.callThrough();
    triggerEl.dispatchEvent(wheelEvent);

    expect(scrollLeftVal).toBe(40);
    expect(wheelEvent.defaultPrevented).toBeTrue();
    expect(stopSpy).toHaveBeenCalled();
  });

  it('should keep dropdown and table cell width fixed when a long option is selected', () => {
    const hostFixture = TestBed.createComponent(TableHostComponent);
    hostFixture.detectChanges();

    const tdEl = hostFixture.nativeElement.querySelector('td') as HTMLElement;
    const dropdownEl = hostFixture.nativeElement.querySelector('app-lazy-dropdown') as HTMLElement;
    const initialTdWidth = tdEl.getBoundingClientRect().width;
    const initialDropdownWidth = dropdownEl.getBoundingClientRect().width;

    hostFixture.componentInstance.selectedId = '2';
    hostFixture.detectChanges();

    const updatedTdWidth = tdEl.getBoundingClientRect().width;
    const updatedDropdownWidth = dropdownEl.getBoundingClientRect().width;
    const valueEl = hostFixture.nativeElement.querySelector('.lazy-dropdown-value') as HTMLElement;

    expect(updatedTdWidth).toBe(initialTdWidth);
    expect(updatedDropdownWidth).toBe(initialDropdownWidth);
    expect(valueEl.scrollWidth).toBeGreaterThan(valueEl.clientWidth);
  });
});
