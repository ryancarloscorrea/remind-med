import 'dotenv/config';
import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

// Função para fazer requisições HTTP
async function makeRequest(method, endpoint, data = null) {
  try {
    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    return response.data;
  } catch (error) {
    console.error(`❌ Erro na requisição ${method} ${endpoint}:`, error.response?.data || error.message);
    throw error;
  }
}

// Função para listar contatos
async function listContacts() {
  console.log('📋 Listando contatos...');
  const result = await makeRequest('GET', '/contacts');
  console.log('✅ Contatos encontrados:', result.data.length);
  result.data.forEach(contact => {
    console.log(`   - ${contact.name} (${contact.phone}) - ID: ${contact.id}`);
  });
  return result.data;
}

// Função para listar medicamentos
async function listMeds() {
  console.log('💊 Listando medicamentos...');
  const result = await makeRequest('GET', '/meds');
  console.log('✅ Medicamentos encontrados:', result.data.length);
  result.data.forEach(med => {
    console.log(`   - ${med.name} - ID: ${med.id}`);
    console.log(`     Horários: ${med.fixedTimes?.join(', ') || `${med.startTime} (a cada ${med.intervalHours}h)`}`);
    console.log(`     Contatos: ${med.contactIds.join(', ')}`);
  });
  return result.data;
}

// Função para criar medicamento de teste
async function createTestMed(contactId) {
  const now = new Date();
  const nextMinute = new Date(now.getTime() + 2 * 60 * 1000); // 2 minutos no futuro
  const timeString = nextMinute.toISOString().substr(11, 5); // HH:mm
  
  console.log(`⏰ Criando medicamento de teste para ${timeString} UTC...`);
  
  const medData = {
    name: `Teste ${timeString}`,
    fixedTimes: [timeString],
    notificationBeforeMinutes: 1, // 1 minuto antes
    confirmationDelayMinutes: 2, // 2 minutos depois
    retries: 1,
    contactIds: [contactId]
  };
  
  const result = await makeRequest('POST', '/meds', medData);
  console.log('✅ Medicamento de teste criado:', result.data.name);
  console.log(`   ID: ${result.data.id}`);
  console.log(`   Horário: ${timeString} UTC`);
  console.log(`   Lembrete em: ${nextMinute.getTime() - 60000}ms`);
  console.log(`   Notificação em: ${nextMinute.getTime()}ms`);
  
  return result.data;
}

// Função para verificar status do sistema
async function checkSystemStatus() {
  console.log('🔍 Verificando status do sistema...');
  try {
    const result = await makeRequest('GET', '/health');
    console.log('✅ Sistema operacional');
    console.log(`   Medicamentos agendados: ${result.scheduler.medications}`);
    console.log(`   Total de jobs: ${result.scheduler.totalJobs}`);
    console.log(`   Inicializado: ${result.scheduler.initialized}`);
    console.log(`   Hora atual (UTC): ${result.scheduler.currentTime.utc}`);
  } catch (error) {
    console.log('❌ Sistema não está rodando ou com problemas');
  }
}

// Função principal de teste
async function runTests() {
  console.log('🧪 Iniciando testes do sistema Remind-Med...\n');
  
  try {
    // 1. Verificar status do sistema
    await checkSystemStatus();
    console.log('');
    
    // 2. Listar contatos existentes
    const contacts = await listContacts();
    console.log('');
    
    if (contacts.length === 0) {
      console.log('❌ Nenhum contato encontrado. Adicione contatos primeiro.');
      return;
    }
    
    // 3. Listar medicamentos existentes
    const meds = await listMeds();
    console.log('');
    
    // 4. Criar medicamento de teste
    const testContact = contacts[0]; // Usar primeiro contato
    const testMed = await createTestMed(testContact.id);
    console.log('');
    
    // 5. Listar medicamentos novamente
    await listMeds();
    console.log('');
    
    console.log('🎯 Próximos passos:');
    console.log('   1. Aguarde 1-2 minutos para receber o lembrete');
    console.log('   2. Aguarde mais 2 minutos para receber a confirmação');
    console.log('   3. Responda "1" ou "sim" para confirmar');
    console.log('   4. Verifique os logs do servidor');
    
    console.log('\n📱 Para monitorar em tempo real:');
    console.log('   - Logs do servidor: npm run dev');
    console.log('   - Status: curl http://localhost:3000/health');
    console.log('   - Medicamentos: curl http://localhost:3000/meds');
    
  } catch (error) {
    console.error('❌ Erro durante os testes:', error.message);
  }
}

// Executar testes
runTests();
