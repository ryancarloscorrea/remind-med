import 'dotenv/config';
import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

// Função para simular webhook do WhatsApp
async function simulateWebhook(phone, message) {
  console.log(`📨 Simulando mensagem de ${phone}: "${message}"`);
  
  const webhookData = {
    object: 'whatsapp_business_account',
    entry: [
      {
        messaging: [
          {
            from: phone,
            message: {
              text: {
                body: message
              }
            }
          }
        ]
      }
    ]
  };
  
  try {
    const response = await axios.post(`${BASE_URL}/webhook`, webhookData);
    console.log('✅ Webhook processado com sucesso');
    return response.data;
  } catch (error) {
    console.error('❌ Erro ao processar webhook:', error.response?.data || error.message);
    throw error;
  }
}

// Função para testar confirmações
async function testConfirmations() {
  console.log('🧪 Testando sistema de confirmações...\n');
  
  try {
    // 1. Obter contatos
    const contactsResult = await axios.get(`${BASE_URL}/contacts`);
    const contacts = contactsResult.data.data;
    
    if (contacts.length === 0) {
      console.log('❌ Nenhum contato encontrado.');
      return;
    }
    
    const testContact = contacts[0];
    console.log(`📱 Testando com contato: ${testContact.name} (${testContact.phone})\n`);
    
    // 2. Testar diferentes tipos de confirmação
    const testMessages = [
      { message: '1', expected: 'positiva' },
      { message: 'sim', expected: 'positiva' },
      { message: 'dei', expected: 'positiva' },
      { message: 'tomei', expected: 'positiva' },
      { message: 'ok', expected: 'positiva' },
      { message: '2', expected: 'negativa' },
      { message: 'não', expected: 'negativa' },
      { message: 'esqueci', expected: 'negativa' },
      { message: 'não dei', expected: 'negativa' },
      { message: 'mensagem inválida', expected: 'ajuda' }
    ];
    
    console.log('🔄 Testando diferentes respostas...\n');
    
    for (const test of testMessages) {
      console.log(`--- Testando: "${test.message}" (esperado: ${test.expected}) ---`);
      await simulateWebhook(testContact.phone, test.message);
      console.log(''); // Linha em branco
      
      // Aguardar um pouco entre os testes
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('✅ Testes de confirmação concluídos!');
    console.log('\n📋 Resumo dos testes:');
    console.log('   - Confirmações positivas: 1, sim, dei, tomei, ok');
    console.log('   - Confirmações negativas: 2, não, esqueci, não dei');
    console.log('   - Mensagens inválidas: devem receber ajuda');
    
  } catch (error) {
    console.error('❌ Erro durante os testes:', error.message);
  }
}

// Função para testar confirmação manual
async function testManualConfirmation() {
  console.log('🧪 Testando confirmação manual...\n');
  
  try {
    const contactsResult = await axios.get(`${BASE_URL}/contacts`);
    const contacts = contactsResult.data.data;
    
    if (contacts.length === 0) {
      console.log('❌ Nenhum contato encontrado.');
      return;
    }
    
    const testContact = contacts[0];
    
    // Simular confirmação manual via endpoint
    const confirmationData = {
      phone: testContact.phone,
      response: 'sim'
    };
    
    console.log(`📱 Enviando confirmação manual para ${testContact.name}...`);
    
    const response = await axios.post(`${BASE_URL}/confirm/manual`, confirmationData);
    console.log('✅ Confirmação manual processada:', response.data);
    
  } catch (error) {
    console.error('❌ Erro na confirmação manual:', error.response?.data || error.message);
  }
}

// Função principal
async function runConfirmationTests() {
  console.log('🧪 Iniciando testes de confirmação...\n');
  
  try {
    // Verificar se o sistema está rodando
    const healthResult = await axios.get(`${BASE_URL}/health`);
    console.log('✅ Sistema operacional\n');
    
    // Testar confirmações via webhook
    await testConfirmations();
    
    console.log('\n' + '='.repeat(50) + '\n');
    
    // Testar confirmação manual
    await testManualConfirmation();
    
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.log('❌ Sistema não está rodando. Execute: npm start ou npm run dev');
    } else {
      console.error('❌ Erro durante os testes:', error.message);
    }
  }
}

// Executar testes
runConfirmationTests();
