import 'dotenv/config';
import whatsappClient from './src/services/whatsappClient.js';

async function testWhatsAppMessage() {
  try {
    console.log('🧪 Testando envio de mensagem WhatsApp...');
    
    // Verificar se as variáveis de ambiente estão configuradas
    const token = process.env.WHATSAPP_TOKEN;
    const phoneId = process.env.PHONE_NUMBER_ID;
    
    if (!token || token === 'your_whatsapp_token_here') {
      console.error('❌ WHATSAPP_TOKEN não configurado no arquivo .env');
      console.log('📝 Edite o arquivo .env e coloque seu token real');
      return;
    }
    
    if (!phoneId || phoneId === 'your_phone_number_id_here') {
      console.error('❌ PHONE_NUMBER_ID não configurado no arquivo .env');
      console.log('📝 Edite o arquivo .env e coloque seu phone number ID real');
      return;
    }
    
    // Número de teste - ALTERE PARA SEU NÚMERO REAL
    const testPhone = '5567992846268'; // Formato E.164 sem +
    const testMessage = '🧪 Teste Remind-Med: Sistema funcionando! ✅\n\nSe recebeu esta mensagem, a integração está OK!';
    
    console.log(`📱 Enviando para: ${testPhone}`);
    console.log(`💬 Mensagem: ${testMessage}`);
    console.log(`🔑 Usando token: ${token.substring(0, 10)}...`);
    console.log(`📞 Usando phone ID: ${phoneId}`);
    
    const result = await whatsappClient.sendText(testPhone, testMessage);
    
    console.log('✅ Mensagem enviada com sucesso!');
    console.log('📋 Resposta da API:', JSON.stringify(result, null, 2));
    
  } catch (error) {
    console.error('❌ Erro ao enviar mensagem:', error.message);
    
    if (error.response) {
      console.log('📋 Detalhes do erro da API:', error.response.data);
    }
    
    console.log('\n🔧 Possíveis soluções:');
    console.log('   1. Verifique se o WHATSAPP_TOKEN é válido');
    console.log('   2. Verifique se o PHONE_NUMBER_ID está correto');
    console.log('   3. Certifique-se de que o número de destino está autorizado');
    console.log('   4. Para testes, use o número de teste do sandbox do WhatsApp');
    console.log('   5. Verifique se sua conta do WhatsApp Business está ativa');
  }
}

// Executar o teste
testWhatsAppMessage();
