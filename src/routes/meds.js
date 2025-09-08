import express from 'express';
import database from '../utils/database.js';
import { Med } from '../models/Med.js';
import scheduler from '../services/scheduler.js';

const router = express.Router();

/**
 * GET /meds - Lista todos os medicamentos
 */
router.get('/', async (req, res) => {
  try {
    const meds = await database.getMeds();
    res.json({
      success: true,
      data: meds
    });
  } catch (error) {
    console.error('Erro ao listar medicamentos:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

/**
 * POST /meds - Cria um novo medicamento
 */
router.post('/', async (req, res) => {
  try {
    const {
      name,
      startTime,
      intervalHours,
      fixedTimes,
      notificationBeforeMinutes = 5,
      confirmationDelayMinutes = 30,
      retries = 3,
      contactIds
    } = req.body;

    // Validar dados obrigatórios
    if (!name || !contactIds || !Array.isArray(contactIds) || contactIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Nome e pelo menos um contactId são obrigatórios'
      });
    }

    // Verificar se os contatos existem
    for (const contactId of contactIds) {
      const contact = await database.getContactById(contactId);
      if (!contact) {
        return res.status(400).json({
          success: false,
          error: `Contato com ID ${contactId} não encontrado`
        });
      }
    }

    // Preparar dados do medicamento
    const medData = {
      name: name.trim(),
      startTime,
      intervalHours: intervalHours ? Number(intervalHours) : undefined,
      fixedTimes,
      notificationBeforeMinutes: Number(notificationBeforeMinutes),
      confirmationDelayMinutes: Number(confirmationDelayMinutes),
      retries: Number(retries),
      contactIds
    };

    // Criar e validar medicamento
    const med = Med.create(medData);

    // Salvar no banco
    const savedMed = await database.addMed(med);

    // Agendar no scheduler
    await scheduler.addMedication(new Med(savedMed));

    res.status(201).json({
      success: true,
      data: savedMed,
      message: 'Medicamento criado e agendado com sucesso'
    });
  } catch (error) {
    console.error('Erro ao criar medicamento:', error);

    if (error.message.includes('obrigatório') || error.message.includes('formato') || error.message.includes('contato')) {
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
 * GET /meds/:id - Obtém um medicamento específico
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const med = await database.getMedById(id);

    if (!med) {
      return res.status(404).json({
        success: false,
        error: 'Medicamento não encontrado'
      });
    }

    res.json({
      success: true,
      data: med
    });
  } catch (error) {
    console.error('Erro ao buscar medicamento:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

/**
 * DELETE /meds/:id - Remove um medicamento
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar se o medicamento existe
    const med = await database.getMedById(id);
    if (!med) {
      return res.status(404).json({
        success: false,
        error: 'Medicamento não encontrado'
      });
    }

    // Cancelar agendamentos
    scheduler.removeMedication(id);

    // Remover do banco
    const deleted = await database.deleteMed(id);

    if (deleted) {
      res.json({
        success: true,
        message: 'Medicamento removido com sucesso'
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Medicamento não encontrado'
      });
    }
  } catch (error) {
    console.error('Erro ao remover medicamento:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

/**
 * GET /meds/:id/next-occurrences - Obtém próximas ocorrências de um medicamento
 */
router.get('/:id/next-occurrences', async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 5 } = req.query;

    const med = await database.getMedById(id);
    if (!med) {
      return res.status(404).json({
        success: false,
        error: 'Medicamento não encontrado'
      });
    }

    const medInstance = new Med(med);
    const occurrences = medInstance.getNextOccurrences(new Date(), parseInt(limit));

    res.json({
      success: true,
      data: {
        medication: med.name,
        occurrences: occurrences.map(date => ({
          date: date.toISOString(),
          formatted: date.toLocaleString('pt-BR')
        }))
      }
    });
  } catch (error) {
    console.error('Erro ao calcular próximas ocorrências:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

export default router;
