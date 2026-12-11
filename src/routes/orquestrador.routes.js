const express = require('express');
const controller = require('../controllers/orquestrador.controllers');

const router = express.Router();

router.get('/health', controller.getHealth);
router.post('/executions', controller.createExecution);

module.exports = router;
