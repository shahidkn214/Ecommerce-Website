import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { CreateCheckoutSchema } from '@/lib/validators/cartSchemas';
import { validateAndPriceCartItems } from '@/lib/data/cart';
import { convertUsdPrice, formatCurrencyAmount } from '@/lib/currency/formatCurrency';
import { triggerOrderConfirmationEmail } from '@/lib/email/orderNotifications';
import { reserveStockForOrder } from '@/lib/inventory/stockService';
import { getPublicStoreSettings } from '@/lib/data/storeSettings';

export const dynamic = 'force-dynamic';

// Short-lived in-memory idempotency store to prevent duplicate rapid submissions
const recentCheckouts = new Map<
  string,
  { createdAt: number; payload: Record<string, unknown> }
>();

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(10000, 99999);
  return `ORD-${year}-${suffix}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_JSON',
            message: 'A valid JSON request body is required.',
          },
        },
        { status: 400 }
      );
    }

    const parsed = CreateCheckoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please review your shipping and contact details.',
            details: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              issue: issue.message,
            })),
          },
        },
        { status: 422 }
      );
    }

    const input = parsed.data;

    // 1. Idempotency guard against duplicate submissions
    if (input.idempotencyKey) {
      const cached = recentCheckouts.get(input.idempotencyKey);
      if (cached && Date.now() - cached.createdAt < 10 * 60 * 1000) {
        return NextResponse.json(cached.payload, { status: 200 });
      }
    }

    // 1b. Enforce store checkout policies (guest checkout & minimum order)
    const supabase = await createClient();
    const [{ data: authData }, storeSettings] = await Promise.all([
      supabase.auth.getUser(),
      getPublicStoreSettings(),
    ]);
    const user = authData?.user ?? null;

    if (!storeSettings.allowGuestCheckout && !user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'GUEST_CHECKOUT_DISABLED',
            message: 'Please sign in to your account to complete checkout.',
          },
        },
        { status: 401 }
      );
    }

    // 2. Server-side stock, availability, and price validation
    const cartValidation = await validateAndPriceCartItems(
      input.items,
      input.currency
    );

    if (
      storeSettings.minimumOrderAmountUsd > 0 &&
      cartValidation.items.length > 0 &&
      cartValidation.subtotalUsd < storeSettings.minimumOrderAmountUsd
    ) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'MINIMUM_ORDER_NOT_MET',
            message: `Minimum order amount is $${storeSettings.minimumOrderAmountUsd.toFixed(
              2
            )} USD. Your current subtotal is $${cartValidation.subtotalUsd.toFixed(2)} USD.`,
          },
        },
        { status: 422 }
      );
    }

    if (
      cartValidation.items.length === 0 ||
      cartValidation.unavailableVariantIds.length > 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'STOCK_OR_AVAILABILITY_CONFLICT',
            message:
              'One or more items in your bag are unavailable or out of stock.',
            unavailableVariantIds: cartValidation.unavailableVariantIds,
          },
        },
        { status: 409 }
      );
    }

    // Verify requested quantities didn't exceed available stock
    for (const reqItem of input.items) {
      const matched = cartValidation.items.find(
        (i) => i.variantId === reqItem.variantId
      );
      if (!matched || matched.quantity < reqItem.quantity) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'INSUFFICIENT_STOCK',
              message: matched
                ? `Only ${matched.availableStock} unit(s) available for ${matched.productTitle}.`
                : 'Requested product variant is unavailable.',
            },
          },
          { status: 409 }
        );
      }
    }

    // 3. Check active shipping zone from Supabase (never invent shipping rates)
    const { data: shippingZone } = await supabase
      .from('shipping_zones')
      .select(
        'country_code, express_flat_rate_usd, free_shipping_threshold_usd, is_active'
      )
      .eq('country_code', input.shippingAddress.countryCode)
      .eq('is_active', true)
      .maybeSingle();

    let shippingUsd = 0;
    let shippingConfirmed = false;

    if (shippingZone) {
      const zone = shippingZone as unknown as {
        express_flat_rate_usd: number;
        free_shipping_threshold_usd: number | null;
      };
      shippingConfirmed = true;
      const threshold =
        zone.free_shipping_threshold_usd !== null
          ? Number(zone.free_shipping_threshold_usd)
          : null;
      shippingUsd =
        threshold !== null && cartValidation.subtotalUsd >= threshold
          ? 0
          : Number(zone.express_flat_rate_usd);
    }

    const { amount: shippingAmount } = convertUsdPrice(
      shippingUsd,
      cartValidation.currencyConfig
    );
    const totalAmount =
      Math.round(
        (cartValidation.subtotal + shippingAmount + Number.EPSILON) *
          Math.pow(10, cartValidation.currencyConfig.decimalPlaces)
      ) / Math.pow(10, cartValidation.currencyConfig.decimalPlaces);
    const baseTotalUsd =
      Math.round((cartValidation.subtotalUsd + shippingUsd + Number.EPSILON) * 100) /
      100;

    const orderNumber = generateOrderNumber();

    let orderId: string | null = null;
    let persisted = false;

    // Persist into orders + order_items only when trusted service_role is configured
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const { createAdminClient } = await import('@/lib/supabase/admin');
      const admin = createAdminClient();

      const { data: createdOrder, error: orderErr } = await (admin
        .from('orders') as unknown as {
          insert: (row: Record<string, unknown>) => {
            select: (cols: string) => {
              single: () => Promise<{
                data: { id: string } | null;
                error: { message: string } | null;
              }>;
            };
          };
        })
        .insert({
          order_number: orderNumber,
          customer_id: user?.id || null,
          guest_email: user ? null : input.customer.email,
          guest_phone: user ? null : input.customer.phone,
          order_channel: 'WEBSITE',
          status: 'PENDING_PAYMENT',
          payment_status: 'UNPAID',
          currency_code: cartValidation.currency,
          subtotal_amount: cartValidation.subtotal,
          shipping_amount: shippingAmount,
          discount_amount: 0,
          total_amount: totalAmount,
          base_total_usd: baseTotalUsd,
          shipping_address: {
            firstName: input.customer.firstName,
            lastName: input.customer.lastName,
            email: input.customer.email,
            phone: input.customer.phone,
            ...input.shippingAddress,
          },
          customer_notes: input.customerNotes || null,
        })
        .select('id')
        .single();

      if (orderErr || !createdOrder) {
        console.error('[API /api/v1/checkout/session] Order insert failed:', orderErr?.message);
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'ORDER_CREATION_FAILED',
              message: 'Unable to prepare your order at this time.',
            },
          },
          { status: 500 }
        );
      }

      orderId = createdOrder.id;
      const orderItemsPayload = cartValidation.items.map((item) => ({
        order_id: createdOrder.id,
        product_id: item.productId,
        variant_id: item.variantId,
        product_title: item.productTitle,
        variant_sku: item.sku,
        color_name: item.colorName,
        size_value: item.sizeValue,
        unit_price: item.unitPrice,
        quantity: item.quantity,
        total_price: item.lineTotal,
      }));

      await (admin
        .from('order_items') as unknown as {
          insert: (rows: Array<Record<string, unknown>>) => Promise<unknown>;
        })
        .insert(orderItemsPayload);

      // Atomically reserve/decrement stock to prevent overselling under concurrent checkouts
      const reservation = await reserveStockForOrder({
        admin,
        items: cartValidation.items.map((item) => ({
          variantId: item.variantId,
          quantity: item.quantity,
        })),
        orderId: createdOrder.id,
        orderNumber,
      });

      if (!reservation.ok) {
        // Roll back the unpaid PENDING_PAYMENT order (cascades order_items)
        await (admin
          .from('orders') as unknown as {
            delete: () => { eq: (col: string, val: string) => Promise<unknown> };
          })
          .delete()
          .eq('id', createdOrder.id);

        return NextResponse.json(
          {
            success: false,
            error: {
              code: reservation.conflict ? 'INSUFFICIENT_STOCK' : 'STOCK_RESERVATION_FAILED',
              message: reservation.message,
            },
          },
          { status: reservation.conflict ? 409 : 500 }
        );
      }

      persisted = true;

      // Non-blocking order confirmation email using stored order/customer email
      try {
        const storedRecipient = user?.email || input.customer.email;
        await triggerOrderConfirmationEmail({
          orderId: createdOrder.id,
          recipientEmail: storedRecipient,
          payload: {
            customerName: `${input.customer.firstName} ${input.customer.lastName}`.trim(),
            orderNumber,
            orderDate: new Date().toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            }),
            orderStatus: 'PENDING_PAYMENT',
            currencyCode: cartValidation.currency,
            subtotalAmount: cartValidation.subtotal,
            shippingAmount,
            totalAmount,
            shippingAddress: {
              addressLine1: input.shippingAddress.addressLine1,
              addressLine2: input.shippingAddress.addressLine2 ?? null,
              city: input.shippingAddress.city,
              stateProvince: input.shippingAddress.stateProvince,
              postalCode: input.shippingAddress.postalCode,
              countryCode: input.shippingAddress.countryCode,
            },
            items: cartValidation.items.map((item) => ({
              productTitle: item.productTitle,
              imageUrl: item.primaryImage || null,
              sku: item.sku,
              colorName: item.colorName,
              sizeValue: item.sizeValue,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              lineTotal: item.lineTotal,
            })),
          },
        });
      } catch {
        // Never block checkout if email notification fails
      }
    }

    const responsePayload = {
      success: true,
      data: {
        orderId,
        orderNumber,
        persisted,
        paymentStatus: 'UNPAID',
        orderStatus: 'PENDING_PAYMENT',
        currency: cartValidation.currency,
        subtotal: cartValidation.subtotal,
        formattedSubtotal: cartValidation.formattedSubtotal,
        shippingAmount,
        formattedShipping: shippingConfirmed
          ? formatCurrencyAmount(shippingAmount, cartValidation.currencyConfig)
          : 'To be confirmed',
        shippingConfirmed,
        totalAmount,
        formattedTotal: formatCurrencyAmount(
          totalAmount,
          cartValidation.currencyConfig
        ),
        items: cartValidation.items,
      },
      meta: { timestamp: new Date().toISOString() },
    };

    if (input.idempotencyKey) {
      recentCheckouts.set(input.idempotencyKey, {
        createdAt: Date.now(),
        payload: responsePayload,
      });
    }

    return NextResponse.json(responsePayload, { status: persisted ? 201 : 200 });
  } catch (err) {
    console.error('[API /api/v1/checkout/session] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred while preparing checkout.',
        },
      },
      { status: 500 }
    );
  }
}
