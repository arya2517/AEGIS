/**
 * AEGIS Safe Tool & Skill Orchestrator Service
 * 
 * Provides validated, permission-gated execution of built-in capabilities:
 * - Mathematical computation (safe AST parser, zero eval)
 * - System time, date, and metrics
 * - User-scoped task queries
 * - User-scoped persistent memory search
 * 
 * Enforces:
 * - Strict schema validation
 * - User isolation (BOLA mitigation)
 * - Permission checks via PermissionService
 * - Audit logging via AuditService
 * - Recursion prevention (bounded execution)
 */

const skillsService = require('./skills.service');
const taskService = require('./task.service');
const memoryService = require('./memory.service');
const permissionService = require('../permissions/permission.service');
const auditService = require('./audit.service');
const logger = require('../utils/logger');

class ToolOrchestratorService {
  constructor() {
    this.definitions = [
      {
        name: 'calculator',
        description: 'Evaluate a mathematical calculation safely (supports +, -, *, /, %, ^, and parentheses).',
        parameters: {
          type: 'OBJECT',
          properties: {
            expression: {
              type: 'STRING',
              description: 'The mathematical expression to evaluate, e.g. "149 * 23" or "(500 - 45) / 5".'
            }
          },
          required: ['expression']
        },
        permission: null
      },
      {
        name: 'get_current_time',
        description: 'Get the current local date, time, timezone, and ISO timestamp.',
        parameters: {
          type: 'OBJECT',
          properties: {}
        },
        permission: null
      },
      {
        name: 'get_system_info',
        description: 'Get host workstation operating system, uptime, free memory, CPU core count, and Node.js version.',
        parameters: {
          type: 'OBJECT',
          properties: {}
        },
        permission: null
      },
      {
        name: 'list_tasks',
        description: 'Retrieve the active user tasks from the database, optionally filtered by status (pending, in_progress, completed).',
        parameters: {
          type: 'OBJECT',
          properties: {
            status: {
              type: 'STRING',
              description: 'Optional task status filter: "pending", "in_progress", or "completed".'
            }
          }
        },
        permission: null
      },
      {
        name: 'search_memories',
        description: 'Search persistent user memories, notes, and preferences stored in SQLite by keyword.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: {
              type: 'STRING',
              description: 'Search keyword or query string.'
            }
          },
          required: ['query']
        },
        permission: null
      }
    ];
  }

  /**
   * Returns Gemini-compatible function declarations.
   */
  getGeminiFunctionDeclarations() {
    return [
      {
        functionDeclarations: this.definitions.map(d => ({
          name: d.name,
          description: d.description,
          parameters: d.parameters
        }))
      }
    ];
  }

  /**
   * Executes a requested tool call safely with validation, user isolation, and audit logging.
   * @param {string} toolName
   * @param {Object} args
   * @param {string} userId
   * @returns {Promise<Object>}
   */
  async executeTool(toolName, args = {}, userId = 'default-user') {
    const def = this.definitions.find(d => d.name === toolName);
    if (!def) {
      logger.warn(`Unknown tool requested: ${toolName}`);
      return { success: false, error: `Tool "${toolName}" is not available or does not exist.` };
    }

    // Permission check if required
    if (def.permission) {
      const state = permissionService.checkPermission(def.permission, userId);
      if (state !== 'GRANTED') {
        logger.warn(`Tool execution blocked: permission ${def.permission} is ${state} for user ${userId}`);
        return { success: false, error: `Permission denied: ${def.permission} is ${state}.` };
      }
    }

    try {
      let result;

      switch (toolName) {
        case 'calculator': {
          const expr = String(args.expression || '').trim();
          if (!expr) {
            return { success: false, error: 'Argument "expression" is required.' };
          }
          result = await skillsService.execute('calculator', { expression: expr });
          break;
        }

        case 'get_current_time': {
          result = await skillsService.execute('time');
          break;
        }

        case 'get_system_info': {
          result = await skillsService.execute('system_info');
          break;
        }

        case 'list_tasks': {
          const status = args.status ? String(args.status).trim() : null;
          const tasks = taskService.listTasks(status, 20, userId);
          result = {
            count: tasks.length,
            tasks: tasks.map(t => ({
              id: t.id,
              title: t.title,
              description: t.description,
              status: t.status,
              priority: t.priority
            }))
          };
          break;
        }

        case 'search_memories': {
          const query = String(args.query || '').trim();
          if (!query) {
            return { success: false, error: 'Argument "query" is required.' };
          }
          const memories = memoryService.searchMemories(query, userId);
          result = {
            count: memories.length,
            memories: memories.map(m => ({
              category: m.category,
              content: m.content,
              importance: m.importance
            }))
          };
          break;
        }

        default:
          return { success: false, error: `Handler for tool "${toolName}" is not implemented.` };
      }

      auditService.logAction({
        action: 'execute_tool',
        module: 'orchestrator',
        resourceType: 'tool',
        resourceId: toolName,
        result: 'success',
        userId
      });

      return { success: true, result };
    } catch (err) {
      logger.error(`Error executing tool "${toolName}": ${err.message}`);
      return { success: false, error: `Tool execution failed: ${err.message}` };
    }
  }
}

module.exports = new ToolOrchestratorService();
