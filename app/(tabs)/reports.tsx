import { useState, useEffect } from "react";
import { ScrollView, Text, View, Pressable } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { loadDayRecords, loadSettings } from "@/lib/storage";
import { calculateStatistics, formatMinutes, generateWeeklyReports } from "@/lib/calculations";
import { DayRecord, Settings, Statistics, WeeklyReport } from "@/types/time-tracking";

type PeriodFilter = 'week' | 'month' | 'all';

export default function ReportsScreen() {
  const [records, setRecords] = useState<DayRecord[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [stats, setStats] = useState<Statistics | null>(null);
  const [weeklyReports, setWeeklyReports] = useState<WeeklyReport[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodFilter>('month');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const allRecords = await loadDayRecords();
    const config = await loadSettings();
    
    setRecords(allRecords);
    setSettings(config);

    if (config) {
      const statistics = calculateStatistics(allRecords, config);
      setStats(statistics);

      const reports = generateWeeklyReports(allRecords, config, 4);
      setWeeklyReports(reports);
    }
  };

  const getMaxMinutes = () => {
    if (weeklyReports.length === 0) return 1;
    return Math.max(...weeklyReports.map(r => Math.max(r.totalMinutes, r.expectedMinutes)));
  };

  const maxMinutes = getMaxMinutes();

  return (
    <ScreenContainer className="bg-background">
      <ScrollView 
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingVertical: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 gap-6">
          {/* Título */}
          <Text className="text-2xl font-bold text-foreground">Relatórios</Text>

          {/* Cards de Métricas */}
          <View className="gap-4">
            {/* Banco de Horas */}
            <Pressable
              style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}
              className="bg-surface rounded-2xl p-5 border border-border"
            >
              <View className="flex-row justify-between items-start">
                <View className="flex-1">
                  <Text className="text-sm text-muted mb-1">Banco de Horas</Text>
                  <Text className={`text-3xl font-bold ${
                    stats && stats.bankBalance >= 0 ? 'text-success' : 'text-error'
                  }`}>
                    {stats ? formatMinutes(stats.bankBalance) : '0min'}
                  </Text>
                  <Text className="text-xs text-muted mt-1">
                    {stats && stats.bankBalance >= 0 ? 'Crédito acumulado' : 'Débito acumulado'}
                  </Text>
                </View>
                <View className={`w-12 h-12 rounded-full items-center justify-center ${
                  stats && stats.bankBalance >= 0 ? 'bg-success/20' : 'bg-error/20'
                }`}>
                  <Text className="text-2xl">
                    {stats && stats.bankBalance >= 0 ? '✓' : '⚠'}
                  </Text>
                </View>
              </View>
            </Pressable>

            {/* Horas Extras */}
            <View className="bg-surface rounded-2xl p-5 border border-border">
              <View className="flex-row justify-between items-start">
                <View className="flex-1">
                  <Text className="text-sm text-muted mb-1">Horas Extras (Mês)</Text>
                  <Text className="text-3xl font-bold text-warning">
                    {stats ? formatMinutes(stats.overtimeMonth) : '0min'}
                  </Text>
                  <Text className="text-xs text-muted mt-1">
                    Acima da jornada diária
                  </Text>
                </View>
                <View className="w-12 h-12 rounded-full bg-warning/20 items-center justify-center">
                  <Text className="text-2xl">⏱</Text>
                </View>
              </View>
            </View>

            {/* Débito de Horas */}
            {stats && stats.debtBalance > 0 && (
              <View className="bg-error/10 rounded-2xl p-5 border border-error/30">
                <View className="flex-row justify-between items-start">
                  <View className="flex-1">
                    <Text className="text-sm text-error mb-1">Débito de Horas</Text>
                    <Text className="text-3xl font-bold text-error">
                      {formatMinutes(stats.debtBalance)}
                    </Text>
                    <Text className="text-xs text-error/70 mt-1">
                      Horas a compensar
                    </Text>
                  </View>
                  <View className="w-12 h-12 rounded-full bg-error/20 items-center justify-center">
                    <Text className="text-2xl">⚠️</Text>
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* Filtro de Período */}
          <View className="flex-row gap-2">
            <Pressable
              onPress={() => setSelectedPeriod('week')}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              className={`flex-1 py-2.5 rounded-lg ${
                selectedPeriod === 'week' ? 'bg-primary' : 'bg-surface border border-border'
              }`}
            >
              <Text className={`text-center font-semibold ${
                selectedPeriod === 'week' ? 'text-white' : 'text-foreground'
              }`}>
                Semana
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setSelectedPeriod('month')}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              className={`flex-1 py-2.5 rounded-lg ${
                selectedPeriod === 'month' ? 'bg-primary' : 'bg-surface border border-border'
              }`}
            >
              <Text className={`text-center font-semibold ${
                selectedPeriod === 'month' ? 'text-white' : 'text-foreground'
              }`}>
                Mês
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setSelectedPeriod('all')}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              className={`flex-1 py-2.5 rounded-lg ${
                selectedPeriod === 'all' ? 'bg-primary' : 'bg-surface border border-border'
              }`}
            >
              <Text className={`text-center font-semibold ${
                selectedPeriod === 'all' ? 'text-white' : 'text-foreground'
              }`}>
                Tudo
              </Text>
            </Pressable>
          </View>

          {/* Resumo do Período */}
          <View className="bg-surface rounded-2xl p-5 border border-border">
            <Text className="text-lg font-semibold text-foreground mb-4">
              Resumo do Período
            </Text>
            
            <View className="gap-3">
              {selectedPeriod === 'week' && stats && (
                <>
                  <View className="flex-row justify-between items-center">
                    <Text className="text-muted">Trabalhado esta semana:</Text>
                    <Text className="text-lg font-bold text-foreground">
                      {formatMinutes(stats.totalWorkedWeek)}
                    </Text>
                  </View>
                  <View className="flex-row justify-between items-center">
                    <Text className="text-muted">Esperado:</Text>
                    <Text className="text-lg font-bold text-muted">
                      {settings ? formatMinutes(settings.weeklyHours * 60) : '0min'}
                    </Text>
                  </View>
                </>
              )}

              {selectedPeriod === 'month' && stats && (
                <>
                  <View className="flex-row justify-between items-center">
                    <Text className="text-muted">Trabalhado este mês:</Text>
                    <Text className="text-lg font-bold text-foreground">
                      {formatMinutes(stats.totalWorkedMonth)}
                    </Text>
                  </View>
                </>
              )}

              {selectedPeriod === 'all' && stats && (
                <>
                  <View className="flex-row justify-between items-center">
                    <Text className="text-muted">Total de registros:</Text>
                    <Text className="text-lg font-bold text-foreground">
                      {records.length} dias
                    </Text>
                  </View>
                  <View className="flex-row justify-between items-center">
                    <Text className="text-muted">Saldo total:</Text>
                    <Text className={`text-lg font-bold ${
                      stats.bankBalance >= 0 ? 'text-success' : 'text-error'
                    }`}>
                      {formatMinutes(stats.bankBalance)}
                    </Text>
                  </View>
                </>
              )}
            </View>
          </View>

          {/* Gráfico de Barras - Últimas 4 Semanas */}
          <View className="bg-surface rounded-2xl p-5 border border-border">
            <Text className="text-lg font-semibold text-foreground mb-4">
              Horas por Semana
            </Text>

            {weeklyReports.length > 0 ? (
              <View className="gap-4">
                {weeklyReports.map((report, index) => {
                  const workedPercent = (report.totalMinutes / maxMinutes) * 100;
                  const expectedPercent = (report.expectedMinutes / maxMinutes) * 100;
                  const isPositive = report.balance >= 0;

                  return (
                    <View key={index} className="gap-1.5">
                      <View className="flex-row justify-between items-center">
                        <Text className="text-xs text-muted">
                          {new Date(report.weekStart).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                          {' - '}
                          {new Date(report.weekEnd).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                        </Text>
                        <Text className={`text-xs font-semibold ${
                          isPositive ? 'text-success' : 'text-error'
                        }`}>
                          {isPositive ? '+' : ''}{formatMinutes(report.balance)}
                        </Text>
                      </View>

                      <View className="h-8 bg-muted/20 rounded-lg overflow-hidden relative">
                        {/* Barra esperada (linha tracejada) */}
                        <View 
                          className="absolute top-0 left-0 h-full border-r-2 border-dashed border-muted"
                          style={{ width: `${expectedPercent}%` }}
                        />
                        
                        {/* Barra trabalhada */}
                        <View 
                          className={`h-full rounded-lg ${
                            isPositive ? 'bg-success' : 'bg-error'
                          }`}
                          style={{ width: `${workedPercent}%` }}
                        />

                        {/* Texto dentro da barra */}
                        <View className="absolute inset-0 justify-center px-2">
                          <Text className="text-xs font-semibold text-white">
                            {formatMinutes(report.totalMinutes)}
                          </Text>
                        </View>
                      </View>
                    </View>
                  );
                })}

                <View className="flex-row items-center gap-4 mt-2 pt-3 border-t border-border">
                  <View className="flex-row items-center gap-2">
                    <View className="w-3 h-3 rounded bg-success" />
                    <Text className="text-xs text-muted">Trabalhado</Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <View className="w-3 h-0.5 border-t-2 border-dashed border-muted" />
                    <Text className="text-xs text-muted">Esperado</Text>
                  </View>
                </View>
              </View>
            ) : (
              <Text className="text-muted text-center py-4">
                Nenhum dado disponível
              </Text>
            )}
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
