import { z } from 'zod';

export const MESSAGE_MIN_LENGTH = 10;
export const MESSAGE_MAX_LENGTH = 5000;
export const EMAIL_SUBJECT_MAX_LENGTH = 300;
export const EMAIL_SENDER_MAX_LENGTH = 254;
export const EMAIL_BODY_MIN_LENGTH = 10;
export const EMAIL_BODY_MAX_LENGTH = 10000;
export const URL_MAX_LENGTH = 2048;
export const ASSISTANT_MESSAGE_MAX_LENGTH = 2000;

const languageField = z.enum(['en', 'hi', 'hinglish']).optional().default('en');

export const analyzeMessageSchema = z.object({
  content: z
    .string({ required_error: 'Message content is required.' })
    .trim()
    .min(
      MESSAGE_MIN_LENGTH,
      `Message content must be at least ${MESSAGE_MIN_LENGTH} characters.`
    )
    .max(
      MESSAGE_MAX_LENGTH,
      `Message content must not exceed ${MESSAGE_MAX_LENGTH} characters.`
    ),
  language: languageField,
});

export const analyzeEmailSchema = z
  .object({
    subject: z
      .string()
      .trim()
      .max(
        EMAIL_SUBJECT_MAX_LENGTH,
        `Email subject must not exceed ${EMAIL_SUBJECT_MAX_LENGTH} characters.`
      )
      .optional()
      .default(''),
    sender: z
      .string()
      .trim()
      .max(
        EMAIL_SENDER_MAX_LENGTH,
        `Sender address must not exceed ${EMAIL_SENDER_MAX_LENGTH} characters.`
      )
      .optional()
      .default('')
      .refine(
        (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
        'Sender must be a valid email address.'
      ),
    body: z
      .string({ required_error: 'Email body is required.' })
      .trim()
      .min(
        EMAIL_BODY_MIN_LENGTH,
        `Email body must be at least ${EMAIL_BODY_MIN_LENGTH} characters.`
      )
      .max(
        EMAIL_BODY_MAX_LENGTH,
        `Email body must not exceed ${EMAIL_BODY_MAX_LENGTH} characters.`
      ),
    language: languageField,
  })
  .refine((data) => Boolean(data.subject || data.sender || data.body), {
    message: 'Email content is required.',
  });

export const analyzeUrlSchema = z.object({
  url: z
    .string({ required_error: 'Website URL is required.' })
    .trim()
    .min(4, 'Please enter a valid website URL.')
    .max(URL_MAX_LENGTH, `Website URL must not exceed ${URL_MAX_LENGTH} characters.`),
  language: languageField,
});

export const assistantChatSchema = z.object({
  message: z
    .string({ required_error: 'Message is required.' })
    .trim()
    .min(2, 'Please enter a question or message for the AI Safety Assistant.')
    .max(
      ASSISTANT_MESSAGE_MAX_LENGTH,
      `Message must not exceed ${ASSISTANT_MESSAGE_MAX_LENGTH} characters.`
    ),
  conversationId: z.string().trim().max(100).optional().default(''),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(10)
    .optional()
    .default([]),
  language: languageField,
});
