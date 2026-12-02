import { describe, expect, it } from 'vitest';
import { canSubmitRequest, canViewPharmacy } from '../../services/identity-access/permissions';
import { user } from '../support/harness';

describe('canSubmitRequest — standard employee', () => {
  const employee = user('U-EMP-101');

  it('allows submission for the home pharmacy', () => {
    expect(canSubmitRequest(employee, 'PH-101')).toBe(true);
  });

  it('denies submission for another pharmacy', () => {
    expect(canSubmitRequest(employee, 'PH-102')).toBe(false);
    expect(canSubmitRequest(employee, 'PH-201')).toBe(false);
  });

  it('denies submission for an unknown pharmacy (fails closed)', () => {
    expect(canSubmitRequest(employee, 'PH-999')).toBe(false);
    expect(canSubmitRequest(employee, '')).toBe(false);
  });
});

describe('canViewPharmacy — standard employee', () => {
  const employee = user('U-EMP-201');

  it('allows viewing the home pharmacy', () => {
    expect(canViewPharmacy(employee, 'PH-201')).toBe(true);
  });

  it('denies viewing other pharmacies', () => {
    expect(canViewPharmacy(employee, 'PH-202')).toBe(false);
    expect(canViewPharmacy(employee, 'PH-101')).toBe(false);
  });

  it('denies viewing an unknown pharmacy', () => {
    expect(canViewPharmacy(employee, 'PH-999')).toBe(false);
  });
});
