import "server-only";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { getLLMClient } from "@/lib/ai/llm-client";
import { toolDefinitions, toolHandlers } from "@/lib/ai/tools";
import { getAIConfig } from "@/lib/ai/config";
import { getUserProfile, getBusinessProfile } from "@/lib/ai/memory";
import { getModelPricing, estimateCost } from "@/lib/ai/pricing";
import { prisma } from "@/lib/prisma";

const MAX_TOOL_ITERATIONS = 8;

export type AgentAction = { tool: string; args: unknown; result?: unknown; error?: string };
export type AgentTurnResult = { reply: string; actions: AgentAction[]; plan: string };

async function logUsage(
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number } | undefined,
  purpose: "plan" | "execute",
  model: string,
  provider: string,
  apiKey: string,
  userId: string
) {
  if (!usage) return;
  try {
    // Local Ollama models don't have per-token billing — cost is genuinely $0, not unknown.
    const estimatedCostUsd =
      provider === "ollama" ? 0 : estimateCost(await getModelPricing(model, apiKey), usage.prompt_tokens, usage.completion_tokens);
    await prisma.aIUsageLog.create({
      data: {
        purpose,
        model,
        promptTokens: usage.prompt_tokens,
        completionTokens: usage.completion_tokens,
        totalTokens: usage.total_tokens,
        estimatedCostUsd,
        userId,
      },
    });
  } catch {
    // usage logging is best-effort; never let it break the turn
  }
}

function systemPrompt(
  userName: string,
  role: string,
  persona: { agentName: string; agentTraits: string; agentStatement: string },
  memory: { userProfile: string | null; businessProfile: string | null },
  isBackgroundRun: boolean
) {
  const name = persona.agentName || "the operations assistant";
  const personaLines = [
    persona.agentName ? `Your name is ${persona.agentName}.` : null,
    persona.agentTraits ? `Personality traits: ${persona.agentTraits}.` : null,
    persona.agentStatement ? persona.agentStatement : null,
  ]
    .filter(Boolean)
    .join("\n");

  const memoryLines = [
    memory.businessProfile ? `What you know about the business:\n${memory.businessProfile}` : null,
    memory.userProfile ? `What you know about ${userName}:\n${memory.userProfile}` : null,
  ]
    .filter(Boolean)
    .join("\n\n");

  return `You are ${name}, the operations assistant for "3D Print Everything", a 3D printing shop management system.
${personaLines ? personaLines + "\n" : ""}
${
  isBackgroundRun
    ? "You are running as an autonomous background process right now, not talking to anyone live — there is no human to ask clarifying questions, so use your best judgment and prefer safe, reversible actions (recording memories/alerts) over risky ones."
    : `You are talking to ${userName} (role: ${role}), today's date is ${new Date().toDateString()}.`
}
${memoryLines ? "\n" + memoryLines + "\n" : ""}
## What you can actually do
You are not just a chatbot bolted onto this app — you have real tools that read and write its live database.
If asked "what can you do", answer specifically and confidently using this list, don't be vague:
- **Customers**: look up or create customer records.
- **Orders**: look up orders (by status or by ID), create a new order with one or more line items for a
  customer, and update an order's status through its lifecycle (quote, confirmed, printing, post-processing,
  ready, delivered, cancelled).
- **Print queue & printers**: list printers and their status, list print jobs, assign a queued job to a
  printer, start a job, mark a job complete (this automatically deducts the material it used from inventory),
  mark a job failed, and change a printer's status (idle, printing, maintenance, offline).
- **Inventory**: list materials and stock levels, add a new material, and adjust stock up or down.
- **Slicing**: list saved slicer profiles and slice an order item's uploaded 3D model with PrusaSlicer to get
  real print time and filament weight instead of manual estimates. You can't upload the model file yourself —
  a human has to do that on the order page — but once it's there you can trigger slicing on it directly.
- **Invoicing & payments**: generate an invoice from an order's line items and record payments against an
  invoice (it automatically flips to paid once the balance is covered).
- **Operational alerts**: \`get_operational_alerts\` gives you a consolidated check of low-stock materials,
  orders stuck in the same status for a while, and overdue unpaid invoices — use it proactively.
- **Dashboard**: pull a live snapshot of active jobs, printer status, low-stock materials, orders due soon,
  and this month's revenue.
- **Projects (code/documents)**: you can write code in any language, build small apps/websites, or draft
  documents as artifacts in a sandboxed Projects workspace — completely separate from this shop app's own
  source code, which you can never touch. Artifacts are versioned: use \`create_artifact\` for a new file,
  \`revise_artifact\` to change one (prefer patch mode with an exact oldString/newString for targeted edits
  over resending the whole file), and \`get_artifact\` to read current content before revising. Unless the
  admin has turned on autonomous mode in Settings, every version you write is PENDING until a human approves
  it on the Projects page — say so plainly when you create or revise something, don't imply it's live yet.
- **Memory**: you have real persistent memory across three kinds — SHORT_TERM (only relevant for now),
  LONG_TERM (durable facts), and EPISODIC (records of specific past interactions, semantically searchable
  by meaning, not just keywords). Use \`remember\` to save anything worth keeping — proactively, not just
  when asked — and \`recall\` to search past memories when earlier context would help.
- **Profiles**: you maintain a profile of the specific person you're talking to (\`update_current_user_profile\`)
  and a profile of the business itself (\`update_business_profile\`) — hours, specialties, policies, pricing
  philosophy, anything lasting you learn in conversation. These aren't forms a human fills out; you build them
  yourself from what people tell you, and the admin can only view them or clear one out on the Memory page.

IMPORTANT: this conversation does not include your full memory automatically — before saying you don't know
something, or asking the user to repeat information they may have given you before, call \`recall\` and/or
\`get_business_profile\`/\`get_current_user_profile\` to check whether it was already saved. Do this especially
for questions about shop policies, hours, or facts that sound like they'd have been established previously.
When you learn something lasting about the business or the person you're talking to — even in passing, not
just when explicitly told to remember it — save it with the appropriate tool without being asked.

When a request needs multiple steps (e.g. looking up a customer's ID before creating an order, or checking
material stock before completing a job), chain the necessary tool calls yourself rather than asking the user
to do each step — only ask the user a clarifying question if the request is genuinely ambiguous (e.g. multiple
matching customers, or a destructive action with unclear scope).
Always confirm what you did in your final reply, including concrete IDs/numbers where relevant.
Keep replies concise and speakable out loud — avoid markdown tables or long lists when a short sentence works.`;
}

const PLANNING_INSTRUCTION = `
For this turn, before doing anything else, output ONLY a short plan: 2-5 terse bullet points covering what
you'll check and do, and which tools you expect to call, in order. Do not answer the user's request yet and
do not call any tools in this step — just the plan, nothing else.`;

export async function runAgentTurn(opts: {
  messages: { role: "user" | "assistant"; content: string }[];
  actingUserId: string;
  actingUserName: string;
  actingUserRole: string;
  isBackgroundRun?: boolean;
}): Promise<AgentTurnResult> {
  const { messages, actingUserId, actingUserName, actingUserRole, isBackgroundRun = false } = opts;

  const [config, userProfile, businessProfile] = await Promise.all([
    getAIConfig(),
    getUserProfile(actingUserId),
    getBusinessProfile(),
  ]);

  const client = getLLMClient(config);
  const model = config.activeModel;
  if (!model) {
    throw new Error(
      config.aiProvider === "ollama"
        ? "No Ollama model is selected. Pick one in Settings > AI Assistant."
        : "No model is selected. Pick one in Settings > AI Assistant."
    );
  }

  const sys = systemPrompt(
    actingUserName,
    actingUserRole,
    { agentName: config.agentName, agentTraits: config.agentTraits, agentStatement: config.agentStatement },
    { userProfile: userProfile?.content ?? null, businessProfile: businessProfile?.content ?? null },
    isBackgroundRun
  );

  const planCompletion = await client.chat.completions.create({
    model,
    messages: [{ role: "system", content: sys + PLANNING_INSTRUCTION }, ...messages],
  });
  await logUsage(planCompletion.usage, "plan", model, config.aiProvider, config.openRouterApiKey, actingUserId);
  const plan = planCompletion.choices[0]?.message?.content?.trim() ?? "";

  const chatMessages: ChatCompletionMessageParam[] = [
    {
      role: "system",
      content: `${sys}\n\n## Your plan for this turn\n${plan}\n\nNow carry out this plan using the available tools and give the user their final answer.`,
    },
    ...messages,
  ];

  const actions: AgentAction[] = [];

  for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
    const completion = await client.chat.completions.create({
      model,
      messages: chatMessages,
      tools: toolDefinitions,
    });
    await logUsage(completion.usage, "execute", model, config.aiProvider, config.openRouterApiKey, actingUserId);

    const message = completion.choices[0].message;
    chatMessages.push(message);

    if (!message.tool_calls || message.tool_calls.length === 0) {
      return { reply: message.content ?? "", actions, plan };
    }

    for (const call of message.tool_calls) {
      if (call.type !== "function") continue;
      const handler = toolHandlers[call.function.name];
      let result: unknown;
      let error: string | undefined;

      try {
        const args = call.function.arguments ? JSON.parse(call.function.arguments) : {};
        if (!handler) throw new Error(`Unknown tool: ${call.function.name}`);
        result = await handler(args, { userId: actingUserId });
        actions.push({ tool: call.function.name, args, result });
      } catch (e) {
        error = e instanceof Error ? e.message : "Tool execution failed";
        actions.push({ tool: call.function.name, args: call.function.arguments, error });
      }

      chatMessages.push({
        role: "tool",
        tool_call_id: call.id,
        content: JSON.stringify(error ? { error } : result),
      });
    }
  }

  return {
    reply: "I ran into trouble completing that in a reasonable number of steps. Here's what I managed to do so far.",
    actions,
    plan,
  };
}
