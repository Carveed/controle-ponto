/**
 * Tipos de marcação de ponto
 */
export type TimeEntryType = 'in' | 'out' | 'break_start' | 'break_end';

/**
 * Tipos de dia
 */
export type DayType = 'normal' | 'off' | 'early_leave' | 'holiday';

/**
 * Interface para uma marcação de ponto individual
 */
export interface TimeEntry {
  id: string;
  timestamp: string; // ISO 8601 format
  type: TimeEntryType;
}

/**
 * Interface para o registro de um dia completo
 */
export interface DayRecord {
  date: string; // YYYY-MM-DD format
  entries: TimeEntry[];
  type: DayType;
  earlyLeaveTime?: string; // ISO 8601 format, usado quando type = 'early_leave'
  notes?: string; // Notas opcionais sobre o dia
}

/**
 * Interface para configurações do usuário
 */
export interface Settings {
  weeklyHours: number; // Horas semanais esperadas (ex: 40)
  workDays: number[]; // Dias da semana de trabalho (0=domingo, 1=segunda, ..., 6=sábado)
  dailyHours: number; // Horas diárias esperadas (calculado: weeklyHours / workDays.length)
}

/**
 * Interface para estatísticas calculadas
 */
export interface Statistics {
  totalWorkedToday: number; // Minutos trabalhados hoje
  totalWorkedWeek: number; // Minutos trabalhados na semana
  totalWorkedMonth: number; // Minutos trabalhados no mês
  bankBalance: number; // Saldo do banco de horas em minutos (pode ser negativo)
  overtimeMonth: number; // Horas extras do mês em minutos
  debtBalance: number; // Débito de horas em minutos (sempre positivo, 0 se não houver débito)
}

/**
 * Interface para dados de relatório semanal
 */
export interface WeeklyReport {
  weekStart: string; // YYYY-MM-DD
  weekEnd: string; // YYYY-MM-DD
  totalMinutes: number;
  expectedMinutes: number;
  balance: number; // totalMinutes - expectedMinutes
}

/**
 * Configurações padrão
 */
export const DEFAULT_SETTINGS: Settings = {
  weeklyHours: 40,
  workDays: [1, 2, 3, 4, 5], // Segunda a sexta
  dailyHours: 8, // 40 / 5
};
