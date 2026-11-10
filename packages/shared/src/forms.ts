// packages/shared/src/forms.ts
import { z } from 'zod';

export const FormFieldTypeSchema = z.enum([
  'text',
  'email',
  'phone',
  'textarea',
  'number',
  'select',
  'multi-select',
  'radio',
  'checkbox',
  'checkbox-group',
  'date',
  'file',
  'hidden',
  'consent',
  'heading',
  'divider',
]);
export type FormFieldType = z.infer<typeof FormFieldTypeSchema>;

export const FormFieldValidationSchema = z.object({
  min: z.number().optional(),
  max: z.number().optional(),
  pattern: z.string().optional(),
  allowedTypes: z.array(z.string()).optional(), // e.g. ['application/pdf', 'image/*']
  maxSizeMb: z.number().optional(), // e.g. 5
});
export type FormFieldValidation = z.infer<typeof FormFieldValidationSchema>;

export const FormFieldOptionSchema = z.object({
  label: z.string(),
  value: z.string(),
});
export type FormFieldOption = z.infer<typeof FormFieldOptionSchema>;

export const FormFieldConditionalSchema = z.object({
  field: z.string(),
  equals: z.union([z.string(), z.boolean(), z.number()]),
});
export type FormFieldConditional = z.infer<typeof FormFieldConditionalSchema>;

export const FormFieldSchema = z.object({
  name: z.string(),
  label: z.string(),
  type: FormFieldTypeSchema,
  placeholder: z.string().optional(),
  help: z.string().optional(),
  required: z.boolean().default(false),
  width: z.enum(['full', 'half']).default('full'),
  validation: FormFieldValidationSchema.optional(),
  options: z.array(FormFieldOptionSchema).optional(),
  conditional: FormFieldConditionalSchema.optional(),
});
export type FormField = z.infer<typeof FormFieldSchema>;

export const FormStepSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  fieldNames: z.array(z.string()),
});
export type FormStep = z.infer<typeof FormStepSchema>;

export const FormRecipientRuleSchema = z.object({
  field: z.string(),
  value: z.string(),
  emails: z.array(z.string().email()),
});
export type FormRecipientRule = z.infer<typeof FormRecipientRuleSchema>;

export const FormAutoReplySchema = z.object({
  enabled: z.boolean().default(false),
  subject: z.string().default('Thank you for contacting us'),
  body: z.string().default('Hi {{name}},\n\nThank you for reaching out. A specialist from our team will get in touch shortly.'),
});
export type FormAutoReply = z.infer<typeof FormAutoReplySchema>;

export const FormSettingsSchema = z.object({
  multiStep: z.array(FormStepSchema).optional(),
  recipients: z.array(z.string().email()).default([]),
  recipientRules: z.array(FormRecipientRuleSchema).optional(),
  subject: z.string().default('New Website Submission: {{formName}}'),
  autoReply: FormAutoReplySchema.optional(),
  successMessage: z.string().default('Thank you! Your submission has been received.'),
  redirectUrl: z.string().optional(),
  captcha: z.enum(['none', 'recaptcha-v3', 'turnstile']).default('none'),
  storeSubmissions: z.boolean().default(true),
  webhookUrl: z.string().url().optional().or(z.literal('')),
});
export type FormSettings = z.infer<typeof FormSettingsSchema>;

export const FormSubmissionStatusSchema = z.enum([
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'CLOSED',
  'SPAM',
]);
export type FormSubmissionStatus = z.infer<typeof FormSubmissionStatusSchema>;

export const JobApplicationStatusSchema = z.enum([
  'NEW',
  'SHORTLISTED',
  'INTERVIEW',
  'OFFERED',
  'REJECTED',
]);
export type JobApplicationStatus = z.infer<typeof JobApplicationStatusSchema>;

export const LeadPopupTriggerSchema = z.enum(['exit-intent', 'scroll', 'time']);
export type LeadPopupTrigger = z.infer<typeof LeadPopupTriggerSchema>;

export const LeadPopupFrequencySchema = z.enum(['once_session', 'every_7_days', 'always']);
export type LeadPopupFrequency = z.infer<typeof LeadPopupFrequencySchema>;

export const LeadPopupConfigSchema = z.object({
  enabled: z.boolean().default(false),
  trigger: LeadPopupTriggerSchema.default('exit-intent'),
  triggerValue: z.number().default(10), // e.g. 10s or 50% scroll
  formKey: z.string().default('callback'),
  title: z.string().default('Accelerate Your Digital Transformation'),
  subtitle: z.string().default('Speak directly with our enterprise solution architects today.'),
  badge: z.string().optional(),
  frequency: LeadPopupFrequencySchema.default('once_session'),
});
export type LeadPopupConfig = z.infer<typeof LeadPopupConfigSchema>;

