import express from 'express';
import database from '../utils/database.js';
import scheduler from '../services/scheduler.js';

const router = express.Router();

/**
 * POST /confirm/manual - Confirmação manual (útil para testes)
 */
router.post('/manual', async (req, res) => {
  try {
    const { phone, medId, confirmed = true } = req.body;

    if (!phone || !medId) {
      return res.status(400).json({
        success: false,
        error: 'Telefone e medId são obrigatórios'
      });
    }

    // Verificar se o contato existe
    const contact = await database.getContactByPhone(phone);
    if (!contact) {
      return res.status(404).json({
        success: false,
        error: 'Contato não encontrado'
      });
    }

    // Verificar se o medicamento existe
    const med = await database.getMedById(medId);
    if (!med) {
      return res.status(404).json({
        success: false,
        error: 'Medicamento não encontrado'
      });
    }

    // Verificar se o contato está associado ao medicamento
    if (!med.contactIds.includes(contact.id)) {
      return res.status(400).json({
        success: false,
        error: 'Contato não está associado a este medicamento'
      });
    }

    // Registrar confirmação
    const timestamp = new Date().toISOString();
    await database.updateConfirmation(medId, contact.id, timestamp);

    res.json({
      success: true,
      message: `Confirmação ${confirmed ? 'positiva' : 'negativa'} registrada para ${contact.name} - ${med.name}`,
      data: {
        contact: contact.name,
        medication: med.name,
        timestamp,
        confirmed
      }
    });
  } catch (error) {
    console.error('Erro ao registrar confirmação manual:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

/**
 * GET /confirm/stats - Estatísticas de confirmações
 */
router.get('/stats', async (req, res) => {
  try {
    const meds = await database.getMeds();
    const contacts = await database.getContacts();

    const stats = {
      totalMedications: meds.length,
      totalContacts: contacts.length,
      confirmationsByMed: {},
      confirmationsByContact: {}
    };

    // Estatísticas por medicamento
    for (const med of meds) {
      const lastConfirmed = med.lastConfirmed || {};
      stats.confirmationsByMed[med.id] = {
        name: med.name,
        totalConfirmations: Object.keys(lastConfirmed).length,
        lastConfirmations: lastConfirmed
      };
    }

    // Estatísticas por contato
    for (const contact of contacts) {
      let totalConfirmations = 0;
      const medicationsConfirmed = [];

      for (const med of meds) {
        if (med.contactIds.includes(contact.id) && med.lastConfirmed?.[contact.id]) {
          totalConfirmations++;
          medicationsConfirmed.push({
            medId: med.id,
            medName: med.name,
            lastConfirmed: med.lastConfirmed[contact.id]
          });
        }
      }

      stats.confirmationsByContact[contact.id] = {
        name: contact.name,
        phone: contact.phone,
        totalConfirmations,
        medications: medicationsConfirmed
      };
    }

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Erro ao obter estatísticas:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

export default router;
