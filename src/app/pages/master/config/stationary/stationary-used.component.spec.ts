import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { StationaryUsedComponent } from './stationary-used.component';

describe('StationaryUsedComponent', () => {
  let component: StationaryUsedComponent;
  let fixture: ComponentFixture<StationaryUsedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StationaryUsedComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of({})
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(StationaryUsedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
