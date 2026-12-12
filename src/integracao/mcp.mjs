export const READ_TOOLS = new Set(['balance_account_get', 'piggy_list', 'cards_invoices_list', 'cards_invoice_get', 'statements_list']);

export class McpError extends Error {
  constructor(message, status, retryAfter) {
    super(message); this.status = status; this.retryAfter = retryAfter;
  }
}

export class ReadOnlyMcp {
  constructor(config, token, request = fetch) {
    this.config = config; this.token = token; this.request = request; this.id = 0;
  }
  async rpc(method, params = {}, notification = false) {
    // Nunca aceitar um nome de método arbitrário vindo da CLI ou do banco.
    if (!['initialize', 'notifications/initialized', 'tools/list', 'tools/call'].includes(method)) throw new Error('Método não permitido.');
    if (method === 'tools/call' && !READ_TOOLS.has(params.name)) throw new Error('Somente consultas aprovadas.');
    const id = notification ? undefined : ++this.id;
    const headers = { 'Content-Type':'application/json', Accept:'application/json, text/event-stream', 'MCP-Protocol-Version':this.config.protocolVersion };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    if (this.session) headers['Mcp-Session-Id'] = this.session;
    const response = await this.request(this.config.resource, {
      method:'POST', headers, redirect:'error', signal:AbortSignal.timeout(30000),
      body:JSON.stringify({jsonrpc:'2.0', ...(notification ? {} : {id}), method, params})
    });
    this.observedLimits = Object.fromEntries(['retry-after','ratelimit-limit','ratelimit-remaining','ratelimit-reset','x-ratelimit-limit','x-ratelimit-remaining','x-ratelimit-reset'].map(key=>[key,response.headers.get(key)]).filter(([,value])=>value!==null));
    if (!response.ok) throw new McpError(`MCP retornou HTTP ${response.status}.`, response.status, response.headers.get('retry-after'));
    this.session = response.headers.get('mcp-session-id') || this.session;
    if (notification || response.status === 202 || response.status === 204) { await response.body?.cancel(); return; }
    let message;
    if (response.headers.get('content-type')?.includes('text/event-stream')) {
      const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = ''; let bytes = 0;
      try {
        while (!message) {
          const chunk = await reader.read();
          if (chunk.done) break;
          bytes += chunk.value.length;
          if (bytes > 2_000_000) throw new Error('Resposta MCP excede limite local de tamanho.');
          buffer += decoder.decode(chunk.value, {stream:true}).replace(/\r\n/g,'\n');
          let end;
          while ((end = buffer.indexOf('\n\n')) >= 0) {
            const event = buffer.slice(0,end); buffer = buffer.slice(end+2);
            const data = event.split('\n').filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n');
            if (!data) continue;
            const candidate = JSON.parse(data);
            if (candidate.id === id) { message = candidate; break; }
          }
        }
      } finally { await reader.cancel(); }
    } else {
      const text = await response.text();
      if (text.length > 2_000_000) throw new Error('Resposta MCP excede limite local de tamanho.');
      message = JSON.parse(text);
    }
    if (!message || message.id !== id || message.jsonrpc !== '2.0') throw new Error('Resposta MCP inválida.');
    if (message.error) throw new McpError(`Erro JSON-RPC ${message.error.code}.`);
    if (!Object.hasOwn(message,'result')) throw new Error('Resposta sem resultado.');
    return message.result;
  }
  async initialize() {
    const result = await this.rpc('initialize', {protocolVersion:this.config.protocolVersion, capabilities:{}, clientInfo:{name:'Payday Local',version:'0.1.0'}});
    if (!['2025-03-26','2025-06-18','2025-11-25'].includes(result.protocolVersion)) throw new Error('Versão MCP negociada ainda não suportada.');
    this.config = {...this.config,protocolVersion:result.protocolVersion};
    await this.rpc('notifications/initialized',{},true);
    return result;
  }
  async listTools() {
    const tools=[]; const cursors=new Set(); let cursor;
    do {
      const page = await this.rpc('tools/list',cursor?{cursor}:{});
      if (!Array.isArray(page.tools)) throw new Error('Catálogo MCP inválido.');
      tools.push(...page.tools); cursor=page.nextCursor;
      if (cursor && cursors.has(cursor)) throw new Error('Paginação MCP repetida.');
      cursors.add(cursor);
      if (tools.length>500) throw new Error('Catálogo excede limite local.');
    } while(cursor);
    return tools;
  }
  async read(name, args={}) {
    if (!READ_TOOLS.has(name)) throw new Error('Ferramenta fora da lista de consultas.');
    return this.rpc('tools/call',{name,arguments:args});
  }
}
