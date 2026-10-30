const { success, error } = require('../utils/response');
const devicesService = require('../services/devices.service');

const getUserId = (req) => (req.user && req.user.id) || 'default-user';

const listDevices = (req, res, next) => {
  try {
    const devices = devicesService.listDevices(getUserId(req));
    success(res, devices);
  } catch (err) {
    next(err);
  }
};

const getDevice = (req, res, next) => {
  try {
    const device = devicesService.getDevice(req.params.id, getUserId(req));
    if (!device) return error(res, 'DEVICE_NOT_FOUND', 'Device not found', 404);
    success(res, device);
  } catch (err) {
    next(err);
  }
};

const discoverDevices = async (req, res, next) => {
  try {
    const discovered = await devicesService.discoverDevices();
    success(res, discovered);
  } catch (err) {
    next(err);
  }
};

const pairDevice = (req, res, next) => {
  try {
    const { name, type, manufacturer, model, network_identifier } = req.body;
    if (!name) return error(res, 'NAME_REQUIRED', 'Device name is required', 400);
    const device = devicesService.pairDevice({
      name,
      type,
      manufacturer,
      model,
      network_identifier,
      userId: getUserId(req)
    });
    success(res, device, 201);
  } catch (err) {
    next(err);
  }
};

const unpairDevice = (req, res, next) => {
  try {
    const ok = devicesService.unpairDevice(req.params.id, getUserId(req));
    if (!ok) return error(res, 'DEVICE_NOT_FOUND', 'Device not found', 404);
    success(res, { message: 'Device unpaired successfully' });
  } catch (err) {
    next(err);
  }
};

const executeCommand = (req, res, next) => {
  try {
    const { command, params } = req.body;
    if (!command) return error(res, 'COMMAND_REQUIRED', 'Command is required', 400);
    const result = devicesService.executeCommand(req.params.id, command, params, getUserId(req));
    return success(res, result);
  } catch (err) {
    if (err.status) {
      return error(res, err.code || 'ERROR', err.message, err.status);
    }
    return next(err);
  }
};

module.exports = {
  listDevices,
  getDevice,
  discoverDevices,
  pairDevice,
  unpairDevice,
  executeCommand
};
