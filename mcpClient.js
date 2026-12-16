/**
 * Pure Model Context Protocol (MCP) Streamable HTTP Client (JSON-RPC 2.0).
 * Connects directly to Graftcode Gateway's auto-generated `/mcp` endpoint
 * without any custom tool wrappers or REST API glue code.
 */
export class GraftcodeMcpClient {
  constructor(mcpUrl = process.env.GRAFTCODE_MCP_URL || 'http://localhost:8090/mcp') {
    this.mcpUrl = mcpUrl;
    this.sessionId = null;
    this.protocolVersion = '2025-03-26';
    this.requestCounter = 1;
    this.serverInfo = null;
    this.tools = [];
  }

  async _sendJsonRpc(method, params = undefined, isNotification = false) {
    const payload = {
      jsonrpc: '2.0',
      method,
      ...(params !== undefined ? { params } : {})
    };
    if (!isNotification) {
      payload.id = this.requestCounter++;
    }

    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream'
    };
    if (this.sessionId) {
      headers['Mcp-Session-Id'] = this.sessionId;
      headers['MCP-Protocol-Version'] = this.protocolVersion;
    }

    const response = await fetch(this.mcpUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    const respSession = response.headers.get('mcp-session-id');
    if (respSession) {
      this.sessionId = respSession;
    }
    const respProto = response.headers.get('mcp-protocol-version');
    if (respProto) {
      this.protocolVersion = respProto;
    }

    if (response.status === 202) {
      return null;
    }

    const contentType = response.headers.get('content-type') || '';
    const rawText = await response.text();

    if (!response.ok) {
      throw new Error(`MCP HTTP ${response.status}: ${rawText}`);
    }

    if (!rawText.trim()) {
      return null;
    }

    let parsed;
    if (contentType.includes('text/event-stream')) {
      // Parse SSE `data:` JSON-RPC frames
      const dataLines = rawText
        .split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trim())
        .filter(Boolean);
      const lastFrame = dataLines[dataLines.length - 1];
      parsed = JSON.parse(lastFrame);
    } else {
      parsed = JSON.parse(rawText);
    }

    if (parsed.error) {
      throw new Error(`MCP JSON-RPC Error ${parsed.error.code}: ${parsed.error.message}`);
    }

    return parsed.result;
  }

  async initialize() {
    this.sessionId = null;
    const result = await this._sendJsonRpc('initialize', {
      protocolVersion: this.protocolVersion,
      capabilities: {
        tools: {}
      },
      clientInfo: {
        name: 'MediQueue-Autonomous-Agent',
        version: '1.0.0'
      }
    });

    this.serverInfo = result?.serverInfo || { name: 'graftcode-gateway', version: 'unknown' };
    if (result?.protocolVersion) {
      this.protocolVersion = result.protocolVersion;
    }

    await this._sendJsonRpc('notifications/initialized', {}, true);
    return result;
  }

  async listTools() {
    if (!this.sessionId) {
      await this.initialize();
    }
    const result = await this._sendJsonRpc('tools/list', {});
    this.tools = result?.tools || [];
    return this.tools;
  }

  async callTool(name, args = {}) {
    if (!this.sessionId) {
      await this.initialize();
    }
    const result = await this._sendJsonRpc('tools/call', {
      name,
      arguments: args
    });

    if (result?.isError) {
      const errText = (result.content || [])
        .map((c) => c.text || JSON.stringify(c))
        .join('\n');
      throw new Error(errText || `MCP tool ${name} returned an error`);
    }

    if (result?.structuredContent?.value !== undefined) {
      const val = result.structuredContent.value;
      if (typeof val === 'string') {
        try {
          return JSON.parse(val);
        } catch {
          return val;
        }
      }
      return val;
    }

    if (result?.structuredContent !== undefined) {
      return result.structuredContent;
    }

    const textParts = (result?.content || []).map((c) => c.text || '');
    const joined = textParts.join('\n').trim();
    try {
      const firstParse = JSON.parse(joined);
      if (typeof firstParse === 'string') {
        try {
          return JSON.parse(firstParse);
        } catch {
          return firstParse;
        }
      }
      return firstParse;
    } catch {
      return joined;
    }
  }

  async close() {
    if (!this.sessionId) return;
    try {
      await fetch(this.mcpUrl, {
        method: 'DELETE',
        headers: {
          'Mcp-Session-Id': this.sessionId
        }
      });
    } catch {
      // Ignore cleanup errors
    } finally {
      this.sessionId = null;
    }
  }
}
