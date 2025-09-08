import schedule from 'node-schedule';
import whatsappClient from './whatsappClient.js';
import database from '../utils/database.js';
import { Med } from '../models/Med.js';
import { timezone } from '../utils/timezone.js';

/**
 * Sistema de agendamento para lembretes de medicamentos
 * Trabalha exclusivamente com horário UTC
 */
export class MedicationScheduler {
  constructor() {
    this.jobs = new Map(); // medId -> { reminderJob, mainJob, confirmationJob, retryJobs: [] }
    this.initialized = false;
  }

  /**
   * Inicializa o agendador carregando todos os medicamentos
   */
  async init() {
    if (this.initialized) return;

    console.log('🚀 Inicializando agendador de medicamentos...');
    console.log('🕐 Backend trabalha exclusivamente com UTC');

    try {
      const meds = await database.getMeds();
      console.log(`📋 Carregando ${meds.length} medicamentos...`);

      for (const medData of meds) {
        const med = new Med(medData);
        await this.scheduleMedication(med);
      }

      this.initialized = true;
      console.log('✅ Agendador inicializado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao inicializar agendador:', error);
      throw error;
    }
  }

  /**
   * Agenda um medicamento específico
   * @param {Med} med - Instância do medicamento
   */
  async scheduleMedication(med) {
    console.log(`📅 Agendando medicamento: ${med.name} (ID: ${med.id})`);

    // Cancelar agendamentos existentes se houver
    this.cancelMedicationJobs(med.id);

    // Obter próximas ocorrências (em UTC)
    const nextOccurrences = med.getNextOccurrences();
    const jobData = { reminderJob: null, mainJob: null, confirmationJob: null, retryJobs: [] };

    for (const occurrence of nextOccurrences.slice(0, 5)) { // Agendar apenas as próximas 5 ocorrências
      await this.scheduleOccurrence(med, occurrence, jobData);
    }

    this.jobs.set(med.id, jobData);
  }

  /**
   * Agenda uma ocorrência específica de um medicamento
   * @param {Med} med - Medicamento
   * @param {Date} occurrenceDate - Data da ocorrência em UTC
   * @param {Object} jobData - Dados dos jobs
   */
  async scheduleOccurrence(med, occurrenceDate, jobData) {
    const occurrenceId = `${med.id}_${occurrenceDate.getTime()}`;

    // Formatar datas para log (em UTC)
    const formattedUTC = occurrenceDate.toISOString();
    const formattedTime = timezone.formatTime(occurrenceDate);

    // Agendar lembrete antecipado (se configurado)
    if (med.notificationBeforeMinutes > 0) {
      const reminderDate = timezone.addMinutes(occurrenceDate, -med.notificationBeforeMinutes);

      if (reminderDate > timezone.now()) {
        const formattedReminder = timezone.formatLocal(reminderDate);

        jobData.reminderJob = schedule.scheduleJob(occurrenceId + '_reminder', reminderDate, async () => {
          await this.sendReminderNotifications(med, reminderDate, true);
        });

        console.log(`⏰ Lembrete antecipado agendado para ${med.name} em ${formattedReminder} (UTC)`);
      }
    }

    // Agendar notificação principal
    if (occurrenceDate > timezone.now()) {
      jobData.mainJob = schedule.scheduleJob(occurrenceId + '_main', occurrenceDate, async () => {
        await this.sendReminderNotifications(med, occurrenceDate, false);

        // Agendar pedido de confirmação
        const confirmationDate = timezone.addMinutes(occurrenceDate, med.confirmationDelayMinutes);

        if (confirmationDate > timezone.now()) {
          const formattedConfirmation = timezone.formatLocal(confirmationDate);

          jobData.confirmationJob = schedule.scheduleJob(occurrenceId + '_confirmation', confirmationDate, async () => {
            await this.sendConfirmationRequests(med, occurrenceDate);
          });

          console.log(`❓ Confirmação agendada para ${med.name} em ${formattedConfirmation} (UTC)`);
        }
      });

      console.log(`💊 Notificação principal agendada para ${med.name} em ${timezone.formatLocal(occurrenceDate)} (${formattedTime} UTC)`);
    }
  }

  /**
   * Envia notificações de lembrete para todos os contatos
   * @param {Med} med - Medicamento
   * @param {Date} occurrenceDate - Data da ocorrência em UTC
   * @param {boolean} isReminder - Se é lembrete antecipado
   */
  async sendReminderNotifications(med, occurrenceDate, isReminder) {
    const formattedTime = timezone.formatTime(occurrenceDate);
    console.log(`📤 Enviando ${isReminder ? 'lembrete antecipado' : 'notificação principal'} para ${med.name} às ${formattedTime} (UTC)`);

    try {
      const contacts = await database.getContacts();

      for (const contact of contacts) {
        if (med.contactIds.includes(contact.id)) {
          try {
            await whatsappClient.sendMedReminder(contact.phone, med.name, isReminder);
            console.log(`✅ ${isReminder ? 'Lembrete antecipado' : 'Notificação'} enviada para ${contact.name}`);
          } catch (error) {
            console.error(`❌ Erro ao enviar para ${contact.name}:`, error.message);
          }
        }
      }
    } catch (error) {
      console.error('❌ Erro ao enviar notificações:', error);
    }
  }

  /**
   * Envia solicitações de confirmação para todos os contatos
   * @param {Med} med - Medicamento
   * @param {Date} occurrenceDate - Data da ocorrência em UTC
   */
  async sendConfirmationRequests(med, occurrenceDate) {
    const formattedTime = timezone.formatTime(occurrenceDate);
    console.log(`❓ Enviando solicitações de confirmação para ${med.name} (UTC: ${formattedTime})`);

    try {
      const contacts = await database.getContacts();

      for (const contact of contacts) {
        if (med.contactIds.includes(contact.id)) {
          // Verificar se já foi confirmado recentemente
          const lastConfirmed = med.lastConfirmed?.[contact.id];
          if (lastConfirmed) {
            const lastConfirmedTime = new Date(lastConfirmed);
            const timeDiff = occurrenceDate - lastConfirmedTime;

            // Se foi confirmado há menos de 2 horas, pular
            if (timeDiff < 2 * 60 * 60 * 1000) {
              console.log(`⏭️ Pulando confirmação para ${contact.name} - já confirmado recentemente`);
              continue;
            }
          }

          try {
            await whatsappClient.sendConfirmationRequest(contact.phone, med.name);
            console.log(`✅ Solicitação de confirmação enviada para ${contact.name}`);
          } catch (error) {
            console.error(`❌ Erro ao enviar confirmação para ${contact.name}:`, error.message);
          }
        }
      }
    } catch (error) {
      console.error('❌ Erro ao enviar solicitações de confirmação:', error);
    }
  }

  /**
   * Cancela todos os jobs de um medicamento
   * @param {string} medId - ID do medicamento
   */
  cancelMedicationJobs(medId) {
    const jobData = this.jobs.get(medId);
    if (!jobData) return;

    console.log(`🛑 Cancelando jobs para medicamento ${medId}`);

    if (jobData.reminderJob) {
      jobData.reminderJob.cancel();
    }
    if (jobData.mainJob) {
      jobData.mainJob.cancel();
    }
    if (jobData.confirmationJob) {
      jobData.confirmationJob.cancel();
    }

    jobData.retryJobs.forEach(job => job.cancel());
    this.jobs.delete(medId);
  }

  /**
   * Adiciona um novo medicamento ao agendador
   * @param {Med} med - Medicamento a ser adicionado
   */
  async addMedication(med) {
    await this.scheduleMedication(med);
  }

  /**
   * Remove um medicamento do agendador
   * @param {string} medId - ID do medicamento
   */
  removeMedication(medId) {
    this.cancelMedicationJobs(medId);
  }

  /**
   * Atualiza um medicamento no agendador
   * @param {Med} med - Medicamento atualizado
   */
  async updateMedication(med) {
    await this.scheduleMedication(med);
  }

  /**
   * Processa uma confirmação recebida
   * @param {string} phone - Número do telefone
   * @param {string} response - Resposta do usuário
   */
  async processConfirmation(phone, response) {
    console.log(`📝 Processando confirmação de ${phone}: ${response}`);

    try {
      // Encontrar contato pelo telefone
      const contact = await database.getContactByPhone(phone);
      if (!contact) {
        console.log(`❌ Contato não encontrado para telefone ${phone}`);
        return;
      }

      // Obter medicamentos que podem precisar de confirmação
      const medsToConfirm = await database.getMedsForConfirmation(phone);

      if (medsToConfirm.length === 0) {
        console.log(`ℹ️ Nenhum medicamento pendente de confirmação para ${contact.name}`);
        return;
      }

      // Para simplificar, assumir que a confirmação é para o medicamento mais recente
      const latestMed = medsToConfirm[0];
      const confirmed = response.toLowerCase().includes('dei') || response === '1' || response.includes('sim');

      const timestamp = timezone.now().toISOString(); // UTC puro
      await database.updateConfirmation(latestMed.id, contact.id, timestamp);

      console.log(`✅ Confirmação ${confirmed ? 'positiva' : 'negativa'} registrada para ${contact.name} - ${latestMed.name}`);
      console.log(`🕐 Timestamp UTC: ${timestamp}`);

      // Enviar feedback
      const feedbackMessage = confirmed
        ? `✅ Obrigado por confirmar que tomou ${latestMed.name}!`
        : `⚠️ Anotado que você esqueceu de tomar ${latestMed.name}. Lembre-se na próxima vez!`;

      await whatsappClient.sendText(phone, feedbackMessage);

    } catch (error) {
      console.error('❌ Erro ao processar confirmação:', error);
    }
  }

  /**
   * Obtém estatísticas do agendador
   * @returns {Object} - Estatísticas
   */
  getStats() {
    const totalJobs = Array.from(this.jobs.values()).reduce((acc, jobData) => {
      let count = 0;
      if (jobData.reminderJob) count++;
      if (jobData.mainJob) count++;
      if (jobData.confirmationJob) count++;
      count += jobData.retryJobs.length;
      return acc + count;
    }, 0);

    return {
      medications: this.jobs.size,
      totalJobs,
      initialized: this.initialized,
      timezone: 'UTC (Backend trabalha apenas com UTC)',
      currentTime: {
        utc: new Date().toISOString(),
        formatted: timezone.formatLocal(new Date())
      }
    };
  }
}

// Exportar instância singleton
export default new MedicationScheduler();
