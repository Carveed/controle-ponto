import { useState, useEffect } from "react";
import { ScrollView, Text, View, Pressable, Alert, Platform, Switch } from "react-native";
import * as Haptics from "expo-haptics";
import { ScreenContainer } from "@/components/screen-container";
import { loadSettings, saveSettings } from "@/lib/storage";
import { scheduleWorkReminders, cancelAllNotifications } from "@/lib/notifications";
import { Settings } from "@/types/time-tracking";

interface NotificationSettings {
  enabled: boolean;
  startTime: { hour: number; minute: number };
  break1Time: { hour: number; minute: number };
  break2Time: { hour: number; minute: number };
  endTime: { hour: number; minute: number };
}

export default function NotificationsScreen() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>({
    enabled: false,
    startTime: { hour: 8, minute: 0 },
    break1Time: { hour: 12, minute: 0 },
    break2Time: { hour: 13, minute: 0 },
    endTime: { hour: 17, minute: 0 },
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const config = await loadSettings();
    setSettings(config);

    // Carregar configurações de notificações do localStorage
    try {
      const stored = await (global as any).localStorage?.getItem?.('notificationSettings');
      if (stored) {
        setNotifSettings(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Erro ao carregar configurações de notificações:', error);
    }
  };

  const saveNotificationSettings = async (newSettings: NotificationSettings) => {
    setNotifSettings(newSettings);

    // Salvar no localStorage
    try {
      await (global as any).localStorage?.setItem?.('notificationSettings', JSON.stringify(newSettings));
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
    }

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    Alert.alert("Sucesso", "Configurações de notificações salvas!");
  };

  const handleToggleNotifications = async (enabled: boolean) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    if (enabled) {
      // Agendar notificações
      await scheduleWorkReminders(
        notifSettings.startTime,
        notifSettings.break1Time,
        notifSettings.break2Time,
        notifSettings.endTime
      );
      Alert.alert("Notificações Ativadas", "Você receberá lembretes nos horários configurados.");
    } else {
      // Cancelar notificações
      await cancelAllNotifications();
      Alert.alert("Notificações Desativadas", "Nenhum lembrete será enviado.");
    }

    await saveNotificationSettings({ ...notifSettings, enabled });
  };

  const TimePickerField = ({
    label,
    time,
    onChange,
  }: {
    label: string;
    time: { hour: number; minute: number };
    onChange: (time: { hour: number; minute: number }) => void;
  }) => {
    return (
      <View className="gap-2">
        <Text className="text-sm text-muted">{label}</Text>
        <View className="flex-row gap-2 items-center">
          <View className="flex-1 flex-row gap-2 items-center justify-center bg-background rounded-lg border border-border p-3">
            <Pressable
              onPress={() => {
                const newHour = time.hour === 0 ? 23 : time.hour - 1;
                onChange({ ...time, hour: newHour });
              }}
              className="w-10 h-10 items-center justify-center bg-primary rounded-lg"
            >
              <Text className="text-white font-bold text-lg">−</Text>
            </Pressable>

            <Text className="text-2xl font-bold text-foreground w-16 text-center">
              {String(time.hour).padStart(2, '0')}:{String(time.minute).padStart(2, '0')}
            </Text>

            <Pressable
              onPress={() => {
                const newHour = time.hour === 23 ? 0 : time.hour + 1;
                onChange({ ...time, hour: newHour });
              }}
              className="w-10 h-10 items-center justify-center bg-primary rounded-lg"
            >
              <Text className="text-white font-bold text-lg">+</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  return (
    <ScreenContainer className="bg-background">
      <ScrollView 
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingVertical: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 gap-6">
          {/* Título */}
          <Text className="text-2xl font-bold text-foreground">Notificações</Text>

          {/* Ativar/Desativar Notificações */}
          <View className="bg-surface rounded-2xl p-5 border border-border flex-row items-center justify-between">
            <View className="flex-1">
              <Text className="text-lg font-semibold text-foreground">Ativar Lembretes</Text>
              <Text className="text-sm text-muted mt-1">
                Receba notificações para marcar seus pontos
              </Text>
            </View>
            <Switch
              value={notifSettings.enabled}
              onValueChange={handleToggleNotifications}
              trackColor={{ false: '#ccc', true: '#0a7ea4' }}
            />
          </View>

          {notifSettings.enabled && (
            <>
              {/* Horários de Notificação */}
              <View className="bg-surface rounded-2xl p-5 border border-border gap-4">
                <Text className="text-lg font-semibold text-foreground">
                  Horários de Lembretes
                </Text>

                <TimePickerField
                  label="Hora de Entrada"
                  time={notifSettings.startTime}
                  onChange={(time) => {
                    const newSettings = { ...notifSettings, startTime: time };
                    setNotifSettings(newSettings);
                  }}
                />

                <TimePickerField
                  label="Hora de Pausa 1"
                  time={notifSettings.break1Time}
                  onChange={(time) => {
                    const newSettings = { ...notifSettings, break1Time: time };
                    setNotifSettings(newSettings);
                  }}
                />

                <TimePickerField
                  label="Hora de Pausa 2 (mínimo 1h após Pausa 1)"
                  time={notifSettings.break2Time}
                  onChange={(time) => {
                    const newSettings = { ...notifSettings, break2Time: time };
                    setNotifSettings(newSettings);
                  }}
                />

                <TimePickerField
                  label="Hora de Saída"
                  time={notifSettings.endTime}
                  onChange={(time) => {
                    const newSettings = { ...notifSettings, endTime: time };
                    setNotifSettings(newSettings);
                  }}
                />

                {/* Botão Salvar */}
                <Pressable
                  onPress={() => saveNotificationSettings(notifSettings)}
                  style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                  className="bg-primary px-6 py-3 rounded-lg mt-2"
                >
                  <Text className="text-white font-semibold text-center">Salvar Horários</Text>
                </Pressable>
              </View>

              {/* Informações */}
              <View className="bg-primary/10 border border-primary rounded-2xl p-4">
                <Text className="text-sm text-primary font-semibold mb-2">ℹ️ Informações</Text>
                <Text className="text-xs text-primary leading-relaxed">
                  • Você receberá notificações nos horários configurados{"\n"}
                  • Intervalo mínimo entre pausas: 1 hora{"\n"}
                  • Notificações funcionam mesmo com o app fechado{"\n"}
                  • Certifique-se de permitir notificações nas configurações do dispositivo
                </Text>
              </View>
            </>
          )}

          {!notifSettings.enabled && (
            <View className="bg-warning/10 border border-warning rounded-2xl p-4">
              <Text className="text-sm text-warning font-semibold mb-2">⚠️ Lembretes Desativados</Text>
              <Text className="text-xs text-warning leading-relaxed">
                Ative os lembretes acima para receber notificações nos horários de marcação de ponto.
              </Text>
            </View>
          )}

          {/* Resumo de Horários */}
          <View className="bg-surface rounded-2xl p-5 border border-border gap-2">
            <Text className="text-lg font-semibold text-foreground mb-2">Resumo</Text>
            
            <View className="flex-row justify-between py-2">
              <Text className="text-foreground">Entrada:</Text>
              <Text className="font-semibold text-primary">
                {String(notifSettings.startTime.hour).padStart(2, '0')}:{String(notifSettings.startTime.minute).padStart(2, '0')}
              </Text>
            </View>

            <View className="flex-row justify-between py-2 border-t border-border/50">
              <Text className="text-foreground">Pausa 1:</Text>
              <Text className="font-semibold text-primary">
                {String(notifSettings.break1Time.hour).padStart(2, '0')}:{String(notifSettings.break1Time.minute).padStart(2, '0')}
              </Text>
            </View>

            <View className="flex-row justify-between py-2 border-t border-border/50">
              <Text className="text-foreground">Pausa 2:</Text>
              <Text className="font-semibold text-primary">
                {String(notifSettings.break2Time.hour).padStart(2, '0')}:{String(notifSettings.break2Time.minute).padStart(2, '0')}
              </Text>
            </View>

            <View className="flex-row justify-between py-2 border-t border-border/50">
              <Text className="text-foreground">Saída:</Text>
              <Text className="font-semibold text-primary">
                {String(notifSettings.endTime.hour).padStart(2, '0')}:{String(notifSettings.endTime.minute).padStart(2, '0')}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
