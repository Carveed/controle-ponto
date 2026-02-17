import AsyncStorage from '@react-native-async-storage/async-storage';
import { DayRecord, Settings, DEFAULT_SETTINGS } from '@/types/time-tracking';

/**
 * Chaves de armazenamento
 */
const STORAGE_KEYS = {
  DAYS: 'time_tracking_days',
  SETTINGS: 'time_tracking_settings',
} as const;

/**
 * Carrega todos os registros de dias
 */
export async function loadDayRecords(): Promise<DayRecord[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.DAYS);
    if (!data) return [];
    return JSON.parse(data);
  } catch (error) {
    console.error('Erro ao carregar registros de dias:', error);
    return [];
  }
}

/**
 * Salva todos os registros de dias
 */
export async function saveDayRecords(records: DayRecord[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.DAYS, JSON.stringify(records));
  } catch (error) {
    console.error('Erro ao salvar registros de dias:', error);
    throw error;
  }
}

/**
 * Carrega o registro de um dia específico
 */
export async function loadDayRecord(date: string): Promise<DayRecord | null> {
  const records = await loadDayRecords();
  return records.find(r => r.date === date) || null;
}

/**
 * Salva ou atualiza o registro de um dia específico
 */
export async function saveDayRecord(record: DayRecord): Promise<void> {
  const records = await loadDayRecords();
  const index = records.findIndex(r => r.date === record.date);
  
  if (index >= 0) {
    records[index] = record;
  } else {
    records.push(record);
  }
  
  // Ordenar por data (mais recente primeiro)
  records.sort((a, b) => b.date.localeCompare(a.date));
  
  await saveDayRecords(records);
}

/**
 * Remove o registro de um dia específico
 */
export async function deleteDayRecord(date: string): Promise<void> {
  const records = await loadDayRecords();
  const filtered = records.filter(r => r.date !== date);
  await saveDayRecords(filtered);
}

/**
 * Carrega as configurações do usuário
 */
export async function loadSettings(): Promise<Settings> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!data) return DEFAULT_SETTINGS;
    
    const settings = JSON.parse(data);
    // Recalcular dailyHours baseado em weeklyHours e workDays
    settings.dailyHours = settings.weeklyHours / settings.workDays.length;
    return settings;
  } catch (error) {
    console.error('Erro ao carregar configurações:', error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Salva as configurações do usuário
 */
export async function saveSettings(settings: Settings): Promise<void> {
  try {
    // Recalcular dailyHours antes de salvar
    const settingsToSave = {
      ...settings,
      dailyHours: settings.weeklyHours / settings.workDays.length,
    };
    await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settingsToSave));
  } catch (error) {
    console.error('Erro ao salvar configurações:', error);
    throw error;
  }
}

/**
 * Limpa todos os dados de marcações (mantém configurações)
 */
export async function clearAllRecords(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.DAYS);
  } catch (error) {
    console.error('Erro ao limpar registros:', error);
    throw error;
  }
}

/**
 * Exporta todos os dados como JSON
 */
export async function exportData(): Promise<string> {
  const records = await loadDayRecords();
  const settings = await loadSettings();
  
  return JSON.stringify({
    version: '1.0',
    exportDate: new Date().toISOString(),
    settings,
    records,
  }, null, 2);
}

/**
 * Importa dados de um JSON exportado
 */
export async function importData(jsonData: string): Promise<void> {
  try {
    const data = JSON.parse(jsonData);
    
    if (data.settings) {
      await saveSettings(data.settings);
    }
    
    if (data.records) {
      await saveDayRecords(data.records);
    }
  } catch (error) {
    console.error('Erro ao importar dados:', error);
    throw error;
  }
}
