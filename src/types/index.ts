export type Habit = {
  id: string;
  title: string;
  points: number;
  icon: string;
  completedDates: string[]; // ISO date strings
};

export type ScheduleStatus = 'pending' | 'completed' | 'failed' | 'missed';

export type Schedule = {
  id: string;
  date: string; // ISO date string (YYYY-MM-DD)
  startTime?: string; // HH:mm
  title: string;
  points: number;
  failPoints: number; // Penalty points
  status: ScheduleStatus;
  targetDuration?: number; // Minutes
  actualStartTime?: number; // Timestamp
};

export type Reward = {
  id: string;
  title: string;
  cost: number;
  icon: string;
};

export type PointLog = {
  id: string;
  type: 'plus' | 'minus';
  amount: number;
  reason: string;
  timestamp: number;
};

export type AppStore = {
  totalPoints: number;
  habits: Habit[];
  schedules: Schedule[];
  rewards: Reward[];
  logs: PointLog[];
  addPoints: (amount: number, reason: string) => void;
  deductPoints: (amount: number, reason: string) => void;
  // ... 其他操作方法将在 store 中实现
};
