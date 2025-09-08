import express from 'express';
import database from '../utils/database.js';
import { Contact } from '../models/Contact.js';

const router = express.Router();

/**
 * GET /contacts - Lista todos os contatos
 */
router.get('/', async (req, res) => {
  try {
    const contacts = await database.getContacts();
    res.json({
      success: true,
      data: contacts
    });
  } catch (error) {
    console.error('Erro ao listar contatos:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

/**
 * POST /contacts - Adiciona um novo contato
 */
router.post('/', async (req, res) => {
  try {
    const { name, phone } = req.body;

    // Validar dados obrigatórios
    if (!name || !phone) {
      return res.status(400).json({
        success: false,
        error: 'Nome e telefone são obrigatórios'
      });
    }

    // Criar e validar contato
    const contactData = { name: name.trim(), phone: phone.toString().trim() };
    const contact = Contact.create(contactData);

    // Verificar se telefone já existe
    const existingContact = await database.getContactByPhone(contact.phone);
    if (existingContact) {
      return res.status(409).json({
        success: false,
        error: 'Telefone já cadastrado'
      });
    }

    // Salvar no banco
    const savedContact = await database.addContact(contact);

    res.status(201).json({
      success: true,
      data: savedContact,
      message: 'Contato adicionado com sucesso'
    });
  } catch (error) {
    console.error('Erro ao adicionar contato:', error);

    if (error.message.includes('obrigatório') || error.message.includes('formato')) {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

/**
 * GET /contacts/:id - Obtém um contato específico
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const contact = await database.getContactById(id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        error: 'Contato não encontrado'
      });
    }

    res.json({
      success: true,
      data: contact
    });
  } catch (error) {
    console.error('Erro ao buscar contato:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

export default router;
