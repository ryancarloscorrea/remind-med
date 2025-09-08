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

// Função para criar medicamento com horário específico
async function createMedWithTime(name, timeString, contactId, minutesFromNow = null) {
  let targetTime;
  
  if (minutesFromNow) {
    // Criar horário baseado em minutos a partir de agora
    const now = new Date();
    targetTime = new Date(now.getTime() + minutesFromNow * 60 * 1000);
    timeString = targetTime.toISOString().substr(11, 5); // HH:mm
  }
  
  console.log(`💊 Criando medicamento: ${name}`);
  console.log(`   Horário: ${timeString} UTC`);
  if (minutesFromNow) {
    console.log(`   Em ${minutesFromNow} minutos a partir de agora`);
  }
  
  const medData = {
    name: name,
    fixedTimes: [timeString],
    notificationBeforeMinutes: 1, // 1 minuto antes
    confirmationDelayMinutes: 2, // 2 minutos depois
    retries: 1,
    contactIds: [contactId]
  };
  
  const result = await makeRequest('POST', '/meds', medData);
  console.log(`✅ Medicamento criado com ID: ${result.data.id}\n`);
  
  return result.data;
}

// Função para criar medicamento com intervalo
async function createMedWithInterval(name, startTime, intervalHours, contactId) {
  console.log(`💊 Criando medicamento com intervalo: ${name}`);
  console.log(`   Início: ${startTime} UTC`);
  console.log(`   Intervalo: a cada ${intervalHours} horas`);
  
  const medData = {
    name: name,
    startTime: startTime,
    intervalHours: intervalHours || undefined,
    fixedTimes: [],
    notificationBeforeMinutes: 5,
    confirmationDelayMinutes: 30,
    retries: 2,
    contactIds: [contactId]
  };
  
  const result = await makeRequest('POST', '/meds', medData);
  console.log(`✅ Medicamento criado com ID: ${result.data.id}\n`);
  
  return result.data;
}

// Função principal
async function createTestMedications() {
  console.log('🧪 Criando medicamentos de teste...\n');
  
  try {
    // 1. Obter contatos
    const contactsResult = await makeRequest('GET', '/contacts');
    const contacts = contactsResult.data;
    
    if (contacts.length === 0) {
      console.log('❌ Nenhum contato encontrado. Execute primeiro o sistema e adicione contatos.');
      return;
    }
    
    console.log('📋 Contatos disponíveis:');
    contacts.forEach(contact => {
      console.log(`   - ${contact.name} (${contact.phone}) - ID: ${contact.id}`);
    });
    console.log('');
    
    const testContact = contacts[0]; // Usar primeiro contato
    
    // 2. Criar medicamentos de teste com horários próximos
    const now = new Date();
    const currentTime = now.toISOString().substr(11, 5);
    console.log(`🕐 Hora atual: ${currentTime} UTC\n`);
    
    // Medicamento para 2 minutos no futuro
    await createMedWithTime('Teste Imediato', null, testContact.id, 2);
    
    // Medicamento para 5 minutos no futuro
    await createMedWithTime('Teste 5min', null, testContact.id, 5);
    
    // // Medicamento para 10 minutos no futuro
    // await createMedWithTime('Teste 10min', null, testContact.id, 10);
    
    // // Medicamento com horário fixo (amanhã às 09:00)
    // await createMedWithTime('Teste Amanhã 09:00', '09:00', testContact.id);
    
    // Medicamento com intervalo (a cada 6 horas)
    await createMedWithInterval('Teste Intervalo 6h', '10:00', 6, testContact.id);
    
    console.log('🎯 Medicamentos de teste criados com sucesso!');
    console.log('\n📱 Próximos passos:');
    console.log('   1. Aguarde 1-2 minutos para receber o primeiro lembrete');
    console.log('   2. Responda "1" ou "sim" para confirmar');
    console.log('   3. Monitore os logs do servidor');
    console.log('   4. Teste diferentes respostas: "1", "sim", "dei", "2", "não", "esqueci"');
    
    console.log('\n🔍 Para monitorar:');
    console.log('   - Status: curl http://localhost:3000/health');
    console.log('   - Medicamentos: curl http://localhost:3000/meds');
    console.log('   - Logs: npm run dev');
    
  } catch (error) {
    console.error('❌ Erro ao criar medicamentos de teste:', error.message);
  }
}

// Executar criação de medicamentos de teste
createTestMedications();
