# Remind-Med 💊

Sistema de lembretes de medicamentos via WhatsApp Cloud API

## 📋 Descrição

O Remind-Med é um sistema Node.js que envia lembretes automáticos de medicamentos via WhatsApp. Ele permite configurar horários fixos ou intervalos para medicamentos e confirmações de tomada através de mensagens.

**⚠️ Importante: O backend trabalha exclusivamente com horário UTC. Todas as conversões de timezone são responsabilidade do frontend.**

## 🚀 Funcionalidades

- ✅ Lembretes automáticos via WhatsApp
- ✅ Suporte a horários fixos e intervalos
- ✅ Confirmação de tomada via resposta
- ✅ Webhook para receber mensagens
- ✅ API REST para gerenciamento
- ✅ Persistência simples em JSON
- ✅ Agendamento robusto com node-schedule
- ✅ **Backend trabalha apenas com UTC**

## 🕐 **Sistema de Horário - UTC Only**

### **Como funciona:**

- ✅ **Backend**: Trabalha exclusivamente com horário UTC
- ✅ **Frontend**: Responsável por conversões de timezone
- ✅ **Horários de entrada**: Devem ser enviados em UTC
- ✅ **Horários de saída**: São retornados em UTC
- ✅ **Agendamentos**: Executados em horário UTC
- ✅ **Logs**: Mostram horário UTC

### **Exemplo de uso:**

```javascript
// Frontend envia horário em UTC
const medData = {
  name: "Paracetamol",
  fixedTimes: ["12:00", "18:00", "00:00"], // Horários em UTC
  // ...
};

// Backend trabalha apenas com UTC
// Não faz conversões de timezone
```

## 📦 Instalação

### 1. Pré-requisitos

- Node.js 16+ instalado
- Conta no [Meta Developers](https://developers.facebook.com/)
- WhatsApp Business Account configurado

### 2. Clone e instalação

```bash
git clone <seu-repo>
cd remind-med
npm install
```

### 3. Configuração do ambiente

```bash
# Copie o arquivo de exemplo
cp .env.example .env
```

Edite o arquivo `.env` com suas credenciais:

```env
# WhatsApp Cloud API Configuration
WHATSAPP_TOKEN=your_whatsapp_token_here
PHONE_NUMBER_ID=your_phone_number_id_here

# Server Configuration
PORT=3000
BASE_URL=https://your-ngrok-url.ngrok.io
```

## 🔧 Configuração do WhatsApp

### 1. Obter credenciais no Meta Developers

1. Acesse [Meta Developers](https://developers.facebook.com/apps)
2. Crie um novo app ou use um existente
3. Adicione o produto "WhatsApp"
4. Vá para "WhatsApp > API Setup"
5. Copie o **Phone Number ID** e **Access Token**

### 2. Configurar webhook

Para desenvolvimento local, use o ngrok:

```bash
# Instale o ngrok se não tiver
npm install -g ngrok

# Exponha a porta 3000
ngrok http 3000
```

Configure o webhook no painel do Meta:
- **Webhook URL**: `https://your-ngrok-url.ngrok.io/webhook`
- **Subscriptions**: `messages`, `messaging_postbacks`

## ▶️ Como executar

```bash
# Iniciar o servidor
node src/index.js

# Ou em modo desenvolvimento
npm run dev
```

O sistema irá:
1. ✅ Carregar dados existentes de `db.json`
2. 🌱 Criar dados de exemplo se vazio
3. 📅 Agendar todos os lembretes
4. 🚀 Iniciar servidor na porta configurada

## 📊 API Endpoints

### Contatos
```http
GET  /contacts           # Listar contatos
POST /contacts           # Adicionar contato
GET  /contacts/:id       # Obter contato específico
```

### Medicamentos
```http
GET  /meds                           # Listar medicamentos
POST /meds                           # Criar medicamento
GET  /meds/:id                       # Obter medicamento
DELETE /meds/:id                     # Remover medicamento
GET  /meds/:id/next-occurrences      # Próximas ocorrências
```

### Confirmações
```http
POST /confirm/manual     # Confirmação manual
GET  /confirm/stats      # Estatísticas
```

### Debug e Monitoramento
```http
GET  /health             # Health check
POST /webhook            # Webhook WhatsApp
GET  /debug/timezone     # Informações de timezone (UTC)
GET  /debug/meds         # Debug de medicamentos
GET  /debug/schedule     # Próximos agendamentos
```

## 💡 Exemplos de uso

### Adicionar contato
```bash
curl -X POST http://localhost:3000/contacts \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João Silva",
    "phone": "5567999999999"
  }'
```

### Criar medicamento com horários fixos (em UTC)
```bash
curl -X POST http://localhost:3000/meds \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Paracetamol",
    "fixedTimes": ["12:00", "18:00", "00:00"],
    "notificationBeforeMinutes": 5,
    "confirmationDelayMinutes": 30,
    "retries": 3,
    "contactIds": ["contact-id-aqui"]
  }'
```

### Criar medicamento com intervalo (em UTC)
```bash
curl -X POST http://localhost:3000/meds \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Vitamina D",
    "startTime": "09:00",
    "intervalHours": 24,
    "notificationBeforeMinutes": 10,
    "confirmationDelayMinutes": 60,
    "retries": 2,
    "contactIds": ["contact-id-aqui"]
  }'
```

### Verificar informações de timezone
```bash
curl http://localhost:3000/debug/timezone
```

### Ver próximos agendamentos
```bash
curl http://localhost:3000/debug/schedule
```

### Confirmação manual
```bash
curl -X POST http://localhost:3000/confirm/manual \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "5567999999999",
    "medId": "med-id-aqui",
    "confirmed": true
  }'
```

## 📱 Fluxo do usuário

1. **Recebimento de lembrete**: Usuário recebe mensagem no WhatsApp
2. **Confirmação**: Responde "1", "Sim", "Dei" ou "2", "Não", "Esqueci"
3. **Feedback**: Sistema confirma o registro da resposta

### Exemplo de conversa:
```
Bot: 💊 Lembrete: tomar Paracetamol agora
Usuário: 1
Bot: ✅ Obrigado por confirmar que tomou Paracetamol!
```

## 🗂️ Estrutura do projeto

```
remind-med/
├── src/
│   ├── models/          # Modelos de dados
│   │   ├── Contact.js
│   │   └── Med.js
│   ├── services/        # Serviços
│   │   ├── whatsappClient.js
│   │   └── scheduler.js
│   ├── routes/          # Rotas da API
│   │   ├── contacts.js
│   │   ├── meds.js
│   │   ├── confirmations.js
│   │   └── debug.js
│   ├── utils/           # Utilitários
│   │   ├── database.js
│   │   ├── seed.js
│   │   └── timezone.js  # 👈 Utilitário UTC simples
│   ├── server.js        # Servidor Express
│   └── index.js         # Ponto de entrada
├── .env.example         # Exemplo de variáveis
├── package.json
├── db.json             # Banco de dados (gerado automaticamente)
└── README.md
```

## 🗃️ Formato dos dados

### Contato
```json
{
  "id": "unique-id",
  "name": "João Silva",
  "phone": "5567999999999"
}
```

### Medicamento (todos os horários em UTC)
```json
{
  "id": "unique-id",
  "name": "Paracetamol",
  "fixedTimes": ["12:00", "18:00", "00:00"],
  "startTime": "09:00",
  "intervalHours": 24,
  "notificationBeforeMinutes": 5,
  "confirmationDelayMinutes": 30,
  "retries": 3,
  "contactIds": ["contact-id"],
  "lastConfirmed": {
    "contact-id": "2024-01-01T08:00:00.000Z"
  }
}
```

## 🔒 Segurança

- ✅ Validação de entrada em todos os endpoints
- ✅ Verificação de webhook do Meta
- ✅ Tratamento de erros apropriado
- ✅ Logs detalhados para debugging

## 🚨 Tratamento de erros

O sistema trata os seguintes cenários:
- Número de telefone não autorizado (modo dev simula envio)
- Falha na API do WhatsApp
- Dados inválidos
- Medicamentos/contatos não encontrados

## 📈 Monitoramento

- Health check endpoint: `GET /health`
- Logs detalhados no console
- Estatísticas de confirmações: `GET /confirm/stats`
- **Debug de timezone**: `GET /debug/timezone`
- **Debug de agendamentos**: `GET /debug/schedule`

## 🔧 Desenvolvimento

### Scripts disponíveis
```bash
npm start      # Inicia em modo produção
npm run dev    # Inicia em modo desenvolvimento com watch
```

### Debug
Para debug, verifique os logs no console. O sistema loga:
- ✅ Inicialização bem-sucedida
- 📨 Mensagens enviadas
- 💬 Mensagens recebidas
- ❌ Erros encontrados
- 🕐 Horários em UTC

## 📝 Notas importantes

1. **Horários**: Todos os horários devem ser enviados em UTC
2. **Responsabilidade**: Conversões de timezone são do frontend
3. **Logs**: Todos os logs mostram horário UTC
4. **Agendamentos**: Executados em horário UTC
5. **API**: Entrada e saída em UTC

### **Exemplo de horário correto:**

```javascript
// ❌ Errado (não enviar horários locais)
{
  "fixedTimes": ["08:00", "14:00", "20:00"] // Horário local
}

// ✅ Correto (sempre UTC)
{
  "fixedTimes": ["12:00", "18:00", "00:00"] // Horário UTC
}
```

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature
3. Commit suas mudanças
4. Push para a branch
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT.

---

**Desenvolvido com ❤️ para ajudar pessoas a não esquecer seus medicamentos!**

**🕐 Backend trabalha exclusivamente com UTC - Conversões de timezone são responsabilidade do frontend**
