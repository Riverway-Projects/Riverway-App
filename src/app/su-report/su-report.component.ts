import { Component, OnInit } from '@angular/core';
import { TrackerApiService } from '../service/tracker-api.service';

const TASK_STATUSES_MSG: Record<string, string> = {
  '-1': 'unassigned',
  0: 'assigned',
  1: 'accepted',
  2: 'completed',
  3: 'in-progress',
  4: 'closed'
};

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
  isSimulation?: boolean;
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
  pickAddr?: string;
  pickAddrLat?: string;
  pickAddrLon?: string;
  taskStatus?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  taskCreator?: string;
  ots?: string;
  otsUrl?: string;
  isBroadcast?: string;
  durationMs?: number | null;
  auditLogs?: string[];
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
  includeSim = false;
  selectedStatus = 'all';
  summary: TaskSummary | null = null;
  userOptions: SuReportUser[] = [];
  taskOptions: TaskRow[] = [];
  filteredTasks: TaskRow[] = [];
  activeTask: TaskRow | null = null;
  readonly statusOptions = [
    { value: 'all', label: 'All statuses' },
    { value: '-1', label: TASK_STATUSES_MSG['-1'] },
    { value: '0', label: TASK_STATUSES_MSG['0'] },
    { value: '1', label: TASK_STATUSES_MSG['1'] },
    { value: '2', label: TASK_STATUSES_MSG['2'] },
    { value: '3', label: TASK_STATUSES_MSG['3'] },
    { value: '4', label: TASK_STATUSES_MSG['4'] }
  ];

  constructor(private trackerApi: TrackerApiService) {}

  ngOnInit(): void {
    this.loadReport();
  }

  loadReport(): void {
    this.loading = true;
    this.errorMessage = '';

    this.trackerApi.getSuReport(this.includeSim).subscribe({
      next: (res: SuReportResponse) => {
        const events = [...(res?.data?.events || [])].sort((a, b) =>
          this.normalizeTimestamp(b.eventCreatedTS) - this.normalizeTimestamp(a.eventCreatedTS)
        );
        this.events = events;
        this.selectedEventId = events.length ? events[0].eventUUID : null;
        this.selectedUserId = 'all';
        this.selectedTaskId = 'all';
        this.selectedStatus = 'all';
        this.refreshFilters();
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load SU report right now.';
        this.loading = false;
      }
    });
  }

  onIncludeSimChange(checked: boolean): void {
    this.includeSim = checked;
    this.loadReport();
  }

  onEventChange(eventUUID: string): void {
    this.selectedEventId = eventUUID;
    this.selectedUserId = 'all';
    this.selectedTaskId = 'all';
    this.selectedStatus = 'all';
    this.refreshFilters();
  }

  onUserChange(userUUID: string): void {
    this.selectedUserId = userUUID;
    this.selectedTaskId = 'all';
    this.selectedStatus = 'all';
    this.refreshFilters();
  }

  onTaskChange(taskId: string): void {
    this.selectedTaskId = taskId;
    this.refreshFilters();
  }

  onStatusChange(status: string): void {
    this.selectedStatus = status;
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

    const sortedTasks = [...baseTasks].sort((a, b) =>
      this.normalizeTimestamp(b.createdAt) - this.normalizeTimestamp(a.createdAt)
    );

    this.taskOptions = sortedTasks;

    let filtered = sortedTasks;

    if (this.selectedStatus !== 'all') {
      filtered = filtered.filter(task => this.normalizeStatus(task.taskStatus) === this.selectedStatus);
    }

    this.filteredTasks = this.selectedTaskId !== 'all'
      ? filtered.filter(task => task.taskId === this.selectedTaskId)
      : filtered;

    this.activeTask = null;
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

  private normalizeTimestamp(ts?: string): number {
    if (!ts) {
      return 0;
    }

    const numeric = Number(ts);
    if (!Number.isNaN(numeric) && numeric > 0) {
      return numeric;
    }

    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  displayStatus(status?: string): string {
    const key = this.normalizeStatus(status);
    return TASK_STATUSES_MSG[key] || status || '—';
  }

  onTaskRowClick(task: TaskRow): void {
    this.activeTask = this.activeTask?.taskId === task.taskId ? null : task;
  }

  formatDurationMinutes(durationMs?: number | null): string {
    const numeric = Number(durationMs);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return '—';
    }

    const minutes = numeric / 60000;
    return `${Math.round(minutes)} min`;
  }

  private normalizeStatus(status?: string | number | null): string {
    if (status === null || status === undefined) {
      return '';
    }

    const key = typeof status === 'number' ? status.toString() : status.toString().trim();
    return key;
  }
}
