import { describe, expect, it } from 'vitest';
import { safeRedirect } from './auth/loginUtils';
import { enrollmentSchema } from './benefits/enrollment';
import { canMove } from './recruitment/stages';
import { jobSchema } from './recruitment/jobSchema';
import { employeeSchema, emptyEmployee } from './employees/employeeSchema';
import { monthGrid } from './leave/calendar';

describe('safeRedirect', () => {
  it('only allows same-site relative paths', () => {
    expect(safeRedirect('/leave')).toBe('/leave');
    expect(safeRedirect('//evil.example')).toBe('/dashboard');
    expect(safeRedirect('https://evil.example')).toBe('/dashboard');
    expect(safeRedirect(null)).toBe('/dashboard');
  });
});

describe('benefit enrollment rules', () => {
  const child = { name: 'Kid', relationship: 'child' as const, dateOfBirth: '2018-01-01' };
  const spouse = { name: 'Sam', relationship: 'spouse' as const, dateOfBirth: '1988-01-01' };
  it('matches dependents to coverage level', () => {
    expect(enrollmentSchema.safeParse({ coverageLevel: 'EMPLOYEE_ONLY', dependents: [] }).success).toBe(true);
    expect(enrollmentSchema.safeParse({ coverageLevel: 'EMPLOYEE_ONLY', dependents: [child] }).success).toBe(
      false,
    );
    expect(enrollmentSchema.safeParse({ coverageLevel: 'FAMILY', dependents: [spouse, child] }).success).toBe(
      true,
    );
    expect(enrollmentSchema.safeParse({ coverageLevel: 'FAMILY', dependents: [child] }).success).toBe(false);
  });
});

describe('recruitment pipeline', () => {
  it('allows only defined stage transitions', () => {
    expect(canMove('APPLIED', 'SCREENING')).toBe(true);
    expect(canMove('APPLIED', 'HIRED')).toBe(false);
    expect(canMove('HIRED', 'REJECTED')).toBe(false);
  });

  it('validates salary range on job postings', () => {
    const job = {
      title: 'Engineer',
      description: 'Build great software for HR teams.',
      departmentId: '1',
      locationId: '',
      employmentType: 'FULL_TIME',
      status: 'OPEN',
      openings: 1,
      closingDate: '',
      salaryMin: '90000',
      salaryMax: '80000',
    };
    expect(jobSchema.safeParse(job).success).toBe(false);
    expect(jobSchema.safeParse({ ...job, salaryMax: '120000' }).success).toBe(true);
  });
});

describe('employee form schema', () => {
  it('requires names, email, department and position', () => {
    const result = employeeSchema.safeParse(emptyEmployee);
    expect(result.success).toBe(false);
    const fields = result.error!.issues.map((i) => i.path[0]);
    expect(fields).toEqual(
      expect.arrayContaining(['firstName', 'lastName', 'email', 'hireDate', 'departmentId', 'positionId']),
    );
  });
});

describe('monthGrid', () => {
  it('starts on a Monday and covers six weeks', () => {
    const cells = monthGrid(2027, 0);
    expect(cells).toHaveLength(42);
    expect(cells[0].getDay()).toBe(1);
  });
});
