// Life-OS Service Worker for Background, Push & Scheduled Interval Notifications
const CACHE_NAME = 'life-os-v2';
const IDB_NAME = 'lifeos_notifications_db';
const IDB_STORE = 'notifications';

let inMemoryNotifications = [];
let workerTimer = null;

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => {
      loadNotificationsFromIDB();
      return self.clients.claim();
    })
  );
});

/**
 * Load notifications from IndexedDB inside Service Worker
 */
function loadNotificationsFromIDB() {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(IDB_NAME, 1);
      request.onerror = () => resolve([]);
      request.onsuccess = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          resolve([]);
          return;
        }
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const getAll = store.getAll();
        getAll.onsuccess = () => {
          inMemoryNotifications = getAll.result || [];
          scheduleUpcomingNativeTriggers(inMemoryNotifications);
          resolve(inMemoryNotifications);
        };
        getAll.onerror = () => resolve([]);
      };
    } catch {
      resolve([]);
    }
  });
}

/**
 * Save updated slot keys to IndexedDB
 */
function saveNotificationToIDB(item) {
  try {
    const request = indexedDB.open(IDB_NAME, 1);
    request.onsuccess = () => {
      const db = request.result;
      if (db.objectStoreNames.contains(IDB_STORE)) {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(item);
      }
    };
  } catch (err) {
    console.warn('[Life-OS SW] Failed saving item to IDB:', err);
  }
}

/**
 * Schedule native OS TimestampTrigger alarms if supported by the browser (Chromium Android)
 */
async function scheduleUpcomingNativeTriggers(items) {
  if (!('showTrigger' in Notification.prototype) && typeof TimestampTrigger === 'undefined') {
    return;
  }

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const nowMs = now.getTime();

  for (const item of items) {
    if (!item.enabled) continue;

    if (item.scheduleType === 'time' && item.time) {
      const [h, m] = item.time.split(':').map(Number);
      const targetDate = new Date();
      targetDate.setHours(h, m, 0, 0);
      if (targetDate.getTime() <= nowMs) {
        targetDate.setDate(targetDate.getDate() + 1);
      }

      try {
        const trigger = new TimestampTrigger(targetDate.getTime());
        await self.registration.showNotification(item.title, {
          body: item.message,
          icon: item.icon || '/notification-icon.png',
          badge: item.icon || '/notification-icon.png',
          image: item.image || '/notification-banner.jpg',
          tag: `native-trigger-${item.id}-${targetDate.getTime()}`,
          showTrigger: trigger,
          data: { tab: item.targetTab || 'dashboard', url: '/' }
        });
      } catch (e) {
        // Fallback to internal timers
      }
    }
  }
}

/**
 * Helper to convert "HH:MM" to minutes of day
 */
function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Check and trigger due notifications directly from Service Worker thread
 */
async function checkAndTriggerDueNotifications() {
  if (inMemoryNotifications.length === 0) {
    await loadNotificationsFromIDB();
  }

  const now = new Date();
  const currentHours = now.getHours();
  const currentMinutes = now.getMinutes();
  const currentTotalMinutes = currentHours * 60 + currentMinutes;
  const currentTimeStr = `${String(currentHours).padStart(2, '0')}:${String(currentMinutes).padStart(2, '0')}`;
  const todayDateStr = now.toISOString().slice(0, 10);
  const dayOfWeek = now.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

  for (const item of inMemoryNotifications) {
    if (!item.enabled) continue;
    if (item.frequency === 'weekdays' && isWeekend) continue;
    if (item.frequency === 'weekends' && !isWeekend) continue;

    let shouldTrigger = false;
    let slotKey = '';

    if (item.scheduleType === 'interval') {
      // Recurring Interval Logic (e.g. Every 30 mins starting from 08:00 to 21:00)
      const startMinutes = timeToMinutes(item.startTime || '08:00');
      const endMinutes = timeToMinutes(item.endTime || '21:00');
      const interval = Math.max(5, item.intervalMinutes || 30);

      if (currentTotalMinutes >= startMinutes && currentTotalMinutes <= endMinutes) {
        const elapsed = currentTotalMinutes - startMinutes;
        const currentSlotIndex = Math.floor(elapsed / interval);
        const slotMinuteFromStart = currentSlotIndex * interval;
        const slotExactTotalMinutes = startMinutes + slotMinuteFromStart;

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
      item.lastTriggeredDate = todayDateStr;
      item.lastTriggeredSlot = slotKey;
      saveNotificationToIDB(item);

      await self.registration.showNotification(item.title, {
        body: item.message,
        icon: item.icon || '/notification-icon.png',
        badge: item.icon || '/notification-icon.png',
        image: item.image || '/notification-banner.jpg',
        tag: `lifeos-${item.id}-${Date.now()}`,
        vibrate: [200, 100, 200, 100, 200],
        renotify: true,
        data: {
          url: '/',
          tab: item.targetTab || 'dashboard',
          timestamp: Date.now()
        }
      });
    }
  }
}

// Background scheduler loop inside Service Worker
if (!workerTimer) {
  workerTimer = setInterval(() => {
    checkAndTriggerDueNotifications();
  }, 25000);
}

// Periodic Background Sync event (triggered by Chromium / Android OS in background)
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'lifeos-reminder-sync') {
    event.waitUntil(checkAndTriggerDueNotifications());
  }
});

// Handle incoming Web Push notifications (sent from server / Netlify / cron)
self.addEventListener('push', (event) => {
  let data = {
    title: 'Life-OS Reminder',
    body: 'Time to check in on your habits and daily goals.',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tab: 'dashboard',
    url: '/'
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch (e) {
      data.body = event.data.text() || data.body;
    }
  }

  const notificationOptions = {
    body: data.body,
    icon: data.icon || '/notification-icon.png',
    badge: data.badge || '/notification-icon.png',
    image: data.image || '/notification-banner.jpg',
    vibrate: [200, 100, 200, 100, 200],
    tag: data.tag || `life-os-${Date.now()}`,
    renotify: true,
    data: {
      url: data.url || '/',
      tab: data.tab || 'dashboard',
      timestamp: Date.now()
    }
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'Life-OS Reminder', notificationOptions)
  );
});

// Handle notification click event
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetTab = event.notification.data?.tab || 'dashboard';
  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.postMessage({
            type: 'LIFE_OS_NAVIGATE',
            tab: targetTab
          });
          return client.focus();
        }
      }

      const destination = targetTab && targetTab !== 'dashboard' 
        ? `${targetUrl}?tab=${targetTab}` 
        : targetUrl;

      if (clients.openWindow) {
        return clients.openWindow(destination);
      }
    })
  );
});

// Handle direct message commands from the React app
self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'SYNC_SCHEDULED_NOTIFICATIONS') {
    inMemoryNotifications = event.data.notifications || [];
    scheduleUpcomingNativeTriggers(inMemoryNotifications);
  }

  if (event.data.type === 'SCHEDULE_DELAYED_TEST') {
    const { delayMs, title, message } = event.data;
    setTimeout(() => {
      self.registration.showNotification(title || '📱 Life-OS Closed App Test', {
        body: message || 'Notification arrived while app was closed or in background!',
        icon: event.data.icon || '/notification-icon.png',
        badge: event.data.icon || '/notification-icon.png',
        image: event.data.image || '/notification-banner.jpg',
        tag: `delayed-test-${Date.now()}`,
        vibrate: [300, 150, 300],
        renotify: true,
        data: { url: '/', tab: 'dashboard' }
      });
    }, delayMs || 10000);
  }

  if (event.data.type === 'SHOW_NOTIFICATION') {
    const { title, options } = event.data;
    const finalOptions = {
      icon: (options && options.icon) || '/notification-icon.png',
      badge: (options && options.badge) || '/notification-icon.png',
      image: (options && options.image) || '/notification-banner.jpg',
      vibrate: [200, 100, 200],
      tag: `custom-${Date.now()}`,
      renotify: true,
      ...options
    };
    self.registration.showNotification(title || 'Life-OS', finalOptions);
  }
});
