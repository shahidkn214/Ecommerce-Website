import 'server-only';
import { BRAND_CONFIG } from '@/lib/constants';

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SendEmailResult {
  status: 'sent' | 'mocked' | 'skipped' | 'failed';
  provider: string;
  messageId?: string;
  reason?: string;
}

export function getEmailBrandName(): string {
  return process.env.EMAIL_BRAND_NAME?.trim() || BRAND_CONFIG.name;
}

export interface EmailProviderStatus {
  provider: string;
  status: 'configured' | 'mock' | 'unconfigured';
  apiKeyConfigured: boolean;
  fromAddressConfigured: boolean;
  senderBrandName: string;
  statusNote: string;
}

/**
 * Safe server-only status summary of transactional email configuration.
 * Never exposes API keys or secret values.
 */
export function getEmailProviderStatus(): EmailProviderStatus {
  const provider = (process.env.EMAIL_PROVIDER || 'disabled').trim().toLowerCase();
  const apiKeyConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
  const fromAddressConfigured = Boolean(process.env.EMAIL_FROM_ADDRESS?.trim());
  const senderBrandName = getEmailBrandName();

  if (provider === 'mock') {
    return {
      provider: 'mock',
      status: 'mock',
      apiKeyConfigured,
      fromAddressConfigured,
      senderBrandName,
      statusNote: 'Mock mode active for safe testing. Real customer emails are not sent.',
    };
  }

  if (provider === 'resend' && apiKeyConfigured && fromAddressConfigured) {
    return {
      provider: 'resend',
      status: 'configured',
      apiKeyConfigured,
      fromAddressConfigured,
      senderBrandName,
      statusNote: 'Resend provider variables are configured on the server.',
    };
  }

  return {
    provider,
    status: 'unconfigured',
    apiKeyConfigured,
    fromAddressConfigured,
    senderBrandName,
    statusNote:
      'Transactional email delivery is not configured yet. Configure EMAIL_PROVIDER, RESEND_API_KEY, and EMAIL_FROM_ADDRESS after domain verification.',
  };
}

/**
 * Server-only transactional email provider abstraction.
 * - Never sends real emails unless EMAIL_PROVIDER='resend' AND RESEND_API_KEY + EMAIL_FROM_ADDRESS are configured.
 * - Supports EMAIL_PROVIDER='mock' for safe development testing without external delivery.
 */
export async function sendTransactionalEmail(
  input: SendEmailInput
): Promise<SendEmailResult> {
  const provider = (process.env.EMAIL_PROVIDER || 'disabled').toLowerCase();
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromAddress = process.env.EMAIL_FROM_ADDRESS?.trim();
  const brandName = getEmailBrandName();

  if (provider === 'mock') {
    return {
      status: 'mocked',
      provider: 'mock',
      messageId: `mock-${Date.now()}`,
      reason: 'Mock email delivery mode active (no real email dispatched).',
    };
  }

  if (provider !== 'resend' || !apiKey || !fromAddress) {
    return {
      status: 'skipped',
      provider,
      reason: 'Transactional email provider or verified sender domain is not configured.',
    };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${brandName} <${fromAddress}>`,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });

    if (!res.ok) {
      return {
        status: 'failed',
        provider: 'resend',
        reason: `Provider returned HTTP ${res.status}`,
      };
    }

    const json = (await res.json().catch(() => null)) as { id?: string } | null;
    return {
      status: 'sent',
      provider: 'resend',
      messageId: json?.id,
    };
  } catch {
    return {
      status: 'failed',
      provider: 'resend',
      reason: 'Network error communicating with email provider.',
    };
  }
}
