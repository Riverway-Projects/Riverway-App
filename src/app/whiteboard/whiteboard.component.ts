import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';

@Component({
  selector: 'app-whiteboard',
  templateUrl: './whiteboard.component.html',
  styleUrls: ['./whiteboard.component.scss']
})

export class WhiteboardComponent implements OnInit {
  @ViewChild('whiteBoard') whiteBoard: ElementRef;

  showWhiteBoard: Boolean = false;
  meetingHandler;
  dialogHandler;

  whiteboardTransparency: number = 100;
  whiteboardWindowOpacity: string = 'rgba(255, 255, 255, 0.99)';


  constructor() { }

  ngOnInit(): void {
    $(".canvas_whiteboard, .incomplete_shapes_canvas_whiteboard").prop({ "width": $(".whiteBoard-window").width(), "height": $(".whiteBoard-window").height() });
  }

  initializeWhiteBoardHandler(dialogHandler, meetingHandler) {
    this.dialogHandler = dialogHandler;
    this.meetingHandler = meetingHandler;
  }

  formatLabel(value: number) {
    return value + '%';
  }

  setOpacity() {
    switch (this.whiteboardTransparency) {
      case 0: $(".canvas_whiteboard").css('background-color', 'rgba(255, 255, 255, 0.01)'); break;
      case 10: $(".canvas_whiteboard").css('background-color', 'rgba(255, 255, 255, 0.10)'); break;
      case 20: $(".canvas_whiteboard").css('background-color', 'rgba(255, 255, 255, 0.20)'); break;
      case 30: $(".canvas_whiteboard").css('background-color', 'rgba(255, 255, 255, 0.30)'); break;
      case 40: $(".canvas_whiteboard").css('background-color', 'rgba(255, 255, 255, 0.40)'); break;
      case 50: $(".canvas_whiteboard").css('background-color', 'rgba(255, 255, 255, 0.50)'); break;
      case 60: $(".canvas_whiteboard").css('background-color', 'rgba(255, 255, 255, 0.60)'); break;
      case 70: $(".canvas_whiteboard").css('background-color', 'rgba(255, 255, 255, 0.70)'); break;
      case 80: $(".canvas_whiteboard").css('background-color', 'rgba(255, 255, 255, 0.80)'); break;
      case 90: $(".canvas_whiteboard").css('background-color', 'rgba(255, 255, 255, 0.90)'); break;
      case 100: $(".canvas_whiteboard").css('background-color', 'rgba(255, 255, 255, 0.99)'); break;
      default: console.log("Invalid value of Transparency !");
    }
  }

  startStream() {
    let stream: any = $(this.whiteBoard.nativeElement).find('canvas.canvas_whiteboard')[0];
    return stream.captureStream();    
  }


  fullScreenMode() {
    $(".whiteBoard-window").toggleClass('whiteBoard-full-screen').css('transform', 'translate3d(0px, 0px, 0px)');

    setTimeout(() => {
      $(".canvas_whiteboard, .incomplete_shapes_canvas_whiteboard").prop({ "width": $(".whiteBoard-window").width(), "height": $(".whiteBoard-window").height() });
    }, 0)

    let maximizeIcon = $(this.whiteBoard.nativeElement).find(".pi-window-maximize");
    let minimizeIcon = $(this.whiteBoard.nativeElement).find(".pi-window-minimize");

    $(maximizeIcon).toggleClass('d-none');
    $(minimizeIcon).toggleClass('d-none');
  }


  showOptions() {
    $(".canvas_whiteboard_buttons").toggle();
  }
}