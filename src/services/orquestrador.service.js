const { randomUUID } = require('node:crypto');

const acquisitionUrl = process.env.ACQUISITION_URL || 'http://localhost:3001';
const predictionUrl = process.env.PREDICTION_URL || 'http://localhost:3002';

class GatewayError extends Error {
    constructor(status, message, cause) {
        super(message, { cause });
        this.status = status;
    }
}

async function postJson(baseUrl, path, body, signal, service) {
    const url = new URL(baseUrl);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
        throw new Error(`URL no válida para el servicio de ${service}`);
    }
    url.pathname = `${url.pathname.replace(/\/$/, '')}${path}`;

    const options = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        redirect: 'error',
        signal
    };

    let response;
    try {
        response = await fetch(url, options);
        if (response.ok) {
            return await response.json();
        }
    } catch (cause) {
        if (signal.aborted && (cause === signal.reason || cause?.name === 'AbortError')) {
            throw new GatewayError(504, 'El flujo superó el tiempo de espera', cause);
        }
        if (cause instanceof TypeError || cause instanceof SyntaxError) {
            throw new GatewayError(502, `Error en el servicio de ${service}`, cause);
        }
        throw cause;
    }

    await response.body?.cancel().catch(() => {});
    throw new GatewayError(502, `Error en el servicio de ${service} (HTTP ${response.status})`);
}

async function execute() {
    const signal = AbortSignal.timeout(15000);
    const sample = await postJson(acquisitionUrl, '/samples', {}, signal, 'adquisición');
    const { dataId, features, featureCount } = sample ?? {};
    if (
        typeof dataId !== 'string' || !dataId.trim() ||
        !Array.isArray(features) || features.length === 0 || !features.every(Number.isFinite) ||
        (featureCount !== undefined && featureCount !== features.length)
    ) {
        throw new GatewayError(502, 'Respuesta inválida del servicio de adquisición');
    }

    const result = await postJson(predictionUrl, '/predictions', {
        features,
        meta: { dataId, source: 'orchestrator', correlationId: randomUUID() }
    }, signal, 'predicción');
    if (!Number.isFinite(result?.prediction)) {
        throw new GatewayError(502, 'Respuesta inválida del servicio de predicción');
    }

    return {
        dataId,
        predictionId: result.predictionId ?? null,
        prediction: result.prediction,
        timestamp: result.timestamp ?? new Date().toISOString()
    };
}

module.exports = { execute, GatewayError };
