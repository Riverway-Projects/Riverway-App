import { Component, Input, OnInit,ViewChild } from '@angular/core';
// import HC_exporting from 'highcharts/modules/exporting';
// import HC_Data from 'highcharts/modules/export-data';
// import Accessbility from 'highcharts/modules/accessibility';

import * as Highcharts from 'highcharts';
// import HighchartsMore from 'highcharts/highcharts-more.src';
// import HighchartsSolidGauge from 'highcharts/modules/solid-gauge';
// HighchartsSolidGauge(Highcharts);
//ts-ignore
// HighchartsMore(Highcharts);
import * as solidgauge from 'highcharts/modules/solid-gauge';
declare var require: any;
require('highcharts/highcharts-more')(Highcharts);
require('highcharts/modules/solid-gauge')(Highcharts);
require('highcharts/modules/heatmap')(Highcharts);
require('highcharts/modules/treemap')(Highcharts);
require('highcharts/modules/funnel')(Highcharts);
// HC_exporting(Highcharts);
// HC_Data(Highcharts);
// Accessbility(Highcharts);

@Component({
  selector: 'app-donut-chart',
  templateUrl: './donut-chart.component.html',
  styleUrls: ['./donut-chart.component.scss'],
})
export class DonutChartComponent implements OnInit {
  // @ViewChild('lineChart', { static: false }) lineChart: any;
@Input() series;
@Input() text;
  constructor() { }

  
  Highcharts = Highcharts;

  updateFlag: boolean;
  chartOptions;

  ngOnInit(): void {
    // this.chartOptions.series = [
    //   {
    //     name: '',
    //     data: [],
    //   },
    // ];
    this.loadBidChartData();
    //  setInterval(()=>this.loadBidChartData(),1000);

  }

  loadBidChartData(): void {
    this.chartOptions = {
      chart: {
        type: 'solidgauge',
        height: '110%',
      },
  
      title: {
        text: '',
        style: {
          fontSize: '24px',
        },
      },
  
      tooltip: {
        borderWidth: 0,
        backgroundColor: 'none',
        shadow: false,
        style: {
          fontSize: '16px',
        },
        valueSuffix: '%',
        pointFormat:
          '{series.name}<br><span style="font-size:2em; color: {point.color}; font-weight: bold">{point.y}</span>',
        positioner: function (labelWidth) {
          return {
            x: (this.chart.chartWidth - labelWidth) / 2,
            y: this.chart.plotHeight / 2 + 15,
          };
        },
      },
  
      pane: {
        startAngle: 0,
        endAngle: 360,
        background: [
          {
            // Track for Move
            outerRadius: '112%',
            innerRadius: '88%',
            backgroundColor: Highcharts.color(Highcharts.getOptions().colors[0])
              .setOpacity(0.3)
              .get(),
            borderWidth: 0,
          },
        ],
      },
      plotOptions: {
        solidgauge: {
          dataLabels: {
            enabled: true,
            padding: 0,
            x: 0,
          },
          stickyTracking: true,
          rounded: true,
        },
      },
      yAxis: {
        min: 0,
        max: 100,
        lineWidth: 0,
        tickPositions: [],
      },
      dataLabels: {
        overflow: 'none',
        crop: false,
        borderWidth: 0,
        formatter: function () {
          return this.series.name;
        },
        y: 0,
        style: {
          fontSize: '12px',
          fontWeight: 'bold',
          width: '50px',
          textAnchor: 'middle',
        },
      },
  
      series: this.series
    };
  //   this.chartOptions.series = [
  //     {
  //       name: 'Move',
  //       data: [
  //         {
  //           color: Highcharts.getOptions().colors[0],
  //           radius: '112%',
  //           innerRadius: '88%',
  //           y: 450,
  //         },
  //       ],
  //       type: undefined,
  //     },
  //   ];
  //   this.updateFlag = true;
  }

  // public export = (type) => {
  //   switch (type) {
  //     case 'excel':
  //       this.lineChart.chart.downloadXLS();
  //       break;
  //     case 'svg':
  //       this.lineChart.chart.exportChart({
  //         type: 'image/svg+xml',
  //         filename: 'line-chart',
  //       });
  //       break;
  //   }
  // };
}
