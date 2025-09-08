import express from 'express';
import cors from 'cors';
import contactsRoutes from './routes/contacts.js';
import medsRoutes from './routes/meds.js';
import confirmationsRoutes from './routes/confirmations.js';
import debugRoutes from './routes/debug.js';
import scheduler from './services/scheduler.js';
import whatsappClient from './services/whatsappClient.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  const stats = scheduler.getStats();
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    scheduler: stats
  });
});

// Rotas da API
app.use('/contacts', contactsRoutes);
app.use('/meds', medsRoutes);
app.use('/confirm', confirmationsRoutes);
app.use('/debug', debugRoutes);

/**
 * Webhook do WhatsApp para receber mensagens
 * POST /webhook
 */
app.post('/webhook', async (req, res) => {
  try {
    const body = req.body;

    console.log('📨 Webhook recebido:', JSON.stringify(body, null, 2));

    // Verificar se é uma mensagem
    if (body.object === 'whatsapp_business_account') {
      if (body.entry) {
        for (const entry of body.entry) {
          if (entry.messaging) {
            for (const message of entry.messaging) {
              await processIncomingMessage(message);
            }
          }
        }
      }
    }

    // Responder ao WhatsApp que recebeu a mensagem
    res.status(200).send('OK');
  } catch (error) {
    console.error('❌ Erro no webhook:', error);
    res.status(500).send('ERROR');
  }
});

/**
 * Verificação do webhook (GET /webhook)
 * Usado pelo Meta para verificar se o webhook é válido
 */
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const result = whatsappClient.verifyWebhook(mode, token, challenge);

  if (result) {
    res.status(200).send(result);
  } else {
    res.status(403).send('FORBIDDEN');
  }
});

/**
 * Processa mensagens recebidas do WhatsApp
 * @param {Object} message - Mensagem recebida
 */
async function processIncomingMessage(message) {
  try {
    // Verificar se é uma mensagem de texto
    if (!message.message || !message.message.text) {
      console.log('📝 Mensagem não é de texto ou não tem conteúdo');
      return;
    }

    const phone = message.from; // Número que enviou a mensagem
    const text = message.message.text.body.toLowerCase().trim();

    console.log(`💬 Mensagem recebida de ${phone}: "${text}"`);

    // Processar resposta de confirmação
    if (['1', 'sim', 'dei', 'tomei', 'ok'].includes(text)) {
      await scheduler.processConfirmation(phone, text);
    } else if (['2', 'não', 'esqueci', 'não dei'].includes(text)) {
      await scheduler.processConfirmation(phone, text);
    } else {
      // Mensagem não reconhecida - enviar ajuda
      const helpMessage = `Olá! Sou o assistente de lembretes de medicamentos. 📱\n\n` +
        `Para confirmar que tomou seu remédio, responda:\n` +
        `• "1" ou "Sim" ou "Dei" = Confirmei que tomei\n` +
        `• "2" ou "Não" ou "Esqueci" = Não tomei\n\n` +
        `Precisa de ajuda? Entre em contato com o administrador.`;

      await whatsappClient.sendText(phone, helpMessage);
    }
  } catch (error) {
    console.error('❌ Erro ao processar mensagem recebida:', error);
  }
}

// Middleware de erro global
app.use((error, req, res, next) => {
  console.error('Erro não tratado:', error);
  res.status(500).json({
    success: false,
    error: 'Erro interno do servidor'
  });
});

// Handler para rotas não encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Rota não encontrada'
  });
});

export default app;
