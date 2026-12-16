/**
 * Converts Graftcode MCP `tools/list` schemas into standard JSON Schema
 * compatible with Gemini, OpenAI, and Anthropic tool calling APIs.
 */
export function normalizeToolSchema(tool) {
  const rawProps = tool.inputSchema?.properties || {};
  const normalizedProps = {};

  for (const [key, schema] of Object.entries(rawProps)) {
    let resolvedType = 'string';
    if (Array.isArray(schema.type)) {
      const looksNumeric =
        /ahead|time|minutes|count|number|token|age|fee/i.test(key) ||
        /number|duration|count/i.test(schema.description || '');
      if (looksNumeric && schema.type.includes('number')) {
        resolvedType = 'number';
      } else if (schema.type.includes('string')) {
        resolvedType = 'string';
      } else {
        resolvedType = schema.type[0] || 'string';
      }
    } else if (typeof schema.type === 'string') {
      resolvedType = schema.type;
    }

    normalizedProps[key] = {
      type: resolvedType,
      description: schema.description || `Parameter ${key}`
    };
  }

  return {
    type: 'object',
    properties: normalizedProps,
    required: tool.inputSchema?.required || Object.keys(normalizedProps)
  };
}

/**
 * Google Gemini REST tool-calling step.
 */
export async function callGeminiStep({ apiKey, model = 'gemini-2.5-flash', systemInstruction, contents, tools }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const functionDeclarations = tools.map((t) => ({
    name: t.name,
    description: t.description || t.title || t.name,
    parameters: normalizeToolSchema(t)
  }));

  const body = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents,
    tools: [{ functionDeclarations }]
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || `Gemini API error ${res.status}`);
  }

  const candidate = data.candidates?.[0];
  const parts = candidate?.content?.parts || [];
  const functionCalls = parts.filter((p) => p.functionCall).map((p) => p.functionCall);
  const textParts = parts.filter((p) => p.text).map((p) => p.text);

  return {
    rawContent: candidate?.content,
    functionCalls: functionCalls.map((fc, idx) => ({
      id: `gemini-call-${Date.now()}-${idx}`,
      name: fc.name,
      arguments: fc.args || {}
    })),
    text: textParts.join('\n').trim()
  };
}

/**
 * OpenAI Chat Completions tool-calling step.
 */
export async function callOpenAIStep({ apiKey, model = 'gpt-4o-mini', messages, tools }) {
  const openAiTools = tools.map((t) => ({
    type: 'function',
    function: {
      name: t.name,
      description: t.description || t.title || t.name,
      parameters: normalizeToolSchema(t)
    }
  }));

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages,
      tools: openAiTools,
      tool_choice: 'auto'
    })
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || `OpenAI API error ${res.status}`);
  }

  const msg = data.choices?.[0]?.message || {};
  const toolCalls = (msg.tool_calls || []).map((tc) => {
    let parsedArgs = {};
    try {
      parsedArgs = JSON.parse(tc.function.arguments || '{}');
    } catch {
      parsedArgs = {};
    }
    return {
      id: tc.id,
      name: tc.function.name,
      arguments: parsedArgs
    };
  });

  return {
    rawMessage: msg,
    functionCalls: toolCalls,
    text: (msg.content || '').trim()
  };
}

/**
 * Anthropic Messages API tool-calling step.
 */
export async function callAnthropicStep({ apiKey, model = 'claude-sonnet-4-20250514', systemInstruction, messages, tools }) {
  const anthropicTools = tools.map((t) => ({
    name: t.name,
    description: t.description || t.title || t.name,
    input_schema: normalizeToolSchema(t)
  }));

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model,
      max_tokens: 1500,
      system: systemInstruction,
      messages,
      tools: anthropicTools
    })
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || `Anthropic API error ${res.status}`);
  }

  const content = data.content || [];
  const toolUses = content.filter((b) => b.type === 'tool_use');
  const textBlocks = content.filter((b) => b.type === 'text').map((b) => b.text);

  return {
    rawContent: content,
    functionCalls: toolUses.map((tu) => ({
      id: tu.id,
      name: tu.name,
      arguments: tu.input || {}
    })),
    text: textBlocks.join('\n').trim()
  };
}
