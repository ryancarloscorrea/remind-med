import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class Database {
  constructor(dbPath = './db.json') {
    this.dbPath = path.resolve(__dirname, '../../', dbPath);
    this.data = null;
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    try {
      // Tentar ler o arquivo existente
      const data = await fs.readFile(this.dbPath, 'utf8');
      this.data = JSON.parse(data);
    } catch (error) {
      // Se o arquivo não existir, criar estrutura inicial
      this.data = {
        contacts: [],
        meds: []
      };
      await this.save();
    }

    this.initialized = true;
  }

  async save() {
    try {
      // Criar backup do arquivo atual se existir
      try {
        await fs.access(this.dbPath);
        await fs.copyFile(this.dbPath, `${this.dbPath}.backup`);
      } catch {
        // Arquivo não existe, não há backup para criar
      }

      // Escrever novo arquivo
      await fs.writeFile(this.dbPath, JSON.stringify(this.data, null, 2));
      
      // Remover backup se a escrita foi bem-sucedida
      try {
        await fs.unlink(`${this.dbPath}.backup`);
      } catch {
        // Backup não existe ou não pode ser removido
      }
    } catch (error) {
      console.error('Erro ao salvar database:', error);
      throw error;
    }
  }

  // Operações para contacts
  async getContacts() {
    await this.init();
    return [...this.data.contacts];
  }

  async addContact(contact) {
    await this.init();
    const newContact = {
      id: Date.now().toString(),
      ...contact
    };
    this.data.contacts.push(newContact);
    await this.save();
    return newContact;
  }

  async getContactById(id) {
    await this.init();
    return this.data.contacts.find(c => c.id === id);
  }

  async getContactByPhone(phone) {
    await this.init();
    return this.data.contacts.find(c => c.phone === phone);
  }

  // Operações para meds
  async getMeds() {
    await this.init();
    return [...this.data.meds];
  }

  async addMed(med) {
    await this.init();
    const newMed = {
      id: Date.now().toString(),
      ...med,
      lastConfirmed: {}
    };
    this.data.meds.push(newMed);
    await this.save();
    return newMed;
  }

  async getMedById(id) {
    await this.init();
    return this.data.meds.find(m => m.id === id);
  }

  async updateMed(id, updates) {
    await this.init();
    const index = this.data.meds.findIndex(m => m.id === id);
    if (index === -1) return null;

    this.data.meds[index] = { ...this.data.meds[index], ...updates };
    await this.save();
    return this.data.meds[index];
  }

  async deleteMed(id) {
    await this.init();
    const index = this.data.meds.findIndex(m => m.id === id);
    if (index === -1) return false;

    this.data.meds.splice(index, 1);
    await this.save();
    return true;
  }

  // Método específico para atualizar confirmações
  async updateConfirmation(medId, contactId, timestamp = new Date().toISOString()) {
    await this.init();
    const med = this.data.meds.find(m => m.id === medId);
    if (!med) return false;

    if (!med.lastConfirmed) {
      med.lastConfirmed = {};
    }
    med.lastConfirmed[contactId] = timestamp;
    await this.save();
    return true;
  }

  // Método para obter meds que precisam de confirmação
  async getMedsForConfirmation(phone, timeWindowMinutes = 60) {
    await this.init();
    const contact = this.data.contacts.find(c => c.phone === phone);
    if (!contact) return [];

    const now = new Date();
    const timeWindow = timeWindowMinutes * 60 * 1000;

    return this.data.meds.filter(med => {
      if (!med.contactIds.includes(contact.id)) return false;
      
      const lastConfirmed = med.lastConfirmed?.[contact.id];
      if (!lastConfirmed) return true;

      const lastConfirmedTime = new Date(lastConfirmed);
      return (now - lastConfirmedTime) > timeWindow;
    });
  }
}

export default new Database();
