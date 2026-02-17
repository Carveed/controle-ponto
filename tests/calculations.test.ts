import { describe, it, expect } from 'vitest';
import {
  formatMinutes,
  calculateDayMinutes,
  getTodayDate,
  formatDate,
  calculateStatistics,
} from '@/lib/calculations';
import { TimeEntry, DayRecord, Settings } from '@/types/time-tracking';

describe('formatMinutes', () => {
  it('deve formatar minutos corretamente', () => {
    expect(formatMinutes(0)).toBe('0min');
    expect(formatMinutes(30)).toBe('30min');
    expect(formatMinutes(60)).toBe('1h');
    expect(formatMinutes(90)).toBe('1h 30min');
    expect(formatMinutes(480)).toBe('8h');
    expect(formatMinutes(510)).toBe('8h 30min');
  });

  it('deve formatar minutos negativos corretamente', () => {
    expect(formatMinutes(-30)).toBe('-30min');
    expect(formatMinutes(-60)).toBe('-1h');
    expect(formatMinutes(-90)).toBe('-1h 30min');
  });
});

describe('calculateDayMinutes', () => {
  it('deve retornar 0 para array vazio', () => {
    expect(calculateDayMinutes([])).toBe(0);
  });

  it('deve calcular corretamente entrada e saída simples', () => {
    const entries: TimeEntry[] = [
      { id: '1', timestamp: '2024-01-15T08:00:00.000Z', type: 'in' },
      { id: '2', timestamp: '2024-01-15T12:00:00.000Z', type: 'out' },
    ];
    expect(calculateDayMinutes(entries)).toBe(240); // 4 horas = 240 minutos
  });

  it('deve calcular corretamente com múltiplas entradas e saídas', () => {
    const entries: TimeEntry[] = [
      { id: '1', timestamp: '2024-01-15T08:00:00.000Z', type: 'in' },
      { id: '2', timestamp: '2024-01-15T12:00:00.000Z', type: 'out' },
      { id: '3', timestamp: '2024-01-15T13:00:00.000Z', type: 'in' },
      { id: '4', timestamp: '2024-01-15T17:00:00.000Z', type: 'out' },
    ];
    expect(calculateDayMinutes(entries)).toBe(480); // 8 horas = 480 minutos
  });

  it('deve calcular corretamente com pausas', () => {
    const entries: TimeEntry[] = [
      { id: '1', timestamp: '2024-01-15T08:00:00.000Z', type: 'in' },
      { id: '2', timestamp: '2024-01-15T12:00:00.000Z', type: 'break_start' },
      { id: '3', timestamp: '2024-01-15T13:00:00.000Z', type: 'break_end' },
      { id: '4', timestamp: '2024-01-15T17:00:00.000Z', type: 'out' },
    ];
    expect(calculateDayMinutes(entries)).toBe(480); // 8 horas = 480 minutos (4h + 4h)
  });
});

describe('formatDate', () => {
  it('deve formatar data corretamente', () => {
    const date = new Date('2024-01-15T10:30:00.000Z');
    const formatted = formatDate(date);
    expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('getTodayDate', () => {
  it('deve retornar data de hoje no formato YYYY-MM-DD', () => {
    const today = getTodayDate();
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('calculateStatistics', () => {
  const settings: Settings = {
    weeklyHours: 40,
    workDays: [1, 2, 3, 4, 5],
    dailyHours: 8,
  };

  it('deve calcular estatísticas para registros vazios', () => {
    const stats = calculateStatistics([], settings);
    expect(stats.totalWorkedToday).toBe(0);
    expect(stats.totalWorkedWeek).toBe(0);
    expect(stats.totalWorkedMonth).toBe(0);
    expect(stats.bankBalance).toBe(0);
    expect(stats.overtimeMonth).toBe(0);
    expect(stats.debtBalance).toBe(0);
  });

  it('deve calcular banco de horas positivo corretamente', () => {
    const records: DayRecord[] = [
      {
        date: '2024-01-15',
        type: 'normal',
        entries: [
          { id: '1', timestamp: '2024-01-15T08:00:00.000Z', type: 'in' },
          { id: '2', timestamp: '2024-01-15T18:00:00.000Z', type: 'out' },
        ],
      },
    ];

    const stats = calculateStatistics(records, settings);
    // Trabalhou 10h (600min), esperado 8h (480min) = +2h (120min)
    expect(stats.bankBalance).toBe(120);
    expect(stats.debtBalance).toBe(0);
  });

  it('deve calcular débito de horas corretamente', () => {
    const records: DayRecord[] = [
      {
        date: '2024-01-15',
        type: 'normal',
        entries: [
          { id: '1', timestamp: '2024-01-15T08:00:00.000Z', type: 'in' },
          { id: '2', timestamp: '2024-01-15T14:00:00.000Z', type: 'out' },
        ],
      },
    ];

    const stats = calculateStatistics(records, settings);
    // Trabalhou 6h (360min), esperado 8h (480min) = -2h (-120min)
    expect(stats.bankBalance).toBe(-120);
    expect(stats.debtBalance).toBe(120);
  });

  it('deve calcular horas extras do mês corretamente', () => {
    // Usar data do mês atual para o teste
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    const records: DayRecord[] = [
      {
        date: dateStr,
        type: 'normal',
        entries: [
          { id: '1', timestamp: `${dateStr}T08:00:00.000Z`, type: 'in' },
          { id: '2', timestamp: `${dateStr}T19:00:00.000Z`, type: 'out' },
        ],
      },
    ];

    const stats = calculateStatistics(records, settings);
    // Trabalhou 11h (660min), esperado 8h (480min) = +3h extras (180min)
    expect(stats.overtimeMonth).toBe(180);
  });
});
