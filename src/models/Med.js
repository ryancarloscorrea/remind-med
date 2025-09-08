/**
 * Modelo para medicamentos
 * @typedef {Object} Med
 * @property {string} id - ID único do medicamento
 * @property {string} name - Nome do medicamento
 * @property {string} [startTime] - Hora inicial no formato HH:mm (em UTC)
 * @property {number} [intervalHours] - Intervalo em horas
 * @property {string[]} [fixedTimes] - Array de horários fixos no formato "HH:mm" (em UTC)
 * @property {number} notificationBeforeMinutes - Minutos antes do horário para enviar notificação
 * @property {number} confirmationDelayMinutes - Minutos após o horário para pedir confirmação
 * @property {number} retries - Número de tentativas de reenvio se não houver confirmação
 * @property {string[]} contactIds - IDs dos contatos que devem receber lembretes
 * @property {Object} [lastConfirmed] - Última confirmação por contato { [contactId]: ISOString }
 */

import { timezone } from '../utils/timezone.js';

/**
 * Classe para validação e manipulação de medicamentos
 */
export class Med {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.startTime = data.startTime;
    this.intervalHours = data.intervalHours;
    this.fixedTimes = data.fixedTimes || [];
    this.notificationBeforeMinutes = data.notificationBeforeMinutes;
    this.confirmationDelayMinutes = data.confirmationDelayMinutes;
    this.retries = data.retries;
    this.contactIds = data.contactIds || [];
    this.lastConfirmed = data.lastConfirmed || {};
  }

  /**
   * Valida os dados do medicamento
   * @param {Object} data - Dados do medicamento
   * @returns {boolean} - Verdadeiro se válido
   */
  static validate(data) {
    if (!data.name || typeof data.name !== 'string' || data.name.trim().length === 0) {
      throw new Error('Nome do medicamento é obrigatório');
    }

    // Validar que pelo menos um tipo de agendamento foi fornecido
    const hasFixedTimes = data.fixedTimes && Array.isArray(data.fixedTimes) && data.fixedTimes.length > 0;
    const hasInterval = data.startTime && data.intervalHours !== undefined;

    if (!hasFixedTimes && !hasInterval) {
      throw new Error('Deve fornecer fixedTimes OU startTime + intervalHours');
    }

    if (hasFixedTimes && hasInterval) {
      throw new Error('Não pode fornecer fixedTimes E startTime+intervalHours simultaneamente');
    }

    // Validar startTime se fornecido
    if (data.startTime) {
      const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRegex.test(data.startTime)) {
        throw new Error('startTime deve estar no formato HH:mm (UTC)');
      }
    }

    // Validar intervalHours se fornecido
    if (data.intervalHours !== undefined) {
      if (typeof data.intervalHours !== 'number' || data.intervalHours <= 0) {
        throw new Error('intervalHours deve ser um número positivo');
      }
    }

    // Validar fixedTimes se fornecido
    if (data.fixedTimes) {
      if (!Array.isArray(data.fixedTimes)) {
        throw new Error('fixedTimes deve ser um array');
      }

      const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
      for (const time of data.fixedTimes) {
        if (!timeRegex.test(time)) {
          throw new Error(`Horário fixo ${time} deve estar no formato HH:mm (UTC)`);
        }
      }
    }

    // Validar campos obrigatórios
    if (typeof data.notificationBeforeMinutes !== 'number' || data.notificationBeforeMinutes < 0) {
      throw new Error('notificationBeforeMinutes deve ser um número >= 0');
    }

    if (typeof data.confirmationDelayMinutes !== 'number' || data.confirmationDelayMinutes < 0) {
      throw new Error('confirmationDelayMinutes deve ser um número >= 0');
    }

    if (typeof data.retries !== 'number' || data.retries < 0) {
      throw new Error('retries deve ser um número >= 0');
    }

    // Validar contactIds
    if (!data.contactIds || !Array.isArray(data.contactIds) || data.contactIds.length === 0) {
      throw new Error('Pelo menos um contactId deve ser fornecido');
    }

    return true;
  }

  /**
   * Cria um medicamento validado
   * @param {Object} data - Dados do medicamento
   * @returns {Med} - Instância do medicamento
   */
  static create(data) {
    this.validate(data);
    return new Med(data);
  }

  /**
   * Verifica se o medicamento usa horários fixos
   * @returns {boolean}
   */
  usesFixedTimes() {
    return this.fixedTimes && this.fixedTimes.length > 0;
  }

  /**
   * Verifica se o medicamento usa intervalos
   * @returns {boolean}
   */
  usesInterval() {
    return this.startTime && this.intervalHours;
  }

  /**
   * Calcula as próximas ocorrências do medicamento em UTC
   * @param {Date} [fromDate] - Data de referência em UTC (padrão: agora)
   * @param {number} [maxOccurrences=10] - Número máximo de ocorrências a calcular
   * @returns {Date[]} - Array de datas das próximas ocorrências em UTC
   */
  getNextOccurrences(fromDate = null, maxOccurrences = 10) {
    const referenceDate = fromDate || timezone.now();
    const occurrences = [];

    if (this.usesFixedTimes()) {
      // Para horários fixos, calcular para os próximos dias
      for (let dayOffset = 0; occurrences.length < maxOccurrences; dayOffset++) {
        const baseDate = new Date(referenceDate);
        baseDate.setDate(baseDate.getDate() + dayOffset);
        baseDate.setHours(0, 0, 0, 0);

        for (const timeStr of this.fixedTimes) {
          const [hours, minutes] = timeStr.split(':').map(Number);
          const occurrenceDate = new Date(baseDate);
          occurrenceDate.setHours(hours, minutes, 0, 0);

          if (occurrenceDate >= referenceDate) {
            occurrences.push(occurrenceDate);
            if (occurrences.length >= maxOccurrences) break;
          }
        }
      }
    } else if (this.usesInterval()) {
      // Para intervalos, calcular baseada no startTime
      const [startHours, startMinutes] = this.startTime.split(':').map(Number);

      // Encontrar a primeira ocorrência >= fromDate
      let currentDate = new Date(referenceDate);
      currentDate.setHours(startHours, startMinutes, 0, 0);

      // Se já passou hoje, calcular a próxima ocorrência
      if (currentDate < referenceDate) {
        const diffMs = referenceDate - currentDate;
        const intervalsPassed = Math.ceil(diffMs / (this.intervalHours * 60 * 60 * 1000));
        currentDate.setTime(currentDate.getTime() + intervalsPassed * this.intervalHours * 60 * 60 * 1000);
      }

      // Gerar próximas ocorrências
      for (let i = 0; i < maxOccurrences; i++) {
        occurrences.push(new Date(currentDate));
        currentDate.setTime(currentDate.getTime() + this.intervalHours * 60 * 60 * 1000);
      }
    }

    return occurrences.slice(0, maxOccurrences);
  }

  /**
   * Obtém informações de debug sobre o medicamento
   * @returns {Object} - Informações de debug
   */
  getDebugInfo() {
    const nextOccurrences = this.getNextOccurrences(null, 3);

    return {
      id: this.id,
      name: this.name,
      type: this.usesFixedTimes() ? 'fixedTimes' : 'interval',
      fixedTimes: this.fixedTimes,
      startTime: this.startTime,
      intervalHours: this.intervalHours,
      timezone: 'UTC (Backend trabalha apenas com UTC)',
      nextOccurrences: nextOccurrences.map(date => ({
        utc: date.toISOString(),
        formatted: timezone.formatLocal(date),
        time: timezone.formatTime(date)
      }))
    };
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      startTime: this.startTime,
      intervalHours: this.intervalHours,
      fixedTimes: this.fixedTimes,
      notificationBeforeMinutes: this.notificationBeforeMinutes,
      confirmationDelayMinutes: this.confirmationDelayMinutes,
      retries: this.retries,
      contactIds: this.contactIds,
      lastConfirmed: this.lastConfirmed
    };
  }
}
