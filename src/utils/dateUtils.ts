/**
 * Returns today's date formatted as YYYY-MM-DD in local time.
 */
export function getTodayDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const date = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${date}`;
}

/**
 * Formats a YYYY-MM-DD date string into a user-friendly format (e.g. 2026년 6월 29일).
 */
export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[0]}년 ${parseInt(parts[1], 10)}월 ${parseInt(parts[2], 10)}일`;
}

/**
 * Returns the year and month of a date string as { year: number, month: number }
 */
export function parseYearMonth(dateStr: string): { year: number; month: number } {
  const parts = dateStr.split('-');
  if (parts.length < 2) {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  }
  return {
    year: parseInt(parts[0], 10),
    month: parseInt(parts[1], 10),
  };
}

/**
 * Returns all dates for a given year and month to display in a calendar panel,
 * including paddings for the start/end of the month (grid of 35 or 42 days).
 */
export interface CalendarDay {
  dateStr: string;
  dayNum: number;
  isCurrentMonth: boolean;
}

export function getCalendarGrid(year: number, month: number): CalendarDay[] {
  // month is 1-indexed (1 to 12)
  const firstDayIndex = new Date(year, month - 1, 1).getDay(); // 0 is Sunday, ..., 6 is Saturday
  const totalDays = new Date(year, month, 0).getDate(); // last day of current month
  const prevMonthTotalDays = new Date(year, month - 1, 0).getDate(); // last day of previous month

  const grid: CalendarDay[] = [];

  // 1. Previous month trailing days
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const dayNum = prevMonthTotalDays - i;
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    const dateStr = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    grid.push({ dateStr, dayNum, isCurrentMonth: false });
  }

  // 2. Current month days
  for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    grid.push({ dateStr, dayNum, isCurrentMonth: true });
  }

  // 3. Next month leading days (pad up to multiple of 7)
  const totalCells = grid.length <= 35 ? 35 : 42;
  const nextMonthPadding = totalCells - grid.length;
  for (let dayNum = 1; dayNum <= nextMonthPadding; dayNum++) {
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    const dateStr = `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    grid.push({ dateStr, dayNum, isCurrentMonth: false });
  }

  return grid;
}
