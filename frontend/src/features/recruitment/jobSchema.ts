import { z } from 'zod';

export const jobSchema = z
  .object({
    title: z.string().trim().min(3, 'Enter a job title.'),
    description: z.string().trim().min(20, 'Describe the role (at least 20 characters).'),
    departmentId: z.string().min(1, 'Choose a department.'),
    locationId: z.string(),
    employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACTOR', 'INTERN']),
    status: z.enum(['DRAFT', 'OPEN', 'CLOSED']),
    openings: z.coerce.number().int().min(1).max(100),
    closingDate: z.string(),
    salaryMin: z.string().regex(/^$|^\d+$/, 'Whole number'),
    salaryMax: z.string().regex(/^$|^\d+$/, 'Whole number'),
  })
  .refine((v) => !v.salaryMin || !v.salaryMax || Number(v.salaryMin) <= Number(v.salaryMax), {
    path: ['salaryMax'],
    message: 'Maximum must be greater than minimum.',
  });
