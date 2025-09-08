import 'dotenv/config';
import app from './server.js';
import scheduler from './services/scheduler.js';
import database from './utils/database.js';
import { seedDatabase } from './utils/seed.js';

const PORT = process.env.PORT || 3000;

/**
 * Função principal de inicialização
 */
async function main() {
  try {
    console.log('🚀 Iniciando Remind-Med...');

    // Verificar variáveis de ambiente obrigatórias
    const requiredEnvVars = ['WHATSAPP_TOKEN', 'PHONE_NUMBER_ID'];
    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

    if (missingVars.length > 0) {
      console.error('❌ Variáveis de ambiente obrigatórias não encontradas:');
      missingVars.forEach(varName => console.error(`   - ${varName}`));
      console.error('\n📝 Copie o arquivo .env.example para .env e configure as variáveis.');
      console.error('   Exemplo: cp .env.example .env');
      process.exit(1);
    }

    // Inicializar banco de dados
    console.log('💾 Inicializando banco de dados...');
    await database.init();

    // Fazer seed se necessário
    await seedDatabase();

    // Inicializar agendador
    console.log('📅 Inicializando agendador...');
    await scheduler.init();

    // Iniciar servidor
    app.listen(PORT, () => {
      console.log(`✅ Servidor rodando na porta ${PORT}`);
      console.log(`🌐 Webhook URL: ${process.env.BASE_URL || `http://localhost:${PORT}`}/webhook`);
      console.log('\n📋 Endpoints disponíveis:');
      console.log(`   GET  /health - Health check`);
      console.log(`   GET  /contacts - Listar contatos`);
      console.log(`   POST /contacts - Adicionar contato`);
      console.log(`   GET  /meds - Listar medicamentos`);
      console.log(`   POST /meds - Criar medicamento`);
      console.log(`   DELETE /meds/:id - Remover medicamento`);
      console.log(`   POST /confirm/manual - Confirmação manual`);
      console.log(`   POST /webhook - Webhook do WhatsApp`);
      
      console.log('\n📚 Para configurar o webhook no Meta Developers:');
      console.log(`   1. Acesse: https://developers.facebook.com/apps`);
      console.log(`   2. Configure o webhook URL: ${process.env.BASE_URL || `http://your-ngrok-url.ngrok.io`}/webhook`);
      console.log(`   3. Adicione as subscriptions: messages, messaging_postbacks`);
      
      console.log('\n🎯 Status: Sistema operacional!');
    });

  } catch (error) {
    console.error('❌ Erro durante inicialização:', error);
    process.exit(1);
  }
}

// Tratamento de sinais para graceful shutdown
process.on('SIGINT', () => {
  console.log('\n�� Recebido SIGINT, encerrando gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Recebido SIGTERM, encerrando gracefully...');
  process.exit(0);
});

// Tratamento de erros não capturados
process.on('uncaughtException', (error) => {
  console.error('❌ Erro não capturado:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Promessa rejeitada não tratada:', reason);
  process.exit(1);
});

// Iniciar aplicação
main();
