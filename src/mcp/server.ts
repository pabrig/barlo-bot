export interface McpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (args: Record<string, unknown>) => Promise<unknown> | unknown;
}

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: string | number;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

export const MAX_MCP_REQUEST_SIZE = 64 * 1024; // 64KB

export class McpServer {
  private tools: Map<string, McpTool> = new Map();

  public registerTool(
    name: string,
    description: string,
    inputSchema: Record<string, unknown>,
    handler: (args: Record<string, unknown>) => Promise<unknown> | unknown
  ): void {
    this.tools.set(name, { name, description, inputSchema, handler });
  }

  public getRegisteredTools(): Array<{ name: string; description: string; inputSchema: Record<string, unknown> }> {
    return Array.from(this.tools.values()).map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema
    }));
  }

  public async handleJsonRpc(requestStr: string | Buffer): Promise<JsonRpcResponse> {
    const rawBuffer = typeof requestStr === 'string' ? Buffer.from(requestStr, 'utf-8') : requestStr;

    if (rawBuffer.length > MAX_MCP_REQUEST_SIZE) {
      return {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32600,
          message: `Request size exceeds maximum allowed of ${MAX_MCP_REQUEST_SIZE} bytes`
        }
      };
    }

    const decoder = new TextDecoder('utf-8', { fatal: true });
    let text: string;
    try {
      text = decoder.decode(rawBuffer);
    } catch {
      return {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32700,
          message: 'Parse error: invalid UTF-8 encoding'
        }
      };
    }

    let request: JsonRpcRequest;
    try {
      request = JSON.parse(text);
    } catch (e: unknown) {
      return {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32700,
          message: `Parse error: malformed JSON ${(e as Error).message}`
        }
      };
    }

    if (request.jsonrpc !== '2.0' || !request.method) {
      return {
        jsonrpc: '2.0',
        id: request.id ?? null,
        error: {
          code: -32600,
          message: 'Invalid Request: missing jsonrpc version or method'
        }
      };
    }

    if (request.method === 'tools/list') {
      return {
        jsonrpc: '2.0',
        id: request.id,
        result: {
          tools: this.getRegisteredTools()
        }
      };
    }

    if (request.method === 'tools/call') {
      const toolName = request.params?.name as string;
      const toolArgs = (request.params?.arguments as Record<string, unknown>) || {};

      const tool = this.tools.get(toolName);
      if (!tool) {
        return {
          jsonrpc: '2.0',
          id: request.id,
          error: {
            code: -32601,
            message: `Method / tool not found: ${toolName}`
          }
        };
      }

      try {
        const result = await tool.handler(toolArgs);
        return {
          jsonrpc: '2.0',
          id: request.id,
          result: {
            content: [
              {
                type: 'text',
                text: typeof result === 'string' ? result : JSON.stringify(result)
              }
            ]
          }
        };
      } catch (err: unknown) {
        return {
          jsonrpc: '2.0',
          id: request.id,
          error: {
            code: -32000,
            message: `Tool execution error: ${(err as Error).message}`
          }
        };
      }
    }

    return {
      jsonrpc: '2.0',
      id: request.id,
      error: {
        code: -32601,
        message: `Unknown method: ${request.method}`
      }
    };
  }
}
