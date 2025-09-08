/**
 * Utilitário simplificado para trabalhar apenas com UTC
 * O backend trabalha exclusivamente com horário UTC
 * Conversões de timezone são responsabilidade do frontend
 */

export class TimeZoneUtils {
  constructor() {
    // Backend trabalha apenas com UTC
    this.TIMEZONE = 'UTC';
  }

  /**
   * Retorna a data/hora atual em UTC
   * @returns {Date} - Data/hora atual em UTC
   */
  now() {
    return new Date();
  }

  /**
   * Como trabalhamos apenas com UTC, não há conversões necessárias
   * @param {Date} date - Data em UTC
   * @returns {Date} - Mesma data (já está em UTC)
   */
  utcToLocal(date) {
    return new Date(date);
  }

  /**
   * Como trabalhamos apenas com UTC, não há conversões necessárias
   * @param {Date} date - Data em UTC
   * @returns {Date} - Mesma data (já está em UTC)
   */
  localToUTC(date) {
    return new Date(date);
  }

  /**
   * Cria uma data para hoje em UTC no horário especificado
   * @param {number} hours - Hora em UTC (0-23)
   * @param {number} minutes - Minuto em UTC (0-59)
   * @param {number} seconds - Segundo em UTC (0-59)
   * @returns {Date} - Data em UTC
   */
  createTodayAt(hours, minutes = 0, seconds = 0) {
    const now = this.now();
    return new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hours,
      minutes,
      seconds || 0
    );
  }

  /**
   * Calcula a próxima ocorrência de um horário específico em UTC
   * @param {string} timeStr - Horário no formato HH:mm (em UTC)
   * @param {Date} [fromDate] - Data de referência em UTC
   * @returns {Date} - Próxima ocorrência em UTC
   */
  getNextOccurrence(timeStr, fromDate = null) {
    const referenceDate = fromDate || this.now();
    const [targetHours, targetMinutes] = timeStr.split(':').map(Number);

    // Criar horário alvo para hoje em UTC
    const todayTarget = this.createTodayAt(targetHours, targetMinutes);

    // Se já passou hoje, adicionar 1 dia
    if (todayTarget <= referenceDate) {
      todayTarget.setDate(todayTarget.getDate() + 1);
    }

    return todayTarget;
  }

  /**
   * Formata uma data em UTC
   * @param {Date} date - Data em UTC
   * @param {Object} options - Opções de formatação
   * @returns {string} - Data formatada
   */
  formatLocal(date, options = {}) {
    const defaultOptions = {
      timeZone: this.TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      ...options
    };

    return date.toLocaleString('pt-BR', defaultOptions);
  }

  /**
   * Formata apenas a hora em UTC
   * @param {Date} date - Data em UTC
   * @returns {string} - Hora formatada (HH:mm)
   */
  formatTime(date) {
    return date.toLocaleString('pt-BR', {
      timeZone: this.TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }

  /**
   * Verifica se uma data está no passado
   * @param {Date} date - Data em UTC
   * @returns {boolean} - Verdadeiro se está no passado
   */
  isPast(date) {
    return date < this.now();
  }

  /**
   * Adiciona minutos a uma data
   * @param {Date} date - Data base em UTC
   * @param {number} minutes - Minutos a adicionar
   * @returns {Date} - Nova data em UTC
   */
  addMinutes(date, minutes) {
    return new Date(date.getTime() + minutes * 60 * 1000);
  }

  /**
   * Adiciona horas a uma data
   * @param {Date} date - Data base em UTC
   * @param {number} hours - Horas a adicionar
   * @returns {Date} - Nova data em UTC
   */
  addHours(date, hours) {
    return new Date(date.getTime() + hours * 60 * 60 * 1000);
  }

  /**
   * Calcula diferença em minutos entre duas datas
   * @param {Date} date1 - Primeira data em UTC
   * @param {Date} date2 - Segunda data em UTC
   * @returns {number} - Diferença em minutos
   */
  diffInMinutes(date1, date2) {
    return Math.floor((date2 - date1) / (1000 * 60));
  }

  /**
   * Converte string de horário (HH:mm) para minutos desde meia-noite
   * @param {string} timeStr - String no formato HH:mm
   * @returns {number} - Minutos desde meia-noite
   */
  timeToMinutes(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  }

  /**
   * Converte minutos desde meia-noite para string de horário (HH:mm)
   * @param {number} minutes - Minutos desde meia-noite
   * @returns {string} - String no formato HH:mm
   */
  minutesToTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }

  /**
   * Informações de debug
   * @returns {Object} - Informações de debug
   */
  getDebugInfo() {
    const utc = this.now();

    return {
      utcNow: utc.toISOString(),
      formatted: this.formatLocal(utc),
      time: this.formatTime(utc),
      timezone: this.TIMEZONE,
      note: 'Backend trabalha apenas com UTC'
    };
  }
}

// Instância singleton
export const timezone = new TimeZoneUtils();

// Função auxiliar para uso rápido
export const now = () => timezone.now();
export const localToUTC = (date) => timezone.localToUTC(date);
export const utcToLocal = (date) => timezone.utcToLocal(date);
