import { z } from 'zod';
import type { CoverageLevel } from '@/graphql/generated/graphql';

export const COVERAGE: { value: CoverageLevel; label: string; multiplier: number }[] = [
  { value: 'EMPLOYEE_ONLY', label: 'Employee only', multiplier: 1 },
  { value: 'EMPLOYEE_SPOUSE', label: 'Employee + spouse/partner', multiplier: 2 },
  { value: 'EMPLOYEE_CHILDREN', label: 'Employee + children', multiplier: 1.8 },
  { value: 'FAMILY', label: 'Family', multiplier: 2.8 },
];

export const enrollmentSchema = z
  .object({
    coverageLevel: z.enum(['EMPLOYEE_ONLY', 'EMPLOYEE_SPOUSE', 'EMPLOYEE_CHILDREN', 'FAMILY']),
    dependents: z.array(
      z.object({
        name: z.string().trim().min(1, 'Required.'),
        relationship: z.enum(['spouse', 'partner', 'child', 'other'], { message: 'Choose a relationship.' }),
        dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Required.'),
      }),
    ),
  })
  .superRefine((v, ctx) => {
    const spouses = v.dependents.filter(
      (d) => d.relationship === 'spouse' || d.relationship === 'partner',
    ).length;
    const children = v.dependents.filter((d) => d.relationship === 'child').length;
    const ok =
      (v.coverageLevel === 'EMPLOYEE_ONLY' && v.dependents.length === 0) ||
      (v.coverageLevel === 'EMPLOYEE_SPOUSE' && spouses === 1 && children === 0) ||
      (v.coverageLevel === 'EMPLOYEE_CHILDREN' && children >= 1 && spouses === 0) ||
      (v.coverageLevel === 'FAMILY' && spouses === 1 && children >= 1);
    if (!ok) {
      ctx.addIssue({
        code: 'custom',
        path: ['coverageLevel'],
        message: 'The dependents do not match the selected coverage level.',
      });
    }
  });
