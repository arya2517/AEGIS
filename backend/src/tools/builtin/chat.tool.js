const BaseTool = require('../base.tool');
const aiService = require('../../services/ai.service');

class ChatTool extends BaseTool {
  constructor() {
    super();
    this.name = 'chat';
    this.description = 'Send a message to AEGIS AI assistant';
    this.requiredPermissions = [];
  }

  async execute({ message, context }) {
    return await aiService.generateResponse(message, context);
  }
}

module.exports = ChatTool;
