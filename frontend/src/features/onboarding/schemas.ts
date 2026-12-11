import { z } from 'zod';

/**
 * Client-side schemas for the ten onboarding steps. They mirror
 * Drupal's OnboardingValidator, which remains the authority.
 */
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date.');
const phone = z
  .string()
  .trim()
  .regex(/^[0-9 +().-]{7,20}$/, 'Enter a valid phone number.');
const sixteenYearsAgo = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 16);
  return d.toISOString().slice(0, 10);
};

export const STEP_TITLES = [
  'Personal information',
  'Contact information',
  'Employment information',
  'Education & employment history',
  'Dependents',
  'Benefits enrollment',
  'IT equipment',
  'Document uploads',
  'Certification & acknowledgment',
  'Review & submit',
] as const;

export const step1Schema = z.object({
  firstName: z.string().trim().min(1, 'First name is required.'),
  lastName: z.string().trim().min(1, 'Last name is required.'),
  preferredName: z.string().optional(),
  dateOfBirth: isoDate.refine((v) => v <= sixteenYearsAgo(), 'Employees must be at least 16 years old.'),
  maritalStatus: z.enum(['single', 'married', 'domestic_partnership', 'divorced', 'widowed'], {
    message: 'Choose an option.',
  }),
});

export const step2Schema = z
  .object({
    email: z.string().trim().email('Enter a valid email address.'),
    phone,
    addressLine1: z.string().trim().min(1, 'Address is required.'),
    addressLine2: z.string().optional(),
    city: z.string().trim().min(1, 'City is required.'),
    state: z.string().trim().min(1, 'State / region is required.'),
    postalCode: z.string().trim().min(1, 'Postal code is required.'),
    country: z.enum(['US', 'CA', 'GB', 'OTHER'], { message: 'Choose a country.' }),
    emergencyContactName: z.string().trim().min(1, 'Emergency contact is required.'),
    emergencyContactPhone: phone,
  })
  .refine((v) => v.country !== 'US' || /^\d{5}(-\d{4})?$/.test(v.postalCode), {
    path: ['postalCode'],
    message: 'Enter a valid US ZIP code.',
  });

export const step3Schema = z
  .object({
    departmentId: z.string().min(1, 'Choose a department.'),
    positionId: z.string().min(1, 'Choose a position.'),
    startDate: isoDate,
    employmentType: z.enum(['full_time', 'part_time', 'contractor', 'intern']),
    workArrangement: z.enum(['onsite', 'hybrid', 'remote'], { message: 'Choose a work arrangement.' }),
    locationId: z.string().optional(),
  })
  .refine((v) => v.workArrangement === 'remote' || !!v.locationId, {
    path: ['locationId'],
    message: 'Choose an office location for on-site or hybrid work.',
  });

const year = z.string().regex(/^$|^(19[5-9]\d|20\d{2})$/, 'Enter a realistic year.');

export const step4Schema = z.object({
  education: z
    .array(
      z.object({
        institution: z.string().trim().min(1, 'Required.'),
        degree: z.string().trim().min(1, 'Required.'),
        fieldOfStudy: z.string().optional(),
        graduationYear: year,
      }),
    )
    .min(1, 'Add at least one education entry.'),
  employment: z.array(
    z
      .object({
        employer: z.string().trim().min(1, 'Required.'),
        title: z.string().trim().min(1, 'Required.'),
        startDate: isoDate,
        endDate: z.string().optional(),
      })
      .refine((r) => !r.endDate || r.endDate >= r.startDate, {
        path: ['endDate'],
        message: 'End date must be after start date.',
      }),
  ),
});

export const step5Schema = z
  .object({
    hasDependents: z.boolean({ message: 'Please answer this question.' }),
    dependents: z.array(
      z.object({
        name: z.string().trim().min(1, 'Required.'),
        relationship: z.enum(['spouse', 'partner', 'child', 'other'], { message: 'Choose a relationship.' }),
        dateOfBirth: isoDate,
      }),
    ),
  })
  .refine((v) => !v.hasDependents || v.dependents.length > 0, {
    path: ['dependents'],
    message: 'Add at least one dependent.',
  });

export const step6Schema = z
  .object({
    waiveMedical: z.boolean(),
    medicalPlanId: z.string().optional(),
    dentalPlanId: z.string().optional(),
    visionPlanId: z.string().optional(),
    retirementContributionPct: z.coerce.number().min(0, 'Minimum 0%.').max(15, 'Maximum 15%.'),
  })
  .refine((v) => v.waiveMedical || !!v.medicalPlanId, {
    path: ['medicalPlanId'],
    message: 'Choose a medical plan or waive coverage.',
  });

export const step7Schema = z
  .object({
    laptop: z.enum(['macbook_pro', 'windows', 'linux'], { message: 'Choose a laptop.' }),
    monitor: z.boolean(),
    headset: z.boolean(),
    needsAccessibilityEquipment: z.boolean(),
    accessibilityDetails: z.string().optional(),
    softwareRequests: z.string().optional(),
  })
  .refine((v) => !v.needsAccessibilityEquipment || !!v.accessibilityDetails?.trim(), {
    path: ['accessibilityDetails'],
    message: 'Describe the equipment you need.',
  });

const fileRef = z.object({ id: z.string(), name: z.string(), size: z.number(), mimeType: z.string() });

export const step8Schema = z.object({
  identification: fileRef.nullable().refine((v) => v !== null, 'Upload a photo ID.'),
  taxForm: fileRef.nullable().refine((v) => v !== null, 'Upload your W-4 tax form.'),
  certification: fileRef.nullable().optional(),
});

export function step9Schema(expectedName: string) {
  const mustAccept = z.literal(true, { message: 'You must acknowledge this statement.' });
  return z
    .object({
      policiesAcknowledged: mustAccept,
      codeOfConductAcknowledged: mustAccept,
      informationAccurate: mustAccept,
      signature: z.string().trim().min(1, 'Type your full name to sign.'),
    })
    .refine((v) => !expectedName || v.signature.trim().toLowerCase() === expectedName.toLowerCase(), {
      path: ['signature'],
      message: `The signature must match your legal name: ${expectedName}.`,
    });
}

/** Step 8 is stored with file ids flattened for the server validator. */
export function step8ToServer(values: z.infer<typeof step8Schema>) {
  return {
    ...values,
    identificationFileId: values.identification?.id ?? '',
    taxFormFileId: values.taxForm?.id ?? '',
    certificationFileId: values.certification?.id ?? '',
  };
}

export type StepData = Record<string, unknown>;
export type OnboardingData = Record<string, StepData>;
