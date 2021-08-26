import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { MapUserviewComponent } from './map-userview.component';

describe('MapUserviewComponent', () => {
  let component: MapUserviewComponent;
  let fixture: ComponentFixture<MapUserviewComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ MapUserviewComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(MapUserviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
