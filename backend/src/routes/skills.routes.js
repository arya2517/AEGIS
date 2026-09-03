const express = require('express');
const router = express.Router();
const skillsController = require('../controllers/skills.controller');

router.get('/api/v1/skills', skillsController.listSkills);
router.get('/api/v1/skills/:name', skillsController.getSkill);
router.post('/api/v1/skills/execute', skillsController.executeSkill);

module.exports = router;
