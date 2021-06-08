import { Component, OnInit, ViewContainerRef, TemplateRef, ViewChild, Inject, Input } from "@angular/core";
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import {Overlay, OverlayRef} from '@angular/cdk/overlay';
import {TemplatePortal} from '@angular/cdk/portal';

@Component({
  selector: 'app-portal-screenshare',
  templateUrl: './screenshare.component.html',
  styleUrls: ['./screenshare.component.scss'],
})
export class ScreensharePortalComponent implements OnInit {
  @ViewChild(TemplateRef) _dialogTemplate: TemplateRef<any>;
  @Input() inputData;
  stream: MediaStream;
  private _overlayRef: OverlayRef;
  private _portal: TemplatePortal;
  constructor(private _overlay: Overlay, private _viewContainerRef: ViewContainerRef) {
      // this.stream = data.stream[0];
      // console.log("DATA", data)
    }

  ngOnInit() { 
    this.stream = this.inputData[0];
  }

  ngAfterViewInit() {
    this._portal = new TemplatePortal(this._dialogTemplate, this._viewContainerRef);
    this._overlayRef = this._overlay.create({
      positionStrategy: this._overlay.position().global().centerHorizontally().centerVertically(),
      hasBackdrop: false
    });
    // this._overlayRef.backdropClick().subscribe(() => this._overlayRef.detach());
    this._overlayRef.attach(this._portal);
  }

  ngOnDestroy() {
    this._overlayRef.detach()
  }

}
