import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bell, 
  Plus, 
  Trash2, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Send, 
  Edit3, 
  X, 
  Sparkles, 
  Smartphone, 
  Repeat,
  Droplets,
  ShieldAlert,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { 
  CustomNotification, 
  getCustomNotifications, 
  addCustomNotification, 
  updateCustomNotification, 
  deleteCustomNotification, 
  toggleCustomNotification, 
  getNotificationPermission, 
  requestNotificationPermission, 
  sendTestNotification, 
  triggerNotificationNow,
  scheduleClosedAppTest,
  isNotificationSupported
} from '../services/notificationService';

interface CustomNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: 'dark' | 'light';
  onNavigateTab?: (tab: string) => void;
}

const MODULE_OPTIONS = [
  { id: 'dashboard', name: 'Dashboard' },
  { id: 'daily-log', name: 'Daily Log' },
  { id: 'habit-tracker', name: 'Habit Tracker' },
  { id: 'challenges', name: 'Challenges' },
  { id: 'planning', name: 'Planning' },
  { id: 'wealth', name: 'Wealth' },
  { id: 'rulebook', name: 'Rulebook' },
  { id: 'knowledge-vault', name: 'Knowledge Vault' },
  { id: 'notepad', name: 'Notepad' }
];

const PRESETS: Array<{
  title: string;
  message: string;
  scheduleType: 'time' | 'interval';
  time?: string;
  startTime?: string;
  endTime?: string;
  intervalMinutes?: number;
  targetTab: string;
  frequency: 'daily' | 'weekdays' | 'weekends' | 'once';
}> = [
  {
    title: '💧 Drink Water Reminder',
    message: 'Time to drink a full glass of water, fix posture, and take 3 deep breaths!',
    scheduleType: 'interval',
    startTime: '08:00',
    endTime: '21:00',
    intervalMinutes: 30,
    targetTab: 'habit-tracker',
    frequency: 'daily'
  },
  {
    title: '🚶 Hourly Movement & Stretch',
    message: 'Stand up, look into the distance, and stretch your back for 60 seconds.',
    scheduleType: 'interval',
    startTime: '09:00',
    endTime: '18:00',
    intervalMinutes: 60,
    targetTab: 'habit-tracker',
    frequency: 'weekdays'
  },
  {
    title: '🌅 Morning Kickoff',
    message: 'Review your primary 3 strategic tasks and start your habits for today.',
    scheduleType: 'time',
    time: '08:00',
    targetTab: 'dashboard',
    frequency: 'daily'
  },
  {
    title: '🌙 Night Reflection & Score',
    message: 'Score today, log your victories, and plan tomorrow before sleeping.',
    scheduleType: 'time',
    time: '21:30',
    targetTab: 'daily-log',
    frequency: 'daily'
  }
];

export function CustomNotificationModal({ 
  isOpen, 
  onClose, 
  theme = 'dark',
  onNavigateTab 
}: CustomNotificationModalProps) {
  const [notifications, setNotifications] = useState<CustomNotification[]>([]);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSupported, setIsSupported] = useState(true);
  const [testSent, setTestSent] = useState(false);
  const [delayedCountdown, setDelayedCountdown] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showClosedAppGuide, setShowClosedAppGuide] = useState(false);

  // Form State
  const [formScheduleType, setFormScheduleType] = useState<'time' | 'interval'>('interval');
  const [formTitle, setFormTitle] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formTime, setFormTime] = useState('08:00');
  const [formStartTime, setFormStartTime] = useState('08:00');
  const [formEndTime, setFormEndTime] = useState('21:00');
  const [formIntervalMinutes, setFormIntervalMinutes] = useState(30);
  const [formFrequency, setFormFrequency] = useState<'daily' | 'weekdays' | 'weekends' | 'once'>('daily');
  const [formTab, setFormTab] = useState('habit-tracker');
  const [formIcon, setFormIcon] = useState('/notification-icon.png');
  const [formImage, setFormImage] = useState('/notification-banner.jpg');
  const [customImageInput, setCustomImageInput] = useState('');

  const refreshList = () => {
    setNotifications(getCustomNotifications());
    setPermission(getNotificationPermission());
    setIsSupported(isNotificationSupported());
  };

  useEffect(() => {
    if (isOpen) {
      refreshList();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleUpdate = () => {
      setNotifications(getCustomNotifications());
    };
    window.addEventListener('lifeos:notifications_updated', handleUpdate);
    return () => window.removeEventListener('lifeos:notifications_updated', handleUpdate);
  }, []);

  const handleRequestPermission = async () => {
    const res = await requestNotificationPermission();
    setPermission(res);
    if (res === 'granted') {
      await sendTestNotification('🎉 Notifications Enabled!', 'You will now receive your scheduled reminders.');
    }
  };

  const handleSendTest = async () => {
    setTestSent(true);
    await sendTestNotification(
      '🔔 Life-OS Test Alert', 
      'Rich image banner & glowing "A" icon working on your phone!',
      'dashboard',
      '/notification-icon.png',
      '/notification-banner.jpg'
    );
    setTimeout(() => setTestSent(false), 2500);
  };

  const handleStartDelayedTest = async () => {
    const ok = await scheduleClosedAppTest(10);
    if (ok) {
      setDelayedCountdown(10);
      const timer = setInterval(() => {
        setDelayedCountdown((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(timer);
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  const handleOpenAddForm = (defaultToInterval = false) => {
    setEditingId(null);
    if (defaultToInterval) {
      setFormScheduleType('interval');
      setFormTitle('💧 Drink Water Reminder');
      setFormMessage('Time to drink a full glass of water and stretch!');
      setFormStartTime('08:00');
      setFormEndTime('21:00');
      setFormIntervalMinutes(30);
      setFormTab('habit-tracker');
    } else {
      setFormScheduleType('time');
      setFormTitle('Daily Log Reminder');
      setFormMessage('Time to record your daily achievements and score your day.');
      setFormTime('21:30');
      setFormTab('daily-log');
    }
    setFormIcon('/notification-icon.png');
    setFormImage('/notification-banner.jpg');
    setCustomImageInput('');
    setFormFrequency('daily');
    setShowForm(true);
  };

  const handleOpenEditForm = (item: CustomNotification) => {
    setEditingId(item.id);
    setFormScheduleType(item.scheduleType || 'time');
    setFormTitle(item.title);
    setFormMessage(item.message);
    setFormTime(item.time || '08:00');
    setFormStartTime(item.startTime || '08:00');
    setFormEndTime(item.endTime || '21:00');
    setFormIntervalMinutes(item.intervalMinutes || 30);
    setFormFrequency(item.frequency);
    setFormTab(item.targetTab);
    setFormIcon(item.icon || '/notification-icon.png');
    const img = item.image || '/notification-banner.jpg';
    setFormImage(img);
    setCustomImageInput(!['/notification-banner.jpg', '/notification-mountain.jpg', '/notification-a.png', ''].includes(img) ? img : '');
    setShowForm(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formMessage.trim()) return;

    const chosenImg = customImageInput.trim() ? customImageInput.trim() : formImage;

    const payload = {
      title: formTitle.trim(),
      message: formMessage.trim(),
      scheduleType: formScheduleType,
      time: formScheduleType === 'time' ? formTime : formStartTime,
      startTime: formStartTime,
      endTime: formEndTime,
      intervalMinutes: formIntervalMinutes,
      frequency: formFrequency,
      targetTab: formTab,
      icon: formIcon,
      image: chosenImg
    };

    if (editingId) {
      updateCustomNotification(editingId, payload);
    } else {
      addCustomNotification({
        ...payload,
        enabled: true
      });
    }

    setShowForm(false);
    setEditingId(null);
    refreshList();
  };

  const handleApplyPreset = (preset: typeof PRESETS[0]) => {
    addCustomNotification({
      title: preset.title,
      message: preset.message,
      scheduleType: preset.scheduleType,
      time: preset.time || preset.startTime || '08:00',
      startTime: preset.startTime || '08:00',
      endTime: preset.endTime || '21:00',
      intervalMinutes: preset.intervalMinutes || 30,
      frequency: preset.frequency,
      targetTab: preset.targetTab,
      icon: '/notification-icon.png',
      image: preset.title.includes('Night') ? '/notification-mountain.jpg' : '/notification-banner.jpg',
      enabled: true
    });
    refreshList();
  };

  const handleTestSpecific = async (item: CustomNotification) => {
    await triggerNotificationNow({
      title: item.title,
      message: item.message,
      targetTab: item.targetTab,
      icon: item.icon,
      image: item.image
    });
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 15 }}
          className={`relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl shadow-2xl border overflow-hidden z-10 transition-colors ${
            theme === 'dark' 
              ? 'bg-zinc-900 border-white/10 text-zinc-100' 
              : 'bg-white border-zinc-200 text-zinc-900'
          }`}
        >
          {/* Header */}
          <div className={`p-5 sm:p-6 border-b flex items-center justify-between shrink-0 ${
            theme === 'dark' ? 'border-white/5 bg-zinc-900/60' : 'border-zinc-100 bg-zinc-50/60'
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center shadow-inner">
                <Bell size={20} className="animate-pulse" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold tracking-tight flex items-center gap-2">
                  Custom & Interval Notifications
                  <span className="text-xs px-2 py-0.5 rounded-full font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    Background Ready
                  </span>
                </h2>
                <p className="text-xs text-zinc-500">
                  Exact times & recurring intervals (e.g. Drink water every 30 mins)
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                theme === 'dark' ? 'hover:bg-white/10 text-zinc-400' : 'hover:bg-zinc-100 text-zinc-500'
              }`}
            >
              <X size={20} />
            </button>
          </div>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
            {/* Permission & Status Card */}
            <div className={`p-4 rounded-2xl border transition-all ${
              permission === 'granted'
                ? theme === 'dark' 
                  ? 'bg-emerald-950/20 border-emerald-500/30' 
                  : 'bg-emerald-50 border-emerald-200'
                : permission === 'denied'
                ? theme === 'dark'
                  ? 'bg-rose-950/20 border-rose-500/30'
                  : 'bg-rose-50 border-rose-200'
                : theme === 'dark'
                ? 'bg-amber-950/20 border-amber-500/30'
                : 'bg-amber-50 border-amber-200'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 shrink-0">
                    {permission === 'granted' ? (
                      <CheckCircle2 size={20} className="text-emerald-400" />
                    ) : permission === 'denied' ? (
                      <AlertCircle size={20} className="text-rose-400" />
                    ) : (
                      <Bell size={20} className="text-amber-400" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">
                        {permission === 'granted'
                          ? 'Phone Notifications Allowed'
                          : permission === 'denied'
                          ? 'Notifications Blocked in Browser'
                          : 'Notification Permission Needed'}
                      </span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${
                        permission === 'granted'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : permission === 'denied'
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {permission}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                      {permission === 'granted'
                        ? 'Your device is configured to receive custom interval & time push alerts.'
                        : permission === 'denied'
                        ? 'Permission was blocked. Open phone browser settings and allow notifications for this site.'
                        : 'Allow notifications so Life-OS can ping your phone at your scheduled times.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center flex-wrap">
                  {permission !== 'granted' ? (
                    <button
                      type="button"
                      onClick={handleRequestPermission}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-black shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Bell size={14} />
                      Enable on Device
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleSendTest}
                        disabled={testSent}
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono font-medium transition-all flex items-center gap-1.5 cursor-pointer border ${
                          testSent
                            ? 'bg-emerald-500 text-black border-transparent font-bold'
                            : theme === 'dark'
                            ? 'bg-white/5 hover:bg-white/10 text-zinc-200 border-white/10'
                            : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200 shadow-xs'
                        }`}
                      >
                        {testSent ? (
                          <>
                            <CheckCircle2 size={13} />
                            <span>Sent to Phone!</span>
                          </>
                        ) : (
                          <>
                            <Send size={13} />
                            <span>Test Now</span>
                          </>
                        )}
                      </button>

                      {/* Closed-App 10s Test */}
                      <button
                        type="button"
                        onClick={handleStartDelayedTest}
                        disabled={delayedCountdown !== null}
                        title="Click, then immediately close or minimize app to test lock-screen notification"
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono font-medium transition-all flex items-center gap-1.5 cursor-pointer border ${
                          delayedCountdown !== null
                            ? 'bg-amber-500 text-black font-bold animate-pulse'
                            : theme === 'dark'
                            ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/20'
                            : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                        }`}
                      >
                        <Smartphone size={13} />
                        <span>
                          {delayedCountdown !== null
                            ? `Close App Now (${delayedCountdown}s)`
                            : 'Test in 10s (Close App)'}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Notification List Section Header & Quick Add Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-mono uppercase tracking-wider font-semibold text-zinc-400">
                  Active Alerts ({notifications.length})
                </h3>
                <span className="text-xs text-zinc-500">
                  Includes specific time and repeating interval reminders
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenAddForm(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-400 transition-all cursor-pointer shadow-xs active:scale-95"
                >
                  <Repeat size={13} />
                  <span>+ Recurring Interval</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAddForm(false)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white text-black hover:bg-zinc-200 transition-all cursor-pointer shadow-md active:scale-95"
                >
                  <Plus size={14} />
                  <span>+ Specific Time</span>
                </button>
              </div>
            </div>

            {/* Add / Edit Form Modal Sub-panel */}
            <AnimatePresence>
              {showForm && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <form
                    onSubmit={handleSaveForm}
                    className={`p-5 rounded-2xl border space-y-4 ${
                      theme === 'dark' 
                        ? 'bg-black/40 border-amber-500/30 shadow-lg shadow-black/40' 
                        : 'bg-zinc-50 border-amber-500/30 shadow-md'
                    }`}
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-zinc-500/10">
                      <div className="flex items-center gap-2">
                        <Clock size={16} className="text-amber-400" />
                        <span className="text-sm font-bold">
                          {editingId ? 'Edit Notification' : 'Create New Notification'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowForm(false)}
                        className="text-xs text-zinc-500 hover:text-zinc-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    {/* Schedule Type Toggle: Interval vs Specific Time */}
                    <div>
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                        Schedule Mode
                      </label>
                      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-zinc-800/40 border border-white/5">
                        <button
                          type="button"
                          onClick={() => setFormScheduleType('interval')}
                          className={`py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            formScheduleType === 'interval'
                              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold shadow-xs'
                              : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <Repeat size={14} />
                          <span>Recurring Interval (e.g. Every 30 mins)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormScheduleType('time')}
                          className={`py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            formScheduleType === 'time'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold shadow-xs'
                              : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <Clock size={14} />
                          <span>Specific Time (e.g. 21:30)</span>
                        </button>
                      </div>
                    </div>

                    {/* Schedule Mode Conditional Fields */}
                    {formScheduleType === 'interval' ? (
                      <div className="p-4 rounded-xl border border-cyan-500/20 bg-cyan-950/10 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {/* Start Time */}
                          <div>
                            <label className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 block mb-1">
                              Start Time (Morning)
                            </label>
                            <input
                              type="time"
                              value={formStartTime}
                              onChange={(e) => setFormStartTime(e.target.value)}
                              required
                              className={`w-full px-3 py-2 rounded-xl border font-mono font-bold text-sm ${
                                theme === 'dark' ? 'bg-zinc-800 border-white/10 text-white' : 'bg-white border-zinc-300'
                              }`}
                            />
                          </div>

                          {/* End Time */}
                          <div>
                            <label className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 block mb-1">
                              End Time (Evening)
                            </label>
                            <input
                              type="time"
                              value={formEndTime}
                              onChange={(e) => setFormEndTime(e.target.value)}
                              required
                              className={`w-full px-3 py-2 rounded-xl border font-mono font-bold text-sm ${
                                theme === 'dark' ? 'bg-zinc-800 border-white/10 text-white' : 'bg-white border-zinc-300'
                              }`}
                            />
                          </div>

                          {/* Interval Minutes */}
                          <div>
                            <label className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 block mb-1">
                              Repeat Every (Mins)
                            </label>
                            <input
                              type="number"
                              min="5"
                              max="480"
                              step="5"
                              value={formIntervalMinutes}
                              onChange={(e) => setFormIntervalMinutes(Number(e.target.value))}
                              required
                              className={`w-full px-3 py-2 rounded-xl border font-mono font-bold text-sm ${
                                theme === 'dark' ? 'bg-zinc-800 border-white/10 text-white' : 'bg-white border-zinc-300'
                              }`}
                            />
                          </div>
                        </div>

                        {/* Quick Interval Duration Chips */}
                        <div className="flex items-center gap-1.5 flex-wrap pt-1">
                          <span className="text-[10px] font-mono text-zinc-500">Presets:</span>
                          {[15, 30, 45, 60, 90, 120].map((mins) => (
                            <button
                              key={mins}
                              type="button"
                              onClick={() => setFormIntervalMinutes(mins)}
                              className={`text-[10px] font-mono px-2 py-0.5 rounded-lg border transition-all cursor-pointer ${
                                formIntervalMinutes === mins
                                  ? 'bg-cyan-500/25 border-cyan-500/50 text-cyan-300 font-bold'
                                  : 'bg-white/5 border-white/5 text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                            </button>
                          ))}
                        </div>

                        <p className="text-[11px] text-cyan-300/80 leading-relaxed font-mono">
                          ℹ️ Will alert every {formIntervalMinutes} mins from {formStartTime} to {formEndTime} (e.g. {formStartTime}, {String(Number(formStartTime.split(':')[0]) + Math.floor(formIntervalMinutes / 60)).padStart(2, '0')}:{String((Number(formStartTime.split(':')[1]) + formIntervalMinutes) % 60).padStart(2, '0')}...)
                        </p>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-950/10 space-y-3">
                        <div>
                          <label className="text-[11px] font-mono uppercase tracking-wider text-amber-400 block mb-1">
                            Exact Reminder Time (24h)
                          </label>
                          <input
                            type="time"
                            value={formTime}
                            onChange={(e) => setFormTime(e.target.value)}
                            required
                            className={`w-full max-w-xs px-3 py-2 rounded-xl border font-mono font-bold text-sm ${
                              theme === 'dark' ? 'bg-zinc-800 border-white/10 text-white' : 'bg-white border-zinc-300'
                            }`}
                          />
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-mono text-zinc-500">Quick:</span>
                          {['08:00', '12:30', '18:00', '21:30'].map((presetTime) => (
                            <button
                              key={presetTime}
                              type="button"
                              onClick={() => setFormTime(presetTime)}
                              className={`text-[10px] font-mono px-2 py-0.5 rounded-lg border transition-all cursor-pointer ${
                                formTime === presetTime
                                  ? 'bg-amber-500/25 border-amber-500/50 text-amber-300 font-bold'
                                  : 'bg-white/5 border-white/5 text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              {presetTime}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Frequency */}
                      <div>
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1">
                          Frequency
                        </label>
                        <select
                          value={formFrequency}
                          onChange={(e) => setFormFrequency(e.target.value as any)}
                          className={`w-full px-3 py-2 rounded-xl border text-sm font-medium transition-all ${
                            theme === 'dark' ? 'bg-zinc-800/80 border-white/10 text-white' : 'bg-white border-zinc-300 text-zinc-900'
                          }`}
                        >
                          <option value="daily">Everyday (Daily)</option>
                          <option value="weekdays">Weekdays Only (Mon - Fri)</option>
                          <option value="weekends">Weekends Only (Sat - Sun)</option>
                          <option value="once">Once (Does not repeat)</option>
                        </select>
                      </div>

                      {/* Target Module Link */}
                      <div>
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1">
                          Opens Module On Tap
                        </label>
                        <select
                          value={formTab}
                          onChange={(e) => setFormTab(e.target.value)}
                          className={`w-full px-3 py-2 rounded-xl border text-sm font-medium ${
                            theme === 'dark' ? 'bg-zinc-800/80 border-white/10 text-white' : 'bg-white border-zinc-300 text-zinc-900'
                          }`}
                        >
                          {MODULE_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Notification Title */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
                          Notification Title
                        </label>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setFormTitle('💧 Drink Water Reminder');
                              setFormMessage('Time to drink a fresh glass of water and stretch!');
                            }}
                            className="text-[10px] font-mono text-cyan-400 hover:underline cursor-pointer"
                          >
                            + Water Template
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        placeholder="e.g. 💧 Drink Water Reminder"
                        required
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/50 ${
                          theme === 'dark'
                            ? 'bg-zinc-800/80 border-white/10 text-white placeholder-zinc-500'
                            : 'bg-white border-zinc-300 text-zinc-900 placeholder-zinc-400'
                        }`}
                      />
                    </div>

                    {/* Custom Message / Body */}
                    <div>
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1">
                        Custom Message (Body)
                      </label>
                      <textarea
                        rows={2}
                        value={formMessage}
                        onChange={(e) => setFormMessage(e.target.value)}
                        placeholder="e.g. Drink a glass of water, fix your posture, and take 3 deep breaths!"
                        required
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/50 resize-none ${
                          theme === 'dark'
                            ? 'bg-zinc-800/80 border-white/10 text-white placeholder-zinc-500'
                            : 'bg-white border-zinc-300 text-zinc-900 placeholder-zinc-400'
                        }`}
                      />
                    </div>

                    {/* Visual Customization: Icon & Banner Image */}
                    <div className="pt-2 border-t border-white/5 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-mono uppercase tracking-wider text-amber-400 font-semibold flex items-center gap-1.5">
                          <span>Notification Visuals (Icon & Banner)</span>
                        </label>
                        <span className="text-[10px] text-zinc-500 font-mono">Replaces boring plain square</span>
                      </div>

                      {/* Icon Style Selector */}
                      <div>
                        <span className="text-[11px] font-mono text-zinc-400 block mb-1.5">
                          1. App Icon / Avatar
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setFormIcon('/notification-icon.png')}
                            className={`p-2 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                              formIcon === '/notification-icon.png'
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 font-bold'
                                : 'bg-zinc-800/40 border-white/5 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            <img src="/notification-icon.png" alt="A" className="w-7 h-7 rounded-lg object-cover shadow-sm" />
                            <div className="text-left">
                              <div className="text-xs font-bold">Glowing Letter "A"</div>
                              <div className="text-[9px] text-zinc-500">Custom Stylized Icon</div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setFormIcon('/profile.png')}
                            className={`p-2 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                              formIcon === '/profile.png'
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 font-bold'
                                : 'bg-zinc-800/40 border-white/5 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            <img src="/profile.png" alt="Profile" className="w-7 h-7 rounded-lg object-cover shadow-sm" />
                            <div className="text-left">
                              <div className="text-xs font-bold">Profile Photo</div>
                              <div className="text-[9px] text-zinc-500">Personal Avatar</div>
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* Rich Banner Image Selector */}
                      <div>
                        <span className="text-[11px] font-mono text-zinc-400 block mb-1.5">
                          2. Notification Card Banner Image
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {[
                            { id: '/notification-banner.jpg', name: 'Cosmic Galaxy', src: '/notification-banner.jpg' },
                            { id: '/notification-mountain.jpg', name: 'Kaizen Mountain', src: '/notification-mountain.jpg' },
                            { id: '/notification-a.png', name: 'Letter "A"', src: '/notification-a.png' },
                            { id: '', name: 'No Banner', src: '' }
                          ].map((b) => {
                            const isSelected = (!customImageInput && formImage === b.id) || (b.id === '' && formImage === '' && !customImageInput);
                            return (
                              <button
                                key={b.name}
                                type="button"
                                onClick={() => {
                                  setFormImage(b.id);
                                  setCustomImageInput('');
                                }}
                                className={`p-1.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer text-center ${
                                  isSelected
                                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 font-bold ring-1 ring-amber-500/30'
                                    : 'bg-zinc-800/40 border-white/5 text-zinc-400 hover:text-zinc-200'
                                }`}
                              >
                                {b.src ? (
                                  <img src={b.src} alt={b.name} className="w-full h-12 rounded-lg object-cover shadow-sm" />
                                ) : (
                                  <div className="w-full h-12 rounded-lg bg-zinc-800/60 flex items-center justify-center text-xs text-zinc-500">
                                    Compact
                                  </div>
                                )}
                                <span className="text-[10px] truncate max-w-full">{b.name}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Custom Image Input */}
                        <div className="mt-2">
                          <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block mb-1">
                            Or Use Your Own Image (URL or file in /public/):
                          </label>
                          <input
                            type="text"
                            value={customImageInput}
                            onChange={(e) => setCustomImageInput(e.target.value)}
                            placeholder="e.g. /my-custom-photo.jpg or https://images.unsplash.com/..."
                            className={`w-full px-3 py-1.5 rounded-xl border text-xs font-mono ${
                              theme === 'dark' ? 'bg-zinc-800/80 border-white/10 text-white' : 'bg-white border-zinc-300 text-zinc-900'
                            }`}
                          />
                          <p className="text-[10px] text-zinc-500 mt-0.5">
                            Tip: Put any photo into your <code className="text-amber-400">/public/</code> folder (e.g. <code className="text-zinc-300">/public/notification-banner.jpg</code>) and it will load here!
                          </p>
                        </div>
                      </div>

                      {/* Live Phone Notification Preview Card */}
                      <div className="mt-3 p-3.5 rounded-2xl bg-black/60 border border-white/10 shadow-lg space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                          <span className="flex items-center gap-1.5 text-zinc-400">
                            <Smartphone size={12} className="text-amber-400" />
                            Live Phone Preview
                          </span>
                          <span>just now</span>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <img
                            src={formIcon}
                            alt="Icon"
                            className="w-9 h-9 rounded-xl object-cover shrink-0 shadow-md border border-white/10"
                          />
                          <div className="min-w-0 flex-1">
                            <h5 className="text-xs font-bold text-white truncate">
                              {formTitle || 'Notification Title'}
                            </h5>
                            <p className="text-[11px] text-zinc-300 mt-0.5 leading-relaxed line-clamp-2">
                              {formMessage || 'Notification message text appears here on your lock screen.'}
                            </p>
                          </div>
                        </div>

                        {/* Banner Image Preview */}
                        {(customImageInput.trim() || formImage) && (
                          <div className="rounded-xl overflow-hidden mt-1.5 border border-white/10 max-h-32">
                            <img
                              src={customImageInput.trim() || formImage}
                              alt="Banner"
                              className="w-full h-28 object-cover"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowForm(false)}
                        className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-black shadow-md transition-all cursor-pointer"
                      >
                        {editingId ? 'Update Notification' : 'Save Notification'}
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Existing Scheduled Notifications */}
            {notifications.length === 0 ? (
              <div className={`p-8 rounded-2xl border border-dashed text-center ${
                theme === 'dark' ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-zinc-50'
              }`}>
                <Bell size={32} className="mx-auto text-zinc-600 mb-2" />
                <p className="text-sm font-medium text-zinc-400">No scheduled notifications yet</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Add one above or pick a recommended preset below.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {notifications.map((item) => {
                  const targetModule = MODULE_OPTIONS.find((m) => m.id === item.targetTab)?.name || item.targetTab;
                  const isInterval = item.scheduleType === 'interval';

                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        item.enabled
                          ? theme === 'dark'
                            ? 'bg-black/30 border-white/10 hover:border-white/20'
                            : 'bg-white border-zinc-200 shadow-xs hover:border-zinc-300'
                          : theme === 'dark'
                          ? 'bg-zinc-950/40 border-white/5 opacity-60'
                          : 'bg-zinc-100/60 border-zinc-200 opacity-60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          {/* Notification Icon Thumbnail */}
                          <img 
                            src={item.icon || '/notification-icon.png'} 
                            alt="Icon" 
                            className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white/10 shadow-sm" 
                          />

                          {/* Time Stamp / Interval Badge */}
                          <div className={`px-2.5 py-1.5 rounded-xl flex flex-col items-center justify-center font-mono shrink-0 border min-w-[70px] ${
                            item.enabled
                              ? isInterval 
                                ? 'bg-cyan-500/10 border-cyan-500/25 text-cyan-300' 
                                : 'bg-amber-500/10 border-amber-500/25 text-amber-400'
                              : 'bg-zinc-500/10 border-zinc-500/10 text-zinc-500'
                          }`}>
                            {isInterval ? (
                              <>
                                <span className="text-xs font-bold leading-none tracking-tight flex items-center gap-1">
                                  <Repeat size={10} />
                                  {item.intervalMinutes}m
                                </span>
                                <span className="text-[8px] uppercase tracking-wider mt-1 opacity-80">
                                  {item.startTime} - {item.endTime}
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="text-base font-bold leading-none tracking-tight">
                                  {item.time}
                                </span>
                                <span className="text-[9px] uppercase tracking-wider mt-0.5 opacity-80">
                                  {item.frequency}
                                </span>
                              </>
                            )}
                          </div>

                          {/* Content */}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-sm font-bold text-zinc-100 truncate">
                                {item.title}
                              </h4>
                              {isInterval && (
                                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/25">
                                  Every {item.intervalMinutes}m
                                </span>
                              )}
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 text-zinc-400 border border-white/5">
                                → {targetModule}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                              {item.message}
                            </p>
                          </div>
                        </div>

                        {/* Optional Banner Image Preview Thumbnail */}
                        {item.image && (
                          <div className="hidden sm:block shrink-0 w-16 h-11 rounded-lg overflow-hidden border border-white/10 shadow-xs">
                            <img src={item.image} alt="Banner" className="w-full h-full object-cover" />
                          </div>
                        )}

                        {/* Toggle & Actions */}
                        <div className="flex items-center gap-2 shrink-0">
                          {/* Enable/Disable Switch */}
                          <button
                            type="button"
                            role="switch"
                            aria-checked={item.enabled}
                            onClick={() => toggleCustomNotification(item.id)}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                              item.enabled ? (isInterval ? 'bg-cyan-500' : 'bg-amber-500') : (theme === 'dark' ? 'bg-zinc-700' : 'bg-zinc-300')
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                item.enabled ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>

                          {/* Test Trigger Button */}
                          <button
                            type="button"
                            title="Test alert now"
                            onClick={() => handleTestSpecific(item)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              theme === 'dark' ? 'hover:bg-white/10 text-zinc-400' : 'hover:bg-zinc-100 text-zinc-500'
                            }`}
                          >
                            <Send size={14} />
                          </button>

                          {/* Edit Button */}
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => handleOpenEditForm(item)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              theme === 'dark' ? 'hover:bg-white/10 text-zinc-400' : 'hover:bg-zinc-100 text-zinc-500'
                            }`}
                          >
                            <Edit3 size={14} />
                          </button>

                          {/* Delete Button */}
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => deleteCustomNotification(item.id)}
                            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-zinc-500 hover:text-rose-400 transition-colors cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick Preset Templates */}
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <Sparkles size={14} className="text-amber-400" />
                <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                  1-Click Presets
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PRESETS.map((preset, idx) => {
                  const isWater = preset.title.includes('Water');
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between group ${
                        isWater
                          ? theme === 'dark' 
                            ? 'bg-cyan-950/20 border-cyan-500/30 hover:bg-cyan-950/30 hover:border-cyan-400' 
                            : 'bg-cyan-50 border-cyan-200 hover:bg-cyan-100/60'
                          : theme === 'dark'
                          ? 'bg-white/[0.02] border-white/5 hover:border-amber-500/30 hover:bg-white/[0.04]'
                          : 'bg-zinc-50 border-zinc-200 hover:border-amber-500/40 hover:bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-bold transition-colors ${
                            isWater ? 'text-cyan-300 group-hover:text-cyan-200' : 'text-zinc-200 group-hover:text-amber-400'
                          }`}>
                            {preset.title}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.2 bg-white/5 rounded text-zinc-400">
                            {preset.scheduleType === 'interval' ? `Every ${preset.intervalMinutes}m` : preset.time}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 line-clamp-1 mt-0.5">
                          {preset.message}
                        </p>
                      </div>
                      <Plus size={14} className={`shrink-0 ml-2 transition-colors ${
                        isWater ? 'text-cyan-400' : 'text-zinc-500 group-hover:text-amber-400'
                      }`} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Closed App / Phone Background Troubleshooting Guide */}
            <div className={`rounded-2xl border transition-all overflow-hidden ${
              theme === 'dark' ? 'bg-zinc-950/60 border-white/10' : 'bg-zinc-50 border-zinc-200'
            }`}>
              <button
                type="button"
                onClick={() => setShowClosedAppGuide(!showClosedAppGuide)}
                className="w-full p-4 flex items-center justify-between text-left cursor-pointer hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldAlert size={16} className="text-amber-400 shrink-0" />
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-wider font-semibold text-zinc-200">
                      Why Phone Closes Background Apps & How to Fix
                    </h4>
                    <p className="text-[11px] text-zinc-500">
                      Ensure alarms ring on your lock screen even when app is closed
                    </p>
                  </div>
                </div>
                {showClosedAppGuide ? <ChevronUp size={16} className="text-zinc-400" /> : <ChevronDown size={16} className="text-zinc-400" />}
              </button>

              {showClosedAppGuide && (
                <div className="p-4 pt-0 border-t border-white/5 text-xs leading-relaxed space-y-3">
                  <div>
                    <strong className="text-zinc-200 block mb-1">🤖 On Android Phones (Xiaomi, Samsung, OnePlus, Pixel):</strong>
                    <p className="text-[11px] text-zinc-400">
                      Android automatically kills background website processes to save battery unless you allow it:
                    </p>
                    <ol className="list-decimal pl-5 mt-1 space-y-1 text-[11px] text-zinc-400">
                      <li>Go to your phone <strong>Settings → Apps → Life-OS</strong> (or Chrome / Edge).</li>
                      <li>Tap <strong>Battery</strong> (or Battery Saver).</li>
                      <li>Select <strong>"Unrestricted"</strong> (or "No Restrictions"). This allows the Service Worker to trigger on time.</li>
                    </ol>
                  </div>

                  <div>
                    <strong className="text-zinc-200 block mb-1">🍎 On iPhone / iPad (iOS 16.4+):</strong>
                    <p className="text-[11px] text-zinc-400">
                      Apple strictly requires the app to be launched from the <strong>Home Screen icon</strong> (not Safari tabs) and notifications to be enabled in <strong>Settings → Notifications → Life-OS</strong>.
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px]">
                    💡 <strong>Test It Right Now:</strong> Click the <em>"Test in 10s (Close App)"</em> button at the top, immediately swipe away or close the app, lock your phone screen, and watch the notification appear!
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
