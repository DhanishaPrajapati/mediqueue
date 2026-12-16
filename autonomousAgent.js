import { GraftcodeMcpClient } from './mcpClient.js';
import { callGeminiStep, callOpenAIStep, callAnthropicStep } from './llmAdapters.js';

const SYSTEM_PROMPT = `You are MediQueue's Autonomous Clinical Operations Agent.
You interact with MediQueue's backend services EXCLUSIVELY via Model Context Protocol (MCP) tools automatically exposed by Graftcode Gateway.
Rules:
1. Always inspect and use the real tool outputs; never invent doctor IDs, token numbers, wait times, or booking results.
2. Notice that Graftcode MCP tools require all declared string parameters to be supplied; pass "" (empty string) for optional string filters such as date or query when you want defaults.
3. For multi-step goals (for example, analyzing a lab report then finding doctors and booking appointments across departments, or advancing a queue and checking updated patient wait times), chain the necessary MCP tool calls autonomously before giving your final summary.
4. MediQueue is an administrative scheduling & queue-routing prototype; never give clinical diagnoses.`;

function extractDoctorMatchFromGoal(goal) {
  const lower = goal.toLowerCase();
  if (lower.includes('sarah') || lower.includes('smith') || lower.includes('pathology')) return 'Dr. Sarah Smith';
  if (lower.includes('alan') || lower.includes('reed') || lower.includes('biochemistry')) return 'Dr. Alan Reed';
  if (lower.includes('elena') || lower.includes('rostova') || lower.includes('endocrinology')) return 'Dr. Elena Rostova';
  if (lower.includes('marcus') || lower.includes('vance') || lower.includes('cardiology')) return 'Dr. Marcus Vance';
  if (lower.includes('aisha') || lower.includes('patel') || lower.includes('radiology')) return 'Dr. Aisha Patel';
  if (lower.includes('david') || lower.includes('chen') || lower.includes('general')) return 'Dr. David Chen';
  return 'Dr. Sarah Smith';
}

function extractPatientFromGoal(goal) {
  const lower = goal.toLowerCase();
  if (lower.includes('emily')) return { name: 'Emily Watson', email: 'emily@mediqueue.test' };
  if (lower.includes('michael')) return { name: 'Michael Brown', email: 'michael@mediqueue.test' };
  if (lower.includes('sophia')) return { name: 'Sophia Martinez', email: 'sophia@mediqueue.test' };
  const forMatch = goal.match(/for\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/);
  if (forMatch && !['Dr.', 'Metropolis'].some((w) => forMatch[1].startsWith(w))) {
    const name = forMatch[1].trim();
    const slug = name.toLowerCase().replace(/\s+/g, '.');
    return { name, email: `${slug}@mediqueue.test` };
  }
  return { name: 'John Doe', email: 'patient@mediqueue.test' };
}

function hasTool(tools, name) {
  return tools.some((t) => t.name === name);
}

/**
 * Executes an autonomous multi-step workflow using discovered MCP tools
 * when no external LLM API key is configured.
 */
async function runBuiltInAutonomousPlanner(goal, mcpClient, tools, trace) {
  const lower = goal.toLowerCase();
  const patient = extractPatientFromGoal(goal);
  const doctorTarget = extractDoctorMatchFromGoal(goal);

  const invoke = async (thought, toolName, args) => {
    if (!hasTool(tools, toolName)) {
      throw new Error(`Required MCP tool '${toolName}' was not advertised by Graftcode Gateway.`);
    }
    const start = Date.now();
    const result = await mcpClient.callTool(toolName, args);
    trace.push({
      step: trace.length + 1,
      thought,
      mcpMethod: 'tools/call',
      toolName,
      arguments: args,
      result,
      durationMs: Date.now() - start
    });
    return result;
  };

  // Scenario 1: Diagnostic lab report triage -> doctor discovery -> multi-department booking
  if (
    /report|lab|slip|cbc|lipid|ecg|thyroid|x-ray|glucose|kft|lft|analy[sz]e|triage/i.test(goal)
  ) {
    const analysis = await invoke(
      'Extract diagnostic tests and target hospital departments from the clinical text via Graftcode MCP.',
      'analyzeDiagnosticReport',
      { reportText: goal }
    );

    const mappings = analysis.departmentMappings || [];
    const bookedResults = [];
    const shouldBook = /book|schedule|assign|token|appointment|slot|earliest/i.test(goal);

    for (const mapping of mappings) {
      const dept = mapping.departmentName;
      const docSearch = await invoke(
        `Discover available doctors and open slots in the ${dept} department.`,
        'searchDoctors',
        { query: '', departmentName: dept, date: '' }
      );

      const doc = docSearch.doctors?.[0];
      if (!doc) continue;

      const queueInfo = await invoke(
        `Inspect live OPD queue for ${doc.name} (${dept}) before scheduling.`,
        'getLiveQueueStatus',
        { doctorIdOrName: doc.id, date: '' }
      );

      if (shouldBook) {
        const nextSlot = doc.availableSlots?.[0] || '10:20 AM';
        const booking = await invoke(
          `Book ${patient.name} with ${doc.name} (${dept}) at ${nextSlot} for: ${mapping.tests.join(', ')}.`,
          'bookAppointment',
          {
            patientName: patient.name,
            patientEmail: patient.email,
            doctorIdOrName: doc.id,
            date: '',
            slotTime: nextSlot,
            symptoms: `Diagnostic Tests: ${mapping.tests.join(', ')}`
          }
        );
        bookedResults.push({ ...booking, currentWaitingInDept: queueInfo.waitingCount });
      } else {
        bookedResults.push({
          departmentName: dept,
          doctorName: doc.name,
          roomNumber: doc.roomNumber,
          availableSlotsCount: doc.availableSlotsCount,
          nextSlot: doc.availableSlots?.[0] || 'N/A',
          waitingCount: queueInfo.waitingCount,
          tests: mapping.tests
        });
      }
    }

    if (shouldBook) {
      const myAppts = await invoke(
        `Verify all active appointments and live queue positions for ${patient.name}.`,
        'getPatientAppointments',
        { patientNameOrEmail: patient.name }
      );

      const lines = bookedResults.map(
        (b) =>
          `- **${b.departmentName}** (${b.doctorName}, ${b.roomNumber}): **Token #${b.tokenNumber}** at **${b.slotTime}** (Queue Position #${b.queuePosition}, Est. Wait: **${b.formattedWaitTime}**)`
      );
      return [
        `Completed autonomous report-to-booking workflow for **${patient.name}** across **${mappings.length} departments** via Graftcode MCP:`,
        '',
        `**Detected Tests (${analysis.totalTestsFound}):** ${(analysis.detectedTests || []).map((t) => t.testName).join(', ')}`,
        '',
        '**Booked Appointments:**',
        ...lines,
        '',
        `Total appointments now on file for ${patient.name}: **${myAppts.count}**.`
      ].join('\n');
    }

    const recLines = bookedResults.map(
      (r) =>
        `- **${r.departmentName}** -> **${r.doctorName}** (${r.roomNumber}), ${r.waitingCount} waiting, next slot **${r.nextSlot}** (Tests: ${r.tests.join(', ')})`
    );
    return [
      `Analyzed diagnostic text via Graftcode MCP (**${analysis.totalTestsFound} tests** mapped to **${mappings.length} departments**):`,
      '',
      ...recLines
    ].join('\n');
  }

  // Scenario 2: Advance doctor queue & verify updated wait time
  if (/advance|call next|next patient|move queue/i.test(goal)) {
    const before = await invoke(
      `Inspect current live queue for ${doctorTarget} before advancing.`,
      'getLiveQueueStatus',
      { doctorIdOrName: doctorTarget, date: '' }
    );
    const advanced = await invoke(
      `Advance ${doctorTarget}'s live OPD queue (complete current consultation, call next waiting patient).`,
      'advanceDoctorQueue',
      { doctorIdOrName: doctorTarget, date: '' }
    );
    const patientAppts = await invoke(
      `Check updated live queue positions for ${patient.name}.`,
      'getPatientAppointments',
      { patientNameOrEmail: patient.name }
    );

    const activePatientApt = (patientAppts.appointments || []).find(
      (a) => a.doctorName === advanced.doctorName && ['In Queue', 'With Doctor'].includes(a.status)
    );

    return [
      `Advanced **${advanced.doctorName}**'s OPD queue via Graftcode MCP:`,
      `- Previous Token: **#${before.currentToken}** (${before.currentPatientName})`,
      `- Action Result: **${advanced.message}**`,
      `- Remaining Waiting: **${advanced.waitingCount}**`,
      activePatientApt
        ? `- Updated status for **${patient.name}** (Token #${activePatientApt.tokenNumber}): **${activePatientApt.status}**, Position **#${activePatientApt.queuePosition}**, Est. Wait **${activePatientApt.estimatedWaitMinutes} mins**`
        : ''
    ]
      .filter(Boolean)
      .join('\n');
  }

  // Scenario 3: Update doctor status (Busy / On Break / Available)
  if (/on break|busy|available|status/i.test(goal) && /update|set|mark|put|switch|change/i.test(goal)) {
    let targetStatus = 'Available';
    if (lower.includes('break')) targetStatus = 'On Break';
    else if (lower.includes('busy')) targetStatus = 'Busy';

    const updated = await invoke(
      `Update ${doctorTarget}'s status to '${targetStatus}' and recalculate wait times.`,
      'updateDoctorStatus',
      { doctorIdOrName: doctorTarget, status: targetStatus }
    );

    return [
      `Updated **${updated.doctorName}** status to **${updated.doctorStatus}** via Graftcode MCP.`,
      `- Current Token: **#${updated.currentToken}** (${updated.currentPatientName})`,
      `- Patients Waiting: **${updated.waitingCount}** (wait times recalculated automatically).`
    ].join('\n');
  }

  // Scenario 4: Cancel appointment
  if (/cancel/i.test(goal)) {
    const appts = await invoke(
      `Look up appointments for ${patient.name} to locate the booking to cancel.`,
      'getPatientAppointments',
      { patientNameOrEmail: patient.name }
    );
    const idMatch = goal.match(/\b(apt-[\w-]+)\b/i);
    const targetApt =
      (idMatch && (appts.appointments || []).find((a) => a.id === idMatch[1])) ||
      (appts.appointments || []).find((a) => a.status === 'In Queue');

    if (!targetApt) {
      return `No active 'In Queue' appointment found for ${patient.name} to cancel.`;
    }

    const cancelled = await invoke(
      `Cancel appointment ${targetApt.id} (Token #${targetApt.tokenNumber} with ${targetApt.doctorName}).`,
      'cancelAppointment',
      { appointmentId: targetApt.id }
    );

    return `Cancelled appointment **${targetApt.id}** (${targetApt.doctorName}, Token #${targetApt.tokenNumber}) for **${patient.name}**. ${cancelled.message}`;
  }

  // Scenario 5: Reschedule appointment
  if (/reschedule|move appointment/i.test(goal)) {
    const appts = await invoke(
      `Retrieve appointments for ${patient.name} before rescheduling.`,
      'getPatientAppointments',
      { patientNameOrEmail: patient.name }
    );
    const targetApt = (appts.appointments || []).find((a) => a.status === 'In Queue');
    if (!targetApt) {
      return `No active 'In Queue' appointment found for ${patient.name} to reschedule.`;
    }
    const slotMatch = goal.match(/\b(\d{1,2}:\d{2}\s*(?:AM|PM))\b/i);
    const dateMatch = goal.match(/\b(\d{4}-\d{2}-\d{2})\b/);
    const rescheduled = await invoke(
      `Reschedule appointment ${targetApt.id} and recalculate affected queues.`,
      'rescheduleAppointment',
      {
        appointmentId: targetApt.id,
        newDate: dateMatch ? dateMatch[1] : targetApt.date,
        newSlotTime: slotMatch ? slotMatch[1].toUpperCase() : '02:20 PM'
      }
    );

    return `Rescheduled **${patient.name}**'s appointment to **${rescheduled.date} at ${rescheduled.slotTime}** with **${rescheduled.doctorName}** (New Token **#${rescheduled.tokenNumber}**, Est. Wait: **${rescheduled.formattedWaitTime}**).`;
  }

  // Scenario 6: Book single appointment
  if (/book|schedule|appointment/i.test(goal)) {
    const search = await invoke(
      `Search doctors matching '${doctorTarget}' to confirm availability.`,
      'searchDoctors',
      { query: doctorTarget, departmentName: '', date: '' }
    );
    const doc = search.doctors?.[0];
    if (!doc) {
      return `Could not find a doctor matching '${doctorTarget}'.`;
    }
    const slotMatch = goal.match(/\b(\d{1,2}:\d{2}\s*(?:AM|PM))\b/i);
    const chosenSlot = slotMatch ? slotMatch[1].toUpperCase() : doc.availableSlots?.[0] || '10:20 AM';

    const booking = await invoke(
      `Book appointment for ${patient.name} with ${doc.name} at ${chosenSlot}.`,
      'bookAppointment',
      {
        patientName: patient.name,
        patientEmail: patient.email,
        doctorIdOrName: doc.id,
        date: '',
        slotTime: chosenSlot,
        symptoms: goal
      }
    );
    return `Booked **Token #${booking.tokenNumber}** for **${patient.name}** with **${booking.doctorName}** (${booking.departmentName}, ${booking.roomNumber}) at **${booking.slotTime}** — Queue Position **#${booking.queuePosition}**, Est. Wait **${booking.formattedWaitTime}**.`;
  }

  // Scenario 7: Default hospital overview, live queue check & wait prediction
  const analytics = await invoke(
    'Fetch hospital-wide live analytics via Graftcode MCP.',
    'getHospitalAnalytics',
    {}
  );
  const doctorsRes = await invoke(
    'List all doctors and their live slot availability.',
    'searchDoctors',
    { query: '', departmentName: '', date: '' }
  );
  const queue = await invoke(
    `Inspect live OPD queue for ${doctorTarget}.`,
    'getLiveQueueStatus',
    { doctorIdOrName: doctorTarget, date: '' }
  );

  return [
    `**MediQueue Live Operational Snapshot (${analytics.date})** via Graftcode MCP:`,
    `- Active Doctors: **${analytics.doctorsActive}** (${doctorsRes.count} total specialists) | Today's Appointments: **${analytics.todayAppointments}** | Active Queues: **${analytics.activeQueues}** | Avg Wait: **${analytics.averageWaitingTimeMinutes} mins**`,
    `- **${queue.doctorName}** (${queue.departmentName}): Status **${queue.doctorStatus}**, Current Token **#${queue.currentToken}** (${queue.currentPatientName}), Waiting: **${queue.waitingCount}**`
  ].join('\n');
}

/**
 * Runs an autonomous agent session against Graftcode Gateway's `/mcp` endpoint.
 */
export async function runAutonomousAgent({
  goal,
  mcpUrl = process.env.GRAFTCODE_MCP_URL || 'http://localhost:8090/mcp',
  provider = 'auto',
  apiKey = '',
  model = '',
  maxSteps = 8
}) {
  const startedAt = Date.now();
  const mcpClient = new GraftcodeMcpClient(mcpUrl);
  const trace = [];

  try {
    const initResult = await mcpClient.initialize();
    const tools = await mcpClient.listTools();

    const resolvedGeminiKey = apiKey && provider === 'gemini' ? apiKey : process.env.GEMINI_API_KEY || '';
    const resolvedOpenAiKey = apiKey && provider === 'openai' ? apiKey : process.env.OPENAI_API_KEY || '';
    const resolvedAnthropicKey =
      apiKey && provider === 'anthropic' ? apiKey : process.env.ANTHROPIC_API_KEY || '';

    let activeProvider = provider;
    if (activeProvider === 'auto') {
      if (resolvedGeminiKey) activeProvider = 'gemini';
      else if (resolvedOpenAiKey) activeProvider = 'openai';
      else if (resolvedAnthropicKey) activeProvider = 'anthropic';
      else activeProvider = 'builtin-clinical-planner';
    }

    let finalAnswer = '';

    if (activeProvider === 'gemini' && resolvedGeminiKey) {
      const contents = [{ role: 'user', parts: [{ text: goal }] }];
      for (let i = 0; i < maxSteps; i++) {
        const resp = await callGeminiStep({
          apiKey: resolvedGeminiKey,
          model: model || 'gemini-2.5-flash',
          systemInstruction: SYSTEM_PROMPT,
          contents,
          tools
        });
        if (resp.rawContent) contents.push(resp.rawContent);

        if (resp.functionCalls.length === 0) {
          finalAnswer = resp.text || 'Completed.';
          break;
        }

        const fnResponses = [];
        for (const call of resp.functionCalls) {
          const t0 = Date.now();
          let result;
          try {
            result = await mcpClient.callTool(call.name, call.arguments);
          } catch (err) {
            result = { error: err.message };
          }
          trace.push({
            step: trace.length + 1,
            thought: resp.text || `Invoke MCP tool '${call.name}' via Graftcode Gateway`,
            mcpMethod: 'tools/call',
            toolName: call.name,
            arguments: call.arguments,
            result,
            durationMs: Date.now() - t0
          });
          fnResponses.push({
            functionResponse: {
              name: call.name,
              response: { result }
            }
          });
        }
        contents.push({ role: 'user', parts: fnResponses });
      }
    } else if (activeProvider === 'openai' && resolvedOpenAiKey) {
      const messages = [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: goal }
      ];
      for (let i = 0; i < maxSteps; i++) {
        const resp = await callOpenAIStep({
          apiKey: resolvedOpenAiKey,
          model: model || 'gpt-4o-mini',
          messages,
          tools
        });
        messages.push(resp.rawMessage);

        if (resp.functionCalls.length === 0) {
          finalAnswer = resp.text || 'Completed.';
          break;
        }

        for (const call of resp.functionCalls) {
          const t0 = Date.now();
          let result;
          try {
            result = await mcpClient.callTool(call.name, call.arguments);
          } catch (err) {
            result = { error: err.message };
          }
          trace.push({
            step: trace.length + 1,
            thought: resp.text || `Invoke MCP tool '${call.name}' via Graftcode Gateway`,
            mcpMethod: 'tools/call',
            toolName: call.name,
            arguments: call.arguments,
            result,
            durationMs: Date.now() - t0
          });
          messages.push({
            role: 'tool',
            tool_call_id: call.id,
            content: typeof result === 'string' ? result : JSON.stringify(result)
          });
        }
      }
    } else if (activeProvider === 'anthropic' && resolvedAnthropicKey) {
      const messages = [{ role: 'user', content: goal }];
      for (let i = 0; i < maxSteps; i++) {
        const resp = await callAnthropicStep({
          apiKey: resolvedAnthropicKey,
          model: model || 'claude-sonnet-4-20250514',
          systemInstruction: SYSTEM_PROMPT,
          messages,
          tools
        });
        messages.push({ role: 'assistant', content: resp.rawContent });

        if (resp.functionCalls.length === 0) {
          finalAnswer = resp.text || 'Completed.';
          break;
        }

        const toolResults = [];
        for (const call of resp.functionCalls) {
          const t0 = Date.now();
          let result;
          try {
            result = await mcpClient.callTool(call.name, call.arguments);
          } catch (err) {
            result = { error: err.message };
          }
          trace.push({
            step: trace.length + 1,
            thought: resp.text || `Invoke MCP tool '${call.name}' via Graftcode Gateway`,
            mcpMethod: 'tools/call',
            toolName: call.name,
            arguments: call.arguments,
            result,
            durationMs: Date.now() - t0
          });
          toolResults.push({
            type: 'tool_result',
            tool_use_id: call.id,
            content: typeof result === 'string' ? result : JSON.stringify(result)
          });
        }
        messages.push({ role: 'user', content: toolResults });
      }
    } else {
      activeProvider = 'builtin-clinical-planner';
      finalAnswer = await runBuiltInAutonomousPlanner(goal, mcpClient, tools, trace);
    }

    return {
      success: true,
      goal,
      mcpUrl,
      sessionId: mcpClient.sessionId,
      serverInfo: initResult?.serverInfo,
      protocolVersion: initResult?.protocolVersion,
      providerUsed: activeProvider,
      discoveredToolsCount: tools.length,
      discoveredToolNames: tools.map((t) => t.name),
      steps: trace,
      finalAnswer: finalAnswer || 'Agent completed execution.',
      totalDurationMs: Date.now() - startedAt
    };
  } finally {
    await mcpClient.close();
  }
}
