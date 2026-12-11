const orchestratorService = require('../services/orquestrador.service');

function getHealth(req, res) {
    res.json({
        status: 'ok',
        service: 'orchestrator-service'
    });
}

async function createExecution(req, res) {
    try {
        const execution = await orchestratorService.execute();
        res.json(execution);
    } catch (error) {
        if (error instanceof orchestratorService.GatewayError) {
            return res.status(error.status).json({ error: error.message });
        }

        console.error('Error al ejecutar el flujo:', error);
        res.status(500).json({ error: 'Error al ejecutar el flujo' });
    }
}

module.exports = {
    getHealth,
    createExecution
};
