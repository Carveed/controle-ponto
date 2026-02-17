import { DayRecord, TimeEntry, Settings, Statistics, WeeklyReport } from '@/types/time-tracking';

/**
 * Converte minutos para string formatada (ex: "8h 30min")
 */
export function formatMinutes(minutes: number): string {
  const absMinutes = Math.abs(minutes);
  const hours = Math.floor(absMinutes / 60);
  const mins = absMinutes % 60;
  
  const sign = minutes < 0 ? '-' : '';
  
  if (hours === 0) {
    return `${sign}${mins}min`;
  }
  
  if (mins === 0) {
    return `${sign}${hours}h`;
  }
  
  return `${sign}${hours}h ${mins}min`;
}

/**
 * Calcula minutos trabalhados em um dia baseado nas marcações
 */
export function calculateDayMinutes(entries: TimeEntry[]): number {
  if (entries.length === 0) return 0;
  
  // Ordenar por timestamp
  const sorted = [...entries].sort((a, b) => 
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
  
  let totalMinutes = 0;
  let lastIn: Date | null = null;
  let inBreak = false;
  
  for (const entry of sorted) {
    const timestamp = new Date(entry.timestamp);
    
    switch (entry.type) {
      case 'in':
        if (!inBreak) {
          lastIn = timestamp;
        }
        break;
        
      case 'out':
        if (lastIn && !inBreak) {
          const diff = timestamp.getTime() - lastIn.getTime();
          totalMinutes += Math.floor(diff / (1000 * 60));
          lastIn = null;
        }
        break;
        
      case 'break_start':
        if (lastIn) {
          const diff = timestamp.getTime() - lastIn.getTime();
          totalMinutes += Math.floor(diff / (1000 * 60));
          inBreak = true;
        }
        break;
        
      case 'break_end':
        if (inBreak) {
          lastIn = timestamp;
          inBreak = false;
        }
        break;
    }
  }
  
  return totalMinutes;
}

/**
 * Obtém a data de hoje no formato YYYY-MM-DD
 */
export function getTodayDate(): string {
  const today = new Date();
  return formatDate(today);
}

/**
 * Formata uma data para YYYY-MM-DD
 */
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Obtém o primeiro e último dia da semana atual
 */
export function getCurrentWeekRange(): { start: string; end: string } {
  const today = new Date();
  const dayOfWeek = today.getDay();
  
  // Ajustar para segunda-feira como primeiro dia da semana
  const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  
  const monday = new Date(today);
  monday.setDate(today.getDate() + diff);
  
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  
  return {
    start: formatDate(monday),
    end: formatDate(sunday),
  };
}

/**
 * Obtém o primeiro e último dia do mês atual
 */
export function getCurrentMonthRange(): { start: string; end: string } {
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  
  return {
    start: formatDate(firstDay),
    end: formatDate(lastDay),
  };
}

/**
 * Filtra registros por intervalo de datas
 */
export function filterRecordsByRange(
  records: DayRecord[],
  startDate: string,
  endDate: string
): DayRecord[] {
  return records.filter(r => r.date >= startDate && r.date <= endDate);
}

/**
 * Calcula o total de minutos trabalhados em um período
 */
export function calculateTotalMinutes(records: DayRecord[]): number {
  return records.reduce((total, record) => {
    if (record.type === 'off' || record.type === 'holiday') {
      return total;
    }
    return total + calculateDayMinutes(record.entries);
  }, 0);
}

/**
 * Calcula minutos esperados baseado nas configurações e dias de trabalho
 */
export function calculateExpectedMinutes(
  records: DayRecord[],
  settings: Settings
): number {
  let workDaysCount = 0;
  
  for (const record of records) {
    const date = new Date(record.date + 'T00:00:00');
    const dayOfWeek = date.getDay();
    
    // Contar apenas dias que deveriam ser trabalhados
    if (settings.workDays.includes(dayOfWeek)) {
      workDaysCount++;
    }
  }
  
  return workDaysCount * settings.dailyHours * 60;
}

/**
 * Calcula estatísticas completas
 */
export function calculateStatistics(
  records: DayRecord[],
  settings: Settings
): Statistics {
  const today = getTodayDate();
  const weekRange = getCurrentWeekRange();
  const monthRange = getCurrentMonthRange();
  
  // Minutos trabalhados hoje
  const todayRecord = records.find(r => r.date === today);
  const totalWorkedToday = todayRecord ? calculateDayMinutes(todayRecord.entries) : 0;
  
  // Minutos trabalhados na semana
  const weekRecords = filterRecordsByRange(records, weekRange.start, weekRange.end);
  const totalWorkedWeek = calculateTotalMinutes(weekRecords);
  
  // Minutos trabalhados no mês
  const monthRecords = filterRecordsByRange(records, monthRange.start, monthRange.end);
  const totalWorkedMonth = calculateTotalMinutes(monthRecords);
  
  // Banco de horas (considerando todos os registros históricos)
  const totalWorked = calculateTotalMinutes(records);
  const expectedTotal = calculateExpectedMinutes(records, settings);
  const bankBalance = totalWorked - expectedTotal;
  
  // Horas extras do mês (apenas positivas acima da jornada diária)
  let overtimeMonth = 0;
  for (const record of monthRecords) {
    if (record.type === 'normal') {
      const worked = calculateDayMinutes(record.entries);
      const expected = settings.dailyHours * 60;
      if (worked > expected) {
        overtimeMonth += (worked - expected);
      }
    }
  }
  
  // Débito (apenas se banco de horas for negativo)
  const debtBalance = bankBalance < 0 ? Math.abs(bankBalance) : 0;
  
  return {
    totalWorkedToday,
    totalWorkedWeek,
    totalWorkedMonth,
    bankBalance,
    overtimeMonth,
    debtBalance,
  };
}

/**
 * Gera relatório semanal para as últimas N semanas
 */
export function generateWeeklyReports(
  records: DayRecord[],
  settings: Settings,
  weeksCount: number = 4
): WeeklyReport[] {
  const reports: WeeklyReport[] = [];
  const today = new Date();
  
  for (let i = 0; i < weeksCount; i++) {
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - (today.getDay() === 0 ? 6 : today.getDay() - 1) - (i * 7));
    
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    
    const startStr = formatDate(weekStart);
    const endStr = formatDate(weekEnd);
    
    const weekRecords = filterRecordsByRange(records, startStr, endStr);
    const totalMinutes = calculateTotalMinutes(weekRecords);
    const expectedMinutes = settings.weeklyHours * 60;
    
    reports.push({
      weekStart: startStr,
      weekEnd: endStr,
      totalMinutes,
      expectedMinutes,
      balance: totalMinutes - expectedMinutes,
    });
  }
  
  return reports.reverse(); // Mais antiga para mais recente
}
