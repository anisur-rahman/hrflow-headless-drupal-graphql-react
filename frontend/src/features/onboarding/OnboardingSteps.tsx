import { useEffect, useMemo } from 'react';
import {
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type FieldValues,
  type UseFormReturn,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodType } from 'zod';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Grid,
  IconButton,
  Radio,
  RadioGroup,
  Stack,
  Typography,
} from '@mui/material';
import { Controller } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import type { OnboardingOptionsQuery } from '@/graphql/generated/graphql';
import { FormSelect, FormTextField } from '@/components/forms/FormFields';
import { FileUpload } from '@/components/upload/FileUpload';
import { formatCurrency, humanize } from '@/utils/format';
import {
  step1Schema,
  step2Schema,
  step3Schema,
  step4Schema,
  step5Schema,
  step6Schema,
  step7Schema,
  step8Schema,
  step9Schema,
  type StepData,
} from './schemas';

export interface StepProps {
  defaults: StepData;
  options?: OnboardingOptionsQuery;
  expectedName: string;
  serverErrors: Record<string, string>;
  /** Registers the form so the wizard can validate / read it. */
  onReady: (form: UseFormReturn<FieldValues>) => void;
}

/** Shared form setup: schema resolver + server errors + registration. */
function useStepForm(schema: ZodType<FieldValues>, defaults: StepData, props: StepProps) {
  const form = useForm<FieldValues>({
    resolver: zodResolver(schema as never),
    defaultValues: defaults,
    mode: 'onTouched',
  });
  const { onReady, serverErrors } = props;
  useEffect(() => onReady(form), [form, onReady]);
  useEffect(() => {
    Object.entries(serverErrors).forEach(([path, message]) => form.setError(path, { message }));
  }, [serverErrors, form]);
  return form;
}

function CheckboxField({
  control,
  name,
  label,
}: {
  control: Control<FieldValues>;
  name: string;
  label: string;
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <FormControl error={!!fieldState.error}>
          <FormControlLabel
            control={
              <Checkbox
                checked={!!field.value}
                onChange={(e) => field.onChange(e.target.checked)}
                onBlur={field.onBlur}
              />
            }
            label={label}
          />
          {fieldState.error && <FormHelperText>{fieldState.error.message}</FormHelperText>}
        </FormControl>
      )}
    />
  );
}

function YesNo({ control, name, label }: { control: Control<FieldValues>; name: string; label: string }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <FormControl error={!!fieldState.error}>
          <FormLabel id={`${name}-label`}>{label}</FormLabel>
          <RadioGroup
            row
            aria-labelledby={`${name}-label`}
            value={field.value === undefined ? '' : String(field.value)}
            onChange={(e) => field.onChange(e.target.value === 'true')}
          >
            <FormControlLabel value="true" control={<Radio />} label="Yes" />
            <FormControlLabel value="false" control={<Radio />} label="No" />
          </RadioGroup>
          {fieldState.error && <FormHelperText>{fieldState.error.message}</FormHelperText>}
        </FormControl>
      )}
    />
  );
}

export function Step1(props: StepProps) {
  const { control } = useStepForm(
    step1Schema,
    { firstName: '', lastName: '', preferredName: '', dateOfBirth: '', maritalStatus: '', ...props.defaults },
    props,
  );
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormTextField
          control={control}
          name="firstName"
          label="Legal first name"
          required
          autoComplete="given-name"
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormTextField
          control={control}
          name="lastName"
          label="Legal last name"
          required
          autoComplete="family-name"
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormTextField control={control} name="preferredName" label="Preferred name (optional)" />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormTextField
          control={control}
          name="dateOfBirth"
          label="Date of birth"
          type="date"
          required
          autoComplete="bday"
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormSelect
          control={control}
          name="maritalStatus"
          label="Marital status"
          required
          options={['single', 'married', 'domestic_partnership', 'divorced', 'widowed'].map((v) => ({
            value: v,
            label: humanize(v),
          }))}
        />
      </Grid>
    </Grid>
  );
}

export function Step2(props: StepProps) {
  const { control } = useStepForm(
    step2Schema,
    {
      email: '',
      phone: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'US',
      emergencyContactName: '',
      emergencyContactPhone: '',
      ...props.defaults,
    },
    props,
  );
  const country = useWatch({ control, name: 'country' });
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormTextField
          control={control}
          name="email"
          label="Personal email"
          type="email"
          required
          autoComplete="email"
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormTextField
          control={control}
          name="phone"
          label="Mobile phone"
          type="tel"
          required
          autoComplete="tel"
        />
      </Grid>
      <Grid size={12}>
        <FormTextField
          control={control}
          name="addressLine1"
          label="Street address"
          required
          autoComplete="address-line1"
        />
      </Grid>
      <Grid size={12}>
        <FormTextField
          control={control}
          name="addressLine2"
          label="Apartment, suite (optional)"
          autoComplete="address-line2"
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 4 }}>
        <FormTextField control={control} name="city" label="City" required autoComplete="address-level2" />
      </Grid>
      <Grid size={{ xs: 6, sm: 4 }}>
        <FormTextField
          control={control}
          name="state"
          label={country === 'US' ? 'State' : 'State / region'}
          required
          autoComplete="address-level1"
        />
      </Grid>
      <Grid size={{ xs: 6, sm: 4 }}>
        <FormTextField
          control={control}
          name="postalCode"
          label={country === 'US' ? 'ZIP code' : 'Postal code'}
          required
          autoComplete="postal-code"
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormSelect
          control={control}
          name="country"
          label="Country"
          options={[
            { value: 'US', label: 'United States' },
            { value: 'CA', label: 'Canada' },
            { value: 'GB', label: 'United Kingdom' },
            { value: 'OTHER', label: 'Other' },
          ]}
        />
      </Grid>
      <Grid size={12}>
        <Typography variant="h4" component="h3" sx={{ mt: 1 }}>
          Emergency contact
        </Typography>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormTextField control={control} name="emergencyContactName" label="Name" required />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormTextField control={control} name="emergencyContactPhone" label="Phone" type="tel" required />
      </Grid>
    </Grid>
  );
}

export function Step3(props: StepProps) {
  const { control, setValue } = useStepForm(
    step3Schema,
    {
      departmentId: '',
      positionId: '',
      startDate: '',
      employmentType: 'full_time',
      workArrangement: '',
      locationId: '',
      ...props.defaults,
    },
    props,
  );
  const departmentId = useWatch({ control, name: 'departmentId' });
  const arrangement = useWatch({ control, name: 'workArrangement' });
  const positions = useMemo(
    () => (props.options?.positions ?? []).filter((p) => p.department?.id === departmentId),
    [props.options, departmentId],
  );
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormSelect
          control={control}
          name="departmentId"
          label="Department"
          required
          options={(props.options?.departments ?? []).map((d) => ({ value: d.id, label: d.name }))}
          onChange={(e) => {
            setValue('departmentId', e.target.value, { shouldValidate: true });
            setValue('positionId', '');
          }}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormSelect
          control={control}
          name="positionId"
          label="Position"
          required
          disabled={!departmentId}
          helperText={!departmentId ? 'Choose a department first.' : undefined}
          options={positions.map((p) => ({ value: p.id, label: p.title }))}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormTextField control={control} name="startDate" label="Start date" type="date" required />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormSelect
          control={control}
          name="employmentType"
          label="Employment type"
          options={['full_time', 'part_time', 'contractor', 'intern'].map((v) => ({
            value: v,
            label: humanize(v),
          }))}
        />
      </Grid>
      <Grid size={12}>
        <Controller
          name="workArrangement"
          control={control}
          render={({ field, fieldState }) => (
            <FormControl error={!!fieldState.error}>
              <FormLabel id="arrangement-label">Work arrangement</FormLabel>
              <RadioGroup row aria-labelledby="arrangement-label" {...field}>
                <FormControlLabel value="onsite" control={<Radio />} label="On-site" />
                <FormControlLabel value="hybrid" control={<Radio />} label="Hybrid" />
                <FormControlLabel value="remote" control={<Radio />} label="Remote" />
              </RadioGroup>
              {fieldState.error && <FormHelperText>{fieldState.error.message}</FormHelperText>}
            </FormControl>
          )}
        />
      </Grid>
      {arrangement && arrangement !== 'remote' && (
        <Grid size={{ xs: 12, sm: 6 }}>
          <FormSelect
            control={control}
            name="locationId"
            label="Office location"
            required
            options={(props.options?.locations ?? []).map((l) => ({ value: l.id, label: l.name }))}
          />
        </Grid>
      )}
    </Grid>
  );
}

export function Step4(props: StepProps) {
  const { control } = useStepForm(
    step4Schema,
    {
      education: [{ institution: '', degree: '', fieldOfStudy: '', graduationYear: '' }],
      employment: [],
      ...props.defaults,
    },
    props,
  );
  const education = useFieldArray({ control, name: 'education' });
  const employment = useFieldArray({ control, name: 'employment' });
  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4" component="h3" sx={{ mb: 1 }}>
          Education
        </Typography>
        {education.fields.map((f, i) => (
          <Card key={f.id} sx={{ mb: 1.5 }}>
            <CardContent>
              <Grid container spacing={2} sx={{ alignItems: 'center' }}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <FormTextField
                    control={control}
                    name={`education.${i}.institution`}
                    label="Institution"
                    required
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <FormTextField control={control} name={`education.${i}.degree`} label="Degree" required />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <FormTextField
                    control={control}
                    name={`education.${i}.fieldOfStudy`}
                    label="Field of study"
                  />
                </Grid>
                <Grid size={{ xs: 9, sm: 1.5 }}>
                  <FormTextField
                    control={control}
                    name={`education.${i}.graduationYear`}
                    label="Year"
                    inputMode="numeric"
                  />
                </Grid>
                <Grid size={{ xs: 3, sm: 0.5 }}>
                  <IconButton
                    onClick={() => education.remove(i)}
                    disabled={education.fields.length === 1}
                    aria-label={`Remove education entry ${i + 1}`}
                  >
                    <Trash2 size={18} />
                  </IconButton>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        ))}
        <Button
          startIcon={<Plus size={16} />}
          onClick={() =>
            education.append({ institution: '', degree: '', fieldOfStudy: '', graduationYear: '' })
          }
        >
          Add education
        </Button>
      </Box>
      <Box>
        <Typography variant="h4" component="h3" sx={{ mb: 1 }}>
          Previous employment (optional)
        </Typography>
        {employment.fields.map((f, i) => (
          <Card key={f.id} sx={{ mb: 1.5 }}>
            <CardContent>
              <Grid container spacing={2} sx={{ alignItems: 'center' }}>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <FormTextField
                    control={control}
                    name={`employment.${i}.employer`}
                    label="Employer"
                    required
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <FormTextField
                    control={control}
                    name={`employment.${i}.title`}
                    label="Job title"
                    required
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 2.75 }}>
                  <FormTextField
                    control={control}
                    name={`employment.${i}.startDate`}
                    label="Start"
                    type="date"
                    required
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 2.75 }}>
                  <FormTextField control={control} name={`employment.${i}.endDate`} label="End" type="date" />
                </Grid>
                <Grid size={{ xs: 12, sm: 0.5 }}>
                  <IconButton
                    onClick={() => employment.remove(i)}
                    aria-label={`Remove employment entry ${i + 1}`}
                  >
                    <Trash2 size={18} />
                  </IconButton>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        ))}
        <Button
          startIcon={<Plus size={16} />}
          onClick={() => employment.append({ employer: '', title: '', startDate: '', endDate: '' })}
        >
          Add employment
        </Button>
      </Box>
    </Stack>
  );
}

export function Step5(props: StepProps) {
  const { control, formState } = useStepForm(
    step5Schema,
    { hasDependents: undefined, dependents: [], ...props.defaults },
    props,
  );
  const has = useWatch({ control, name: 'hasDependents' });
  const dependents = useFieldArray({ control, name: 'dependents' });
  const listError = (formState.errors.dependents as { message?: string } | undefined)?.message;
  return (
    <Stack spacing={2}>
      <YesNo
        control={control}
        name="hasDependents"
        label="Do you have dependents to cover under company benefits?"
      />
      {has === true && (
        <Box>
          {dependents.fields.map((f, i) => (
            <Card key={f.id} sx={{ mb: 1.5 }}>
              <CardContent>
                <Grid container spacing={2} sx={{ alignItems: 'center' }}>
                  <Grid size={{ xs: 12, sm: 4.5 }}>
                    <FormTextField
                      control={control}
                      name={`dependents.${i}.name`}
                      label="Full name"
                      required
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3.5 }}>
                    <FormSelect
                      control={control}
                      name={`dependents.${i}.relationship`}
                      label="Relationship"
                      required
                      options={['spouse', 'partner', 'child', 'other'].map((v) => ({
                        value: v,
                        label: humanize(v),
                      }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 9, sm: 3.5 }}>
                    <FormTextField
                      control={control}
                      name={`dependents.${i}.dateOfBirth`}
                      label="Date of birth"
                      type="date"
                      required
                    />
                  </Grid>
                  <Grid size={{ xs: 3, sm: 0.5 }}>
                    <IconButton onClick={() => dependents.remove(i)} aria-label={`Remove dependent ${i + 1}`}>
                      <Trash2 size={18} />
                    </IconButton>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          ))}
          {listError && (
            <Alert severity="error" sx={{ mb: 1 }}>
              {listError}
            </Alert>
          )}
          <Button
            startIcon={<Plus size={16} />}
            onClick={() => dependents.append({ name: '', relationship: '', dateOfBirth: '' })}
          >
            Add dependent
          </Button>
        </Box>
      )}
    </Stack>
  );
}

export function Step6(props: StepProps) {
  const { control } = useStepForm(
    step6Schema,
    {
      waiveMedical: false,
      medicalPlanId: '',
      dentalPlanId: '',
      visionPlanId: '',
      retirementContributionPct: 5,
      ...props.defaults,
    },
    props,
  );
  const waive = useWatch({ control, name: 'waiveMedical' });
  const plans = props.options?.benefitsPlans ?? [];
  const opts = (type: string) =>
    plans
      .filter((p) => p.type === type)
      .map((p) => ({ value: p.id, label: `${p.name} – ${formatCurrency(p.employeeMonthlyCost)}/month` }));
  return (
    <Grid container spacing={2}>
      <Grid size={12}>
        <CheckboxField
          control={control}
          name="waiveMedical"
          label="I waive medical coverage (for example, covered by a spouse's plan)"
        />
      </Grid>
      {!waive && (
        <Grid size={{ xs: 12, sm: 6 }}>
          <FormSelect
            control={control}
            name="medicalPlanId"
            label="Medical plan"
            required
            options={opts('MEDICAL')}
          />
        </Grid>
      )}
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormSelect
          control={control}
          name="dentalPlanId"
          label="Dental plan"
          emptyLabel="No dental coverage"
          options={opts('DENTAL')}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormSelect
          control={control}
          name="visionPlanId"
          label="Vision plan"
          emptyLabel="No vision coverage"
          options={opts('VISION')}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormTextField
          control={control}
          name="retirementContributionPct"
          label="401(k) contribution (%)"
          type="number"
          slotProps={{ htmlInput: { min: 0, max: 15 } }}
          helperText="0–15% of salary"
        />
      </Grid>
    </Grid>
  );
}

export function Step7(props: StepProps) {
  const { control } = useStepForm(
    step7Schema,
    {
      laptop: '',
      monitor: false,
      headset: false,
      needsAccessibilityEquipment: false,
      accessibilityDetails: '',
      softwareRequests: '',
      ...props.defaults,
    },
    props,
  );
  const needs = useWatch({ control, name: 'needsAccessibilityEquipment' });
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormSelect
          control={control}
          name="laptop"
          label="Laptop"
          required
          options={[
            { value: 'macbook_pro', label: 'MacBook Pro' },
            { value: 'windows', label: 'Windows laptop' },
            { value: 'linux', label: 'Linux laptop' },
          ]}
        />
      </Grid>
      <Grid size={12}>
        <Stack>
          <CheckboxField control={control} name="monitor" label="External monitor" />
          <CheckboxField control={control} name="headset" label="Headset" />
          <CheckboxField
            control={control}
            name="needsAccessibilityEquipment"
            label="I need accessibility equipment or accommodations"
          />
        </Stack>
      </Grid>
      {needs && (
        <Grid size={12}>
          <FormTextField
            control={control}
            name="accessibilityDetails"
            label="Describe the equipment you need"
            multiline
            minRows={2}
            required
          />
        </Grid>
      )}
      <Grid size={12}>
        <FormTextField
          control={control}
          name="softwareRequests"
          label="Software requests (optional)"
          multiline
          minRows={2}
        />
      </Grid>
    </Grid>
  );
}

export function Step8(props: StepProps) {
  const { control } = useStepForm(
    step8Schema,
    { identification: null, taxForm: null, certification: null, ...props.defaults },
    props,
  );
  const fileField = (name: string, label: string, required: boolean) => (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <FileUpload
          label={label}
          value={field.value}
          onChange={(file) => field.onChange(file)}
          error={fieldState.error?.message}
          required={required}
        />
      )}
    />
  );
  return (
    <Stack spacing={2}>
      <Alert severity="info">
        Files are stored privately and only visible to you and authorized HR staff.
      </Alert>
      {fileField('identification', 'Government-issued photo ID', true)}
      {fileField('taxForm', 'W-4 tax withholding form', true)}
      {fileField('certification', 'Professional certification (optional)', false)}
    </Stack>
  );
}

export function Step9(props: StepProps) {
  const schema = useMemo(() => step9Schema(props.expectedName), [props.expectedName]);
  const { control } = useStepForm(
    schema,
    {
      policiesAcknowledged: false,
      codeOfConductAcknowledged: false,
      informationAccurate: false,
      signature: '',
      ...props.defaults,
    },
    props,
  );
  return (
    <Stack spacing={1.5}>
      <CheckboxField
        control={control}
        name="policiesAcknowledged"
        label="I have read the Employee Handbook and company policies."
      />
      <CheckboxField
        control={control}
        name="codeOfConductAcknowledged"
        label="I agree to follow the Code of Conduct."
      />
      <CheckboxField
        control={control}
        name="informationAccurate"
        label="I certify that the information I provided is true and complete."
      />
      <FormTextField
        control={control}
        name="signature"
        label="Electronic signature (type your full legal name)"
        required
        helperText={props.expectedName ? `Type: ${props.expectedName}` : undefined}
      />
    </Stack>
  );
}
