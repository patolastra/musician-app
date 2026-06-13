import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval,
  addMonths, format, isSameMonth,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useOpportunitiesStore } from '../../stores/useOpportunitiesStore';
import { useShowsStore } from '../../stores/useShowsStore';
import { useTasksStore } from '../../stores/useTasksStore';
import { useOrganizationsStore } from '../../stores/useOrganizationsStore';
import { buildCalendarFeed, CALENDAR_KIND_META, type CalendarKind } from '../../utils/booking/calendarFeed';
import { todayISO } from '../../utils/booking/dates';
import { formatDate } from '../../utils/formatDate';

const WEEKDAYS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

export default function CalendarView() {
  const navigate = useNavigate();
  const opportunities = useOpportunitiesStore((s) => s.opportunities);
  const shows = useShowsStore((s) => s.shows);
  const tasks = useTasksStore((s) => s.tasks);
  const organizations = useOrganizationsStore((s) => s.organizations);
  const [cursor, setCursor] = useState(() => new Date());

  const feed = useMemo(() => buildCalendarFeed(opportunities, shows, tasks, organizations), [opportunities, shows, tasks, organizations]);
  const byDate = useMemo(() => {
    const m = new Map<string, typeof feed>();
    feed.forEach((e) => { const arr = m.get(e.date) ?? []; arr.push(e); m.set(e.date, arr); });
    return m;
  }, [feed]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const today = todayISO();
  const agenda = feed.filter((e) => e.date >= today).slice(0, 15);
  const go = (e: { oppId?: string }) => { if (e.oppId) navigate(`/booking/op/${e.oppId}`); };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 text-xs">
        {(Object.keys(CALENDAR_KIND_META) as CalendarKind[]).map((k) => (
          <span key={k} className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
            <span className={`w-2.5 h-2.5 rounded-full ${CALENDAR_KIND_META[k].dot}`} />
            {CALENDAR_KIND_META[k].label}
          </span>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
        <div className="flex items-center justify-between mb-3">
          <button onClick={() => setCursor((c) => addMonths(c, -1))} className="p-1.5 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"><ChevronLeft size={18} /></button>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 capitalize">{format(cursor, 'MMMM yyyy', { locale: es })}</h2>
          <button onClick={() => setCursor((c) => addMonths(c, 1))} className="p-1.5 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"><ChevronRight size={18} /></button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((d) => <div key={d} className="text-[11px] text-gray-400 dark:text-gray-500 text-center py-1 capitalize">{d}</div>)}
          {days.map((day) => {
            const key = format(day, 'yyyy-MM-dd');
            const events = byDate.get(key) ?? [];
            const muted = !isSameMonth(day, cursor);
            const isToday = key === today;
            return (
              <div key={key} className={`min-h-[78px] rounded-lg border p-1 ${muted ? 'border-transparent' : 'border-gray-100 dark:border-gray-700'} ${isToday ? 'bg-violet-50 dark:bg-violet-900/20' : ''}`}>
                <div className={`text-[11px] mb-0.5 ${muted ? 'text-gray-300 dark:text-gray-600' : 'text-gray-500 dark:text-gray-400'} ${isToday ? 'font-bold text-violet-700 dark:text-violet-300' : ''}`}>{format(day, 'd')}</div>
                <div className="flex flex-col gap-0.5">
                  {events.slice(0, 3).map((e) => (
                    <button key={e.id} onClick={() => go(e)} title={e.title}
                      className="flex items-center gap-1 text-left text-[10px] text-gray-600 dark:text-gray-300 hover:underline truncate">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${CALENDAR_KIND_META[e.kind].dot}`} />
                      <span className="truncate">{e.title}</span>
                    </button>
                  ))}
                  {events.length > 3 && <span className="text-[10px] text-gray-400 dark:text-gray-500">+{events.length - 3}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Próximo en la agenda</h2>
        {agenda.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 italic">Nada agendado por ahora.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {agenda.map((e) => (
              <li key={e.id}>
                <button onClick={() => go(e)} className="flex items-center gap-2 text-sm text-left w-full hover:bg-gray-50 dark:hover:bg-gray-700/40 rounded px-1 py-0.5">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${CALENDAR_KIND_META[e.kind].dot}`} />
                  <span className="text-gray-400 dark:text-gray-500 w-24 shrink-0">{formatDate(e.date, 'd MMM')}</span>
                  <span className="text-gray-700 dark:text-gray-200 truncate">{e.title}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
