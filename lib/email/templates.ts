export interface OrderEmailItem {
  productTitle: string;
  imageUrl?: string | null;
  sku: string;
  colorName: string;
  sizeValue: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderEmailShippingAddress {
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  stateProvince?: string | null;
  postalCode: string;
  countryCode: string;
}

export interface OrderConfirmationEmailData {
  brandName: string;
  customerName: string;
  orderNumber: string;
  orderDate: string;
  orderStatus: string;
  currencyCode: string;
  subtotalAmount: number;
  shippingAmount: number;
  totalAmount: number;
  shippingAddress: OrderEmailShippingAddress;
  items: OrderEmailItem[];
}

export interface DeliveryConfirmationEmailData {
  brandName: string;
  customerName: string;
  orderNumber: string;
  orderStatus: string;
  currencyCode: string;
  totalAmount: number;
  items: OrderEmailItem[];
  trackingNumber?: string | null;
  carrierName?: string | null;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(amount: number, currencyCode: string): string {
  const fixed = Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (currencyCode === 'USD') return `$${fixed}`;
  if (currencyCode === 'GBP') return `£${fixed}`;
  if (currencyCode === 'CAD') return `CA$${fixed}`;
  return `${currencyCode} ${fixed}`;
}

export function buildOrderConfirmationEmail(data: OrderConfirmationEmailData): {
  subject: string;
  html: string;
  text: string;
} {
  const subject = 'Your Order Has Been Received!';
  const brand = escapeHtml(data.brandName);
  const customer = escapeHtml(data.customerName || 'Valued Client');
  const orderNumber = escapeHtml(data.orderNumber);
  const orderDate = escapeHtml(data.orderDate);
  const orderStatus = escapeHtml(data.orderStatus);
  const currency = escapeHtml(data.currencyCode);

  const addr = data.shippingAddress;
  const addressLines = [
    addr.addressLine1,
    addr.addressLine2 || '',
    `${addr.city}${addr.stateProvince ? `, ${addr.stateProvince}` : ''} ${addr.postalCode}`,
    addr.countryCode,
  ].filter(Boolean);

  const itemsHtml = data.items
    .map((item) => {
      const imgTag = item.imageUrl
        ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.productTitle)}" width="64" height="64" style="width:64px;height:64px;object-fit:cover;border-radius:6px;border:1px solid #eaeaea;display:block;" />`
        : `<div style="width:64px;height:64px;background:#f7f7f7;border-radius:6px;border:1px solid #eaeaea;"></div>`;

      return `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #f0f0f0;vertical-align:top;width:76px;">
            ${imgTag}
          </td>
          <td style="padding:12px 10px;border-bottom:1px solid #f0f0f0;vertical-align:top;font-family:Inter,Arial,sans-serif;">
            <div style="font-size:14px;font-weight:600;color:#3e454c;">${escapeHtml(item.productTitle)}</div>
            <div style="font-size:12px;color:#6e757c;margin-top:3px;">SKU: ${escapeHtml(item.sku)}</div>
            <div style="font-size:12px;color:#6e757c;margin-top:2px;">Color: ${escapeHtml(item.colorName)} &bull; Size: ${escapeHtml(item.sizeValue)}</div>
            <div style="font-size:12px;color:#3e454c;margin-top:4px;">Qty: ${item.quantity} &times; ${formatMoney(item.unitPrice, data.currencyCode)}</div>
          </td>
          <td style="padding:12px 0;border-bottom:1px solid #f0f0f0;vertical-align:top;text-align:right;font-family:Inter,Arial,sans-serif;font-size:13px;font-weight:600;color:#3e454c;white-space:nowrap;">
            ${formatMoney(item.lineTotal, data.currencyCode)}
          </td>
        </tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${subject}</title></head>
<body style="margin:0;padding:24px;background-color:#f7f7f7;font-family:Inter,Arial,sans-serif;color:#3e454c;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #eaeaea;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="background:#3e454c;padding:24px 28px;text-align:center;">
        <div style="font-family:Georgia,serif;font-size:22px;letter-spacing:0.18em;text-transform:uppercase;color:#ffffff;">${brand}</div>
        <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#e5bc41;margin-top:6px;">Order Confirmation</div>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        <h1 style="margin:0 0 10px;font-family:Georgia,serif;font-size:22px;font-weight:normal;color:#3e454c;">${subject}</h1>
        <p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#6e757c;">
          Dear ${customer}, thank you for your order with ${brand}. Your order has been received successfully and is currently marked as <strong style="color:#3e454c;">${orderStatus}</strong>.
        </p>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f7;border:1px solid #eaeaea;border-radius:8px;padding:14px 16px;margin-bottom:20px;font-size:12px;">
          <tr>
            <td style="padding:3px 0;color:#6e757c;">Order Number:</td>
            <td style="padding:3px 0;text-align:right;font-weight:600;color:#3e454c;">${orderNumber}</td>
          </tr>
          <tr>
            <td style="padding:3px 0;color:#6e757c;">Order Date:</td>
            <td style="padding:3px 0;text-align:right;color:#3e454c;">${orderDate}</td>
          </tr>
          <tr>
            <td style="padding:3px 0;color:#6e757c;">Status:</td>
            <td style="padding:3px 0;text-align:right;font-weight:600;color:#3e454c;">${orderStatus}</td>
          </tr>
          <tr>
            <td style="padding:3px 0;color:#6e757c;">Currency:</td>
            <td style="padding:3px 0;text-align:right;color:#3e454c;">${currency}</td>
          </tr>
        </table>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
          ${itemsHtml}
        </table>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;margin-bottom:22px;">
          <tr>
            <td style="padding:4px 0;color:#6e757c;">Subtotal (${currency})</td>
            <td style="padding:4px 0;text-align:right;color:#3e454c;">${formatMoney(data.subtotalAmount, data.currencyCode)}</td>
          </tr>
          <tr>
            <td style="padding:4px 0;color:#6e757c;">Shipping</td>
            <td style="padding:4px 0;text-align:right;color:#3e454c;">${formatMoney(data.shippingAmount, data.currencyCode)}</td>
          </tr>
          <tr>
            <td style="padding:10px 0 0;border-top:1px solid #e2e5e8;font-weight:700;color:#3e454c;">Final Total (${currency})</td>
            <td style="padding:10px 0 0;border-top:1px solid #e2e5e8;text-align:right;font-weight:700;color:#3e454c;">${formatMoney(data.totalAmount, data.currencyCode)}</td>
          </tr>
        </table>

        <div style="background:#f7f7f7;border:1px solid #eaeaea;border-radius:8px;padding:14px 16px;font-size:12px;line-height:1.6;">
          <div style="font-weight:600;color:#3e454c;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.08em;font-size:11px;">Shipping Address</div>
          ${addressLines.map((l) => `<div style="color:#6e757c;">${escapeHtml(l)}</div>`).join('')}
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const itemsText = data.items
    .map(
      (i) =>
        `- ${i.productTitle} (SKU: ${i.sku}, Color: ${i.colorName}, Size: ${i.sizeValue}) x ${i.quantity} @ ${formatMoney(i.unitPrice, data.currencyCode)} = ${formatMoney(i.lineTotal, data.currencyCode)}`
    )
    .join('\n');

  const text = `${data.brandName} — ${subject}

Dear ${data.customerName || 'Valued Client'},

Your order has been received successfully.

Order Number: ${data.orderNumber}
Order Date: ${data.orderDate}
Order Status: ${data.orderStatus}
Currency: ${data.currencyCode}

Items:
${itemsText}

Subtotal: ${formatMoney(data.subtotalAmount, data.currencyCode)}
Shipping: ${formatMoney(data.shippingAmount, data.currencyCode)}
Final Total: ${formatMoney(data.totalAmount, data.currencyCode)}

Shipping Address:
${addressLines.join('\n')}
`;

  return { subject, html, text };
}

export function buildDeliveryConfirmationEmail(data: DeliveryConfirmationEmailData): {
  subject: string;
  html: string;
  text: string;
} {
  const subject = 'Your Order Has Been Delivered!';
  const brand = escapeHtml(data.brandName);
  const customer = escapeHtml(data.customerName || 'Valued Client');
  const orderNumber = escapeHtml(data.orderNumber);
  const orderStatus = escapeHtml(data.orderStatus);

  const itemsHtml = data.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:13px;color:#3e454c;">
          <strong>${escapeHtml(item.productTitle)}</strong><br/>
          <span style="font-size:12px;color:#6e757c;">SKU: ${escapeHtml(item.sku)} &bull; ${escapeHtml(item.colorName)} &bull; ${escapeHtml(item.sizeValue)} &bull; Qty: ${item.quantity}</span>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #f0f0f0;text-align:right;font-size:13px;font-weight:600;color:#3e454c;">
          ${formatMoney(item.lineTotal, data.currencyCode)}
        </td>
      </tr>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${subject}</title></head>
<body style="margin:0;padding:24px;background-color:#f7f7f7;font-family:Inter,Arial,sans-serif;color:#3e454c;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #eaeaea;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="background:#3e454c;padding:24px 28px;text-align:center;">
        <div style="font-family:Georgia,serif;font-size:22px;letter-spacing:0.18em;text-transform:uppercase;color:#ffffff;">${brand}</div>
        <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#e5bc41;margin-top:6px;">Delivery Confirmation</div>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        <h1 style="margin:0 0 10px;font-family:Georgia,serif;font-size:22px;font-weight:normal;color:#3e454c;">${subject}</h1>
        <p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#6e757c;">
          Dear ${customer}, your order <strong style="color:#3e454c;">${orderNumber}</strong> is now <strong style="color:#3e454c;">${orderStatus}</strong>. Thank you for choosing ${brand} — we hope you enjoy your piece.
        </p>
        ${
          data.carrierName || data.trackingNumber
            ? `<p style="margin:0 0 16px;font-size:12px;color:#6e757c;">Carrier: ${escapeHtml(data.carrierName || '—')} &bull; Tracking: ${escapeHtml(data.trackingNumber || '—')}</p>`
            : ''
        }
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:18px;">
          ${itemsHtml}
        </table>
        <div style="font-size:13px;font-weight:700;text-align:right;color:#3e454c;">
          Total (${escapeHtml(data.currencyCode)}): ${formatMoney(data.totalAmount, data.currencyCode)}
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const itemsText = data.items
    .map(
      (i) =>
        `- ${i.productTitle} (SKU: ${i.sku}, ${i.colorName}, ${i.sizeValue}) x ${i.quantity} = ${formatMoney(i.lineTotal, data.currencyCode)}`
    )
    .join('\n');

  const text = `${data.brandName} — ${subject}

Dear ${data.customerName || 'Valued Client'},

Your order ${data.orderNumber} has been marked as ${data.orderStatus}.
Thank you for shopping with ${data.brandName}!

Items:
${itemsText}

Total (${data.currencyCode}): ${formatMoney(data.totalAmount, data.currencyCode)}
`;

  return { subject, html, text };
}
