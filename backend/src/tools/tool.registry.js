class ToolRegistry {
  constructor() {
    this.tools = new Map();
  }

  register(tool) {
    if (tool && tool.name) {
      this.tools.set(tool.name, tool);
    }
  }

  get(name) {
    return this.tools.get(name);
  }

  list() {
    return Array.from(this.tools.values());
  }

  listAvailable() {
    return this.list().map(tool => tool.toJSON());
  }
}

module.exports = new ToolRegistry();
