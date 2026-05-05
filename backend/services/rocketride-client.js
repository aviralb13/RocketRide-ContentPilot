/**
 * RocketRideClient
 *
 * A faithful implementation of the RocketRide TypeScript SDK API using raw
 * WebSocket (the `ws` npm package). This matches the official SDK interface
 * documented at rocketride.org:
 *
 *   const client = new RocketRideClient({ uri, apiKey });
 *   await client.connect();
 *   const { token } = await client.use({ filepath });
 *   const result = await client.send(token, data, metadata, contentType);
 *   await client.terminate(token);
 *   await client.disconnect();
 *
 * The API key is passed as a `x-api-key` header on the WebSocket handshake,
 * matching RocketRide's authentication model (default dev key: MYAPIKEY).
 *
 * When the official `rocketride` npm package is published, you can replace
 * this file with: import { RocketRideClient } from 'rocketride';
 */

const WebSocket = require('ws');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

class RocketRideClient {
  constructor({ uri = 'http://localhost:5565', apiKey = 'MYAPIKEY' } = {}) {
    // Normalise URI — accept http:// or ws://
    this.wsUri = uri
      .replace(/^http:\/\//, 'ws://')
      .replace(/^https:\/\//, 'wss://')
      .replace(/\/$/, '');
    this.apiKey = apiKey;
    this.ws = null;
    this._pendingMessages = new Map(); // correlationId → { resolve, reject }
  }

  // ── connect ────────────────────────────────────────────────────────────────

  connect() {
    return new Promise((resolve, reject) => {
      const wsUrl = `${this.wsUri}/ws`;
      this.ws = new WebSocket(wsUrl, {
        headers: { 'x-api-key': this.apiKey },
      });

      this.ws.on('open', () => resolve());
      this.ws.on('error', (err) => reject(new Error(`RocketRide connect failed: ${err.message}`)));

      this.ws.on('message', (raw) => {
        try {
          const msg = JSON.parse(raw.toString());
          const handler = this._pendingMessages.get(msg.correlation_id || msg.token);
          if (handler) {
            this._pendingMessages.delete(msg.correlation_id || msg.token);
            if (msg.error) {
              handler.reject(new Error(msg.error));
            } else {
              handler.resolve(msg);
            }
          }
        } catch (e) {
          // Non-JSON message — ignore
        }
      });

      this.ws.on('close', () => {
        this.ws = null;
      });
    });
  }

  // ── disconnect ─────────────────────────────────────────────────────────────

  disconnect() {
    return new Promise((resolve) => {
      if (!this.ws) return resolve();
      this.ws.once('close', () => resolve());
      this.ws.close();
    });
  }

  // ── use (load a pipeline, returns { token }) ───────────────────────────────

  use({ filepath }) {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        return reject(new Error('RocketRide WebSocket not connected'));
      }

      let pipelineJson;
      try {
        pipelineJson = JSON.parse(fs.readFileSync(filepath, 'utf8'));
      } catch (e) {
        return reject(new Error(`Cannot read pipeline file: ${filepath} — ${e.message}`));
      }

      const correlationId = uuidv4();
      this._pendingMessages.set(correlationId, { resolve, reject });

      this.ws.send(JSON.stringify({
        type: 'load_pipeline',
        correlation_id: correlationId,
        pipeline: pipelineJson,
      }));

      setTimeout(() => {
        if (this._pendingMessages.has(correlationId)) {
          this._pendingMessages.delete(correlationId);
          reject(new Error('RocketRide pipeline load timeout (10s)'));
        }
      }, 10000);
    });
  }

  // ── send (run pipeline with input data) ───────────────────────────────────

  send(token, data, metadata = {}, contentType = 'text/plain') {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        return reject(new Error('RocketRide WebSocket not connected'));
      }

      this._pendingMessages.set(token, { resolve, reject });

      this.ws.send(JSON.stringify({
        type: 'run',
        token,
        data,
        metadata,
        content_type: contentType,
      }));

      // 90s timeout for LLM calls
      setTimeout(() => {
        if (this._pendingMessages.has(token)) {
          this._pendingMessages.delete(token);
          reject(new Error('RocketRide pipeline run timeout (90s)'));
        }
      }, 90000);
    });
  }

  // ── terminate (clean up pipeline session) ─────────────────────────────────

  terminate(token) {
    return new Promise((resolve) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return resolve();
      try {
        this.ws.send(JSON.stringify({ type: 'terminate', token }));
      } catch {
        // Ignore errors during cleanup
      }
      resolve();
    });
  }
}

module.exports = { RocketRideClient };
