import 'dotenv/config';
import { timezone } from './src/utils/timezone.js';
import { Med } from './src/models/Med.js';

console.log('🕐 Teste: Backend trabalha apenas com UTC');
console.log('='.repeat(50));

console.log('📊 Informações do sistema:');
const debugInfo = timezone.getDebugInfo();
console.log(`   🌍 UTC atual: ${debugInfo.utcNow}`);
console.log(`   📅 Formatado: ${debugInfo.formatted}`);
console.log(`   ⏱️ Hora: ${debugInfo.time}`);
console.log(`   📍 Timezone: ${debugInfo.timezone}`);
console.log(`   📝 Nota: ${debugInfo.note}`);

console.log('\n💊 Teste com medicamento (horários em UTC):');

// Medicamento com horários fixos em UTC
const med = new Med({
  id: 'test-utc',
  name: 'Teste UTC',
  fixedTimes: ['12:00', '18:00', '00:00'], // Horários em UTC
  notificationBeforeMinutes: 5,
  confirmationDelayMinutes: 30,
  retries: 3,
  contactIds: ['contact1']
});

console.log(`   📋 Medicamento: ${med.name}`);
console.log(`   🕐 Horários UTC: ${med.fixedTimes.join(', ')}`);

const nextOccurrences = med.getNextOccurrences(null, 3);
console.log('   📅 Próximas ocorrências (todas em UTC):');
nextOccurrences.forEach((date, index) => {
  console.log(`     ${index + 1}. ${date.toISOString()}`);
  console.log(`        Formatado: ${timezone.formatLocal(date)}`);
});

console.log('\n✅ Teste concluído!');
console.log('💡 O backend trabalha apenas com UTC - sem conversões de timezone.');
console.log('💡 Frontend deve enviar horários já convertidos para UTC.');
