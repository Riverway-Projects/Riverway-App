import { Component, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { environment } from 'src/environments/environment'

@Component({
  selector: "app-recordings",
  templateUrl: "./recordings.component.html",
  styleUrls: ["./recordings.component.scss"],
})
export class RecordingsComponent implements OnInit {
  recordID = ''
  recordUrl = ''
  constructor(private route: ActivatedRoute) {
  }

  ngOnInit() {
    this.route.paramMap.subscribe((params) => {
      this.recordID = params.get("recordID");
      this.recordUrl = `//${environment.rtcSocketURL}/recordings/${this.recordID}`
    });
  }
}
