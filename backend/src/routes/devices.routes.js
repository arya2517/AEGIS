const express = require('express');
const router = express.Router();
const devicesController = require('../controllers/devices.controller');

router.get('/api/v1/devices', devicesController.listDevices);
router.post('/api/v1/devices/discover', devicesController.discoverDevices);
router.post('/api/v1/devices', devicesController.pairDevice);
router.get('/api/v1/devices/:id', devicesController.getDevice);
router.delete('/api/v1/devices/:id', devicesController.unpairDevice);
router.post('/api/v1/devices/:id/command', devicesController.executeCommand);

module.exports = router;
