import 'dotenv/config';
import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

// Função para obter status do sistema
async function getSystemStatus() {
  try {
    const response = await axios.get(`${BASE_URL}/health`);
    return response.data;
  } catch (error) {
    return null;
  }
}

// Função para obter medicamentos
async function getMedications() {
  try {
    const response = await axios.get(`${BASE_URL}/meds`);
    return response.data.data;
  } catch (error) {
    return [];
  }
}

// Função para obter contatos
async function getContacts() {
  try {
    const response = await axios.get(`${BASE_URL}/contacts`);
    return response.data.data;
  } catch (error) {
    return [];
  }
}

// Função para formatar horário
function formatTime(dateString) {
  const date = new Date(dateString);
  return date.toLocaleString('pt-BR', {
    timeZone: 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

// Função para calcular tempo restante
function getTimeRemaining(targetTime) {
  const now = new Date();
  const target = new Date(targetTime);
  const diff = target - now;
  
  if (diff <= 0) return 'Já passou';
  
  const minutes = Math.floor(diff / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  
  return `${minutes}m ${seconds}s`;
}

// Função para exibir status do sistema
function displaySystemStatus(status) {
  console.clear();
  console.log('🔍 MONITOR DO SISTEMA REMIND-MED');
  console.log('='.repeat(50));
  console.log(`🕐 Hora atual (UTC): ${formatTime(status.scheduler.currentTime.utc)}`);
  console.log(`📊 Status: ${status.status}`);
  console.log(`💊 Medicamentos agendados: ${status.scheduler.medications}`);
  console.log(`⚙️ Total de jobs: ${status.scheduler.totalJobs}`);
  console.log(`🚀 Inicializado: ${status.scheduler.initialized ? '✅' : '❌'}`);
  console.log('');
}

// Função para exibir medicamentos
function displayMedications(meds) {
  console.log('💊 MEDICAMENTOS CADASTRADOS');
  console.log('-'.repeat(50));
  
  if (meds.length === 0) {
    console.log('❌ Nenhum medicamento cadastrado');
    return;
  }
  
  meds.forEach((med, index) => {
    console.log(`${index + 1}. ${med.name} (ID: ${med.id})`);
    
    if (med.fixedTimes && med.fixedTimes.length > 0) {
      console.log(`   📅 Horários fixos: ${med.fixedTimes.join(', ')} UTC`);
    } else if (med.startTime && med.intervalHours) {
      console.log(`   🔄 Intervalo: ${med.startTime} UTC a cada ${med.intervalHours}h`);
    }
    
    console.log(`   ⏰ Lembrete: ${med.notificationBeforeMinutes}min antes`);
    console.log(`   ❓ Confirmação: ${med.confirmationDelayMinutes}min depois`);
    console.log(`   🔁 Tentativas: ${med.retries}`);
    console.log(`   👥 Contatos: ${med.contactIds.length}`);
    console.log('');
  });
}

// Função para exibir contatos
function displayContacts(contacts) {
  console.log('👥 CONTATOS CADASTRADOS');
  console.log('-'.repeat(50));
  
  if (contacts.length === 0) {
    console.log('❌ Nenhum contato cadastrado');
    return;
  }
  
  contacts.forEach((contact, index) => {
    console.log(`${index + 1}. ${contact.name}`);
    console.log(`   📱 Telefone: ${contact.phone}`);
    console.log(`   🆔 ID: ${contact.id}`);
    console.log('');
  });
}

// Função para exibir próximas ocorrências
async function displayNextOccurrences(meds) {
  console.log('⏰ PRÓXIMAS OCORRÊNCIAS');
  console.log('-'.repeat(50));
  
  const now = new Date();
  const nextOccurrences = [];
  
  for (const med of meds) {
    if (med.fixedTimes && med.fixedTimes.length > 0) {
      // Para horários fixos, calcular próximas ocorrências
      for (const timeStr of med.fixedTimes) {
        const [hours, minutes] = timeStr.split(':').map(Number);
        
        // Próxima ocorrência hoje
        let nextOccurrence = new Date(now);
        nextOccurrence.setHours(hours, minutes, 0, 0);
        
        // Se já passou hoje, calcular para amanhã
        if (nextOccurrence <= now) {
          nextOccurrence.setDate(nextOccurrence.getDate() + 1);
        }
        
        nextOccurrences.push({
          med: med.name,
          time: nextOccurrence,
          type: 'fixo'
        });
      }
    } else if (med.startTime && med.intervalHours) {
      // Para intervalos, calcular próxima ocorrência
      const [hours, minutes] = med.startTime.split(':').map(Number);
      let nextOccurrence = new Date(now);
      nextOccurrence.setHours(hours, minutes, 0, 0);
      
      // Se já passou hoje, calcular próxima baseada no intervalo
      if (nextOccurrence <= now) {
        const diffMs = now - nextOccurrence;
        const intervalsPassed = Math.ceil(diffMs / (med.intervalHours * 60 * 60 * 1000));
        nextOccurrence.setTime(nextOccurrence.getTime() + intervalsPassed * med.intervalHours * 60 * 60 * 1000);
      }
      
      nextOccurrences.push({
        med: med.name,
        time: nextOccurrence,
        type: 'intervalo'
      });
    }
  }
  
  // Ordenar por tempo
  nextOccurrences.sort((a, b) => a.time - b.time);
  
  if (nextOccurrences.length === 0) {
    console.log('❌ Nenhuma ocorrência agendada');
    return;
  }
  
  // Mostrar próximas 5 ocorrências
  nextOccurrences.slice(0, 5).forEach((occ, index) => {
    const timeRemaining = getTimeRemaining(occ.time);
    console.log(`${index + 1}. ${occ.med}`);
    console.log(`   🕐 ${formatTime(occ.time.toISOString())} UTC`);
    console.log(`   ⏳ Restam: ${timeRemaining}`);
    console.log(`   📋 Tipo: ${occ.type}`);
    console.log('');
  });
}

// Função principal de monitoramento
async function monitorSystem() {
  console.log('🚀 Iniciando monitor do sistema...');
  console.log('Pressione Ctrl+C para sair\n');
  
  try {
    while (true) {
      const status = await getSystemStatus();
      
      if (!status) {
        console.clear();
        console.log('❌ Sistema não está rodando ou inacessível');
        console.log('Execute: npm start ou npm run dev');
        await new Promise(resolve => setTimeout(resolve, 5000));
        continue;
      }
      
      const meds = await getMedications();
      const contacts = await getContacts();
      
      displaySystemStatus(status);
      displayMedications(meds);
      displayContacts(contacts);
      await displayNextOccurrences(meds);
      
      console.log('🔄 Atualizando em 10 segundos...');
      console.log('Pressione Ctrl+C para sair');
      
      await new Promise(resolve => setTimeout(resolve, 10000));
    }
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.log('❌ Sistema não está rodando. Execute: npm start ou npm run dev');
    } else {
      console.error('❌ Erro no monitor:', error.message);
    }
  }
}

// Executar monitor
monitorSystem();
