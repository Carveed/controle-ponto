import { useState, useEffect } from "react";
import { ScrollView, Text, View, Pressable, Platform, Alert } from "react-native";
import * as Haptics from "expo-haptics";
import { ScreenContainer } from "@/components/screen-container";
import { loadDayRecord, saveDayRecord, loadSettings } from "@/lib/storage";
import { getTodayDate, calculateDayMinutes, formatMinutes } from "@/lib/calculations";
import { setupNotifications, sendInstantNotification } from "@/lib/notifications";
import { DayRecord, TimeEntry, Settings } from "@/types/time-tracking";

type ClockType = 'in' | 'break1_start' | 'break1_end' | 'break2_start' | 'break2_end' | 'out';

export default function HomeScreen() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [todayRecord, setTodayRecord] = useState<DayRecord | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  // Atualizar relógio a cada segundo
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Carregar dados ao montar
  useEffect(() => {
    loadData();
    initializeNotifications();
  }, []);

  const initializeNotifications = async () => {
    if (Platform.OS !== "web") {
      const enabled = await setupNotifications();
      setNotificationsEnabled(enabled || false);
    }
  };

  const loadData = async () => {
    const today = getTodayDate();
    const record = await loadDayRecord(today);
    const config = await loadSettings();
    
    setTodayRecord(record);
    setSettings(config);
  };

  const handleClockAction = async (type: ClockType) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    const today = getTodayDate();
    const now = new Date().toISOString();

    // Validações
    if (!todayRecord) {
      // Primeiro ponto do dia deve ser entrada
      if (type !== 'in') {
        Alert.alert("Erro", "Primeira marcação deve ser de entrada");
        return;
      }
    } else {
      // Verificar sequência lógica
      const lastEntry = getLastEntry();
      
      // Contar quantas pausas já foram marcadas
      const breakStarts = todayRecord.entries.filter((e: TimeEntry) => e.type === 'break_start').length;
      const breakEnds = todayRecord.entries.filter((e: TimeEntry) => e.type === 'break_end').length;

      if (type === 'in' && lastEntry && (lastEntry.type === 'in' || (lastEntry.type === 'break_end' && breakStarts > breakEnds))) {
        Alert.alert("Erro", "Você já marcou entrada. Marque pausa ou saída.");
        return;
      }

      if ((type === 'break1_start' as any) && (!lastEntry || lastEntry.type !== 'in')) {
        Alert.alert("Erro", "Marque entrada primeiro");
        return;
      }

      if ((type === 'break1_end' as any) && (!lastEntry || lastEntry.type !== 'break_start' || breakStarts !== breakEnds + 1)) {
        Alert.alert("Erro", "Marque início da pausa 1 primeiro");
        return;
      }

      if ((type === 'break2_start' as any) && (!lastEntry || lastEntry.type !== 'break_end' || breakStarts !== breakEnds + 1)) {
        Alert.alert("Erro", "Marque fim da pausa 1 primeiro");
        return;
      }

      if ((type === 'break2_end' as any) && (!lastEntry || lastEntry.type !== 'break_start' || breakStarts !== breakEnds + 1)) {
        Alert.alert("Erro", "Marque início da pausa 2 primeiro");
        return;
      }

      if (type === 'out' && (!lastEntry || lastEntry.type !== 'break_end' || breakEnds !== 2)) {
        Alert.alert("Erro", "Marque fim da pausa 2 primeiro");
        return;
      }

      // Validar intervalo de 1h entre pausas
      if ((type === 'break2_start' as any) && lastEntry && lastEntry.type === 'break_end' && breakEnds === 1) {
        const break1End = new Date(lastEntry.timestamp);
        const nowDate = typeof now === 'string' ? new Date(now) : new Date();
        const timeDiff = nowDate.getTime() - break1End.getTime();
        const hoursDiff = timeDiff / (1000 * 60 * 60);

        if (hoursDiff < 1) {
          Alert.alert(
            "Aviso",
            `Intervalo de pausa deve ser de 1 hora. Faltam ${(1 - hoursDiff).toFixed(2)} horas.`
          );
          return;
        }
      }
    }

    // Criar nova entrada
    const newEntry: TimeEntry = {
      id: `${Date.now()}`,
      timestamp: now,
      type: type === 'break1_start' || type === 'break2_start' ? 'break_start' : 
            type === 'break1_end' || type === 'break2_end' ? 'break_end' :
            (type as any),
    };

    let record = todayRecord;
    
    if (!record) {
      record = {
        date: today,
        entries: [newEntry],
        type: 'normal',
      };
    } else {
      record = {
        ...record,
        entries: [...record.entries, newEntry],
      };
    }

    await saveDayRecord(record);
    setTodayRecord(record);

    // Enviar notificação
    if (notificationsEnabled) {
      const labels: Record<ClockType, string> = {
        'in': '✅ Entrada marcada',
        'break1_start': '☕ Pausa 1 iniciada',
        'break1_end': '🔔 Pausa 1 finalizada',
        'break2_start': '☕ Pausa 2 iniciada',
        'break2_end': '🔔 Pausa 2 finalizada',
        'out': '👋 Saída marcada',
      };

      await sendInstantNotification(
        labels[type],
        `Horário: ${new Date(now).toLocaleTimeString('pt-BR')}`
      );
    }
  };

  const getLastEntry = () => {
    if (!todayRecord || todayRecord.entries.length === 0) return null;
    return [...todayRecord.entries].sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )[0];
  };

  const formatTime = (date: Date) => {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };

  const formatDateDisplay = (date: Date) => {
    const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 
                    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    
    const dayName = days[date.getDay()];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    
    return `${dayName}, ${day} de ${month} de ${year}`;
  };

  const getClockEntries = () => {
    if (!todayRecord) return { in: null, break1Start: null, break1End: null, break2Start: null, break2End: null, out: null };

    const entries = todayRecord.entries;
    let inEntry = null, break1Start = null, break1End = null, break2Start = null, break2End = null, outEntry = null;
    let breakCount = 0;

    for (const entry of entries) {
      if (entry.type === 'in') {
        inEntry = entry;
      } else if (entry.type === 'break_start') {
        breakCount++;
        if (breakCount === 1) break1Start = entry;
        else if (breakCount === 2) break2Start = entry;
      } else if (entry.type === 'break_end') {
        if (breakCount === 1) break1End = entry;
        else if (breakCount === 2) break2End = entry;
      } else if (entry.type === 'out') {
        outEntry = entry;
      }
    }

    return { in: inEntry, break1Start, break1End, break2Start, break2End, out: outEntry };
  };

  const calculatePeriodMinutes = (start: TimeEntry | null, end: TimeEntry | null) => {
    if (!start || !end) return 0;
    const diff = new Date(end.timestamp).getTime() - new Date(start.timestamp).getTime();
    return Math.floor(diff / (1000 * 60));
  };

  const clocks = getClockEntries();
  const workedMinutes = todayRecord ? calculateDayMinutes(todayRecord.entries) : 0;

  const period1Minutes = calculatePeriodMinutes(clocks.in, clocks.break1Start);
  const period2Minutes = calculatePeriodMinutes(clocks.break1End, clocks.break2Start);
  const period3Minutes = calculatePeriodMinutes(clocks.break2End, clocks.out);

  return (
    <ScreenContainer className="bg-background">
      <ScrollView 
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingVertical: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 gap-4">
          {/* Card de Data e Hora */}
          <View className="bg-surface rounded-3xl p-6 shadow-sm border border-border">
            <Text className="text-sm text-muted text-center mb-2">
              {formatDateDisplay(currentTime)}
            </Text>
            <Text className="text-6xl font-bold text-foreground text-center tracking-tight">
              {formatTime(currentTime)}
            </Text>
          </View>

          {/* Botões de Marcação */}
          <View className="gap-3">
            {/* Entrada */}
            <Pressable
              onPress={() => handleClockAction('in')}
              disabled={clocks.in !== null}
              style={({ pressed }) => [
                {
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                  opacity: clocks.in !== null ? 0.5 : (pressed ? 0.9 : 1),
                },
              ]}
              className={`rounded-2xl p-4 items-center justify-center ${
                clocks.in ? 'bg-success/20' : 'bg-primary'
              }`}
            >
              <Text className={`text-lg font-bold ${clocks.in ? 'text-success' : 'text-white'}`}>
                {clocks.in ? `✓ Entrada: ${new Date(clocks.in.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : '📍 Marcar Entrada'}
              </Text>
            </Pressable>

            {/* Pausa 1 */}
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => handleClockAction('break1_start')}
                disabled={!clocks.in || clocks.break1Start !== null}
                style={({ pressed }) => [
                  { flex: 1 },
                  {
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                    opacity: !clocks.in || clocks.break1Start !== null ? 0.5 : (pressed ? 0.9 : 1),
                  },
                ]}
                className={`rounded-2xl p-4 items-center justify-center ${
                  clocks.break1Start ? 'bg-warning/20' : 'bg-primary'
                }`}
              >
                <Text className={`text-sm font-bold ${clocks.break1Start ? 'text-warning' : 'text-white'}`}>
                  {clocks.break1Start ? `☕ ${new Date(clocks.break1Start.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : '☕ Pausa 1'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleClockAction('break1_end')}
                disabled={!clocks.break1Start || clocks.break1End !== null}
                style={({ pressed }) => [
                  { flex: 1 },
                  {
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                    opacity: !clocks.break1Start || clocks.break1End !== null ? 0.5 : (pressed ? 0.9 : 1),
                  },
                ]}
                className={`rounded-2xl p-4 items-center justify-center ${
                  clocks.break1End ? 'bg-success/20' : 'bg-primary'
                }`}
              >
                <Text className={`text-sm font-bold ${clocks.break1End ? 'text-success' : 'text-white'}`}>
                  {clocks.break1End ? `✓ ${new Date(clocks.break1End.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : '✓ Fim'}
                </Text>
              </Pressable>
            </View>

            {/* Pausa 2 */}
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => handleClockAction('break2_start')}
                disabled={!clocks.break1End || clocks.break2Start !== null}
                style={({ pressed }) => [
                  { flex: 1 },
                  {
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                    opacity: !clocks.break1End || clocks.break2Start !== null ? 0.5 : (pressed ? 0.9 : 1),
                  },
                ]}
                className={`rounded-2xl p-4 items-center justify-center ${
                  clocks.break2Start ? 'bg-warning/20' : 'bg-primary'
                }`}
              >
                <Text className={`text-sm font-bold ${clocks.break2Start ? 'text-warning' : 'text-white'}`}>
                  {clocks.break2Start ? `☕ ${new Date(clocks.break2Start.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : '☕ Pausa 2'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleClockAction('break2_end')}
                disabled={!clocks.break2Start || clocks.break2End !== null}
                style={({ pressed }) => [
                  { flex: 1 },
                  {
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                    opacity: !clocks.break2Start || clocks.break2End !== null ? 0.5 : (pressed ? 0.9 : 1),
                  },
                ]}
                className={`rounded-2xl p-4 items-center justify-center ${
                  clocks.break2End ? 'bg-success/20' : 'bg-primary'
                }`}
              >
                <Text className={`text-sm font-bold ${clocks.break2End ? 'text-success' : 'text-white'}`}>
                  {clocks.break2End ? `✓ ${new Date(clocks.break2End.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : '✓ Fim'}
                </Text>
              </Pressable>
            </View>

            {/* Saída */}
            <Pressable
              onPress={() => handleClockAction('out')}
              disabled={!clocks.break2End || clocks.out !== null}
              style={({ pressed }) => [
                {
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                  opacity: !clocks.break2End || clocks.out !== null ? 0.5 : (pressed ? 0.9 : 1),
                },
              ]}
              className={`rounded-2xl p-4 items-center justify-center ${
                clocks.out ? 'bg-error/20' : 'bg-primary'
              }`}
            >
              <Text className={`text-lg font-bold ${clocks.out ? 'text-error' : 'text-white'}`}>
                {clocks.out ? `👋 Saída: ${new Date(clocks.out.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : '👋 Marcar Saída'}
              </Text>
            </Pressable>
          </View>

          {/* Resumo de Períodos */}
          {clocks.in && (
            <View className="bg-surface rounded-2xl p-5 border border-border gap-3">
              <Text className="text-lg font-semibold text-foreground">Períodos Trabalhados</Text>
              
              {clocks.break1Start && (
                <View className="flex-row justify-between items-center py-2 border-b border-border/50">
                  <Text className="text-foreground">Período 1 (Entrada → Pausa 1):</Text>
                  <Text className="text-primary font-bold">{formatMinutes(period1Minutes)}</Text>
                </View>
              )}

              {clocks.break1End && clocks.break2Start && (
                <View className="flex-row justify-between items-center py-2 border-b border-border/50">
                  <Text className="text-foreground">Período 2 (Pausa 1 → Pausa 2):</Text>
                  <Text className="text-primary font-bold">{formatMinutes(period2Minutes)}</Text>
                </View>
              )}

              {clocks.break2End && (
                <View className="flex-row justify-between items-center py-2 border-b border-border/50">
                  <Text className="text-foreground">Período 3 (Pausa 2 → Saída):</Text>
                  <Text className="text-primary font-bold">{formatMinutes(period3Minutes)}</Text>
                </View>
              )}

              <View className="flex-row justify-between items-center pt-2 border-t border-border">
                <Text className="text-foreground font-semibold">Total de Hoje:</Text>
                <Text className="text-2xl font-bold text-primary">{formatMinutes(workedMinutes)}</Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
