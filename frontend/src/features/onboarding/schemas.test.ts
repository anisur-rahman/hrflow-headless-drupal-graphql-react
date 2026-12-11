import { describe, expect, it } from 'vitest';
import { step2Schema, step3Schema, step5Schema, step6Schema, step8ToServer, step9Schema } from './schemas';

const contact = {
  email: 'a@b.example',
  phone: '(555) 123-4567',
  addressLine1: '1 Main St',
  city: 'Washington',
  state: 'DC',
  postalCode: '20001',
  country: 'US' as const,
  emergencyContactName: 'Pat',
  emergencyContactPhone: '555-111-2222',
};

describe('onboarding step schemas', () => {
  it('validates US ZIP codes only for US addresses', () => {
    expect(step2Schema.safeParse(contact).success).toBe(true);
    expect(step2Schema.safeParse({ ...contact, postalCode: 'SW1A 1AA' }).success).toBe(false);
    expect(step2Schema.safeParse({ ...contact, country: 'GB', postalCode: 'SW1A 1AA' }).success).toBe(true);
  });

  it('requires an office location unless remote', () => {
    const base = {
      departmentId: '1',
      positionId: '2',
      startDate: '2027-01-04',
      employmentType: 'full_time' as const,
    };
    expect(step3Schema.safeParse({ ...base, workArrangement: 'remote' }).success).toBe(true);
    const onsite = step3Schema.safeParse({ ...base, workArrangement: 'onsite' });
    expect(onsite.success).toBe(false);
    expect(onsite.error?.issues[0].path).toEqual(['locationId']);
  });

  it('requires dependents only when the employee has dependents', () => {
    expect(step5Schema.safeParse({ hasDependents: false, dependents: [] }).success).toBe(true);
    expect(step5Schema.safeParse({ hasDependents: true, dependents: [] }).success).toBe(false);
  });

  it('requires a medical plan unless waived', () => {
    expect(step6Schema.safeParse({ waiveMedical: true, retirementContributionPct: 5 }).success).toBe(true);
    expect(step6Schema.safeParse({ waiveMedical: false, retirementContributionPct: 5 }).success).toBe(false);
    expect(step6Schema.safeParse({ waiveMedical: true, retirementContributionPct: 20 }).success).toBe(false);
  });

  it('requires the signature to match the legal name', () => {
    const schema = step9Schema('Wei Nguyen');
    const accepted = {
      policiesAcknowledged: true,
      codeOfConductAcknowledged: true,
      informationAccurate: true,
    };
    expect(schema.safeParse({ ...accepted, signature: 'wei nguyen' }).success).toBe(true);
    expect(schema.safeParse({ ...accepted, signature: 'Someone Else' }).success).toBe(false);
    expect(
      schema.safeParse({ ...accepted, policiesAcknowledged: false, signature: 'Wei Nguyen' }).success,
    ).toBe(false);
  });

  it('flattens uploaded file ids for the server validator', () => {
    const file = { id: '7', name: 'id.pdf', size: 10, mimeType: 'application/pdf' };
    expect(
      step8ToServer({ identification: file, taxForm: { ...file, id: '8' }, certification: null }),
    ).toMatchObject({
      identificationFileId: '7',
      taxFormFileId: '8',
      certificationFileId: '',
    });
  });
});
