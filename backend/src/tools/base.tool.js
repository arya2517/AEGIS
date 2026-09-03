class BaseTool {
  constructor() {
    this.name = 'BaseTool';
    this.description = 'Base tool class';
    this.requiredPermissions = [];
  }

  async execute(params, context) {
    throw new Error('Not implemented');
  }

  checkPermissions(permissionService) {
    for (const perm of this.requiredPermissions) {
      if (permissionService.checkPermission(perm) !== 'GRANTED') {
        return false;
      }
    }
    return true;
  }

  toJSON() {
    return {
      name: this.name,
      description: this.description,
      requiredPermissions: this.requiredPermissions
    };
  }
}

module.exports = BaseTool;
