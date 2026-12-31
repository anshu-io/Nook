import { useMemo, useState, FormEvent } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { toDateKey } from '../../data/presets';
import { CalendarEvent } from '../../types';

interface CalendarPanelProps {
  events: CalendarEvent[];
  onToggleDone: (id: string) => void;
  onAddEvent: (title: string, time: string, dateKey: string) => void;
  onDeleteEvent: (id: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarPanel({
  events,
  onToggleDone,
  onAddEvent,
  onDeleteEvent,
}: CalendarPanelProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = toDateKey(today);

  const [viewMonth, setViewMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedKey, setSelectedKey] = useState<string>(todayKey);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('4:30 PM');

  const monthLabel = viewMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDayIdx = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = firstDayIdx + daysInMonth > 35 ? 42 : 35;

    return Array.from({ length: totalCells }).map((_, idx) => {
      const date = new Date(year, month, idx - firstDayIdx + 1);
      return {
        date,
        key: toDateKey(date),
        dayNum: date.getDate(),
        inMonth: date.getMonth() === month,
      };
    });
  }, [viewMonth]);

  const eventCountByDate = useMemo(() => {
    const map = new Map<string, string>();
    events.forEach((ev) => {
      const key = ev.dateKey ?? todayKey;
      if (!map.has(key)) map.set(key, ev.accent);
    });
    return map;
  }, [events, todayKey]);

  const selectedEvents = useMemo(
    () => events.filter((ev) => (ev.dateKey ?? todayKey) === selectedKey),
    [events, selectedKey, todayKey]
  );

  const selectedLabel = useMemo(() => {
    const [y, m, d] = selectedKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (selectedKey === todayKey) {
      return `Today · ${dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    }
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }, [selectedKey, todayKey]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddEvent(trimmed, time.trim() || 'All day', selectedKey);
    setTitle('');
    setAdding(false);
  };

  return (
    <div className="nook-content-enter flex h-full items-stretch gap-3 px-0.5">
      {/* Left: Dominant Full Month Calendar Grid */}
      <div className="flex min-w-0 flex-[1.55] flex-col justify-between">
        <div className="mb-1 flex items-center justify-between px-1">
          <span className="text-[12.5px] font-semibold tracking-tight text-white">
            {monthLabel}
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() =>
                setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
              }
              aria-label="Previous month"
              className="flex h-5 w-5 items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
              }
              aria-label="Next month"
              className="flex h-5 w-5 items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Weekday header */}
        <div className="mb-0.5 grid grid-cols-7 text-center text-[9px] font-medium text-white/40">
          {WEEKDAYS.map((wd) => (
            <span key={wd} className="py-0.5">
              {wd}
            </span>
          ))}
        </div>

        {/* Larger full month dates grid */}
        <div
          key={monthLabel}
          className="nook-month-enter grid flex-1 grid-cols-7 gap-y-[2px] text-center"
        >
          {calendarDays.map((cell) => {
            const isSelected = cell.key === selectedKey;
            const isToday = cell.key === todayKey;
            const eventAccent = eventCountByDate.get(cell.key);

            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => {
                  setSelectedKey(cell.key);
                  if (!cell.inMonth) {
                    setViewMonth(new Date(cell.date.getFullYear(), cell.date.getMonth(), 1));
                  }
                }}
                className={`relative mx-auto flex h-[23px] w-full max-w-[34px] flex-col items-center justify-center rounded-[7px] font-mono text-[10.5px] tabular-nums transition-all duration-180 active:scale-90 ${
                  isSelected
                    ? 'scale-[1.04] bg-white font-semibold text-black shadow-sm'
                    : isToday
                      ? 'bg-rose-500/24 font-semibold text-rose-300 hover:scale-105 hover:bg-rose-500/34'
                      : cell.inMonth
                        ? 'text-white/86 hover:scale-105 hover:bg-white/10'
                        : 'text-white/24 hover:bg-white/[0.06]'
                }`}
              >
                <span className="leading-none">{cell.dayNum}</span>
                {eventAccent && (
                  <span
                    className="absolute bottom-[2px] h-[3px] w-[3px] rounded-full"
                    style={{
                      backgroundColor: isSelected ? '#000000' : eventAccent,
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subtle hairline divider */}
      <span className="my-1 w-px shrink-0 bg-white/[0.09]" aria-hidden="true" />

      {/* Right: Sleeker compact Events pane */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="mb-1.5 flex items-center justify-between gap-1.5">
          <span className="truncate text-[10.5px] font-medium text-white/62">{selectedLabel}</span>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9.5px] font-medium text-white/65 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-2.5 w-2.5" />
            <span>{adding ? 'Cancel' : 'Add'}</span>
          </button>
        </div>

        {adding ? (
          <form onSubmit={handleSubmit} className="nook-month-enter flex flex-col gap-1.5 pt-1">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              autoFocus
              className="w-full rounded-[7px] bg-white/[0.08] px-2 py-1 text-[10.5px] text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-white/35"
            />
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="Time"
                className="min-w-0 flex-1 rounded-[7px] bg-white/[0.08] px-2 py-1 font-mono text-[10px] tabular-nums text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-white/35"
              />
              <button
                type="submit"
                className="shrink-0 rounded-[7px] bg-white px-2 py-1 text-[10px] font-semibold text-black transition-transform hover:opacity-90 active:scale-95"
              >
                Save
              </button>
            </div>
          </form>
        ) : selectedEvents.length === 0 ? (
          <div
            key={selectedKey}
            className="nook-month-enter flex flex-1 flex-col items-center justify-center rounded-[10px] bg-white/[0.03] px-2 text-center"
          >
            <p className="text-[10.5px] text-white/40">No events</p>
          </div>
        ) : (
          <div
            key={selectedKey}
            className="nook-month-enter notch-scroll flex flex-1 flex-col gap-1 overflow-y-auto pr-0.5"
          >
            {selectedEvents.map((ev) => (
              <div
                key={ev.id}
                className="group flex items-start gap-1.5 rounded-[8px] bg-white/[0.04] px-1.5 py-1.5 transition-all duration-180 hover:bg-white/[0.09]"
              >
                <button
                  type="button"
                  onClick={() => onToggleDone(ev.id)}
                  aria-label={ev.done ? 'Mark incomplete' : 'Mark complete'}
                  className={`mt-0.5 flex h-3 w-3 shrink-0 items-center justify-center rounded-full border transition-all duration-200 active:scale-90 ${
                    ev.done ? 'nook-check-pop' : ''
                  }`}
                  style={{
                    borderColor: ev.done ? ev.accent : 'rgba(255,255,255,0.28)',
                    backgroundColor: ev.done ? ev.accent : 'transparent',
                  }}
                >
                  {ev.done && <Check className="h-2 w-2 stroke-[3] text-black nook-icon-swap" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-[10.5px] font-medium leading-tight ${
                      ev.done ? 'text-white/40 line-through' : 'text-white/92'
                    }`}
                  >
                    {ev.title}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[9px] tabular-nums text-white/45">
                    {ev.time}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteEvent(ev.id)}
                  aria-label={`Remove ${ev.title}`}
                  className="shrink-0 rounded p-0.5 text-white/30 opacity-0 transition-opacity hover:text-rose-400 group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
