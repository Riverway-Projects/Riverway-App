import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { GeofenceinfowindowComponent } from './geofenceinfowindow.component';

describe('GeofenceinfowindowComponent', () => {
  let component: GeofenceinfowindowComponent;
  let fixture: ComponentFixture<GeofenceinfowindowComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ GeofenceinfowindowComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(GeofenceinfowindowComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
