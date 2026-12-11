import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date.');

/** Client-side validation for the employee form (Drupal re-validates). */
export const employeeSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required.').max(64),
  lastName: z.string().trim().min(1, 'Last name is required.').max(64),
  email: z.string().trim().email('Enter a valid email address.'),
  phone: z
    .string()
    .trim()
    .regex(/^$|^[0-9 +().-]{7,20}$/, 'Enter a valid phone number.'),
  dateOfBirth: z.union([z.literal(''), isoDate]),
  gender: z.string().max(32),
  hireDate: isoDate,
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACTOR', 'INTERN']),
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'INACTIVE']),
  departmentId: z.string().min(1, 'Choose a department.'),
  positionId: z.string().min(1, 'Choose a position.'),
  locationId: z.string(),
  managerId: z.string(),
  salary: z.string().regex(/^$|^\d+(\.\d{1,2})?$/, 'Enter a positive amount.'),
});

export type EmployeeFormValues = z.infer<typeof employeeSchema>;

export const emptyEmployee: EmployeeFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  gender: '',
  hireDate: '',
  employmentType: 'FULL_TIME',
  status: 'ACTIVE',
  departmentId: '',
  positionId: '',
  locationId: '',
  managerId: '',
  salary: '',
};

/** Maps Drupal field names in validation errors to form field names. */
export const SERVER_FIELD_MAP: Record<string, keyof EmployeeFormValues> = {
  first_name: 'firstName',
  last_name: 'lastName',
  email: 'email',
  phone: 'phone',
  date_of_birth: 'dateOfBirth',
  hire_date: 'hireDate',
  department: 'departmentId',
  position: 'positionId',
  location: 'locationId',
  manager: 'managerId',
  salary: 'salary',
};
