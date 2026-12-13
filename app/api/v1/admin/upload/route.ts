import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { requireAdminApi } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
} from '@/lib/validators/adminSchemas';

export const dynamic = 'force-dynamic';

const BUCKET_NAME = 'product-images';
const SAFE_STORAGE_PATH_RE = /^products\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|avif)$/i;

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVICE_ROLE_MISSING',
          message: 'SUPABASE_SERVICE_ROLE_KEY is required on the server for storage uploads.',
        },
      },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'INVALID_FILE', message: 'Image file is required.' },
        },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'FILE_TOO_LARGE',
            message: 'Image must be between 1 byte and 5 MB.',
          },
        },
        { status: 422 }
      );
    }

    const mime = file.type.toLowerCase();
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(mime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'UNSUPPORTED_MEDIA_TYPE',
            message: 'Only JPEG, PNG, WebP, and AVIF images are allowed.',
          },
        },
        { status: 415 }
      );
    }

    const rawExt = (file.name.split('.').pop() || '').toLowerCase();
    const ext = ALLOWED_IMAGE_EXTENSIONS.includes(
      rawExt as (typeof ALLOWED_IMAGE_EXTENSIONS)[number]
    )
      ? rawExt
      : MIME_TO_EXT[mime] || 'webp';

    // Server-generated safe storage path (never trust client paths)
    const storagePath = `products/${randomUUID()}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const adminClient = createAdminClient();
    const { error: uploadError } = await adminClient.storage
      .from(BUCKET_NAME)
      .upload(storagePath, buffer, {
        contentType: mime,
        upsert: false,
      });

    if (uploadError) {
      console.error('[API POST /api/v1/admin/upload] Storage error:', uploadError.message);
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'UPLOAD_FAILED',
            message:
              'Unable to upload image. Ensure the "product-images" Storage bucket migration has been executed.',
          },
        },
        { status: 500 }
      );
    }

    const {
      data: { publicUrl },
    } = adminClient.storage.from(BUCKET_NAME).getPublicUrl(storagePath);

    return NextResponse.json(
      {
        success: true,
        data: {
          storagePath,
          publicUrl,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[API POST /api/v1/admin/upload] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Image upload failed.' },
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVICE_ROLE_MISSING',
          message: 'SUPABASE_SERVICE_ROLE_KEY is required on the server.',
        },
      },
      { status: 503 }
    );
  }

  try {
    const storagePath = request.nextUrl.searchParams.get('path') || '';
    if (!SAFE_STORAGE_PATH_RE.test(storagePath)) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'INVALID_PATH', message: 'Invalid storage path.' },
        },
        { status: 400 }
      );
    }

    const adminClient = createAdminClient();
    const { error } = await adminClient.storage.from(BUCKET_NAME).remove([storagePath]);

    if (error) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'DELETE_FAILED', message: 'Unable to delete image.' },
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data: { deleted: true } }, { status: 200 });
  } catch (err) {
    console.error('[API DELETE /api/v1/admin/upload] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to delete image.' },
      },
      { status: 500 }
    );
  }
}
