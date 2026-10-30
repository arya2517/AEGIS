const express = require('express');
const router = express.Router();
const permissionsController = require('../controllers/permissions.controller');

router.get('/api/v1/permissions', permissionsController.listPermissions);
router.post('/api/v1/permissions/:category/grant', permissionsController.grantPermission);
router.post('/api/v1/permissions/:category/revoke', permissionsController.revokePermission);
router.post('/api/v1/permissions/:category/request', permissionsController.requestPermission);

module.exports = router;
