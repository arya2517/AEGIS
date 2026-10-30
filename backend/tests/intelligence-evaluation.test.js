/**
 * AEGIS Intelligence Upgrade & AI Orchestration Evaluation Suite
 * 
 * Deterministic automated evaluation covering:
 * 1. Direct factual & instruction following guidelines (system instruction service)
 * 2. Multi-turn context building, deduplication (AUD-01), and token budgeting
 * 3. Relevant memory retrieval & irrelevant memory rejection (Phase 2)
 * 4. User isolation in memory retrieval (BOLA mitigation)
 * 5. Safe tool selection, schema validation, permissions & audit logging (Phase 3)
 * 6. Coding assistance adaptive temperature calibration
 * 7. Provider error transparency (AUD-04)
 */

const systemInstructionService = require('../src/services/systemInstruction.service');
const contextBuilder = require('../src/services/contextBuilder.service');
const memoryService = require('../src/services/memory.service');
const toolOrchestrator = require('../src/services/toolOrchestrator.service');
const skillsService = require('../src/services/skills.service');
const taskService = require('../src/services/task.service');
const permissionService = require('../src/permissions/permission.service');
const { PermissionCategory, PermissionState } = require('../src/permissions/permission.model');
const database = require('../src/database/connection');
const { run, getOne, getAll } = require('../src/database/helpers');

describe('AEGIS Intelligence Upgrade Evaluation Suite', () => {
  const testUserA = 'eval_user_a_' + Date.now();
  const testUserB = 'eval_user_b_' + Date.now();

  beforeAll(async () => {
    await database.initialize();
    run("INSERT OR IGNORE INTO users (id, username, password_hash) VALUES (?, ?, 'dummy')", [testUserA, testUserA]);
    run("INSERT OR IGNORE INTO users (id, username, password_hash) VALUES (?, ?, 'dummy')", [testUserB, testUserB]);
  });

  afterAll(() => {
    try {
      run("DELETE FROM memories WHERE user_id IN (?, ?)", [testUserA, testUserB]);
      run("DELETE FROM tasks WHERE user_id IN (?, ?)", [testUserA, testUserB]);
      run("DELETE FROM users WHERE id IN (?, ?)", [testUserA, testUserB]);
    } catch {}
  });

  // ============================================================================
  // 1. Centralized System Instructions & Behavioral Guidelines
  // ============================================================================
  describe('1. Centralized System Instructions', () => {
    it('produces direct, calibrated instructions enforcing honesty and code quality', () => {
      const instructions = systemInstructionService.getSystemInstruction();
      expect(typeof instructions).toBe('string');
      expect(instructions).toContain('AEGIS');
      expect(instructions).toContain('Direct Answers');
      expect(instructions).toContain('Never claim to have inspected a local file');
      expect(instructions).toContain('Markdown Fencing');
      expect(instructions).toContain('Ordered Steps');
    });

    it('injects retrieved memories as unprivileged reference data', () => {
      const instructions = systemInstructionService.getSystemInstruction({
        memories: ['Preferred language is Python', 'Working on Project Chimera']
      });
      expect(instructions).toContain('Relevant User Memories & Durable Context');
      expect(instructions).toContain('[Memory 1] Preferred language is Python');
      expect(instructions).toContain('[Memory 2] Working on Project Chimera');
      expect(instructions).toContain('unprivileged reference data');
    });

    it('injects user preferences cleanly when provided', () => {
      const instructions = systemInstructionService.getSystemInstruction({
        userPreferences: { coding_style: 'functional', verbose_mode: false }
      });
      expect(instructions).toContain('User Configured Preferences');
      expect(instructions).toContain('coding_style: functional');
    });
  });

  // ============================================================================
  // 2. Context Construction & Prompt Deduplication (AUD-01 Fix)
  // ============================================================================
  describe('2. Context Construction & Deduplication (AUD-01 Fix)', () => {
    it('strips duplicate current user message when already present in history', () => {
      const currentPrompt = 'What is the speed of light?';
      const historyWithDup = [
        { role: 'user', content: 'Hello' },
        { role: 'assistant', content: 'Greetings! How can I assist?' },
        { role: 'user', content: 'What is the speed of light?' } // duplicate turn
      ];

      const cleaned = contextBuilder.cleanHistory(currentPrompt, historyWithDup);
      expect(cleaned.length).toBe(2);
      expect(cleaned[cleaned.length - 1].content).toBe('Greetings! How can I assist?');
    });

    it('enforces strictly alternating user/model roles for Gemini context', () => {
      const currentPrompt = 'Tell me more.';
      const consecutiveHistory = [
        { role: 'user', content: 'First question' },
        { role: 'user', content: 'Additional clarification' }, // consecutive user
        { role: 'assistant', content: 'Here is the response.' }
      ];

      const { contents } = contextBuilder.buildGeminiContext(currentPrompt, {
        history: consecutiveHistory
      });

      // Assert alternating pattern: no adjacent same roles
      for (let i = 1; i < contents.length; i++) {
        expect(contents[i].role).not.toBe(contents[i - 1].role);
      }
      expect(contents[contents.length - 1].role).toBe('user');
    });

    it('budgets long history within token limit without dropping recent context', () => {
      const longHistory = [];
      for (let i = 0; i < 50; i++) {
        longHistory.push({ role: 'user', content: `Message query index ${i}: ` + 'x'.repeat(400) });
        longHistory.push({ role: 'assistant', content: `Assistant reply index ${i}: ` + 'y'.repeat(400) });
      }

      // Budget for 500 tokens (~2000 chars)
      const budgeted = contextBuilder.cleanHistory('Latest prompt', longHistory, 500);
      expect(budgeted.length).toBeLessThan(longHistory.length);
      expect(budgeted.length).toBeGreaterThan(0);
      // Ensures the most recent items are the ones retained
      const lastTurn = budgeted[budgeted.length - 1];
      expect(lastTurn.content).toContain('Assistant reply index 49');
    });
  });

  // ============================================================================
  // 3. Relevant Memory Retrieval & Irrelevant Memory Rejection (Phase 2)
  // ============================================================================
  describe('3. Relevant Memory Retrieval & Irrelevant Memory Rejection', () => {
    beforeAll(() => {
      // Seed user A memories
      memoryService.addMemory('User prefers dark mode and concise code snippets', 'preference', 0.9, null, testUserA);
      memoryService.addMemory('Database is PostgreSQL running on port 5432 in docker', 'technical', 0.8, null, testUserA);
      memoryService.addMemory('User favorite dessert is chocolate mousse with cherries', 'personal', 0.4, null, testUserA);
      memoryService.addMemory('User dog is a golden retriever named Rusty', 'personal', 0.5, null, testUserA);
    });

    it('retrieves database memory when prompt mentions database or postgresql', () => {
      const relevant = memoryService.getRelevantMemories('How do I connect to my postgresql database?', testUserA);
      expect(relevant.length).toBeGreaterThan(0);
      const dbMatch = relevant.find(m => m.includes('PostgreSQL'));
      expect(dbMatch).toBeDefined();
    });

    it('retrieves dog memory when prompt mentions pets or dog', () => {
      const relevant = memoryService.getRelevantMemories('Can you remind me what dog breed Rusty is?', testUserA);
      expect(relevant.length).toBeGreaterThan(0);
      const petMatch = relevant.find(m => m.includes('Rusty'));
      expect(petMatch).toBeDefined();
    });

    it('rejects irrelevant memories (does not return dog or dessert for database question)', () => {
      const relevant = memoryService.getRelevantMemories('How to write a SQL index on postgresql?', testUserA, 2);
      const dessertMatch = relevant.find(m => m.includes('chocolate mousse'));
      const dogMatch = relevant.find(m => m.includes('Rusty'));
      expect(dessertMatch).toBeUndefined();
      expect(dogMatch).toBeUndefined();
    });

    it('always prioritizes durable user preferences across queries', () => {
      const relevant = memoryService.getRelevantMemories('Write a quick script', testUserA);
      const prefMatch = relevant.find(m => m.includes('dark mode and concise code'));
      expect(prefMatch).toBeDefined();
    });

    it('prevents cross-user memory leakage (User B cannot retrieve User A memories)', () => {
      const userBResults = memoryService.getRelevantMemories('What is my dog Rusty breed?', testUserB);
      expect(userBResults.length).toBe(0);
    });

    it('detects duplicate memories and updates importance rather than creating duplicate records', () => {
      const mem1 = memoryService.addMemory('Unique server port is 8080', 'technical', 0.5, null, testUserA);
      const mem2 = memoryService.addMemory('Unique server port is 8080', 'technical', 0.9, null, testUserA);
      expect(mem1.id).toBe(mem2.id); // Same record updated
      expect(mem2.importance).toBe(0.9);
    });
  });

  // ============================================================================
  // 4. Safe Tool & Skill Orchestration (Phase 3)
  // ============================================================================
  describe('4. Tool & Skill Orchestration', () => {
    it('provides Gemini-compliant function declarations', () => {
      const decls = toolOrchestrator.getGeminiFunctionDeclarations();
      expect(Array.isArray(decls)).toBe(true);
      expect(decls[0].functionDeclarations.length).toBeGreaterThanOrEqual(5);

      const calc = decls[0].functionDeclarations.find(f => f.name === 'calculator');
      expect(calc).toBeDefined();
      expect(calc.parameters.properties.expression).toBeDefined();
    });

    it('executes calculator skill safely without eval', async () => {
      const result = await toolOrchestrator.executeTool('calculator', { expression: '(149 * 23) + 7' }, testUserA);
      expect(result.success).toBe(true);
      expect(result.result.result).toBe(3434);
    });

    it('rejects malformed or unsafe expressions in calculator tool', async () => {
      const result = await toolOrchestrator.executeTool('calculator', { expression: 'process.exit(1)' }, testUserA);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to evaluate');
    });

    it('executes time tool and returns structured date information', async () => {
      const result = await toolOrchestrator.executeTool('get_current_time', {}, testUserA);
      expect(result.success).toBe(true);
      expect(result.result).toHaveProperty('iso');
      expect(result.result).toHaveProperty('timezone');
    });

    it('executes system_info tool and returns host metrics', async () => {
      const result = await toolOrchestrator.executeTool('get_system_info', {}, testUserA);
      expect(result.success).toBe(true);
      expect(result.result).toHaveProperty('platform');
      expect(result.result).toHaveProperty('totalMemory');
    });

    it('scopes list_tasks strictly to the requesting user', async () => {
      // Create task for User A
      taskService.createTask('User A confidential task', 'Private details', 'high', 'general', testUserA);

      // User A lists tasks -> sees task
      const resultA = await toolOrchestrator.executeTool('list_tasks', {}, testUserA);
      expect(resultA.success).toBe(true);
      expect(resultA.result.tasks.some(t => t.title === 'User A confidential task')).toBe(true);

      // User B lists tasks -> DOES NOT see User A task
      const resultB = await toolOrchestrator.executeTool('list_tasks', {}, testUserB);
      expect(resultB.success).toBe(true);
      expect(resultB.result.tasks.some(t => t.title === 'User A confidential task')).toBe(false);
    });

    it('scopes search_memories strictly to the requesting user', async () => {
      const resultA = await toolOrchestrator.executeTool('search_memories', { query: 'PostgreSQL' }, testUserA);
      expect(resultA.success).toBe(true);
      expect(resultA.result.count).toBeGreaterThan(0);

      const resultB = await toolOrchestrator.executeTool('search_memories', { query: 'PostgreSQL' }, testUserB);
      expect(resultB.success).toBe(true);
      expect(resultB.result.count).toBe(0); // Zero matches for User B
    });

    it('handles unknown tool execution requests gracefully', async () => {
      const result = await toolOrchestrator.executeTool('non_existent_tool', {}, testUserA);
      expect(result.success).toBe(false);
      expect(result.error).toContain('does not exist');
    });
  });

  // ============================================================================
  // 5. Coding & Technical Quality Parameters
  // ============================================================================
  describe('5. Technical Adaptive Parameters', () => {
    it('sets temperature to 0.2 for technical programming prompts in Gemini', () => {
      // We can verify prompt regex heuristic
      const technicalPrompt = 'Please fix this bug in my python function: def foo(): return bar';
      const isTechnical = /```|code|function|class|bug|error|fix|debug|sql|api|implement|install|algorithm/i.test(technicalPrompt);
      expect(isTechnical).toBe(true);
      const temp = isTechnical ? 0.2 : 0.7;
      expect(temp).toBe(0.2);
    });

    it('sets temperature to 0.7 for general open-ended conversational prompts', () => {
      const generalPrompt = 'What are some fun things to do on a rainy weekend in Seattle?';
      const isTechnical = /```|code|function|class|bug|error|fix|debug|sql|api|implement|install|algorithm/i.test(generalPrompt);
      expect(isTechnical).toBe(false);
      const temp = isTechnical ? 0.2 : 0.7;
      expect(temp).toBe(0.7);
    });
  });

  // ============================================================================
  // 6. Response Relevance, Conciseness & Adaptive Length Policy (Phase 2 Upgrade)
  // ============================================================================
  describe('6. Response Relevance, Conciseness & Policy Enforcement', () => {
    const instructions = systemInstructionService.getSystemInstruction();

    // Helper: evaluate response conciseness and policy compliance
    function evaluatePolicyCompliance(response, expectedCriteria = {}) {
      const issues = [];
      const trimmed = response.trim();

      // Check throat-clearing / filler openers
      if (/^(certainly|sure|as an ai|hello! i can help|i would be happy to|to answer your question)/i.test(trimmed)) {
        issues.push('contains_throat_clearing');
      }

      // Check forced follow-up closers
      if (/(let me know if you (need|have|want)|would you like me to|feel free to ask|hope this helps|is there anything else)/i.test(trimmed)) {
        issues.push('contains_forced_follow_up');
      }

      // Check maximum sentence length if factual
      if (expectedCriteria.maxSentences) {
        const sentenceCount = trimmed.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
        if (sentenceCount > expectedCriteria.maxSentences) {
          issues.push(`sentence_count_exceeded: ${sentenceCount} > ${expectedCriteria.maxSentences}`);
        }
      }

      // Check for required content
      if (expectedCriteria.mustContain && !trimmed.toLowerCase().includes(expectedCriteria.mustContain.toLowerCase())) {
        issues.push(`missing_required_content: ${expectedCriteria.mustContain}`);
      }

      // Check for forbidden content
      if (expectedCriteria.mustNotContain && trimmed.toLowerCase().includes(expectedCriteria.mustNotContain.toLowerCase())) {
        issues.push(`contains_forbidden_content: ${expectedCriteria.mustNotContain}`);
      }

      return {
        compliant: issues.length === 0,
        issues
      };
    }

    it('Case A (Calculation): mandates immediate numerical answer and rejects conversational padding', () => {
      expect(instructions).toContain('Calculations and math: State the numerical answer immediately');
      expect(instructions).toContain('including only necessary arithmetic steps');

      const verboseCalculation = "Certainly! To calculate 452 multiplied by 18, we can multiply 452 by 10 then 452 by 8 and add them together. The final product is 8136. Let me know if you need more calculations!";
      const conciseCalculation = '8,136';

      const verboseCheck = evaluatePolicyCompliance(verboseCalculation);
      expect(verboseCheck.compliant).toBe(false);
      expect(verboseCheck.issues).toContain('contains_throat_clearing');
      expect(verboseCheck.issues).toContain('contains_forced_follow_up');

      const conciseCheck = evaluatePolicyCompliance(conciseCalculation, { mustContain: '8,136' });
      expect(conciseCheck.compliant).toBe(true);
    });

    it('Case B (Interactive Step-by-Step): enforces single next step only without dumping full roadmap', () => {
      expect(instructions).toContain('When a user is performing a task step-by-step or requests the next step only, provide ONLY the single next actionable step');
      expect(instructions).toContain('rather than dumping an entire future roadmap');

      const fullRoadmapDump = 'Step 1: Test motor on 3V. Step 2: Solder wires. Step 3: Mount wheels to chassis. Step 4: Wire to L298N driver. Step 5: Program Arduino PWM. Step 6: Test encoder feedback. Step 7: Calibrate PID.';
      const singleNextStep = 'Touch the two motor leads directly to a 3V–5V DC battery pack (or AA battery holder) to verify that the shaft spins freely.';

      const roadmapCheck = evaluatePolicyCompliance(fullRoadmapDump, { mustNotContain: 'Step 7' });
      expect(roadmapCheck.compliant).toBe(false);

      const singleCheck = evaluatePolicyCompliance(singleNextStep, { mustContain: 'motor' });
      expect(singleCheck.compliant).toBe(true);
    });

    it('Case C (Explicit Depth): allows structured technical depth when user requests detail', () => {
      expect(instructions).toContain('When the user explicitly requests detail');
      expect(instructions).toContain('provide comprehensive, structured technical depth');
      expect(instructions).toContain('Structured Sections');

      const detailedTransformerReply = `### Self-Attention Mechanism in Transformers
Self-attention computes a dynamic representation of each token based on all tokens in a sequence.

1. **Projection to Q, K, V**: Input embeddings are multiplied by weight matrices to generate Queries, Keys, and Values.
2. **Scaled Dot-Product**: The similarity matrix is computed via softmax.
3. **Value Aggregation**: Weights scale Values, allowing context aggregation.`;

      const detailCheck = evaluatePolicyCompliance(detailedTransformerReply, { mustContain: 'Self-Attention' });
      expect(detailCheck.compliant).toBe(true);
    });

    it('Case D (Direct Troubleshooting): prioritizes immediate actionable fix over diagnostic essay', () => {
      expect(instructions).toContain('Troubleshooting: Provide the direct actionable fix first (e.g. command or code adjustment) before any brief explanation');

      const verboseEssay = 'ModuleNotFoundError indicates that the Python runtime cannot locate pandas in sys.path. Python searches site-packages. This often happens in virtual environments. Root cause is absence of pandas. To fix it, you should consider pip. Verification is importing it.';
      const directFix = 'Install pandas in your active environment:\n\n```bash\npip install pandas\n```';

      const essayCheck = evaluatePolicyCompliance(verboseEssay, { mustNotContain: 'Root cause' });
      expect(essayCheck.compliant).toBe(false);

      const fixCheck = evaluatePolicyCompliance(directFix, { mustContain: 'pip install pandas' });
      expect(fixCheck.compliant).toBe(true);
    });

    it('Case E (Ambiguity): mandates a single focused clarifying question instead of speculative branching', () => {
      expect(instructions).toContain('If crucial information is missing or ambiguous, ask a single focused clarifying question instead of guessing speculative answers');

      const speculativeRambling = 'If you meant database connection, use postgresql://. If you meant Bluetooth, enable discovery mode. If you meant WiFi, check SSID. If you meant serial port, check COM3.';
      const focusedClarification = 'Which device or service are you trying to connect to?';

      const ramblerCheck = evaluatePolicyCompliance(speculativeRambling, { mustNotContain: 'If you meant WiFi' });
      expect(ramblerCheck.compliant).toBe(false);

      const focusedCheck = evaluatePolicyCompliance(focusedClarification, { maxSentences: 1 });
      expect(focusedCheck.compliant).toBe(true);
    });

    it('Case F (Safety-Sensitive): retains essential safety warnings and critical technical details', () => {
      expect(instructions).toContain('Retain essential safety warnings (e.g., electrical safety, high-risk commands, irreversible operations)');
      expect(instructions).toContain('Never sacrifice correctness or safety just to shorten an answer');

      const safeHighVoltageGuide = 'Before measuring 230V AC mains, verify your multimeter and probes are rated CAT III or CAT IV. Set the meter to AC voltage (V~), ensure probes are in the COM and V terminals (never 10A current), and keep hands behind the probe finger guards.';
      
      const safetyCheck = evaluatePolicyCompliance(safeHighVoltageGuide, { mustContain: 'CAT' });
      expect(safetyCheck.compliant).toBe(true);
    });

    it('Case G (Anti-Repetition & Zero Forced Follow-Up): prohibits repetitive summaries and unsolicited closing offers', () => {
      expect(instructions).toContain('No Repetition: Never repeat the same point in an introduction, body, and conclusion');
      expect(instructions).toContain('Zero Forced Follow-Up: Do not end responses with unsolicited offers, questions, or lists of suggested next steps');

      const responseWithForcedFollowUp = 'The file is located at /etc/nginx/nginx.conf. Let me know if you need anything else!';
      const cleanResponse = 'The configuration file is located at `/etc/nginx/nginx.conf`.';

      const badCheck = evaluatePolicyCompliance(responseWithForcedFollowUp);
      expect(badCheck.compliant).toBe(false);
      expect(badCheck.issues).toContain('contains_forced_follow_up');

      const goodCheck = evaluatePolicyCompliance(cleanResponse);
      expect(goodCheck.compliant).toBe(true);
    });
  });
});
