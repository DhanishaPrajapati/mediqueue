import React, { useEffect, useState } from 'react';
import {
  Bot,
  Cpu,
  CheckCircle2,
  AlertCircle,
  Play,
  RefreshCw,
  Wrench,
  Terminal,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Sparkles,
  Clock,
  KeyRound
} from 'lucide-react';
import { agentService } from '../services/api';

const PRESET_GOALS = [
  {
    label: 'Lab Slip Triage & Auto-Book',
    goal: 'Analyze this lab slip (CBC, Lipid Profile, 12-Lead ECG) and book the earliest available appointments for John Doe'
  },
  {
    label: 'Advance Queue & Check Wait',
    goal: "Advance Dr. Sarah Smith's queue by 1 patient and check John Doe's updated wait time"
  },
  {
    label: 'Doctor Break Impact',
    goal: 'Set Dr. Sarah Smith status to On Break and recalculate live queue wait times'
  },
  {
    label: 'Doctor Back Available',
    goal: 'Set Dr. Sarah Smith status to Available and recalculate live queue wait times'
  },
  {
    label: 'Hospital Live Snapshot',
    goal: "Show today's hospital analytics, doctor availability, and Dr. Sarah Smith's live queue"
  }
];

function RenderAnswerText({ text }) {
  const lines = (text || '').split('\n');
  return (
    <div className="space-y-1.5 text-sm text-slate-700 leading-relaxed">
      {lines.map((line, idx) => {
        if (!line.trim()) return <div key={idx} className="h-1" />;
        const parts = line.split(/(\*\*.*?\*\*)/g);
        return (
          <p key={idx} className={line.startsWith('- ') ? 'pl-3' : ''}>
            {parts.map((part, pIdx) =>
              part.startsWith('**') && part.endsWith('**') ? (
                <strong key={pIdx} className="font-semibold text-slate-900">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <span key={pIdx}>{part}</span>
              )
            )}
          </p>
        );
      })}
    </div>
  );
}

export default function AiAgentPage() {
  const [health, setHealth] = useState(null);
  const [tools, setTools] = useState([]);
  const [loadingTools, setLoadingTools] = useState(true);
  const [expandedTool, setExpandedTool] = useState(null);

  const [goal, setGoal] = useState(PRESET_GOALS[0].goal);
  const [provider, setProvider] = useState('auto');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');

  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [runError, setRunError] = useState('');
  const [expandedSteps, setExpandedSteps] = useState({});

  const loadMcpDiscovery = async () => {
    setLoadingTools(true);
    try {
      const [healthRes, toolsRes] = await Promise.all([
        agentService.getHealth(),
        agentService.getTools().catch(() => ({ data: { tools: [] } }))
      ]);
      setHealth(healthRes.data);
      setTools(toolsRes.data?.tools || []);
    } catch (err) {
      setHealth({
        status: 'offline',
        mcpConnected: false,
        error: err.message || 'Agent service unreachable on port 5050'
      });
      setTools([]);
    } finally {
      setLoadingTools(false);
    }
  };

  useEffect(() => {
    loadMcpDiscovery();
  }, []);

  const handleRunAgent = async (e) => {
    if (e) e.preventDefault();
    if (!goal.trim()) return;

    setRunning(true);
    setRunError('');
    try {
      const res = await agentService.runGoal({
        goal: goal.trim(),
        provider,
        apiKey: apiKey.trim(),
        model: model.trim()
      });
      setRunResult(res.data);
      const initialExpanded = {};
      (res.data.steps || []).forEach((s) => {
        initialExpanded[s.step] = false;
      });
      setExpandedSteps(initialExpanded);
    } catch (err) {
      setRunError(err.response?.data?.message || err.message || 'Failed to execute autonomous agent');
    } finally {
      setRunning(false);
    }
  };

  const toggleStep = (stepNum) => {
    setExpandedSteps((prev) => ({ ...prev, [stepNum]: !prev[stepNum] }));
  };

  const mcpConnected = Boolean(health?.mcpConnected);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Graftcode Gateway MCP Status */}
      <div className="bg-gradient-to-br from-slate-900 via-brand-900 to-tealbrand-800 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-sky-200">
              <Cpu className="w-3.5 h-3.5 text-tealbrand-300" />
              <span>Zero-Wrapper Graftcode Gateway MCP Integration</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
              <Bot className="w-8 h-8 text-tealbrand-300" />
              MediQueue Autonomous AI Agent
            </h1>
            <p className="text-sm text-sky-100/90 max-w-2xl">
              Static backend methods in <code className="bg-black/30 px-1.5 py-0.5 rounded text-tealbrand-200">MediQueueService</code> are automatically exposed as standard MCP endpoints by Graftcode Gateway—no custom tool wrappers, REST routes, or API glue code.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold ${
                mcpConnected
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-100'
                  : 'bg-rose-500/20 border-rose-400/40 text-rose-100'
              }`}
            >
              {mcpConnected ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-300" />
              )}
              <div>
                <div>{mcpConnected ? 'MCP Endpoint Live' : 'MCP Disconnected'}</div>
                <div className="text-[10px] opacity-80 font-mono">
                  {health?.mcpUrl || 'http://localhost:8090/mcp'}
                </div>
              </div>
            </div>

            <a
              href={health?.visionUrl ? `${health.visionUrl}/GV` : 'http://localhost:8090/GV'}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold transition-colors"
            >
              <span>Graftcode Vision</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={loadMcpDiscovery}
              disabled={loadingTools}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-tealbrand-500 hover:bg-tealbrand-400 text-slate-950 text-xs font-bold transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingTools ? 'animate-spin' : ''}`} />
              <span>Discover Tools</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar: Discovered MCP Tools & LLM Config */}
        <div className="lg:col-span-4 space-y-5">
          {/* Discovered Tools Panel */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-brand-600" />
                <h2 className="text-sm font-bold text-slate-800">
                  Auto-Discovered MCP Tools ({tools.length})
                </h2>
              </div>
              <span className="text-[11px] font-mono text-slate-400">tools/list</span>
            </div>

            <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
              {loadingTools ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Querying Graftcode Gateway /mcp...
                </div>
              ) : tools.length === 0 ? (
                <div className="p-5 text-xs text-rose-600 space-y-1">
                  <p className="font-semibold">No MCP tools discovered.</p>
                  <p className="text-slate-500">
                    Ensure Graftcode Gateway (port 8090) and Agent Server (port 5050) are running.
                  </p>
                </div>
              ) : (
                tools.map((tool) => {
                  const isOpen = expandedTool === tool.name;
                  return (
                    <div key={tool.name} className="p-3.5 hover:bg-slate-50/70 transition-colors">
                      <button
                        type="button"
                        onClick={() => setExpandedTool(isOpen ? null : tool.name)}
                        className="w-full text-left flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold font-mono text-brand-700">
                            {tool.name}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                            {tool.description}
                          </div>
                        </div>
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="mt-2.5 pt-2.5 border-t border-slate-100">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                            MCP Input Schema
                          </div>
                          <pre className="text-[10px] bg-slate-900 text-sky-200 p-2.5 rounded-lg overflow-x-auto">
                            {JSON.stringify(tool.inputSchema, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Planner / LLM Config */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-tealbrand-600" />
              <h2 className="text-sm font-bold text-slate-800">Agent Reasoning Engine</h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Provider Mode
              </label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="auto">Auto (Env LLM Key or Built-in Planner)</option>
                <option value="builtin">Built-in Autonomous Clinical Planner (No Key)</option>
                <option value="gemini">Google Gemini (Function Calling)</option>
                <option value="openai">OpenAI (Tool Calling)</option>
                <option value="anthropic">Anthropic Claude (Tool Use)</option>
              </select>
            </div>

            {['gemini', 'openai', 'anthropic'].includes(provider) && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    API Key (Session Only)
                  </label>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={`Paste ${provider} API key (optional if set in env)`}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Model Override (Optional)
                  </label>
                  <input
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder={
                      provider === 'gemini'
                        ? 'gemini-2.5-flash'
                        : provider === 'openai'
                        ? 'gpt-4o-mini'
                        : 'claude-sonnet-4-20250514'
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Main Console: Goal Runner + Live MCP Execution Trace */}
        <div className="lg:col-span-8 space-y-5">
          {/* Prompt & Presets */}
          <form
            onSubmit={handleRunAgent}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-600" />
                <h2 className="text-sm font-bold text-slate-800">
                  Autonomous Multi-Step Task
                </h2>
              </div>
              <span className="text-[11px] text-slate-400">
                Agent discovers &amp; chains MCP tools dynamically
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {PRESET_GOALS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setGoal(preset.goal)}
                  className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                    goal === preset.goal
                      ? 'bg-brand-50 border-brand-300 text-brand-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Describe a clinical scheduling, diagnostic report triage, or live queue management goal..."
              className="w-full rounded-xl border border-slate-200 p-3.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />

            <div className="flex items-center justify-between gap-3">
              <div className="text-xs text-slate-500">
                Calls <code className="bg-slate-100 px-1.5 py-0.5 rounded">POST /mcp</code>{' '}
                (JSON-RPC 2.0 Streamable HTTP)
              </div>
              <button
                type="submit"
                disabled={running || !goal.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-tealbrand-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity disabled:opacity-50"
              >
                <Play className="w-4 h-4" />
                <span>{running ? 'Executing MCP Workflow...' : 'Run Autonomous Agent'}</span>
              </button>
            </div>
          </form>

          {runError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Agent Execution Failed</div>
                <div className="text-xs mt-0.5">{runError}</div>
              </div>
            </div>
          )}

          {/* Results & Trace */}
          {runResult && (
            <div className="space-y-5">
              {/* Final Answer Card */}
              <div className="bg-white rounded-2xl border border-tealbrand-200 shadow-sm p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-tealbrand-600" />
                    <h3 className="text-sm font-bold text-slate-900">Autonomous Agent Result</h3>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500">
                    <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 font-semibold">
                      {runResult.providerUsed}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {runResult.totalDurationMs}ms
                    </span>
                    <span>{runResult.steps?.length || 0} MCP calls</span>
                  </div>
                </div>

                <RenderAnswerText text={runResult.finalAnswer} />
              </div>

              {/* Step-by-Step MCP Execution Trace */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-slate-700" />
                    <h3 className="text-sm font-bold text-slate-800">
                      Live Graftcode MCP Execution Trace
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    {runResult.protocolVersion} · {runResult.discoveredToolsCount} tools discovered
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {(runResult.steps || []).map((step) => {
                    const isExpanded = Boolean(expandedSteps[step.step]);
                    return (
                      <div key={step.step} className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-bold">
                                Step {step.step}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 font-mono text-xs font-semibold">
                                {step.mcpMethod}: {step.toolName}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {step.durationMs}ms
                              </span>
                            </div>
                            <p className="text-xs text-slate-600">{step.thought}</p>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleStep(step.step)}
                            className="text-xs font-semibold text-brand-600 hover:text-brand-700 shrink-0"
                          >
                            {isExpanded ? 'Hide JSON' : 'Inspect JSON'}
                          </button>
                        </div>

                        <div className="text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 overflow-x-auto">
                          args: {JSON.stringify(step.arguments)}
                        </div>

                        {isExpanded && (
                          <pre className="text-[11px] bg-slate-900 text-emerald-200 p-3 rounded-xl overflow-x-auto max-h-64">
                            {JSON.stringify(step.result, null, 2)}
                          </pre>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
