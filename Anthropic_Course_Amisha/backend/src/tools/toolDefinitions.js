// tools/toolDefinitions.js — all tool schemas from notebooks (001_tools through 001_tools_009)

// ── add_duration_to_datetime ──────────────────────────────────────────────────
export function addDurationToDatetime(datetimeStr, duration = 0, unit = 'days') {
  const date = new Date(datetimeStr);

  const addMonths = (d, n) => {
    const result = new Date(d);
    result.setMonth(result.getMonth() + n);
    return result;
  };

  let newDate;
  switch (unit) {
    case 'seconds': newDate = new Date(date.getTime() + duration * 1000); break;
    case 'minutes': newDate = new Date(date.getTime() + duration * 60000); break;
    case 'hours':   newDate = new Date(date.getTime() + duration * 3600000); break;
    case 'days':    newDate = new Date(date.getTime() + duration * 86400000); break;
    case 'weeks':   newDate = new Date(date.getTime() + duration * 7 * 86400000); break;
    case 'months':  newDate = addMonths(date, duration); break;
    case 'years':   newDate = new Date(date); newDate.setFullYear(date.getFullYear() + duration); break;
    default: throw new Error(`Unsupported time unit: ${unit}`);
  }

  return newDate.toLocaleString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long',
    day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

export const addDurationToDatetimeSchema = {
  name: 'add_duration_to_datetime',
  description: 'Adds a specified duration to a datetime string and returns the resulting datetime in a detailed format.',
  input_schema: {
    type: 'object',
    properties: {
      datetime_str: { type: 'string', description: 'The input datetime string (ISO format: YYYY-MM-DD)' },
      duration: { type: 'number', description: 'Amount of time to add. Can be negative for past dates. Default 0.' },
      unit: { type: 'string', description: "One of: 'seconds','minutes','hours','days','weeks','months','years'. Default 'days'." },
    },
    required: ['datetime_str'],
  },
};

// ── set_reminder ──────────────────────────────────────────────────────────────
export function setReminder(content, timestamp) {
  // In a real app this would persist to DB / send push notification
  console.log(`\n----\nReminder set for ${timestamp}:\n${content}\n----`);
  return `Reminder set: "${content}" at ${timestamp}`;
}

export const setReminderSchema = {
  name: 'set_reminder',
  description: 'Creates a timed reminder that will notify the user at the specified time.',
  input_schema: {
    type: 'object',
    properties: {
      content: { type: 'string', description: 'The reminder message text.' },
      timestamp: { type: 'string', description: 'ISO 8601 timestamp when the reminder should fire.' },
    },
    required: ['content', 'timestamp'],
  },
};

// ── get_current_datetime ──────────────────────────────────────────────────────
export function getCurrentDatetime(dateFormat = 'full') {
  const now = new Date();
  if (dateFormat === 'time') return now.toLocaleTimeString();
  if (dateFormat === 'date') return now.toLocaleDateString();
  if (dateFormat === 'HH:MM') return now.toTimeString().slice(0, 5);
  if (dateFormat === 'SS') return String(now.getSeconds()).padStart(2, '0');
  return now.toISOString().replace('T', ' ').slice(0, 19);
}

export const getCurrentDatetimeSchema = {
  name: 'get_current_datetime',
  description: 'Returns the current date and time. Use when you need to know the current time.',
  input_schema: {
    type: 'object',
    properties: {
      date_format: {
        type: 'string',
        description: "Format: 'full' (default), 'date', 'time', 'HH:MM', or 'SS'",
        default: 'full',
      },
    },
    required: [],
  },
};

// ── batch_tool ────────────────────────────────────────────────────────────────
export const batchToolSchema = {
  name: 'batch_tool',
  description: 'Invoke multiple other tool calls simultaneously',
  input_schema: {
    type: 'object',
    properties: {
      invocations: {
        type: 'array',
        description: 'The tool calls to invoke',
        items: {
          type: 'object',
          properties: {
            name:      { type: 'string', description: 'Tool name' },
            arguments: { type: 'string', description: 'JSON-stringified arguments' },
          },
          required: ['name', 'arguments'],
        },
      },
    },
    required: ['invocations'],
  },
};

// ── Run local tools (non-MCP) ─────────────────────────────────────────────────
export function runTool(toolName, toolInput) {
  switch (toolName) {
    case 'get_current_datetime':      return getCurrentDatetime(toolInput.date_format);
    case 'add_duration_to_datetime':  return addDurationToDatetime(toolInput.datetime_str, toolInput.duration, toolInput.unit);
    case 'set_reminder':              return setReminder(toolInput.content, toolInput.timestamp);
    case 'batch_tool': {
      return toolInput.invocations.map(inv => {
        const args = JSON.parse(inv.arguments);
        return runTool(inv.name, args);
      });
    }
    default: throw new Error(`Unknown tool: ${toolName}`);
  }
}

// Execute all tool_use blocks from a message response
export function runTools(message) {
  const toolRequests = message.content.filter(b => b.type === 'tool_use');
  return toolRequests.map(req => {
    try {
      const output = runTool(req.name, req.input);
      return { type: 'tool_result', tool_use_id: req.id, content: JSON.stringify(output), is_error: false };
    } catch (e) {
      return { type: 'tool_result', tool_use_id: req.id, content: `Error: ${e.message}`, is_error: true };
    }
  });
}
