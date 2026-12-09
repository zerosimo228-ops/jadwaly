// Native Android reminder bridge. Keeps the original website reminder logic intact.
// Local notifications are scheduled on-device; no server key or new backend is used.
import { LocalNotifications } from 'https://esm.sh/@capacitor/local-notifications@7.0.3';

const native = !!(window.Capacitor?.isNativePlatform?.() || window.Capacitor?.getPlatform?.() === 'android');
if (!native) {
  // Browser version continues using the existing Web Notification + Service Worker code.
} else {
  const read = (key, fallback) => {
    try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return value ?? fallback; }
    catch { return fallback; }
  };
  const hashId = value => {
    let h = 2166136261;
    for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
    return (h >>> 0) % 2000000000 + 1;
  };
  const appDay = date => (date.getDay() + 1) % 7; // Saturday=0, same convention as Jadwaly Plus.
  const iso = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const dateAt = (date, hhmm, offsetMinutes=0) => {
    const [h,m] = String(hhmm || '09:00').split(':').map(Number);
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h || 0, m || 0, 0, 0);
    d.setMinutes(d.getMinutes() - offsetMinutes);
    return d;
  };
  let refreshTimer;
  async function scheduleReminders() {
    const settings = read('jadwaly_reminders', { enabled:false, lessonLead:10, taskLead:1440 });
    if (!settings?.enabled) {
      const previous = read('jadwaly_native_notification_ids', []);
      if (previous.length) await LocalNotifications.cancel({ notifications: previous.map(id => ({ id })) }).catch(()=>{});
      localStorage.setItem('jadwaly_native_notification_ids', '[]');
      return;
    }
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') return;
    const oldIds = read('jadwaly_native_notification_ids', []);
    if (oldIds.length) await LocalNotifications.cancel({ notifications: oldIds.map(id => ({ id })) }).catch(()=>{});

    const lessons = read('jadwaly_lessons', []);
    const tasks = read('jadwaly_tasks', []);
    const now = new Date();
    const notifications = [];
    for (let dayOffset = 0; dayOffset < 21; dayOffset++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
      for (const lesson of lessons) {
        if (Number(lesson.day) !== appDay(day) || !lesson.start) continue;
        const at = dateAt(day, lesson.start, Number(settings.lessonLead || 0));
        if (at <= now) continue;
        const id = hashId(`lesson:${iso(day)}:${lesson.id || lesson.subject}:${lesson.start}`);
        notifications.push({ id, title:'موعد درس قريب', body:`${lesson.subject || 'درس'} يبدأ بعد ${Number(settings.lessonLead || 0)} دقيقة`, schedule:{ at }, channelId:'jadwaly-reminders', smallIcon:'ic_stat_jadwaly', sound:'default' });
      }
    }
    for (const task of tasks) {
      if (!task.dueDate || task.done) continue;
      const due = new Date(`${task.dueDate}T09:00:00`);
      const at = new Date(due.getTime() - Number(settings.taskLead || 0) * 60000);
      if (!Number.isFinite(at.getTime()) || at <= now) continue;
      const id = hashId(`task:${task.id || task.title}:${task.dueDate}`);
      notifications.push({ id, title:'تذكير بمهمة مذاكرة', body:`${task.title || 'مهمة مذاكرة'}${task.subject ? ' · '+task.subject : ''}`, schedule:{ at }, channelId:'jadwaly-reminders', smallIcon:'ic_stat_jadwaly', sound:'default' });
    }
    const selected = notifications.slice(0, 60);
    if (selected.length) {
      await LocalNotifications.schedule({ notifications:selected });
      localStorage.setItem('jadwaly_native_notification_ids', JSON.stringify(selected.map(n => n.id)));
    } else localStorage.setItem('jadwaly_native_notification_ids', '[]');
  }
  function queueRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => scheduleReminders().catch(err => console.warn('Native reminder scheduling:', err)), 1200);
  }
  LocalNotifications.createChannel({ id:'jadwaly-reminders', name:'تذكيرات جدولي', description:'تذكيرات الدروس ومهام المذاكرة', importance:4, visibility:1 }).catch(()=>{});
  const enable = document.getElementById('enableNotifications');
  enable?.addEventListener('click', async () => {
    try {
      const result = await LocalNotifications.requestPermissions();
      if (result.display === 'granted') await scheduleReminders();
    } catch (err) { console.warn('Native notification permission:', err); }
  });
  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    originalSetItem.call(this, key, value);
    if (this === localStorage && String(key).startsWith('jadwaly_') && !String(key).includes('native_notification_ids')) queueRefresh();
  };
  window.addEventListener('pageshow', queueRefresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) queueRefresh(); });
  setTimeout(queueRefresh, 1800);
}
