const { success, error } = require('../utils/response');
const skillsService = require('../services/skills.service');

const listSkills = (req, res) => {
  return success(res, skillsService.list());
};

const getSkill = (req, res) => {
  const { name } = req.params;
  const skill = skillsService.get(name);
  if (!skill) return error(res, 'NOT_FOUND', 'Skill not found', 404);
  return success(res, skill);
};

const executeSkill = async (req, res, next) => {
  try {
    const { name, params } = req.body;
    const result = await skillsService.execute(name, params);
    return success(res, result);
  } catch (err) {
    return error(res, 'EXECUTION_FAILED', err.message, 400);
  }
};

module.exports = { listSkills, getSkill, executeSkill };
