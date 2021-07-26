import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TipGeofenceComponent } from './tip-geofence.component';

describe('TipGeofenceComponent', () => {
  let component: TipGeofenceComponent;
  let fixture: ComponentFixture<TipGeofenceComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TipGeofenceComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TipGeofenceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
