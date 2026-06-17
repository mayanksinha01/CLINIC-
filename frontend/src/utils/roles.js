export const ROLES = {
  PATIENT: 'PATIENT',
  DOCTOR: 'DOCTOR',
  SUPERVISOR: 'SUPERVISOR'
};

export function getDefaultRoute(role) {
  if (role === ROLES.DOCTOR) return '/doctor';
  if (role === ROLES.SUPERVISOR) return '/supervisor';
  return '/patient';
}
