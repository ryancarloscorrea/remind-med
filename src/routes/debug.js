import express from 'express';
import { timezone } from '../utils/timezone.js';
import database from '../utils/database.js';
import { Med } from '../models/Med.js';

const router = express.Router();

/**
 * GET /debug/timezone - Informações de debug do fuso horário
 */
router.get('/timezone', (req, res) => {
  const now = timezone.now();
  const utcNow = new Date();

  res.json({
    success: true,
    timezone: {
      name: timezone.BR_TIMEZONE_NAME,
      offset: timezone.BR_TIMEZONE_OFFSET,
      offsetDescription: `GMT${timezone.BR_TIMEZONE_OFFSET}`
    },
    currentTime: {
      local: timezone.formatLocal(now),
      utc: utcNow.toISOString(),
      difference: `${Math.abs(timezone.BR_TIMEZONE_OFFSET)} horas ${timezone.BR_TIMEZONE_OFFSET < 0 ? 'atrás' : 'adiante'} do UTC`
    },
    examples: {
      '08:00_local_to_utc': timezone.localToUTC(timezone.createTodayAt(8, 0)).toISOString(),
      '14:30_local_to_utc': timezone.localToUTC(timezone.createTodayAt(14, 30)).toISOString(),
      'utc_to_local_example': timezone.formatLocal(new Date('2024-01-15T12:00:00Z'))
    }
  });
});

/**
 * GET /debug/meds - Debug de medicamentos com informações de timezone
 */
router.get('/meds', async (req, res) => {
  try {
    const meds = await database.getMeds();
    const debugInfo = meds.map(medData => {
      const med = new Med(medData);
      return med.getDebugInfo();
    });

    res.json({
      success: true,
      timezone: `${timezone.BR_TIMEZONE_NAME} (GMT${timezone.BR_TIMEZONE_OFFSET})`,
      currentTime: {
        local: timezone.formatLocal(new Date()),
        utc: new Date().toISOString()
      },
      medications: debugInfo
    });
  } catch (error) {
    console.error('Erro no debug de medicamentos:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

/**
 * GET /debug/schedule - Mostra próximos agendamentos
 */
router.get('/schedule', async (req, res) => {
  try {
    const meds = await database.getMeds();
    const schedule = [];

    for (const medData of meds) {
      const med = new Med(medData);
      const nextOccurrences = med.getNextOccurrences(null, 3);

      schedule.push({
        medication: med.name,
        id: med.id,
        type: med.usesFixedTimes() ? 'fixedTimes' : 'interval',
        nextOccurrences: nextOccurrences.map(date => ({
          utc: date.toISOString(),
          local: timezone.formatLocal(date),
          time: timezone.formatTime(date),
          isPast: timezone.isPast(date)
        }))
      });
    }

    res.json({
      success: true,
      timezone: `${timezone.BR_TIMEZONE_NAME} (GMT${timezone.BR_TIMEZONE_OFFSET})`,
      currentTime: {
        local: timezone.formatLocal(new Date()),
        utc: new Date().toISOString()
      },
      schedule
    });
  } catch (error) {
    console.error('Erro no debug de agendamento:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

export default router;
