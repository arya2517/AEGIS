const { generateId, run, getOne, getAll } = require('../database/helpers');
const permissionService = require('../permissions/permission.service');
const { PermissionCategory, PermissionState } = require('../permissions/permission.model');
const auditService = require('./audit.service');

class DevicesService {
  constructor() {
    this._ensureInitialDevices();
  }

  _ensureInitialDevices() {
    try {
      const existing = getAll('SELECT COUNT(*) as count FROM devices WHERE user_id = ?', ['default-user']);
      if (existing && existing[0] && existing[0].count === 0) {
        const now = new Date().toISOString();
        const initialDevices = [
          {
            id: 'dev-light-01',
            user_id: 'default-user',
            name: 'Office Smart Lamp (Simulated)',
            type: 'Smart Light',
            manufacturer: 'Philips Hue (Simulated)',
            model: 'A19 White & Color',
            network_identifier: '192.168.1.101',
            status: 'connected',
            paired_at: now,
            last_seen_at: now
          },
          {
            id: 'dev-plug-01',
            user_id: 'default-user',
            name: 'Desk Smart Plug (Simulated)',
            type: 'Smart Plug',
            manufacturer: 'TP-Link Kasa (Simulated)',
            model: 'KP125M',
            network_identifier: '192.168.1.105',
            status: 'connected',
            paired_at: now,
            last_seen_at: now
          }
        ];

        for (const d of initialDevices) {
          run(
            `INSERT INTO devices (id, user_id, name, type, manufacturer, model, network_identifier, status, paired_at, last_seen_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [d.id, d.user_id, d.name, d.type, d.manufacturer, d.model, d.network_identifier, d.status, d.paired_at, d.last_seen_at]
          );
          run(
            `INSERT INTO device_permissions (id, device_id, user_id, permission, state, granted_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [generateId(), d.id, d.user_id, 'device_control', 'granted', now]
          );
        }
      }
    } catch (err) {
      // Database not ready yet
    }
  }

  listDevices(userId = 'default-user') {
    try {
      const devices = getAll('SELECT * FROM devices WHERE user_id = ? ORDER BY paired_at DESC', [userId]);
      return devices.map(d => ({ ...d, is_simulated: true, hardware_connected: false }));
    } catch {
      return [];
    }
  }

  getDevice(id, userId = 'default-user') {
    try {
      const device = getOne('SELECT * FROM devices WHERE id = ? AND user_id = ?', [id, userId]);
      if (!device) return null;
      const permissions = getAll('SELECT * FROM device_permissions WHERE device_id = ? AND user_id = ?', [id, userId]);
      return { ...device, permissions, is_simulated: true, hardware_connected: false };
    } catch {
      return null;
    }
  }

  async discoverDevices() {
    // Explicitly simulated network discovery
    const discovered = [
      {
        id: 'discovered-speaker-01',
        name: 'Living Room Smart Speaker (Simulated)',
        type: 'Smart Speaker',
        manufacturer: 'Sonos (Simulated)',
        model: 'Era 100',
        network_identifier: '192.168.1.112',
        status: 'discovered',
        is_simulated: true,
        hardware_connected: false
      },
      {
        id: 'discovered-tv-01',
        name: 'Studio Smart Display (Simulated)',
        type: 'Smart TV',
        manufacturer: 'LG (Simulated)',
        model: 'OLED C3',
        network_identifier: '192.168.1.115',
        status: 'discovered',
        is_simulated: true,
        hardware_connected: false
      },
      {
        id: 'discovered-plug-02',
        name: 'Workbench Power Strip (Simulated)',
        type: 'Smart Plug',
        manufacturer: 'Shelly (Simulated)',
        model: 'Plus 1PM',
        network_identifier: '192.168.1.120',
        status: 'discovered',
        is_simulated: true,
        hardware_connected: false
      }
    ];

    auditService.logAction({
      action: 'discover_devices',
      module: 'devices',
      resourceType: 'network',
      result: 'success',
      metadata: { count: discovered.length, simulated: true }
    });

    return discovered;
  }

  pairDevice({ name, type, manufacturer, model, network_identifier, userId = 'default-user' }) {
    const id = generateId();
    const now = new Date().toISOString();

    run(
      `INSERT INTO devices (id, user_id, name, type, manufacturer, model, network_identifier, status, paired_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, name, type || 'IoT Device', manufacturer || 'Generic', model || 'v1.0', network_identifier || 'local', 'connected', now, now]
    );

    run(
      `INSERT INTO device_permissions (id, device_id, user_id, permission, state, granted_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [generateId(), id, userId, 'device_control', 'granted', now]
    );

    auditService.logAction({
      action: 'pair_device',
      module: 'devices',
      resourceType: 'device',
      resourceId: id,
      result: 'success',
      userId,
      metadata: { name, type, is_simulated: true }
    });

    return this.getDevice(id, userId);
  }

  unpairDevice(id, userId = 'default-user') {
    const device = this.getDevice(id, userId);
    if (!device) return false;

    run('DELETE FROM device_permissions WHERE device_id = ? AND user_id = ?', [id, userId]);
    run('DELETE FROM devices WHERE id = ? AND user_id = ?', [id, userId]);

    auditService.logAction({
      action: 'unpair_device',
      module: 'devices',
      resourceType: 'device',
      resourceId: id,
      result: 'success',
      userId,
      metadata: { name: device.name }
    });

    return true;
  }

  executeCommand(deviceId, command, params = {}, userId = 'default-user') {
    const device = this.getDevice(deviceId, userId);
    if (!device) throw new Error('Device not found');

    const permState = permissionService.checkPermission(PermissionCategory.DEVICE_CONTROL, userId);
    if (permState !== PermissionState.GRANTED) {
      const err = new Error(`Device control permission is ${String(permState).toLowerCase()}. Enable it in Permissions.`);
      err.status = 403;
      err.code = 'FORBIDDEN';
      throw err;
    }

    // Require explicit confirmation for consequential actions
    const consequentialCommands = ['restart', 'reboot', 'reset', 'factory_reset', 'firmware_update'];
    if (consequentialCommands.includes(command.toLowerCase()) && !params?.confirmed) {
      throw new Error(`Consequential device command '${command}' requires explicit user confirmation (params.confirmed = true)`);
    }

    const now = new Date().toISOString();
    let updatedStatus = device.status;

    if (command === 'toggle' || command === 'power') {
      updatedStatus = device.status === 'connected' ? 'idle' : 'connected';
    } else if (command === 'restart' || command === 'reboot') {
      updatedStatus = 'rebooting';
    }

    run(
      'UPDATE devices SET status = ?, last_seen_at = ? WHERE id = ? AND user_id = ?',
      [updatedStatus, now, deviceId, userId]
    );

    auditService.logAction({
      action: 'execute_device_command',
      module: 'devices',
      resourceType: 'device',
      resourceId: deviceId,
      result: 'success',
      userId,
      metadata: { command, params, is_simulated: true }
    });

    return {
      deviceId,
      command,
      params,
      status: 'executed',
      deviceStatus: updatedStatus,
      is_simulated: true,
      notice: 'Simulated IoT command executed. Physical hardware driver not attached.',
      timestamp: now
    };
  }
}

module.exports = new DevicesService();
