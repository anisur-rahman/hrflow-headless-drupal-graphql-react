import { z } from 'zod';

export const leaveRequestSchema = z
  .object({
    leaveType: z.enum(['ANNUAL', 'SICK', 'PERSONAL', 'UNPAID'], { message: 'Choose a leave type.' }),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a start date.'),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose an end date.'),
    reason: z.string().trim().max(500, 'Keep the reason under 500 characters.'),
  })
  .refine((v) => v.endDate >= v.startDate, {
    path: ['endDate'],
    message: 'End date must be on or after the start date.',
  })
  .refine((v) => v.startDate.slice(0, 4) === v.endDate.slice(0, 4), {
    path: ['endDate'],
    message: 'Split requests that cross a calendar year into two requests.',
  });

export type LeaveRequestValues = z.infer<typeof leaveRequestSchema>;
