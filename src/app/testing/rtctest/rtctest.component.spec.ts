import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { RtctestComponent } from './rtctest.component';

describe('RtctestComponent', () => {
  let component: RtctestComponent;
  let fixture: ComponentFixture<RtctestComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ RtctestComponent ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(RtctestComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
