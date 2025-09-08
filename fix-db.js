import 'dotenv/config';
import database from './src/utils/database.js';

async function fixDatabase() {
  try {
    console.log('🔧 Corrigindo banco de dados...');
    
    await database.init();
    
    const meds = await database.getMeds();
    const contacts = await database.getContacts();
    
    if (contacts.length === 0) {
      console.log('❌ Nenhum contato encontrado');
      return;
    }
    
    const contactId = contacts[0].id; // Primeiro contato
    console.log(`👤 Usando contato ID: ${contactId} (${contacts[0].name})`);
    
    // Corrigir medicamentos
    for (const med of meds) {
      if (med.contactIds.includes(null)) {
        const updatedContactIds = med.contactIds.filter(id => id !== null);
        updatedContactIds.push(contactId);
        
        await database.updateMed(med.id, { contactIds: updatedContactIds });
        console.log(`✅ Corrigido medicamento: ${med.name}`);
      }
    }
    
    console.log('🎉 Banco de dados corrigido!');
    
    // Mostrar resumo
    const fixedMeds = await database.getMeds();
    console.log(`\n📊 Resumo:`);
    console.log(`   👥 Contatos: ${contacts.length}`);
    console.log(`   💊 Medicamentos: ${fixedMeds.length}`);
    
  } catch (error) {
    console.error('❌ Erro ao corrigir banco:', error);
  }
}

fixDatabase();
