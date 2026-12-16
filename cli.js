import readline from 'readline/promises';
import { stdin as input, stdout as output } from 'process';
import { runAutonomousAgent } from './autonomousAgent.js';

const mcpUrl = process.env.GRAFTCODE_MCP_URL || 'http://localhost:8090/mcp';

async function executeGoal(goal) {
  console.log(`\n[Agent] Connecting to Graftcode MCP at ${mcpUrl}...`);
  const result = await runAutonomousAgent({ goal, mcpUrl });
  console.log(
    `[MCP Discovery] Protocol ${result.protocolVersion} | Server: ${result.serverInfo?.name} | Discovered ${result.discoveredToolsCount} tools`
  );
  console.log(`[Planner] Mode: ${result.providerUsed}\n`);

  for (const step of result.steps) {
    console.log(`  Step ${step.step} (${step.durationMs}ms): ${step.thought}`);
    console.log(`    -> ${step.mcpMethod}: ${step.toolName}(${JSON.stringify(step.arguments)})`);
  }

  console.log('\n[Final Answer]\n' + result.finalAnswer + '\n');
}

async function main() {
  const cliGoal = process.argv.slice(2).join(' ').trim();
  if (cliGoal) {
    await executeGoal(cliGoal);
    return;
  }

  const rl = readline.createInterface({ input, output });
  console.log('MediQueue Autonomous MCP Agent CLI (type "exit" to quit)');
  while (true) {
    const line = (await rl.question('\nGoal> ')).trim();
    if (!line || line.toLowerCase() === 'exit' || line.toLowerCase() === 'quit') {
      break;
    }
    try {
      await executeGoal(line);
    } catch (err) {
      console.error('Error:', err.message);
    }
  }
  rl.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
