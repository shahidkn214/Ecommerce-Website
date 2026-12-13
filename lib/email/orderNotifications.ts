import 'server-only';
import {
  buildDeliveryConfirmationEmail,
  buildOrderConfirmationEmail,
  type DeliveryConfirmationEmailData,
  type OrderConfirmationEmailData,
} from './templates';
import {
  getEmailBrandName,
  sendTransactionalEmail,
  type SendEmailResult,
} from './provider';

// Process-local deduplication guards to prevent duplicate notifications
const sentConfirmationOrders = new Set<string>();
const sentDeliveryOrders = new Set<string>();

function isValidEmailAddress(email: string | null | undefined): email is string {
  if (!email) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export async function triggerOrderConfirmationEmail(params: {
  orderId: string;
  recipientEmail: string | null | undefined;
  payload: Omit<OrderConfirmationEmailData, 'brandName'>;
}): Promise<SendEmailResult> {
  if (sentConfirmationOrders.has(params.orderId)) {
    return {
      status: 'skipped',
      provider: process.env.EMAIL_PROVIDER || 'disabled',
      reason: 'Duplicate order confirmation prevented.',
    };
  }

  if (!isValidEmailAddress(params.recipientEmail)) {
    return {
      status: 'skipped',
      provider: process.env.EMAIL_PROVIDER || 'disabled',
      reason: 'No valid recipient email on stored order record.',
    };
  }

  const template = buildOrderConfirmationEmail({
    brandName: getEmailBrandName(),
    ...params.payload,
  });

  const result = await sendTransactionalEmail({
    to: params.recipientEmail.trim(),
    subject: template.subject,
    html: template.html,
    text: template.text,
  });

  if (result.status === 'sent' || result.status === 'mocked') {
    sentConfirmationOrders.add(params.orderId);
  } else if (result.status === 'failed') {
    console.warn(`[Email] Order confirmation failed for orderNumber=${params.payload.orderNumber}: ${result.reason}`);
  }

  return result;
}

export async function triggerDeliveryConfirmationEmail(params: {
  orderId: string;
  previousStatus: string;
  newStatus: string;
  recipientEmail: string | null | undefined;
  payload: Omit<DeliveryConfirmationEmailData, 'brandName'>;
}): Promise<SendEmailResult> {
  if (params.newStatus !== 'DELIVERED' || params.previousStatus === 'DELIVERED') {
    return {
      status: 'skipped',
      provider: process.env.EMAIL_PROVIDER || 'disabled',
      reason: 'Order did not transition into DELIVERED.',
    };
  }

  if (sentDeliveryOrders.has(params.orderId)) {
    return {
      status: 'skipped',
      provider: process.env.EMAIL_PROVIDER || 'disabled',
      reason: 'Duplicate delivery notification prevented.',
    };
  }

  if (!isValidEmailAddress(params.recipientEmail)) {
    return {
      status: 'skipped',
      provider: process.env.EMAIL_PROVIDER || 'disabled',
      reason: 'No valid recipient email on stored order record.',
    };
  }

  const template = buildDeliveryConfirmationEmail({
    brandName: getEmailBrandName(),
    ...params.payload,
  });

  const result = await sendTransactionalEmail({
    to: params.recipientEmail.trim(),
    subject: template.subject,
    html: template.html,
    text: template.text,
  });

  if (result.status === 'sent' || result.status === 'mocked') {
    sentDeliveryOrders.add(params.orderId);
  } else if (result.status === 'failed') {
    console.warn(`[Email] Delivery confirmation failed for orderNumber=${params.payload.orderNumber}: ${result.reason}`);
  }

  return result;
}
