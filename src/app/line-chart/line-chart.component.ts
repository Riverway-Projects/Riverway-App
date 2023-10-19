import { Component, OnInit, ViewChild } from '@angular/core';
import * as Highcharts from 'highcharts';
import HC_exporting from 'highcharts/modules/exporting';
import HC_Data from 'highcharts/modules/export-data';
import Accessbility from 'highcharts/modules/accessibility';
HC_exporting(Highcharts);
HC_Data(Highcharts);
Accessbility(Highcharts);
@Component({
  selector: 'app-line-chart',
  templateUrl: './line-chart.component.html',
  styleUrls: ['./line-chart.component.scss'],
})
export class LineChartComponent implements OnInit {
  @ViewChild('lineChart', { static: false }) lineChart: any;
  Highcharts = Highcharts;
  chartOptions = {
    chart: { type: 'line', height: 350 },

    title: { text: '' },
    xAxis: { type: 'datetime' },
    series: [
      {
        name: 'Temperature',
        data: [[40], [32], [30]],
        color: 'black',
        tooltip: { valueSuffix: '°C' },
      },
      {
        name: 'Humidity',
        data: [[58], [76], [26]],
      },
    ],
  };
  constructor() { }

  ngOnInit() {}
  
  public export = (type) => {
    switch (type) {
      case 'excel':
        this.lineChart.chart.downloadXLS();
        break;
      case 'svg':
        this.lineChart.chart.exportChart({
          type: 'image/svg+xml',
          filename: 'line-chart',
        });
        break;
    }
  };
}
