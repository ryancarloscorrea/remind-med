# 🧪 Guia de Testes - Remind-Med

Este guia explica como testar o sistema de lembretes de medicamentos via WhatsApp.

## 📋 Pré-requisitos

1. **Sistema rodando**: Execute `npm start` ou `npm run dev`
2. **WhatsApp configurado**: Certifique-se de que o `test-whatsapp.js` está funcionando
3. **Contatos cadastrados**: Pelo menos um contato deve estar no sistema

## 🚀 Scripts de Teste Disponíveis

### 1. Teste Geral do Sistema
```bash
npm run test:system
```
- Verifica se o sistema está funcionando
- Lista contatos e medicamentos existentes
- Cria um medicamento de teste para 2 minutos no futuro

### 2. Criar Medicamentos de Teste
```bash
npm run test:meds
```
- Cria vários medicamentos com horários próximos
- Inclui medicamentos com horários fixos e intervalos
- Útil para testar diferentes cenários

### 3. Testar Confirmações
```bash
npm run test:confirmations
```
- Simula mensagens do WhatsApp
- Testa diferentes tipos de resposta (sim, não, etc.)
- Verifica se o sistema processa confirmações corretamente

### 4. Monitor do Sistema
```bash
npm run monitor
```
- Monitora o sistema em tempo real
- Mostra status, medicamentos, contatos e próximas ocorrências
- Atualiza a cada 10 segundos

## 📱 Como Testar o Fluxo Completo

### Passo 1: Iniciar o Sistema
```bash
npm run dev
```

### Passo 2: Criar Medicamentos de Teste
```bash
npm run test:meds
```

### Passo 3: Monitorar o Sistema
```bash
npm run monitor
```

### Passo 4: Aguardar Notificações
- Aguarde 1-2 minutos para receber o lembrete
- Aguarde mais 2 minutos para receber a confirmação
- Responda com "1", "sim", "dei" para confirmar
- Ou responda com "2", "não", "esqueci" para negar

### Passo 5: Testar Confirmações
```bash
npm run test:confirmations
```

## 🔍 Verificações Manuais

### Status do Sistema
```bash
curl http://localhost:3000/health
```

### Listar Contatos
```bash
curl http://localhost:3000/contacts
```

### Listar Medicamentos
```bash
curl http://localhost:3000/meds
```

### Criar Medicamento Manual
```bash
curl -X POST http://localhost:3000/meds \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Teste Manual",
    "fixedTimes": ["14:30"],
    "notificationBeforeMinutes": 1,
    "confirmationDelayMinutes": 2,
    "retries": 1,
    "contactIds": ["1703123456789"]
  }'
```

## 📊 Tipos de Medicamentos Suportados

### 1. Horários Fixos
```json
{
  "name": "Paracetamol",
  "fixedTimes": ["08:00", "14:00", "20:00"],
  "notificationBeforeMinutes": 5,
  "confirmationDelayMinutes": 30,
  "retries": 3,
  "contactIds": ["contact_id"]
}
```

### 2. Intervalos
```json
{
  "name": "Vitamina D",
  "startTime": "09:00",
  "intervalHours": 24,
  "notificationBeforeMinutes": 10,
  "confirmationDelayMinutes": 60,
  "retries": 2,
  "contactIds": ["contact_id"]
}
```

## 🎯 Respostas de Confirmação

### Confirmações Positivas
- `1`
- `sim`
- `dei`
- `tomei`
- `ok`

### Confirmações Negativas
- `2`
- `não`
- `esqueci`
- `não dei`

### Mensagens Inválidas
- Qualquer outra mensagem receberá uma resposta de ajuda

## 🐛 Solução de Problemas

### Sistema não está rodando
```bash
npm start
# ou
npm run dev
```

### WhatsApp não está funcionando
1. Verifique as variáveis de ambiente no `.env`
2. Execute `node test-whatsapp.js`
3. Verifique se o token e phone ID estão corretos

### Medicamentos não são agendados
1. Verifique se os contatos existem
2. Verifique se os horários estão em formato UTC
3. Verifique os logs do servidor

### Confirmações não funcionam
1. Verifique se o webhook está configurado
2. Teste com `npm run test:confirmations`
3. Verifique os logs do servidor

## 📝 Logs Importantes

- **Inicialização**: `🚀 Iniciando Remind-Med...`
- **Agendamento**: `📅 Agendando medicamento: ...`
- **Notificações**: `📤 Enviando notificação para ...`
- **Confirmações**: `📝 Processando confirmação de ...`
- **Webhook**: `📨 Webhook recebido: ...`

## 🔧 Configuração do Webhook

Para receber confirmações via WhatsApp:

1. Acesse: https://developers.facebook.com/apps
2. Configure o webhook URL: `https://your-domain.com/webhook`
3. Adicione as subscriptions: `messages`, `messaging_postbacks`
4. Para testes locais, use ngrok ou similar

## 📞 Suporte

Se encontrar problemas:
1. Verifique os logs do servidor
2. Execute os scripts de teste
3. Verifique a configuração do WhatsApp
4. Consulte este guia de testes
