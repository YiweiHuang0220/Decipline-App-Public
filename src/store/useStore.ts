import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Habit, Schedule, Reward, PointLog } from '../types';
import { isBefore, parseISO, startOfDay, format } from 'date-fns';

interface AppState {
  totalPoints: number;
  habits: Habit[];
  schedules: Schedule[];
  rewards: Reward[];
  logs: PointLog[];

  // Points
  addPoints: (amount: number, reason: string) => void;
  deductPoints: (amount: number, reason: string) => void;

  // Habits
  addHabit: (habit: Omit<Habit, 'id' | 'completedDates'>) => void;
  updateHabit: (id: string, habit: Partial<Omit<Habit, 'id' | 'completedDates'>>) => void;
  toggleHabit: (id: string, date: string) => void;
  deleteHabit: (id: string) => void;

  // Schedules
  addSchedule: (schedule: Omit<Schedule, 'id' | 'status'>) => void;
  updateScheduleStatus: (id: string, status: Schedule['status']) => void;
  updateSchedule: (id: string, schedule: Partial<Omit<Schedule, 'id'>>) => void;
  moveSchedule: (id: string, newDate: string) => void;
  deleteSchedule: (id: string) => void;
  checkMissedSchedules: () => void;

  // Rewards
  addReward: (reward: Omit<Reward, 'id'>) => void;
  updateReward: (id: string, reward: Partial<Omit<Reward, 'id'>>) => void;
  deleteReward: (id: string) => void;
  redeemReward: (id: string) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      totalPoints: 0,
      habits: [
        { id: '1', title: '早起 (8:00前)', points: 10, icon: '🌅', completedDates: [] },
        { id: '2', title: '阅读 30 分钟', points: 5, icon: '📖', completedDates: [] },
        { id: '3', title: '运动 20 分钟', points: 15, icon: '🏃', completedDates: [] },
      ],
      schedules: [],
      rewards: [
        { id: '1', title: '看一集动漫', cost: 20, icon: '📺' },
        { id: '2', title: '喝一杯奶茶', cost: 30, icon: '🧋' },
        { id: '3', title: '玩游戏 1 小时', cost: 50, icon: '🎮' },
      ],
      logs: [],

      addPoints: (amount, reason) => set((state) => ({
        totalPoints: state.totalPoints + amount,
        logs: [{
          id: Math.random().toString(36).substr(2, 9),
          type: 'plus',
          amount,
          reason,
          timestamp: Date.now()
        }, ...state.logs].slice(0, 100)
      })),

      deductPoints: (amount, reason) => set((state) => ({
        totalPoints: state.totalPoints - amount,
        logs: [{
          id: Math.random().toString(36).substr(2, 9),
          type: 'minus',
          amount,
          reason,
          timestamp: Date.now()
        }, ...state.logs].slice(0, 100)
      })),

      addHabit: (habit) => set((state) => ({
        habits: [...state.habits, { ...habit, id: Math.random().toString(36).substr(2, 9), completedDates: [] }]
      })),

      updateHabit: (id, habit) => set((state) => ({
        habits: state.habits.map(h => h.id === id ? { ...h, ...habit } : h)
      })),

      toggleHabit: (id, date) => {
        const { habits, addPoints, deductPoints } = get();
        const habit = habits.find(h => h.id === id);
        if (!habit) return;

        const isCompleted = habit.completedDates.includes(date);
        const newCompletedDates = isCompleted 
          ? habit.completedDates.filter(d => d !== date)
          : [...habit.completedDates, date];

        if (isCompleted) {
          deductPoints(habit.points, `取消习惯: ${habit.title}`);
        } else {
          addPoints(habit.points, `完成习惯: ${habit.title}`);
        }

        set((state) => ({
          habits: state.habits.map(h => h.id === id ? { ...h, completedDates: newCompletedDates } : h)
        }));
      },

      deleteHabit: (id) => set((state) => ({
        habits: state.habits.filter(h => h.id !== id)
      })),

      addSchedule: (schedule) => set((state) => ({
        schedules: [...state.schedules, { ...schedule, id: Math.random().toString(36).substr(2, 9), status: 'pending' }]
      })),

      updateScheduleStatus: (id, status) => {
        const { schedules, addPoints, deductPoints } = get();
        const schedule = schedules.find(s => s.id === id);
        if (!schedule) return;

        if (status === 'completed') {
          addPoints(schedule.points, `按时完成: ${schedule.title}`);
        } else if (status === 'failed' || status === 'missed') {
          deductPoints(schedule.failPoints || schedule.points, `未完成扣分: ${schedule.title}`);
        }

        set((state) => ({
          schedules: state.schedules.map(s => s.id === id ? { ...s, status } : s)
        }));
      },

      updateSchedule: (id, schedule) => set((state) => ({
        schedules: state.schedules.map(s => s.id === id ? { ...s, ...schedule } : s)
      })),

      moveSchedule: (id, newDate) => set((state) => ({
        schedules: state.schedules.map(s => s.id === id ? { ...s, date: newDate } : s)
      })),

      deleteSchedule: (id) => set((state) => ({
        schedules: state.schedules.filter(s => s.id !== id)
      })),

      checkMissedSchedules: () => {
        const { schedules, updateScheduleStatus } = get();
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        
        schedules.forEach(s => {
          if (s.status === 'pending' && s.date < todayStr) {
            updateScheduleStatus(s.id, 'missed');
          }
        });
      },

      addReward: (reward) => set((state) => ({
        rewards: [...state.rewards, { ...reward, id: Math.random().toString(36).substr(2, 9) }]
      })),

      updateReward: (id, reward) => set((state) => ({
        rewards: state.rewards.map(r => r.id === id ? { ...r, ...reward } : r)
      })),

      deleteReward: (id) => set((state) => ({
        rewards: state.rewards.filter(r => r.id !== id)
      })),

      redeemReward: (id) => {
        const { rewards, totalPoints, deductPoints } = get();
        const reward = rewards.find(r => r.id === id);
        if (!reward || totalPoints < reward.cost) return;

        deductPoints(reward.cost, `兑换奖励: ${reward.title}`);
      },
    }),
    {
      name: 'discipline-points-storage',
    }
  )
);
