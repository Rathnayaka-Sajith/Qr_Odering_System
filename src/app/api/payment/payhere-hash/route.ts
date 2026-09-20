import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

/**
 * PayHere Hash Generation API Route
 * 
 * This is a REQUIRED server-side component of PayHere's integration.
 * The hash ensures payment integrity and keeps the merchant_secret secure.
 * 
 * Formula: MD5(merchant_id + order_id + amount + currency + MD5(merchant_secret).toUpperCase()).toUpperCase()
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { order_id, amount, currency } = body;

    // Validate required fields
    if (!order_id || !amount || !currency) {
      return NextResponse.json(
        { error: 'Missing required fields: order_id, amount, currency' },
        { status: 400 }
      );
    }

    const merchantId = process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID;
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;

    if (!merchantId || !merchantSecret) {
      console.error('[PayHere] Missing environment variables: NEXT_PUBLIC_PAYHERE_MERCHANT_ID or PAYHERE_MERCHANT_SECRET');
      return NextResponse.json(
        { error: 'Payment service is not configured. Please contact support.' },
        { status: 500 }
      );
    }

    // Format amount to 2 decimal places as required by PayHere
    const formattedAmount = parseFloat(amount).toFixed(2);

    // Step 1: MD5 hash the merchant secret and uppercase it
    const hashedSecret = crypto
      .createHash('md5')
      .update(merchantSecret)
      .digest('hex')
      .toUpperCase();

    // Step 2: Concatenate and hash: merchant_id + order_id + amount + currency + hashedSecret
    const dataToHash = merchantId + order_id + formattedAmount + currency + hashedSecret;
    const hash = crypto
      .createHash('md5')
      .update(dataToHash)
      .digest('hex')
      .toUpperCase();

    // Safe diagnostic logging (no secrets)
    console.log('[PayHere] Hash generated for order:', order_id, '| Amount:', formattedAmount, currency);

    return NextResponse.json({ hash, merchant_id: merchantId });

  } catch (error: any) {
    console.error('[PayHere] Hash generation error:', error.message);
    return NextResponse.json(
      { error: 'Failed to generate payment hash.' },
      { status: 500 }
    );
  }
}
