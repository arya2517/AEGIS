const PermissionState = {
  DENIED: 'DENIED',
  REQUESTED: 'REQUESTED',
  GRANTED: 'GRANTED',
  REVOKED: 'REVOKED'
};

const PermissionCategory = {
  MICROPHONE: 'microphone',
  CAMERA: 'camera',
  SCREEN_CAPTURE: 'screen_capture',
  HEALTH_DATA: 'health_data',
  SLEEP_DATA: 'sleep_data',
  LOCATION: 'location',
  NETWORK_ACCESS: 'network_access',
  DEVICE_CONTROL: 'device_control',
  CONTACTS: 'contacts',
  CALLS: 'calls',
  FILES: 'files',
  NOTIFICATIONS: 'notifications',
  EXTERNAL_SERVICES: 'external_services'
};

class Permission {
  constructor(category, state = PermissionState.DENIED, grantedBy = null) {
    this.category = category;
    this.state = state;
    this.grantedAt = state === PermissionState.GRANTED ? new Date().toISOString() : null;
    this.revokedAt = state === PermissionState.REVOKED ? new Date().toISOString() : null;
    this.grantedBy = grantedBy;
  }
}

module.exports = { PermissionState, PermissionCategory, Permission };
