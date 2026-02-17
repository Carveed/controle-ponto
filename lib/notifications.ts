import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Configurar notificações
 */
export async function setupNotifications() {
  if (Platform.OS === 'web') return;

  // Solicitar permissão
  const { status } = await Notifications.requestPermissionsAsync();
  
  if (status !== 'granted') {
    console.warn('Permissão de notificação negada');
    return false;
  }

  // Configurar comportamento das notificações
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    } as any),
  });

  return true;
}

/**
 * Agendar notificação para lembrete de marcação
 */
export async function scheduleClockInReminder(
  title: string,
  body: string,
  delayInSeconds: number
) {
  if (Platform.OS === 'web') return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        badge: 1,
      },
      trigger: {
        seconds: delayInSeconds,
      } as any,
    });
  } catch (error) {
    console.error('Erro ao agendar notificação:', error);
  }
}

/**
 * Agendar notificação para hora específica do dia
 */
export async function scheduleNotificationAtTime(
  title: string,
  body: string,
  hour: number,
  minute: number = 0
) {
  if (Platform.OS === 'web') return;

  try {
    const now = new Date();
    const scheduledTime = new Date();
    scheduledTime.setHours(hour, minute, 0, 0);

    // Se a hora já passou hoje, agendar para amanhã
    if (scheduledTime <= now) {
      scheduledTime.setDate(scheduledTime.getDate() + 1);
    }

    const delayInSeconds = Math.floor(
      (scheduledTime.getTime() - now.getTime()) / 1000
    );

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        badge: 1,
      },
      trigger: {
        seconds: delayInSeconds,
      } as any,
    });
  } catch (error) {
    console.error('Erro ao agendar notificação:', error);
  }
}

/**
 * Cancelar todas as notificações agendadas
 */
export async function cancelAllNotifications() {
  if (Platform.OS === 'web') return;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Erro ao cancelar notificações:', error);
  }
}

/**
 * Enviar notificação imediata
 */
export async function sendInstantNotification(
  title: string,
  body: string
) {
  if (Platform.OS === 'web') return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        badge: 1,
      },
      trigger: null as any, // null = imediato
    });
  } catch (error) {
    console.error('Erro ao enviar notificação:', error);
  }
}

/**
 * Agendar notificações para lembretes de marcação
 * Baseado em horários de trabalho configurados
 */
export async function scheduleWorkReminders(
  startTime: { hour: number; minute: number },
  breakTime1: { hour: number; minute: number },
  breakTime2: { hour: number; minute: number },
  endTime: { hour: number; minute: number }
) {
  if (Platform.OS === 'web') return;

  try {
    // Cancelar notificações anteriores
    await cancelAllNotifications();

    // Agendar lembretes
    await scheduleNotificationAtTime(
      '⏰ Hora de Marcar Entrada',
      'Clique para registrar sua entrada',
      startTime.hour,
      startTime.minute
    );

    await scheduleNotificationAtTime(
      '☕ Hora de Marcar Pausa 1',
      'Clique para registrar o início da pausa',
      breakTime1.hour,
      breakTime1.minute
    );

    await scheduleNotificationAtTime(
      '🔔 Hora de Marcar Pausa 2',
      'Clique para registrar o fim da pausa',
      breakTime2.hour,
      breakTime2.minute
    );

    await scheduleNotificationAtTime(
      '👋 Hora de Marcar Saída',
      'Clique para registrar sua saída',
      endTime.hour,
      endTime.minute
    );
  } catch (error) {
    console.error('Erro ao agendar lembretes:', error);
  }
}
