import { useState, useEffect } from "react";
import { ScrollView, Text, View, Pressable, Platform } from "react-native";
import * as Haptics from "expo-haptics";
import { ScreenContainer } from "@/components/screen-container";
import { loadDayRecord, saveDayRecord, loadSettings } from "@/lib/storage";
import { getTodayDate, calculateDayMinutes, formatMinutes } from "@/lib/calculations";
import { DayRecord, TimeEntry, Settings } from "@/types/time-tracking";

export default function HomeScreen() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [todayRecord, setTodayRecord] = useState<DayRecord | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [isWorking, setIsWorking] = useState(false);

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
  }, []);

  // Verificar se está trabalhando
  useEffect(() => {
    if (!todayRecord) {
      setIsWorking(false);
      return;
    }

    const sorted = [...todayRecord.entries].sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    const lastEntry = sorted[0];
    if (!lastEntry) {
      setIsWorking(false);
      return;
    }

    // Está trabalhando se a última marcação foi 'in' ou 'break_end'
    setIsWorking(lastEntry.type === 'in' || lastEntry.type === 'break_end');
  }, [todayRecord]);

  const loadData = async () => {
    const today = getTodayDate();
    const record = await loadDayRecord(today);
    const config = await loadSettings();
    
    setTodayRecord(record);
    setSettings(config);
  };

  const handleClockIn = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    const today = getTodayDate();
    const now = new Date().toISOString();

    const newEntry: TimeEntry = {
      id: `${Date.now()}`,
      timestamp: now,
      type: isWorking ? 'out' : 'in',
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

  const getLastEntries = () => {
    if (!todayRecord || todayRecord.entries.length === 0) return [];
    
    return [...todayRecord.entries]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 3);
  };

  const getEntryLabel = (type: string) => {
    switch (type) {
      case 'in': return 'Entrada';
      case 'out': return 'Saída';
      case 'break_start': return 'Início Pausa';
      case 'break_end': return 'Fim Pausa';
      default: return type;
    }
  };

  const workedMinutes = todayRecord ? calculateDayMinutes(todayRecord.entries) : 0;
  const lastEntries = getLastEntries();

  return (
    <ScreenContainer className="bg-background">
      <ScrollView 
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingVertical: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 gap-6">
          {/* Card de Data e Hora */}
          <View className="bg-surface rounded-3xl p-6 shadow-sm border border-border">
            <Text className="text-sm text-muted text-center mb-2">
              {formatDateDisplay(currentTime)}
            </Text>
            <Text className="text-6xl font-bold text-foreground text-center tracking-tight">
              {formatTime(currentTime)}
            </Text>
          </View>

          {/* Status */}
          <View className="items-center">
            <View className={`px-4 py-2 rounded-full ${isWorking ? 'bg-success/20' : 'bg-muted/20'}`}>
              <Text className={`text-sm font-semibold ${isWorking ? 'text-success' : 'text-muted'}`}>
                {isWorking ? '● Trabalhando' : '○ Fora do expediente'}
              </Text>
            </View>
          </View>

          {/* Botão Principal */}
          <Pressable
            onPress={handleClockIn}
            style={({ pressed }) => [
              {
                transform: [{ scale: pressed ? 0.97 : 1 }],
                opacity: pressed ? 0.9 : 1,
              },
            ]}
            className="bg-primary rounded-2xl p-6 shadow-lg items-center justify-center"
          >
            <Text className="text-white text-2xl font-bold">
              {isWorking ? '🚪 Marcar Saída' : '⏰ Marcar Entrada'}
            </Text>
          </Pressable>

          {/* Resumo do Dia */}
          <View className="bg-surface rounded-2xl p-5 border border-border">
            <Text className="text-lg font-semibold text-foreground mb-3">
              Resumo de Hoje
            </Text>
            <View className="flex-row justify-between items-center">
              <Text className="text-muted">Horas trabalhadas:</Text>
              <Text className="text-xl font-bold text-primary">
                {formatMinutes(workedMinutes)}
              </Text>
            </View>
          </View>

          {/* Últimas Marcações */}
          {lastEntries.length > 0 && (
            <View className="bg-surface rounded-2xl p-5 border border-border">
              <Text className="text-lg font-semibold text-foreground mb-3">
                Últimas Marcações
              </Text>
              <View className="gap-3">
                {lastEntries.map((entry) => {
                  const time = new Date(entry.timestamp);
                  return (
                    <View 
                      key={entry.id} 
                      className="flex-row justify-between items-center py-2 border-b border-border/50 last:border-b-0"
                    >
                      <View className="flex-row items-center gap-3">
                        <View className={`w-2 h-2 rounded-full ${
                          entry.type === 'in' || entry.type === 'break_end' 
                            ? 'bg-success' 
                            : 'bg-error'
                        }`} />
                        <Text className="text-foreground font-medium">
                          {getEntryLabel(entry.type)}
                        </Text>
                      </View>
                      <Text className="text-muted">
                        {time.toLocaleTimeString('pt-BR', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
