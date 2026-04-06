import React, { useState, useEffect } from 'react';
import { useStore } from './store/useStore';
import { 
  Calendar as CalendarIcon, 
  CheckCircle2, 
  ShoppingBag, 
  History, 
  Plus, 
  Clock,
  ChevronRight,
  Trophy,
  CalendarDays,
  Sparkles
} from 'lucide-react';
import { format, addDays, isSameDay, isAfter, setHours } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { Timer } from './components/Timer';
import { Schedule } from './types';
import { initGemini, parseSchedulesWithAI } from './utils/gemini';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'today' | 'calendar' | 'store' | 'stats'>('today');
  // Check for widget mode
  const isWidgetMode = new URLSearchParams(window.location.search).get('mode') === 'widget';
  
  // AI State
  const [aiApiKey, setAiApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
  const [aiInput, setAiInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiPreview, setAiPreview] = useState<any[] | null>(null);

  useEffect(() => {
    if (aiApiKey) {
      initGemini(aiApiKey);
      localStorage.setItem('gemini_api_key', aiApiKey);
    }
  }, [aiApiKey]);

  const handleAiSubmit = async () => {
    if (!aiInput) return;
    setIsAiLoading(true);
    try {
      const results = await parseSchedulesWithAI(aiInput);
      setAiPreview(results);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsAiLoading(false);
    }
  };

  const [activeTimer, setActiveTimer] = useState<Schedule | null>(null);
  const [isManagingHabits, setIsManagingHabits] = useState(false);
  const [isManagingRewards, setIsManagingRewards] = useState(false);
  
  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'habit' | 'reward' | 'schedule'>('habit');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<any>({});
  
  const { 
    totalPoints, habits, toggleHabit, addHabit, updateHabit, deleteHabit,
    schedules, updateScheduleStatus, addSchedule, updateSchedule, deleteSchedule, moveSchedule,
    checkMissedSchedules,
    logs, rewards, redeemReward, addReward, updateReward, deleteReward
  } = useStore();

  useEffect(() => {
    checkMissedSchedules();
  }, []);

  const openModal = (type: 'habit' | 'reward' | 'schedule', data: any = {}, id: string | null = null) => {
    setModalType(type);
    setEditingId(id);
    setFormData(data);
    setModalOpen(true);
  };

  const handleSave = () => {
    if (modalType === 'habit') {
      if (editingId) updateHabit(editingId, formData);
      else addHabit(formData as any);
    } else if (modalType === 'reward') {
      if (editingId) updateReward(editingId, formData);
      else addReward(formData as any);
    } else if (modalType === 'schedule') {
      if (editingId) updateSchedule(editingId, formData);
      else addSchedule(formData as any);
    }
    setModalOpen(false);
  };

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const tomorrowStr = format(addDays(new Date(), 1), 'yyyy-MM-dd');

  // Check if tomorrow's plan is set (Requirement 3)
  const isEvening = isAfter(new Date(), setHours(new Date(), 20));
  const tomorrowSchedules = schedules.filter(s => s.date === tomorrowStr);
  const showPlanningPrompt = isEvening && tomorrowSchedules.length === 0;

  const handleStartTimer = (schedule: Schedule) => {
    if (schedule.status === 'pending') {
      setActiveTimer(schedule);
    }
  };

  const handleQuickAddTomorrow = () => {
    const title = prompt('输入明天的主要安排:');
    if (title) {
      addSchedule({
        title,
        date: tomorrowStr,
        points: 10,
        targetDuration: 30
      });
      // Planning Bonus
      useStore.getState().addPoints(5, '预先规划明天奖励');
    }
  };

  return (
    <div className={`flex flex-col h-screen max-w-md mx-auto bg-background overflow-hidden relative font-sans ${isWidgetMode ? 'bg-transparent' : ''}`}>
      {/* Widget Mode View */}
      {isWidgetMode ? (
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          className="h-screen w-screen flex items-center justify-center p-4 bg-transparent"
        >
          <div className="bg-white/80 backdrop-blur-xl border-2 border-primary/20 p-6 rounded-[2.5rem] shadow-2xl text-center w-full aspect-square flex flex-col items-center justify-center space-y-2">
            <Trophy className="w-8 h-8 text-primary mb-2" />
            <p className="text-[10px] font-black text-primary/60 uppercase tracking-widest">Discipline Points</p>
            <h1 className="text-5xl font-black text-slate-800 tracking-tighter">{totalPoints}</h1>
          </div>
        </motion.div>
      ) : (
        <>
          {/* Edit Modal */}
          <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-[100] flex items-end justify-center px-4 pb-10 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              className="bg-white w-full max-w-sm rounded-3xl p-6 space-y-4 shadow-2xl"
            >
              <h2 className="text-xl font-black text-slate-800">
                {editingId ? '编辑' : '添加'}{modalType === 'habit' ? '习惯' : modalType === 'reward' ? '奖励' : '日程'}
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase">名称</label>
                  <input 
                    type="text" value={formData.title || ''} 
                    onChange={e => setFormData({...formData, title: e.target.value})}
                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                  />
                </div>
                <div className="flex space-x-4">
                  <div className="flex-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">
                      {modalType === 'reward' ? '消耗分数' : '完成奖励'}
                    </label>
                    <input 
                      type="number" value={modalType === 'reward' ? formData.cost : formData.points} 
                      onChange={e => setFormData({...formData, [modalType === 'reward' ? 'cost' : 'points']: parseInt(e.target.value)})}
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                    />
                  </div>
                  {modalType === 'schedule' && (
                    <div className="flex-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">失败扣分</label>
                      <input 
                        type="number" value={formData.failPoints || 0} 
                        onChange={e => setFormData({...formData, failPoints: parseInt(e.target.value)})}
                        className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-secondary/20 transition-all font-bold text-secondary"
                      />
                    </div>
                  )}
                  {modalType === 'habit' || modalType === 'reward' ? (
                    <div className="w-24">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">图标</label>
                      <input 
                        type="text" value={formData.icon || ''} 
                        onChange={e => setFormData({...formData, icon: e.target.value})}
                        className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-center focus:ring-2 focus:ring-primary/20 transition-all text-xl"
                      />
                    </div>
                  ) : null}
                </div>
                
                {modalType === 'schedule' && (
                  <div className="flex space-x-4">
                    <div className="flex-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">开始时间</label>
                      <input 
                        type="time" value={formData.startTime || '09:00'} 
                        onChange={e => setFormData({...formData, startTime: e.target.value})}
                        className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">时长 (分钟)</label>
                      <input 
                        type="number" value={formData.targetDuration || 25} 
                        onChange={e => setFormData({...formData, targetDuration: parseInt(e.target.value)})}
                        className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                      />
                    </div>
                  </div>
                )}
                {modalType === 'schedule' && (
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">日期</label>
                    <input 
                      type="date" value={formData.date || todayStr} 
                      onChange={e => setFormData({...formData, date: e.target.value})}
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-col space-y-3 pt-2">
                <button 
                  onClick={handleSave}
                  className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-lg shadow-primary/25 active:scale-95 transition-transform"
                >
                  保存设置
                </button>
                <div className="flex space-x-3">
                  <button 
                    onClick={() => setModalOpen(false)}
                    className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-bold active:scale-95 transition-transform"
                  >
                    取消
                  </button>
                  {editingId && (
                    <button 
                      onClick={() => {
                        if (confirm('确定要删除吗？')) {
                          if (modalType === 'habit') deleteHabit(editingId);
                          else if (modalType === 'reward') deleteReward(editingId);
                          else if (modalType === 'schedule') deleteSchedule(editingId);
                          setModalOpen(false);
                        }
                      }}
                      className="flex-1 py-4 bg-secondary/10 text-secondary rounded-2xl font-bold active:scale-95 transition-transform"
                    >
                      删除
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Timer Overlay */}
      {activeTimer && (
        <Timer 
          title={activeTimer.title}
          durationMinutes={activeTimer.targetDuration || 30}
          onComplete={() => {
            updateScheduleStatus(activeTimer.id, 'completed');
            setActiveTimer(null);
          }}
          onFail={() => {
            updateScheduleStatus(activeTimer.id, 'failed');
            setActiveTimer(null);
          }}
          onCancel={() => setActiveTimer(null)}
        />
      )}

      {/* Header */}
      <header className="px-6 pt-12 pb-6 flex justify-between items-end bg-white border-b border-slate-100 sticky top-0 z-40">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            {activeTab === 'today' && '今日自律'}
            {activeTab === 'calendar' && '计划日历'}
            {activeTab === 'store' && '积分商店'}
            {activeTab === 'stats' && '成就统计'}
          </h1>
          <p className="text-slate-400 font-semibold">{format(new Date(), 'MM月dd日 EEEE')}</p>
        </div>
        <div className="flex items-center space-x-2 bg-primary/10 px-4 py-2 rounded-2xl border border-primary/20">
          <Trophy className="w-5 h-5 text-primary fill-primary/20" />
          <span className="text-xl font-black text-primary">{totalPoints}</span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto px-6 py-6 pb-28">
        <AnimatePresence mode="wait">
          {activeTab === 'today' && (
            <motion.div 
              key="today" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
              className="space-y-8"
            >
              {/* AI Assistant */}
              <section className="bg-white p-4 rounded-ios shadow-sm border border-primary/10">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-700">AI 智能排程</h3>
                </div>
                <div className="relative">
                  <input 
                    type="text" 
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAiSubmit()}
                    placeholder="输入：明天下午三点阅读一小时奖励30..."
                    className="w-full bg-slate-50 border-none rounded-xl pl-4 pr-12 py-3 text-sm focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                  <button 
                    onClick={handleAiSubmit}
                    disabled={isAiLoading}
                    className="absolute right-2 top-1.5 p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                  >
                    {isAiLoading ? (
                      <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                    ) : (
                      <ChevronRight className="w-5 h-5" />
                    )}
                  </button>
                </div>

                {/* AI Preview */}
                <AnimatePresence>
                  {aiPreview && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      className="mt-4 pt-4 border-t border-slate-100 space-y-3 overflow-hidden"
                    >
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">确认 AI 识别结果</p>
                      {aiPreview.map((item, idx) => (
                        <div key={idx} className="bg-primary/5 p-3 rounded-xl flex justify-between items-center">
                          <div>
                            <p className="text-sm font-bold text-slate-700">{item.title}</p>
                            <p className="text-[10px] text-slate-500">{item.date} {item.startTime} ({item.targetDuration}min)</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-black text-primary">+{item.points} PTS</p>
                            <p className="text-[10px] font-bold text-secondary">-{item.failPoints} PTS</p>
                          </div>
                        </div>
                      ))}
                      <div className="flex space-x-2">
                        <button 
                          onClick={() => setAiPreview(null)}
                          className="flex-1 py-2 text-xs font-bold text-slate-400 bg-slate-100 rounded-lg"
                        >
                          取消
                        </button>
                        <button 
                          onClick={() => {
                            aiPreview.forEach(item => addSchedule(item));
                            setAiPreview(null);
                            setAiInput('');
                          }}
                          className="flex-[2] py-2 text-xs font-bold text-white bg-primary rounded-lg shadow-md shadow-primary/20"
                        >
                          确认存入日程
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>

              {/* Planning Prompt (Requirement 3) */}
              {showPlanningPrompt && (
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                  className="bg-gradient-to-br from-amber-400 to-orange-500 p-5 rounded-ios shadow-lg text-white"
                >
                  <div className="flex items-start justify-between mb-3">
                    <Sparkles className="w-8 h-8 opacity-80" />
                    <span className="bg-white/20 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider">限时奖励</span>
                  </div>
                  <h3 className="font-bold text-lg leading-tight mb-1">规划明天，掌控自律！</h3>
                  <p className="text-white/80 text-xs mb-4">现在设置明天的安排，可额外获得 5 积分奖励。</p>
                  <button 
                    onClick={handleQuickAddTomorrow}
                    className="w-full py-2 bg-white text-orange-500 rounded-lg font-bold text-sm shadow-sm active:scale-95 transition-transform"
                  >
                    立即去规划
                  </button>
                </motion.div>
              )}

              {/* Habits */}
              <section>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-slate-800">每日习惯</h2>
                  <div className="flex items-center space-x-3">
                    {isManagingHabits && (
                      <button 
                        onClick={() => openModal('habit', { title: '', points: 10, icon: '✨' })}
                        className="p-1 bg-primary/10 rounded-full text-primary"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    )}
                    <button 
                      onClick={() => setIsManagingHabits(!isManagingHabits)}
                      className={`text-sm font-bold ${isManagingHabits ? 'text-slate-400' : 'text-primary'}`}
                    >
                      {isManagingHabits ? '确定' : '管理'}
                    </button>
                  </div>
                </div>
                <div className="space-y-3">
                  {habits.map(habit => (
                    <div 
                      key={habit.id} 
                      onClick={() => {
                        if (isManagingHabits) {
                          openModal('habit', habit, habit.id);
                        } else {
                          toggleHabit(habit.id, todayStr);
                        }
                      }}
                      className={`p-4 rounded-ios flex justify-between items-center transition-all cursor-pointer border-2 ${
                        !isManagingHabits && habit.completedDates.includes(todayStr) 
                        ? 'bg-primary/5 border-primary/20' : 'bg-white border-transparent shadow-sm shadow-slate-200/50'
                      } ${isManagingHabits ? 'border-dashed border-primary/30 bg-primary/5' : ''}`}
                    >
                      <div className="flex items-center space-x-4">
                        <span className="text-2xl">{habit.icon}</span>
                        <div>
                          <h3 className="font-bold text-slate-700">{habit.title}</h3>
                          <p className="text-[10px] font-bold text-primary tracking-wide">+{habit.points} POINTS</p>
                        </div>
                      </div>
                      {isManagingHabits ? (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('确定删除该习惯吗？')) deleteHabit(habit.id);
                          }}
                          className="text-secondary text-xs font-bold bg-secondary/10 px-2 py-1 rounded"
                        >
                          删除
                        </button>
                      ) : (
                        <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${
                          habit.completedDates.includes(todayStr) 
                          ? 'bg-primary border-primary text-white scale-110' : 'border-slate-200 text-transparent'
                        }`}>
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* Schedules */}
              <section>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-slate-800">专注安排</h2>
                  <button 
                    onClick={() => openModal('schedule', { title: '', points: 20, targetDuration: 25, date: todayStr })}
                    className="p-1 bg-slate-100 rounded-full text-slate-500"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-3">
                  {schedules.filter(s => s.date === todayStr).length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-ios border-2 border-dashed border-slate-200">
                      <p className="text-slate-400 text-sm">点击上方 + 号添加今日挑战</p>
                    </div>
                  ) : (
                    schedules.filter(s => s.date === todayStr).map(schedule => (
                      <div 
                        key={schedule.id}
                        className={`bg-white p-4 rounded-ios shadow-sm border-2 transition-all ${
                          schedule.status === 'completed' ? 'border-primary/10 opacity-60' : 
                          schedule.status === 'failed' ? 'border-secondary/10 opacity-60' : 'border-transparent active:scale-[0.98]'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex items-center space-x-4 flex-1" onClick={() => handleStartTimer(schedule)}>
                            <div className={`p-3 rounded-2xl ${
                              schedule.status === 'completed' ? 'bg-primary/10 text-primary' : 
                              schedule.status === 'failed' ? 'bg-secondary/10 text-secondary' : 'bg-slate-100 text-slate-400'
                            }`}>
                              {schedule.status === 'completed' ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                            </div>
                            <div>
                              <h3 className="font-bold text-slate-800">{schedule.title}</h3>
                              <div className="flex items-center space-x-2 mt-1">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter bg-slate-100 px-1.5 py-0.5 rounded">
                                  {schedule.targetDuration} MINS
                                </span>
                                <span className={`text-[10px] font-black uppercase ${schedule.status === 'failed' ? 'text-secondary' : 'text-primary'}`}>
                                  {schedule.status === 'failed' ? '-' : '+'}{schedule.points} PTS
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2 mt-2">
                             {schedule.status === 'pending' && (
                               <button 
                                onClick={() => openModal('schedule', schedule, schedule.id)}
                                className="p-1.5 bg-slate-50 text-slate-400 rounded-lg"
                               >
                                 <Plus className="w-4 h-4 rotate-45" /> {/* Use as placeholder for edit icon if lucide-react not available */}
                               </button>
                             )}
                             {schedule.status === 'pending' && <ChevronRight className="w-5 h-5 text-slate-300" />}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </motion.div>
          )}

          {activeTab === 'calendar' && (
            <motion.div 
              key="calendar" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex flex-col h-full -mx-6 -mt-6"
            >
              {/* Date Selector */}
              <div className="bg-white p-4 border-b border-slate-100 px-6">
                 <div className="grid grid-cols-7 gap-1 text-center">
                    {Array.from({length: 7}).map((_, i) => {
                      const d = addDays(new Date(), i - 3);
                      const isToday = isSameDay(d, new Date());
                      return (
                        <div key={i} className={`p-2 rounded-xl transition-all ${isToday ? 'bg-primary text-white shadow-md shadow-primary/30' : 'text-slate-400'}`}>
                          <p className="text-[10px] font-bold uppercase opacity-60">{format(d, 'EEE')}</p>
                          <p className="text-sm font-black">{format(d, 'd')}</p>
                        </div>
                      )
                    })}
                 </div>
              </div>
              
              {/* Timeline View */}
              <div className="flex-1 overflow-y-auto relative bg-slate-50/50">
                <div className="absolute inset-0 pointer-events-none">
                  {Array.from({length: 24}).map((_, i) => (
                    <div key={i} className="h-20 border-b border-slate-100 flex items-start px-2 pt-1">
                      <span className="text-[10px] font-bold text-slate-300 w-8 text-right pr-2">
                        {i.toString().padStart(2, '0')}:00
                      </span>
                    </div>
                  ))}
                </div>

                <div className="ml-10 relative h-[1920px] mr-4"> {/* 24 hours * 80px */}
                  {schedules.filter(s => s.date === todayStr).map(s => {
                    const [hours, minutes] = (s.startTime || '09:00').split(':').map(Number);
                    const top = (hours * 60 + minutes) * (80/60);
                    const height = s.targetDuration * (80/60);
                    
                    return (
                      <motion.div 
                        key={s.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        onClick={() => openModal('schedule', s, s.id)}
                        style={{ 
                          position: 'absolute', 
                          top: `${top}px`, 
                          height: `${height}px`,
                          left: '0',
                          right: '0'
                        }}
                        className={`rounded-xl p-3 shadow-sm border-l-4 overflow-hidden cursor-pointer active:scale-[0.98] transition-all ${
                          s.status === 'completed' ? 'bg-primary/10 border-primary text-primary opacity-60' : 
                          s.status === 'failed' ? 'bg-secondary/10 border-secondary text-secondary opacity-60' : 
                          'bg-white border-primary/40 text-slate-700'
                        }`}
                      >
                        <h4 className="text-xs font-black truncate">{s.title}</h4>
                        <p className="text-[9px] font-bold opacity-60 mt-0.5">{s.startTime} ({s.targetDuration}min)</p>
                      </motion.div>
                    )
                  })}
                </div>
              </div>

              {/* Floating Add Button */}
              <button 
                onClick={() => openModal('schedule', { title: '', points: 20, failPoints: 10, targetDuration: 30, startTime: '09:00', date: todayStr })}
                className="fixed bottom-32 right-8 w-14 h-14 bg-primary text-white rounded-full shadow-2xl flex items-center justify-center active:scale-95 transition-transform z-[60]"
              >
                <Plus className="w-8 h-8" />
              </button>
            </motion.div>
          )}

          {activeTab === 'store' && (
            <motion.div key="store" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
               <div className="flex justify-between items-center space-x-4">
                 <div className="bg-gradient-to-tr from-secondary/80 to-rose-400 p-6 rounded-ios text-white shadow-lg shadow-rose-200 flex-1">
                    <p className="text-xs font-bold opacity-80 uppercase tracking-widest mb-1">可兑换额度</p>
                    <h3 className="text-4xl font-black">{totalPoints} <span className="text-lg opacity-60">PTS</span></h3>
                 </div>
                 <button 
                  onClick={() => setIsManagingRewards(!isManagingRewards)}
                  className={`px-4 py-8 rounded-ios border-2 font-bold transition-all ${isManagingRewards ? 'bg-slate-100 border-slate-200 text-slate-400' : 'bg-white border-transparent text-secondary shadow-sm shadow-slate-200'}`}
                >
                  {isManagingRewards ? '确定' : '管理'}
                </button>
               </div>

              {isManagingRewards && (
                <button 
                  onClick={() => openModal('reward', { title: '', cost: 20, icon: '🎁' })}
                  className="w-full py-4 border-2 border-dashed border-secondary/30 rounded-ios text-secondary font-bold flex items-center justify-center space-x-2 bg-secondary/5"
                >
                  <Plus className="w-5 h-5" />
                  <span>添加新奖励</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-4">
                {rewards.map(reward => (
                  <div 
                    key={reward.id} 
                    onClick={() => {
                      if (isManagingRewards) {
                        openModal('reward', reward, reward.id);
                      }
                    }}
                    className={`bg-white p-5 rounded-ios shadow-sm border-2 text-center space-y-3 transition-all relative ${
                      isManagingRewards ? 'border-dashed border-secondary/30 bg-secondary/5' : 'border-slate-100'
                    }`}
                  >
                    {isManagingRewards && (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('确定删除该奖励吗？')) deleteReward(reward.id);
                        }}
                        className="absolute -top-2 -right-2 w-6 h-6 bg-secondary text-white rounded-full flex items-center justify-center shadow-lg z-10"
                      >
                        <Plus className="w-4 h-4 rotate-45" />
                      </button>
                    )}
                    <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-4xl mx-auto">{reward.icon}</div>
                    <h3 className="font-bold text-slate-800">{reward.title}</h3>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isManagingRewards) redeemReward(reward.id);
                      }}
                      disabled={!isManagingRewards && totalPoints < reward.cost}
                      className={`w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
                        isManagingRewards ? 'bg-slate-100 text-slate-400' :
                        totalPoints >= reward.cost 
                        ? 'bg-secondary text-white shadow-md shadow-secondary/30' 
                        : 'bg-slate-100 text-slate-300'
                      }`}
                    >
                      {isManagingRewards ? '点击修改' : `消耗 ${reward.cost} 分`}
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'stats' && (
            <motion.div key="stats" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-ios p-6 text-white shadow-xl">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-xs font-bold opacity-60 uppercase tracking-widest">当前总积分</p>
                    <h3 className="text-5xl font-black mt-1">{totalPoints}</h3>
                  </div>
                  <Trophy className="w-10 h-10 text-amber-400 opacity-20" />
                </div>
                <div className="space-y-3">
                  <button 
                    onClick={() => {
                      const amount = parseInt(prompt('请输入新的总积分数值:', totalPoints.toString()) || '');
                      if (!isNaN(amount)) {
                        const diff = amount - totalPoints;
                        if (diff > 0) useStore.getState().addPoints(diff, '手动校准积分');
                        else if (diff < 0) useStore.getState().deductPoints(Math.abs(diff), '手动校准积分');
                      }
                    }}
                    className="w-full py-3 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-bold transition-colors border border-white/10"
                  >
                    设置初始积分 / 手动调整
                  </button>
                  <button 
                    onClick={() => {
                      window.open(
                        window.location.href + (window.location.href.includes('?') ? '&' : '?') + 'mode=widget',
                        'DisciplineWidget',
                        'width=220,height=220,resizable=no,scrollbars=no,status=no,menubar=no,toolbar=no'
                      );
                    }}
                    className="w-full py-3 bg-primary/20 hover:bg-primary/30 rounded-xl text-sm font-bold transition-colors border border-primary/20 text-primary-light"
                  >
                    开启桌面小组件 (迷你窗口)
                  </button>
                </div>
              </div>

              {/* Gemini API Key Setting */}
              <div className="bg-white rounded-ios p-6 shadow-sm border border-slate-100">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center">
                  <Sparkles className="w-5 h-5 mr-3 text-primary" /> Gemini AI 设置
                </h3>
                <div className="space-y-3">
                  <p className="text-xs text-slate-400">设置 API Key 后即可开启 AI 智能语音/文字排程功能。</p>
                  <input 
                    type="password" 
                    value={aiApiKey}
                    onChange={(e) => setAiApiKey(e.target.value)}
                    placeholder="粘贴您的 Gemini API Key"
                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                  {aiApiKey && (
                    <p className="text-[10px] font-bold text-primary flex items-center">
                      <CheckCircle2 className="w-3 h-3 mr-1" /> API Key 已保存至本地
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-ios p-6 shadow-sm border border-slate-100">
                <h3 className="font-bold text-slate-800 mb-6 flex items-center">
                  <History className="w-5 h-5 mr-3 text-primary" /> 积分对账单
                </h3>
                <div className="space-y-6">
                  {logs.length === 0 ? (
                     <div className="py-12 text-center text-slate-300 italic text-sm">暂无积分变动记录</div>
                  ) : (
                    logs.map(log => (
                      <div key={log.id} className="flex justify-between items-center group">
                        <div className="flex items-center space-x-4">
                          <div className={`w-2 h-2 rounded-full ${log.type === 'plus' ? 'bg-primary' : 'bg-secondary'}`} />
                          <div>
                            <p className="text-sm font-bold text-slate-700">{log.reason}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase">{format(log.timestamp, 'MMM dd · HH:mm')}</p>
                          </div>
                        </div>
                        <span className={`text-sm font-black ${log.type === 'plus' ? 'text-primary' : 'text-secondary'}`}>
                          {log.type === 'plus' ? '+' : '-'}{log.amount}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/90 backdrop-blur-xl border-t border-slate-100 px-8 py-5 pb-8 flex justify-between items-center z-50 rounded-t-3xl shadow-2xl">
        <NavButton active={activeTab === 'today'} icon={<CheckCircle2 />} label="今日" onClick={() => setActiveTab('today')} />
        <NavButton active={activeTab === 'calendar'} icon={<CalendarIcon />} label="计划" onClick={() => setActiveTab('calendar')} />
        <NavButton active={activeTab === 'store'} icon={<ShoppingBag />} label="商店" onClick={() => setActiveTab('store')} />
        <NavButton active={activeTab === 'stats'} icon={<History />} label="记录" onClick={() => setActiveTab('stats')} />
      </nav>
        </>
      )}
    </div>
  );
};

const NavButton = ({ active, icon, label, onClick }: any) => (
  <button onClick={onClick} className={`flex flex-col items-center space-y-1 transition-all ${active ? 'text-primary scale-110' : 'text-slate-300'}`}>
    {React.cloneElement(icon, { className: 'w-6 h-6' })}
    <span className="text-[9px] font-black uppercase tracking-widest">{label}</span>
  </button>
);

export default App;
