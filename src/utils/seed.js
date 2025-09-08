import database from './database.js';
import { Contact } from '../models/Contact.js';
import { Med } from '../models/Med.js';

/**
 * Dados iniciais para demonstração
 */
const seedData = {
  contacts: [
    {
      name: 'Ryan Correa',
      phone: '5567992846268' // Formato E.164 sem +
    }
  ],
  meds: [
    {
      name: 'Paracetamol',
      fixedTimes: ['08:00', '14:00', '20:00'],
      notificationBeforeMinutes: 5,
      confirmationDelayMinutes: 30,
      retries: 3,
      contactIds: [] // Será preenchido com o ID do contato criado
    },
    {
      name: 'Vitamina D',
      startTime: '09:00',
      intervalHours: 24,
      notificationBeforeMinutes: 10,
      confirmationDelayMinutes: 60,
      retries: 2,
      contactIds: [] // Será preenchido com o ID do contato criado
    }
  ]
};

/**
 * Inicializa dados de exemplo se o banco estiver vazio
 */
export async function seedDatabase() {
  try {
    console.log('🌱 Verificando se é necessário fazer seed...');

    const existingContacts = await database.getContacts();
    const existingMeds = await database.getMeds();

    if (existingContacts.length > 0 || existingMeds.length > 0) {
      console.log('📋 Dados já existem, pulando seed');
      return;
    }

    console.log('🌱 Criando dados de exemplo...');

    // Criar contatos
    const createdContacts = [];
    for (const contactData of seedData.contacts) {
      const contact = Contact.create(contactData);
      const savedContact = await database.addContact(contact);
      createdContacts.push(savedContact);
      console.log(`✅ Contato criado: ${savedContact.name} (${savedContact.phone})`);
    }

    // Criar medicamentos
    for (const medData of seedData.meds) {
      const med = Med.create({
        ...medData,
        contactIds: createdContacts.map(c => c.id)
      });
      const savedMed = await database.addMed(med);
      console.log(`✅ Medicamento criado: ${savedMed.name}`);
      
      if (savedMed.fixedTimes) {
        console.log(`   📅 Horários fixos: ${savedMed.fixedTimes.join(', ')}`);
      } else if (savedMed.startTime && savedMed.intervalHours) {
        console.log(`   ⏰ A cada ${savedMed.intervalHours}h começando às ${savedMed.startTime}`);
      }
    }

    console.log('🎉 Seed concluído com sucesso!');
    console.log('\n📊 Resumo dos dados criados:');
    console.log(`   👥 Contatos: ${createdContacts.length}`);
    console.log(`   💊 Medicamentos: ${seedData.meds.length}`);

  } catch (error) {
    console.error('❌ Erro durante seed:', error);
    throw error;
  }
}

/**
 * Limpa todos os dados (apenas para desenvolvimento)
 */
export async function clearDatabase() {
  try {
    console.log('🗑️ Limpando banco de dados...');

    // Como estamos usando um arquivo JSON simples, vamos recriar a estrutura vazia
    const fs = await import('fs/promises');
    const path = await import('path');
    const { fileURLToPath } = await import('url');
    
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const dbPath = path.resolve(__dirname, '../../db.json');

    const emptyData = {
      contacts: [],
      meds: []
    };

    await fs.writeFile(dbPath, JSON.stringify(emptyData, null, 2));
    console.log('✅ Banco de dados limpo');

  } catch (error) {
    console.error('❌ Erro ao limpar banco:', error);
    throw error;
  }
}
