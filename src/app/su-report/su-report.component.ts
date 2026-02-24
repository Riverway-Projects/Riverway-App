import { Component, OnInit } from '@angular/core';
import { TrackerApiService } from '../service/tracker-api.service';

interface SuReportResponse {
  data?: {
    events?: SuReportEvent[];
  };
}

interface SuReportEvent {
  eventName: string;
  eventUUID: string;
  eventCreatedTS?: string;
  eventCreator?: string;
  eventCreatorName?: string;
  otu?: string;
  otuUrl?: string;
  users?: SuReportUser[];
  taskSummary?: TaskSummary;
}

interface SuReportUser {
  userUUID: string;
  userName: string;
  isHost?: boolean;
  tasks?: SuReportTask[];
}

interface SuReportTask {
  taskId: string;
  taskerId?: string;
  eventUUID?: string;
  orderId?: string;
  custName?: string;
  custEmail?: string;
  custMob?: string;
  custAddr?: string;
  custAddrLat?: string;
  custAddrLon?: string;
  taskStatus?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  taskCreator?: string;
  ots?: string;
  otsUrl?: string;
  isBroadcast?: string;
  durationMs?: number | null;
}

interface TaskSummary {
  total?: number;
  accepted?: number;
  completed?: number;
  inProgress?: number;
  closed?: number;
  assigned?: number;
  unassigned?: number;
  totalDurationMs?: number;
  durationCount?: number;
  averageDurationMs?: number | null;
}

interface TaskRow extends SuReportTask {
  ownerUUID?: string;
  ownerName?: string;
  eventName?: string;
}

@Component({
  selector: 'app-su-report',
  templateUrl: './su-report.component.html',
  styleUrls: ['./su-report.component.scss']
})
export class SuReportComponent implements OnInit {
  loading = false;
  errorMessage = '';
  events: SuReportEvent[] = [];
  currentEvent: SuReportEvent | null = null;
  selectedEventId: string | null = null;
  selectedUserId = 'all';
  selectedTaskId = 'all';
  summary: TaskSummary | null = null;
  userOptions: SuReportUser[] = [];
  taskOptions: TaskRow[] = [];
  filteredTasks: TaskRow[] = [];

  constructor(private trackerApi: TrackerApiService) {}

  ngOnInit(): void {
    this.loadReport();
  }

  loadReport(): void {
    this.loading = true;
    this.errorMessage = '';

    this.trackerApi.getSuReport().subscribe({
      next: (res: SuReportResponse) => {
        const events = res?.data?.events || [];
        this.events = events;
        this.selectedEventId = events.length ? events[0].eventUUID : null;
        this.selectedUserId = 'all';
        this.selectedTaskId = 'all';
        this.refreshFilters();
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load SU report right now.';
        this.loading = false;
      }
    });
  }

  onEventChange(eventUUID: string): void {
    this.selectedEventId = eventUUID;
    this.selectedUserId = 'all';
    this.selectedTaskId = 'all';
    this.refreshFilters();
  }

  onUserChange(userUUID: string): void {
    this.selectedUserId = userUUID;
    this.selectedTaskId = 'all';
    this.refreshFilters();
  }

  onTaskChange(taskId: string): void {
    this.selectedTaskId = taskId;
    this.refreshFilters();
  }

  refreshFilters(): void {
    const currentEvent = this.events.find(event => event.eventUUID === this.selectedEventId) || null;
    this.currentEvent = currentEvent;
    this.summary = currentEvent?.taskSummary || null;
    this.userOptions = currentEvent?.users || [];

    const baseTasks: TaskRow[] = [];

    if (currentEvent?.users?.length) {
      currentEvent.users.forEach(user => {
        if (this.selectedUserId === 'all' || user.userUUID === this.selectedUserId) {
          (user.tasks || []).forEach(task =>
            baseTasks.push({
              ...task,
              ownerUUID: user.userUUID,
              ownerName: user.userName,
              eventName: currentEvent.eventName
            })
          );
        }
      });
    }

    this.taskOptions = baseTasks;

    this.filteredTasks = this.selectedTaskId !== 'all'
      ? baseTasks.filter(task => task.taskId === this.selectedTaskId)
      : baseTasks;
  }

  formatTimestamp(ts?: string): string {
    if (!ts) {
      return '—';
    }

    const parsed = Number(ts);
    if (!parsed) {
      return ts;
    }

    return new Date(parsed).toLocaleString();
  }

  displayStatus(status?: string): string {
    return status || '—';
  }
}
