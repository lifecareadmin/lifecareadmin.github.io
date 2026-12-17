/**
 * STEP 1 — CONFIG
 * App-wide settings. Change values here if needed.
 */
const CONFIG = {
  APP_NAME: 'Lab Manager',
  SESSION_DAYS: 7,            // how long a login stays valid
  MAX_GPS_ACCURACY_M: 150,    // reject check-in if phone GPS is less accurate than this (meters)
  MAX_FAILED_LOGINS: 5,       // wrong PIN attempts before the account is locked
  LOCK_MINUTES: 15,           // lock time after too many wrong PINs
  PIN_MIN_LENGTH: 4,
  HASH_ROUNDS: 200
};

const ROLES = { SUPER: 'SUPER_ADMIN', ADMIN: 'ADMIN', STAFF: 'STAFF' };

// Permissions the Super Admin can give to each Lab Admin.
// roster / payroll / inventory / sales / expenses are ready for the next modules.
const PERMISSIONS = [
  'attendance_view',   // see attendance of their staff
  'attendance_edit',   // correct check-in / check-out times
  'staff_manage',      // add / edit staff, reset phone, reset PIN
  'roster',
  'payroll',
  'inventory',
  'sales',
  'expenses'
];

const SHEETS = {
  LABS: 'Labs',
  USERS: 'Users',
  ATT: 'Attendance',
  AUDIT: 'AuditLog'
};

const HEADERS = {
  Labs: ['LabID', 'Name', 'Latitude', 'Longitude', 'RadiusMeters', 'StartTime', 'EndTime',
         'GraceMinutes', 'Status', 'CreatedAt'],
  Users: ['UserID', 'Name', 'Phone', 'Role', 'LabID', 'ManagedLabs', 'ManagedStaff', 'Permissions',
          'PinHash', 'Salt', 'MustChangePin', 'DeviceID', 'DeviceInfo', 'Status',
          'FailedAttempts', 'LockedUntil', 'LastLogin', 'CreatedAt', 'CreatedBy'],
  Attendance: ['AttID', 'Date', 'UserID', 'Name', 'LabID',
               'CheckIn', 'CheckInLat', 'CheckInLng', 'CheckInAccuracy', 'CheckInDistance',
               'CheckOut', 'CheckOutLat', 'CheckOutLng', 'CheckOutAccuracy', 'CheckOutDistance',
               'DeviceID', 'Status', 'WorkedMinutes', 'Note', 'EditedBy', 'EditedAt'],
  AuditLog: ['Time', 'UserID', 'Action', 'Details']
};
