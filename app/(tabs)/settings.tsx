import { useState, useEffect } from "react";
import { ScrollView, Text, View, Pressable, TextInput, Alert, Share, Platform } from "react-native";
import * as Haptics from "expo-haptics";
import { ScreenContainer } from "@/components/screen-container";
import { loadSettings, saveSettings, clearAllRecords, exportData } from "@/lib/storage";
import { Settings, DEFAULT_SETTINGS } from "@/types/time-tracking";

export default function SettingsScreen() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [weeklyHours, setWeeklyHours] = useState("40");
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const config = await loadSettings();
    setSettings(config);
    setWeeklyHours(config.weeklyHours.toString());
    setSelectedDays(config.workDays);
  };

  const handleSaveWeeklyHours = async () => {
    const hours = parseFloat(weeklyHours);
    
    if (isNaN(hours) || hours <= 0 || hours > 168) {
      Alert.alert("Erro", "Horas semanais inválidas. Digite um valor entre 1 e 168.");
      return;
    }

    const newSettings: Settings = {
      ...settings,
      weeklyHours: hours,
      dailyHours: hours / selectedDays.length,
    };

    await saveSettings(newSettings);
    setSettings(newSettings);

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    Alert.alert("Sucesso", "Configurações salvas!");
  };

  const toggleDay = async (day: number) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    let newDays: number[];
    
    if (selectedDays.includes(day)) {
      // Não permitir desmarcar se for o último dia
      if (selectedDays.length === 1) {
        Alert.alert("Aviso", "Você deve ter pelo menos um dia de trabalho selecionado.");
        return;
      }
      newDays = selectedDays.filter(d => d !== day);
    } else {
      newDays = [...selectedDays, day].sort((a, b) => a - b);
    }

    setSelectedDays(newDays);

    const hours = parseFloat(weeklyHours);
    const newSettings: Settings = {
      ...settings,
      workDays: newDays,
      weeklyHours: isNaN(hours) ? settings.weeklyHours : hours,
      dailyHours: (isNaN(hours) ? settings.weeklyHours : hours) / newDays.length,
    };

    await saveSettings(newSettings);
    setSettings(newSettings);
  };

  const handleExportData = async () => {
    try {
      const jsonData = await exportData();
      
      if (Platform.OS === 'web') {
        // Para web, criar download
        const blob = new Blob([jsonData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `controle-ponto-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        Alert.alert("Sucesso", "Dados exportados!");
      } else {
        // Para mobile, usar Share
        await Share.share({
          message: jsonData,
          title: 'Exportar Dados - Controle de Ponto',
        });
      }
    } catch (error) {
      Alert.alert("Erro", "Não foi possível exportar os dados.");
    }
  };

  const handleClearData = () => {
    Alert.alert(
      "Confirmar Exclusão",
      "Tem certeza que deseja limpar todos os registros de marcações? Esta ação não pode ser desfeita.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Limpar",
          style: "destructive",
          onPress: async () => {
            await clearAllRecords();
            if (Platform.OS !== "web") {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }
            Alert.alert("Sucesso", "Todos os registros foram removidos.");
          },
        },
      ]
    );
  };

  const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  return (
    <ScreenContainer className="bg-background">
      <ScrollView 
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingVertical: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 gap-6">
          {/* Título */}
          <Text className="text-2xl font-bold text-foreground">Configurações</Text>

          {/* Jornada de Trabalho */}
          <View className="bg-surface rounded-2xl p-5 border border-border gap-4">
            <Text className="text-lg font-semibold text-foreground">
              Jornada de Trabalho
            </Text>

            {/* Horas Semanais */}
            <View className="gap-2">
              <Text className="text-sm text-muted">Horas semanais</Text>
              <View className="flex-row gap-3 items-center">
                <TextInput
                  value={weeklyHours}
                  onChangeText={setWeeklyHours}
                  keyboardType="decimal-pad"
                  placeholder="40"
                  className="flex-1 bg-background border border-border rounded-lg px-4 py-3 text-foreground text-lg"
                  placeholderTextColor="#9BA1A6"
                />
                <Pressable
                  onPress={handleSaveWeeklyHours}
                  style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                  className="bg-primary px-6 py-3 rounded-lg"
                >
                  <Text className="text-white font-semibold">Salvar</Text>
                </Pressable>
              </View>
              <Text className="text-xs text-muted">
                Horas diárias: {settings.dailyHours.toFixed(1)}h
              </Text>
            </View>

            {/* Dias de Trabalho */}
            <View className="gap-2">
              <Text className="text-sm text-muted">Dias de trabalho</Text>
              <View className="flex-row flex-wrap gap-2">
                {dayNames.map((name, index) => {
                  const isSelected = selectedDays.includes(index);
                  return (
                    <Pressable
                      key={index}
                      onPress={() => toggleDay(index)}
                      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                      className={`flex-1 min-w-[60px] py-3 rounded-lg border ${
                        isSelected 
                          ? 'bg-primary border-primary' 
                          : 'bg-background border-border'
                      }`}
                    >
                      <Text className={`text-center font-semibold ${
                        isSelected ? 'text-white' : 'text-foreground'
                      }`}>
                        {name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {/* Dados */}
          <View className="bg-surface rounded-2xl p-5 border border-border gap-4">
            <Text className="text-lg font-semibold text-foreground">
              Dados
            </Text>

            {/* Exportar */}
            <Pressable
              onPress={handleExportData}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              className="bg-primary/10 border border-primary rounded-lg p-4 flex-row items-center justify-between"
            >
              <View className="flex-1">
                <Text className="text-primary font-semibold">Exportar Dados</Text>
                <Text className="text-xs text-muted mt-0.5">
                  Salvar todos os registros em arquivo JSON
                </Text>
              </View>
              <Text className="text-2xl">📤</Text>
            </Pressable>

            {/* Limpar Histórico */}
            <Pressable
              onPress={handleClearData}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              className="bg-error/10 border border-error rounded-lg p-4 flex-row items-center justify-between"
            >
              <View className="flex-1">
                <Text className="text-error font-semibold">Limpar Histórico</Text>
                <Text className="text-xs text-muted mt-0.5">
                  Remover todas as marcações (irreversível)
                </Text>
              </View>
              <Text className="text-2xl">🗑️</Text>
            </Pressable>
          </View>

          {/* Sobre */}
          <View className="bg-surface rounded-2xl p-5 border border-border gap-2">
            <Text className="text-lg font-semibold text-foreground">
              Sobre o App
            </Text>
            <Text className="text-sm text-muted">
              Controle de Ponto v1.0
            </Text>
            <Text className="text-xs text-muted">
              Aplicativo para gerenciamento de horas de trabalho, banco de horas e relatórios.
            </Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
