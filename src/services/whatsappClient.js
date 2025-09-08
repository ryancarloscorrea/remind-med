import axios from 'axios';

/**
 * Cliente para WhatsApp Cloud API
 */
export class WhatsAppClient {
  constructor() {
    this.token = process.env.WHATSAPP_TOKEN;
    this.phoneNumberId = process.env.PHONE_NUMBER_ID;
    this.baseUrl = 'https://graph.facebook.com/v17.0';

    if (!this.token || !this.phoneNumberId) {
      throw new Error('WHATSAPP_TOKEN e PHONE_NUMBER_ID são obrigatórios');
    }

    this.client = axios.create({
      baseURL: this.baseUrl,
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Envia uma mensagem de texto para um número
   * @param {string} phone - Número do telefone em formato E.164 sem + (ex: 5567999999999)
   * @param {string} text - Texto da mensagem
   * @returns {Promise<Object>} - Resposta da API
   */
  async sendText(phone, text) {
    try {
      const payload = {
        messaging_product: 'whatsapp',
        to: phone,
        type: 'text',
        text: {
          body: text
        }
      };

      const response = await this.client.post(
        `/${this.phoneNumberId}/messages`,
        payload
      );

      console.log(`✅ Mensagem enviada para ${phone}: ${text.substring(0, 50)}...`);
      return response.data;
    } catch (error) {
      console.error(`❌ Erro ao enviar mensagem para ${phone}:`, error.response?.data || error.message);
      
      // Em modo de desenvolvimento, simular envio se o número não estiver autorizado
      if (process.env.NODE_ENV === 'development' && error.response?.status === 400) {
        console.log(`📝 [DEV MODE] Simulando envio para ${phone}: ${text}`);
        return { simulated: true, phone, text };
      }
      
      throw error;
    }
  }

  /**
   * Envia mensagem com botões interativos (se suportado)
   * @param {string} phone - Número do telefone
   * @param {string} text - Texto da mensagem
   * @param {Array} buttons - Array de botões [{type: 'reply', reply: {id: '1', title: 'Sim'}}]
   * @returns {Promise<Object>} - Resposta da API
   */
  async sendInteractiveButtons(phone, text, buttons) {
    try {
      const payload = {
        messaging_product: 'whatsapp',
        to: phone,
        type: 'interactive',
        interactive: {
          type: 'button',
          body: {
            text: text
          },
          action: {
            buttons: buttons
          }
        }
      };

      const response = await this.client.post(
        `/${this.phoneNumberId}/messages`,
        payload
      );

      console.log(`✅ Mensagem interativa enviada para ${phone}`);
      return response.data;
    } catch (error) {
      console.error(`❌ Erro ao enviar mensagem interativa para ${phone}:`, error.response?.data || error.message);
      
      // Fallback para mensagem de texto simples
      console.log(`📝 Enviando fallback de texto para ${phone}`);
      return this.sendText(phone, `${text}\n\nResponda com:\n${buttons.map((btn, idx) => `${idx + 1} = ${btn.reply.title}`).join('\n')}`);
    }
  }

  /**
   * Envia lembrete de medicamento
   * @param {string} phone - Número do telefone
   * @param {string} medName - Nome do medicamento
   * @param {boolean} isReminder - Se é lembrete antes ou no horário
   * @returns {Promise<Object>} - Resposta da API
   */
  async sendMedReminder(phone, medName, isReminder = false) {
    const emoji = isReminder ? '⏰' : '💊';
    const action = isReminder ? 'lembrete antecipado' : 'hora de tomar';
    
    const text = `${emoji} ${action}: ${medName}`;
    
    if (isReminder) {
      return this.sendText(phone, text);
    }

    // Para o horário exato, tentar usar botões interativos
    const buttons = [
      {
        type: 'reply',
        reply: {
          id: 'confirm_taken',
          title: 'Dei ✓'
        }
      },
      {
        type: 'reply',
        reply: {
          id: 'confirm_missed',
          title: 'Esqueci ✗'
        }
      }
    ];

    return this.sendInteractiveButtons(phone, text, buttons);
  }

  /**
   * Envia solicitação de confirmação
   * @param {string} phone - Número do telefone
   * @param {string} medName - Nome do medicamento
   * @returns {Promise<Object>} - Resposta da API
   */
  async sendConfirmationRequest(phone, medName) {
    const text = `❓ Você tomou ${medName}?`;
    
    const buttons = [
      {
        type: 'reply',
        reply: {
          id: 'confirm_taken',
          title: 'Sim, dei ✓'
        }
      },
      {
        type: 'reply',
        reply: {
          id: 'confirm_missed',
          title: 'Não, esqueci ✗'
        }
      }
    ];

    return this.sendInteractiveButtons(phone, text, buttons);
  }

  /**
   * Verifica se um webhook é válido (verificação do Meta)
   * @param {string} mode - Modo do webhook
   * @param {string} token - Token de verificação
   * @param {string} challenge - Challenge a ser retornado
   * @returns {boolean|string} - Challenge se válido, false caso contrário
   */
  verifyWebhook(mode, token, challenge) {
    const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'default_verify_token';
    
    if (mode && token && mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log('✅ Webhook verificado com sucesso');
      return challenge;
    }
    
    console.log('❌ Falha na verificação do webhook');
    return false;
  }
}

// Exportar instância singleton
export default new WhatsAppClient();
