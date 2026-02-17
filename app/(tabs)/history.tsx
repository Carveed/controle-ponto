import { useState, useEffect } from "react";
import { ScrollView, Text, View, Pressable, TextInput, Modal, Alert, Platform } from "react-native";
import * as Haptics from "expo-haptics";
import { ScreenContainer } from "@/components/screen-container";
import { loadDayRecords, saveDayRecord, loadDayRecord } from "@/lib/storage";
import { calculateDayMinutes, formatMinutes, formatDate } from "@/lib/calculations";
import { DayRecord, TimeEntry, DayType } from "@/types/time-tracking";

export default function HistoryScreen() {
  const [records, setRecords] = useState<DayRecord[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<DayRecord | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [editTime, setEditTime] = useState("");
  const [dayTypeModalVisible, setDayTypeModalVisible] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const allRecords = await loadDayRecords();
    setRecords(allRecords);
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay();

    const days: (string | null)[] = [];
    
    // Adicionar dias vazios no início
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    
    // Adicionar dias do mês
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = formatDate(new Date(year, month, i));
      days.push(dateStr);
    }
    
    return days;
  };

  const getRecordForDate = (date: string) => {
    return records.find(r => r.date === date);
  };

  const handleDatePress = async (date: string) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    
    setSelectedDate(date);
    const record = await loadDayRecord(date);
    setSelectedRecord(record);
  };

  const handleEditEntry = (entry: TimeEntry) => {
    const time = new Date(entry.timestamp);
    const hours = String(time.getHours()).padStart(2, '0');
    const minutes = String(time.getMinutes()).padStart(2, '0');
    setEditTime(`${hours}:${minutes}`);
    setEditingEntry(entry);
    setEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!editingEntry || !selectedRecord || !selectedDate) return;

    const [hours, minutes] = editTime.split(':').map(Number);
    if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      Alert.alert("Erro", "Horário inválido. Use o formato HH:MM");
      return;
    }

    const date = new Date(selectedDate + 'T00:00:00');
    date.setHours(hours, minutes, 0, 0);

    const updatedEntries = selectedRecord.entries.map(e => 
      e.id === editingEntry.id 
        ? { ...e, timestamp: date.toISOString() }
        : e
    );

    const updatedRecord = {
      ...selectedRecord,
      entries: updatedEntries,
    };

    await saveDayRecord(updatedRecord);
    setSelectedRecord(updatedRecord);
    await loadData();
    setEditModalVisible(false);
    setEditingEntry(null);
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!selectedRecord || !selectedDate) return;

    Alert.alert(
      "Confirmar Exclusão",
      "Deseja realmente excluir esta marcação?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            const updatedEntries = selectedRecord.entries.filter(e => e.id !== entryId);
            const updatedRecord = {
              ...selectedRecord,
              entries: updatedEntries,
            };

            await saveDayRecord(updatedRecord);
            setSelectedRecord(updatedRecord);
            await loadData();
          },
        },
      ]
    );
  };

  const handleSetDayType = async (type: DayType) => {
    if (!selectedDate) return;

    const record = selectedRecord || {
      date: selectedDate,
      entries: [],
      type: 'normal' as DayType,
    };

    const updatedRecord = {
      ...record,
      type,
    };

    await saveDayRecord(updatedRecord);
    setSelectedRecord(updatedRecord);
    await loadData();
    setDayTypeModalVisible(false);
  };

  const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
                      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  
  const days = getDaysInMonth(currentMonth);
  const dayLabels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const getDayIndicator = (date: string) => {
    const record = getRecordForDate(date);
    if (!record) return null;

    if (record.type === 'off' || record.type === 'holiday') {
      return 'bg-muted';
    }
    if (record.type === 'early_leave') {
      return 'bg-warning';
    }
    if (record.entries.length > 0) {
      return 'bg-primary';
    }
    return null;
  };

  return (
    <ScreenContainer className="bg-background">
      <ScrollView 
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingVertical: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 gap-6">
          {/* Cabeçalho do Mês */}
          <View className="flex-row justify-between items-center">
            <Pressable
              onPress={() => {
                const newMonth = new Date(currentMonth);
                newMonth.setMonth(currentMonth.getMonth() - 1);
                setCurrentMonth(newMonth);
              }}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              className="p-2"
            >
              <Text className="text-2xl text-primary">←</Text>
            </Pressable>
            
            <Text className="text-xl font-bold text-foreground">
              {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
            </Text>
            
            <Pressable
              onPress={() => {
                const newMonth = new Date(currentMonth);
                newMonth.setMonth(currentMonth.getMonth() + 1);
                setCurrentMonth(newMonth);
              }}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              className="p-2"
            >
              <Text className="text-2xl text-primary">→</Text>
            </Pressable>
          </View>

          {/* Calendário */}
          <View className="bg-surface rounded-2xl p-4 border border-border">
            {/* Labels dos dias da semana */}
            <View className="flex-row mb-2">
              {dayLabels.map((label, i) => (
                <View key={i} className="flex-1 items-center">
                  <Text className="text-xs text-muted font-semibold">{label}</Text>
                </View>
              ))}
            </View>

            {/* Grid de dias */}
            <View className="flex-row flex-wrap">
              {days.map((date, i) => {
                if (!date) {
                  return <View key={i} className="w-[14.28%] aspect-square p-1" />;
                }

                const indicator = getDayIndicator(date);
                const isSelected = date === selectedDate;
                const isToday = date === formatDate(new Date());

                return (
                  <Pressable
                    key={i}
                    onPress={() => handleDatePress(date)}
                    style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                    className="w-[14.28%] aspect-square p-1"
                  >
                    <View className={`flex-1 items-center justify-center rounded-lg ${
                      isSelected ? 'bg-primary' : isToday ? 'border-2 border-primary' : ''
                    }`}>
                      <Text className={`text-sm ${
                        isSelected ? 'text-white font-bold' : 'text-foreground'
                      }`}>
                        {new Date(date + 'T00:00:00').getDate()}
                      </Text>
                      {indicator && !isSelected && (
                        <View className={`w-1.5 h-1.5 rounded-full ${indicator} mt-0.5`} />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Detalhes do Dia Selecionado */}
          {selectedDate && (
            <View className="bg-surface rounded-2xl p-5 border border-border gap-4">
              <View className="flex-row justify-between items-center">
                <Text className="text-lg font-semibold text-foreground">
                  {new Date(selectedDate + 'T00:00:00').toLocaleDateString('pt-BR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </Text>
                <Pressable
                  onPress={() => setDayTypeModalVisible(true)}
                  style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                  className="bg-primary/20 px-3 py-1.5 rounded-full"
                >
                  <Text className="text-primary text-xs font-semibold">Tipo de Dia</Text>
                </Pressable>
              </View>

              {selectedRecord && selectedRecord.type !== 'normal' && (
                <View className="bg-warning/20 px-3 py-2 rounded-lg">
                  <Text className="text-warning font-medium">
                    {selectedRecord.type === 'off' && '📅 Dia não trabalhado'}
                    {selectedRecord.type === 'holiday' && '🎉 Folga'}
                    {selectedRecord.type === 'early_leave' && '🏃 Saída antecipada'}
                  </Text>
                </View>
              )}

              {selectedRecord && selectedRecord.entries.length > 0 ? (
                <>
                  <View className="gap-2">
                    {selectedRecord.entries
                      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
                      .map((entry) => {
                        const time = new Date(entry.timestamp);
                        const typeLabels: Record<string, string> = {
                          in: 'Entrada',
                          out: 'Saída',
                          break_start: 'Início Pausa',
                          break_end: 'Fim Pausa',
                        };

                        return (
                          <View key={entry.id} className="flex-row justify-between items-center py-2 border-b border-border/50">
                            <View className="flex-1">
                              <Text className="text-foreground font-medium">{typeLabels[entry.type]}</Text>
                              <Text className="text-muted text-sm">
                                {time.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                              </Text>
                            </View>
                            <View className="flex-row gap-2">
                              <Pressable
                                onPress={() => handleEditEntry(entry)}
                                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                                className="bg-primary/20 px-3 py-1.5 rounded-lg"
                              >
                                <Text className="text-primary text-xs font-semibold">Editar</Text>
                              </Pressable>
                              <Pressable
                                onPress={() => handleDeleteEntry(entry.id)}
                                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                                className="bg-error/20 px-3 py-1.5 rounded-lg"
                              >
                                <Text className="text-error text-xs font-semibold">Excluir</Text>
                              </Pressable>
                            </View>
                          </View>
                        );
                      })}
                  </View>

                  <View className="pt-2 border-t border-border">
                    <View className="flex-row justify-between items-center">
                      <Text className="text-muted">Total trabalhado:</Text>
                      <Text className="text-xl font-bold text-primary">
                        {formatMinutes(calculateDayMinutes(selectedRecord.entries))}
                      </Text>
                    </View>
                  </View>
                </>
              ) : (
                <Text className="text-muted text-center py-4">
                  Nenhuma marcação neste dia
                </Text>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modal de Edição */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center p-6">
          <View className="bg-background rounded-2xl p-6 w-full max-w-sm border border-border">
            <Text className="text-xl font-bold text-foreground mb-4">Editar Horário</Text>
            
            <TextInput
              value={editTime}
              onChangeText={setEditTime}
              placeholder="HH:MM"
              keyboardType="numbers-and-punctuation"
              className="bg-surface border border-border rounded-lg px-4 py-3 text-foreground text-lg mb-4"
              placeholderTextColor="#9BA1A6"
            />

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setEditModalVisible(false)}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                className="flex-1 bg-surface border border-border rounded-lg py-3"
              >
                <Text className="text-foreground text-center font-semibold">Cancelar</Text>
              </Pressable>
              
              <Pressable
                onPress={handleSaveEdit}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                className="flex-1 bg-primary rounded-lg py-3"
              >
                <Text className="text-white text-center font-semibold">Salvar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal de Tipo de Dia */}
      <Modal
        visible={dayTypeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDayTypeModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center p-6">
          <View className="bg-background rounded-2xl p-6 w-full max-w-sm border border-border">
            <Text className="text-xl font-bold text-foreground mb-4">Tipo de Dia</Text>
            
            <View className="gap-3">
              <Pressable
                onPress={() => handleSetDayType('normal')}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                className="bg-surface border border-border rounded-lg p-4"
              >
                <Text className="text-foreground font-semibold">📅 Dia Normal</Text>
              </Pressable>

              <Pressable
                onPress={() => handleSetDayType('off')}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                className="bg-surface border border-border rounded-lg p-4"
              >
                <Text className="text-foreground font-semibold">🚫 Dia Não Trabalhado</Text>
              </Pressable>

              <Pressable
                onPress={() => handleSetDayType('holiday')}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                className="bg-surface border border-border rounded-lg p-4"
              >
                <Text className="text-foreground font-semibold">🎉 Folga</Text>
              </Pressable>

              <Pressable
                onPress={() => handleSetDayType('early_leave')}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                className="bg-surface border border-border rounded-lg p-4"
              >
                <Text className="text-foreground font-semibold">🏃 Saída Antecipada</Text>
              </Pressable>

              <Pressable
                onPress={() => setDayTypeModalVisible(false)}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                className="bg-error/20 rounded-lg p-4 mt-2"
              >
                <Text className="text-error text-center font-semibold">Cancelar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
