/**
 * Life-OS Notification Service
 * Supports:
 * - Specific Time Alerts (e.g., 21:30)
 * - Recurring Interval Alerts (e.g., Every 30 mins starting from 08:00 to 21:00 for Drink Water)
 * - Background execution via Service Worker, IndexedDB, and Native Notification Triggers
 */

export interface CustomNotification {
  id: string;
  title: string;
  message: string;
  scheduleType: 'time' | 'interval'; // 'time' for specific hour, 'interval' for recurring every X mins
  time: string; // "HH:MM" (24h format for 'time' mode)
  startTime?: string; // "HH:MM" (e.g. "08:00" for 'interval' mode)
  endTime?: string; // "HH:MM" (e.g. "21:00" for 'interval' mode)
  intervalMinutes?: number; // e.g. 15, 30, 45, 60, 90, 120 (for 'interval' mode)
  frequency: 'daily' | 'weekdays' | 'weekends' | 'once';
  targetTab: string; // 'dashboard' | 'daily-log' | 'habit-tracker' | 'challenges' | 'planning' | 'wealth' | 'rulebook' | 'knowledge-vault'
  icon?: string; // URL / path to icon (defaults to glowing letter "A" /notification-icon.png)
  image?: string; // URL / path to rich horizontal image banner (defaults to /notification-banner.jpg)
  enabled: boolean;
  lastTriggeredDate?: string; // "YYYY-MM-DD"
  lastTriggeredSlot?: string; // e.g. "2026-11-12_08:30" to prevent duplicate triggers
  createdAt: string;
}

const STORAGE_KEY = 'lifeos_custom_notifications';
const PERMISSION_PROMPTED_KEY = 'lifeos_notification_permission_prompted';
const IDB_NAME = 'lifeos_notifications_db';
const IDB_STORE = 'notifications';

export const DEFAULT_NOTIFICATIONS: CustomNotification[] = [
  {
    id: 'default-water-interval',
    title: '💧 Hydration Break',
    message: 'Time to drink a full glass of water, fix your posture, and take a deep breath.',
    scheduleType: 'interval',
    time: '08:00',
    startTime: '08:00',
    endTime: '21:00',
    intervalMinutes: 30,
    frequency: 'daily',
    targetTab: 'habit-tracker',
    icon: '/notification-icon.png',
    image: '/notification-banner.jpg',
    enabled: true,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'default-morning',
    title: '🌅 Morning Briefing',
    message: "Review today's top 3 strategic tasks and habit checklist.",
    scheduleType: 'time',
    time: '08:00',
    frequency: 'daily',
    targetTab: 'dashboard',
    icon: '/notification-icon.png',
    image: '/notification-banner.jpg',
    enabled: true,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'default-evening',
    title: '🌙 Night Reflection',
    message: "Time for your Daily Log: score your day, celebrate wins, and clear your mind.",
    scheduleType: 'time',
    time: '21:30',
    frequency: 'daily',
    targetTab: 'daily-log',
    icon: '/notification-icon.png',
    image: '/notification-mountain.jpg',
    enabled: true,
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function isServiceWorkerSupported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator;
}

export function getNotificationPermission(): NotificationPermission {
  if (!isNotificationSupported()) return 'denied';
  return Notification.permission;
}

/**
 * Open IndexedDB store that is shared with the Service Worker
 */
function openNotificationsDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB not supported'));
    }
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Sync notifications array to IndexedDB for Service Worker access
 */
export async function syncNotificationsToIndexedDB(items: CustomNotification[]): Promise<void> {
  try {
    const db = await openNotificationsDB();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    // Notify the service worker to reload and schedule background alarms
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'SYNC_SCHEDULED_NOTIFICATIONS',
        notifications: items
      });
    }
  } catch (err) {
    console.warn('[Life-OS] IndexedDB sync error:', err);
  }
}

/**
 * Registers the service worker and periodic background sync if supported
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isServiceWorkerSupported()) return null;

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/'
    });

    // Attempt periodic background sync registration (supported in Chromium/Android)
    if ('periodicSync' in registration) {
      try {
        const periodicSync = (registration as any).periodicSync;
        const tags = await periodicSync.getTags();
        if (!tags.includes('lifeos-reminder-sync')) {
          await periodicSync.register('lifeos-reminder-sync', {
            minInterval: 15 * 60 * 1000 // 15 minutes minimum interval
          });
        }
      } catch {
        // Periodic sync permission not granted yet or unsupported
      }
    }

    // Sync current notifications to SW
    const items = getCustomNotifications();
    await syncNotificationsToIndexedDB(items);

    return registration;
  } catch (error) {
    console.warn('[Life-OS] Service worker registration failed:', error);
    return null;
  }
}

/**
 * Request notification permission from the user
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationSupported()) {
    return 'denied';
  }

  try {
    localStorage.setItem(PERMISSION_PROMPTED_KEY, 'true');
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      await registerServiceWorker();
    }
    return permission;
  } catch (error) {
    console.error('[Life-OS] Error requesting notification permission:', error);
    return 'denied';
  }
}

/**
 * Retrieve saved notifications from localStorage
 */
export function getCustomNotifications(): CustomNotification[] {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATIONS;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_NOTIFICATIONS));
      syncNotificationsToIndexedDB(DEFAULT_NOTIFICATIONS);
      return DEFAULT_NOTIFICATIONS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map(item => ({
        ...item,
        scheduleType: item.scheduleType || 'time',
        startTime: item.startTime || '08:00',
        endTime: item.endTime || '21:00',
        intervalMinutes: item.intervalMinutes || 30
      }));
    }
    return DEFAULT_NOTIFICATIONS;
  } catch (e) {
    console.error('[Life-OS] Error loading custom notifications:', e);
    return DEFAULT_NOTIFICATIONS;
  }
}

/**
 * Save notifications to localStorage and sync to IndexedDB for Service Worker
 */
export function saveCustomNotifications(items: CustomNotification[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    syncNotificationsToIndexedDB(items);
    window.dispatchEvent(new CustomEvent('lifeos:notifications_updated', { detail: items }));
  } catch (e) {
    console.error('[Life-OS] Error saving custom notifications:', e);
  }
}

/**
 * Add a new custom notification
 */
export function addCustomNotification(
  item: Omit<CustomNotification, 'id' | 'createdAt'>
): CustomNotification {
  const current = getCustomNotifications();
  const newItem: CustomNotification = {
    ...item,
    id: `custom-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    createdAt: new Date().toISOString()
  };
  saveCustomNotifications([newItem, ...current]);
  return newItem;
}

/**
 * Update an existing notification
 */
export function updateCustomNotification(
  id: string, 
  updates: Partial<CustomNotification>
): void {
  const current = getCustomNotifications();
  const updated = current.map(n => n.id === id ? { ...n, ...updates } : n);
  saveCustomNotifications(updated);
}

/**
 * Toggle enable/disable for a notification
 */
export function toggleCustomNotification(id: string): void {
  const current = getCustomNotifications();
  const updated = current.map(n => n.id === id ? { ...n, enabled: !n.enabled } : n);
  saveCustomNotifications(updated);
}

/**
 * Delete a custom notification
 */
export function deleteCustomNotification(id: string): void {
  const current = getCustomNotifications();
  const updated = current.filter(n => n.id !== id);
  saveCustomNotifications(updated);
}

/**
 * Trigger an immediate notification banner
 */
export async function triggerNotificationNow(notification: {
  title: string;
  message: string;
  targetTab?: string;
  icon?: string;
  image?: string;
}): Promise<boolean> {
  if (!isNotificationSupported()) return false;

  let permission = Notification.permission;
  if (permission !== 'granted') {
    permission = await requestNotificationPermission();
  }

  if (permission !== 'granted') {
    return false;
  }

  // Audio tone cue
  try {
    playNotificationTone();
  } catch {
    // ignore
  }

  const chosenIcon = notification.icon || '/notification-icon.png';
  const chosenImage = notification.image || '/notification-banner.jpg';

  // 1. Try displaying via Service Worker registration (preferred for mobile PWA)
  if (isServiceWorkerSupported()) {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(notification.title, {
          body: notification.message,
          icon: chosenIcon,
          badge: chosenIcon,
          image: chosenImage,
          tag: `lifeos-custom-${Date.now()}`,
          vibrate: [200, 100, 200, 100, 200],
          data: {
            url: '/',
            tab: notification.targetTab || 'dashboard',
            timestamp: Date.now()
          }
        } as any);
        return true;
      }
    } catch (e) {
      console.warn('[Life-OS] SW showNotification failed, using fallback:', e);
    }
  }

  // 2. Fallback to standard Window Notification
  try {
    const notif = new Notification(notification.title, {
      body: notification.message,
      icon: chosenIcon,
      badge: chosenIcon,
      image: chosenImage,
      tag: `lifeos-custom-${Date.now()}`
    } as any);

    notif.onclick = () => {
      window.focus();
      if (notification.targetTab) {
        window.dispatchEvent(
          new CustomEvent('lifeos:navigate_tab', { detail: { tab: notification.targetTab } })
        );
      }
      notif.close();
    };
    return true;
  } catch (err) {
    console.error('[Life-OS] Standard notification error:', err);
    return false;
  }
}

/**
 * Send an instant test notification
 */
export async function sendTestNotification(
  customTitle?: string, 
  customMessage?: string,
  tab?: string,
  icon?: string,
  image?: string
): Promise<boolean> {
  return triggerNotificationNow({
    title: customTitle || '🔔 Life-OS Test Alert',
    message: customMessage || 'Custom notification is working on your device!',
    targetTab: tab || 'dashboard',
    icon: icon || '/notification-icon.png',
    image: image || '/notification-banner.jpg'
  });
}

/**
 * Schedule a test notification in X seconds so the user can close the app and test lock screen delivery
 */
export async function scheduleClosedAppTest(seconds = 10): Promise<boolean> {
  if (!isServiceWorkerSupported() || Notification.permission !== 'granted') {
    return false;
  }

  try {
    const reg = await navigator.serviceWorker.ready;
    if (reg.active) {
      reg.active.postMessage({
        type: 'SCHEDULE_DELAYED_TEST',
        delayMs: seconds * 1000,
        title: '📱 Life-OS Background Alert',
        message: 'This notification fired while the app was closed or backgrounded!',
        icon: '/notification-icon.png',
        image: '/notification-banner.jpg'
      });
      return true;
    }
  } catch (err) {
    console.error('Error scheduling delayed test:', err);
  }
  return false;
}

/**
 * Helper to parse "HH:MM" into minutes from start of day
 */
function timeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Checks all configured custom notifications against current time and triggers any due
 */
export async function checkAndTriggerScheduledNotifications(): Promise<void> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return;
  }

  const now = new Date();
  const currentHours = now.getHours();
  const currentMinutes = now.getMinutes();
  const currentTotalMinutes = currentHours * 60 + currentMinutes;
  const currentTimeStr = `${String(currentHours).padStart(2, '0')}:${String(currentMinutes).padStart(2, '0')}`;

  const todayDateStr = now.toISOString().slice(0, 10); // "YYYY-MM-DD"
  const dayOfWeek = now.getDay(); // 0 = Sun, 6 = Sat
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

  const notifications = getCustomNotifications();
  let hasUpdates = false;

  for (const item of notifications) {
    if (!item.enabled) continue;

    // Day of week check
    if (item.frequency === 'weekdays' && isWeekend) continue;
    if (item.frequency === 'weekends' && !isWeekend) continue;

    let shouldTrigger = false;
    let slotKey = '';

    if (item.scheduleType === 'interval') {
      // Recurring Interval Logic (e.g. Every 30 mins starting from 08:00 to 21:00)
      const startMinutes = timeToMinutes(item.startTime || '08:00');
      const endMinutes = timeToMinutes(item.endTime || '21:00');
      const interval = Math.max(5, item.intervalMinutes || 30);

      // Check if current time is within active interval window
      if (currentTotalMinutes >= startMinutes && currentTotalMinutes <= endMinutes) {
        const elapsedSinceStart = currentTotalMinutes - startMinutes;
        const currentSlotIndex = Math.floor(elapsedSinceStart / interval);
        const slotMinuteFromStart = currentSlotIndex * interval;
        const slotExactTotalMinutes = startMinutes + slotMinuteFromStart;

        // Tolerant window: trigger if within 5 minutes of slot boundary
        const diffFromSlot = currentTotalMinutes - slotExactTotalMinutes;
        if (diffFromSlot >= 0 && diffFromSlot <= 5) {
          const slotHour = Math.floor(slotExactTotalMinutes / 60);
          const slotMin = slotExactTotalMinutes % 60;
          slotKey = `${todayDateStr}_slot_${String(slotHour).padStart(2, '0')}:${String(slotMin).padStart(2, '0')}`;

          if (item.lastTriggeredSlot !== slotKey) {
            shouldTrigger = true;
          }
        }
      }
    } else {
      // Specific Time Logic (e.g. at 21:30)
      if (item.time === currentTimeStr) {
        slotKey = `${todayDateStr}_time_${currentTimeStr}`;
        if (item.lastTriggeredSlot !== slotKey && item.lastTriggeredDate !== todayDateStr) {
          shouldTrigger = true;
        }
      }
    }

    if (shouldTrigger) {
      await triggerNotificationNow({
        title: item.title,
        message: item.message,
        targetTab: item.targetTab,
        icon: item.icon,
        image: item.image
      });

      item.lastTriggeredDate = todayDateStr;
      item.lastTriggeredSlot = slotKey;
      if (item.frequency === 'once') {
        item.enabled = false;
      }
      hasUpdates = true;
    }
  }

  if (hasUpdates) {
    saveCustomNotifications(notifications);
  }
}

/**
 * Plays a subtle, pleasant chime when notification is triggered
 */
function playNotificationTone() {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Ignore audio autoplay restrictions
  }
}
