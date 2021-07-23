import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { PeertestComponent } from './peertest.component';

describe('PeertestComponent', () => {
  let component: PeertestComponent;
  let fixture: ComponentFixture<PeertestComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PeertestComponent ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(PeertestComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
