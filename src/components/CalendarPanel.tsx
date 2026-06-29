import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getCalendarGrid, parseYearMonth, getTodayDateString } from '../utils/dateUtils';

interface CalendarPanelProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  writtenDates: string[]; // YYYY-MM-DD strings of written diaries
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export const CalendarPanel: React.FC<CalendarPanelProps> = ({
  selectedDate,
  onSelectDate,
  writtenDates
}) => {
  const today = getTodayDateString();
  const { year: initialYear, month: initialMonth } = parseYearMonth(selectedDate);
  
  const [currentYear, setCurrentYear] = useState(initialYear);
  const [currentMonth, setCurrentMonth] = useState(initialMonth); // 1-indexed (1 to 12)

  // Sync year/month with selectedDate prop when it changes externally
  useEffect(() => {
    const { year, month } = parseYearMonth(selectedDate);
    setCurrentYear(year);
    setCurrentMonth(month);
  }, [selectedDate]);

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentYear(prev => prev - 1);
      setCurrentMonth(12);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentYear(prev => prev + 1);
      setCurrentMonth(1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const handleSelectDay = (dateStr: string) => {
    onSelectDate(dateStr);
  };

  const grid = getCalendarGrid(currentYear, currentMonth);

  return (
    <div style={styles.calendarContainer}>
      {/* Month Navigator Header */}
      <div style={styles.header}>
        <button onClick={handlePrevMonth} className="btn-icon" style={styles.navBtn}>
          <ChevronLeft size={16} />
        </button>
        <span style={styles.monthLabel}>
          {currentYear}년 {currentMonth}월
        </span>
        <button onClick={handleNextMonth} className="btn-icon" style={styles.navBtn}>
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Weekday Names */}
      <div style={styles.weekdayGrid}>
        {WEEKDAYS.map((day, idx) => {
          let color = 'var(--text-secondary)';
          if (idx === 0) color = 'var(--accent-rose)'; // Sunday
          if (idx === 6) color = 'var(--accent-cyan)'; // Saturday
          return (
            <div key={day} style={{ ...styles.weekdayCell, color }}>
              {day}
            </div>
          );
        })}
      </div>

      {/* Day Cells Grid */}
      <div style={styles.daysGrid}>
        {grid.map((cell) => {
          const isSelected = cell.dateStr === selectedDate;
          const isToday = cell.dateStr === today;
          const hasEntry = writtenDates.includes(cell.dateStr);
          const cellDayOfWeek = new Date(cell.dateStr).getDay();

          let color = 'var(--text-primary)';
          if (!cell.isCurrentMonth) {
            color = 'var(--text-muted)';
          } else if (cellDayOfWeek === 0) {
            color = 'var(--accent-rose)'; // Sun
          } else if (cellDayOfWeek === 6) {
            color = 'var(--accent-cyan)'; // Sat
          }

          return (
            <div
              key={cell.dateStr}
              onClick={() => handleSelectDay(cell.dateStr)}
              style={{
                ...styles.dayCell,
                color,
                backgroundColor: isSelected 
                  ? 'var(--accent-purple)' 
                  : (isToday ? 'rgba(6, 182, 212, 0.15)' : 'transparent'),
                border: isSelected
                  ? '1px solid var(--accent-purple)'
                  : (isToday ? '1px dashed var(--accent-cyan)' : '1px solid transparent'),
                cursor: 'pointer',
                opacity: cell.isCurrentMonth ? 1 : 0.4
              }}
              title={cell.dateStr}
            >
              <span style={{
                ...styles.dayNum,
                fontWeight: isSelected || isToday ? '700' : '400',
                color: isSelected ? '#ffffff' : color
              }}>
                {cell.dayNum}
              </span>
              
              {/* Dot marker indicating diary presence */}
              {hasEntry && (
                <div style={{
                  ...styles.markerDot,
                  backgroundColor: isSelected ? '#ffffff' : 'var(--accent-purple)'
                }} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  calendarContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '4px',
  },
  navBtn: {
    width: '28px',
    height: '28px',
    borderRadius: 'var(--radius-md)',
  },
  monthLabel: {
    fontFamily: 'Outfit, sans-serif',
    fontSize: '15px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  weekdayGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    textAlign: 'center',
    marginBottom: '4px',
  },
  weekdayCell: {
    fontSize: '11px',
    fontWeight: '600',
    padding: '4px 0',
  },
  daysGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gridGap: '4px',
  },
  dayCell: {
    aspectRatio: '1',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 'var(--radius-md)',
    position: 'relative',
    transition: 'all var(--transition-fast)',
  },
  dayNum: {
    fontSize: '12px',
  },
  markerDot: {
    position: 'absolute',
    bottom: '4px',
    width: '4px',
    height: '4px',
    borderRadius: '50%',
    boxShadow: '0 0 4px rgba(139, 92, 246, 0.5)',
  },
};
export default CalendarPanel;
