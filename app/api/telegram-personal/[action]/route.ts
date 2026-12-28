import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED = new Set([
  'start',
  'code',
  'password',
  'status',
  'disconnect',
]);

type RouteContext = {
  params: Promise<{ action: string }>;
};

async function getWorkspaceId(): Promise<string> {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('AUTH_REQUIRED');
  }

  const { data: workspace, error } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle();

  if (error) {
    throw new Error('WORKSPACE_LOOKUP_FAILED');
  }

  if (!workspace) {
    throw new Error('WORKSPACE_NOT_FOUND');
  }

  return workspace.id as string;
}

async function proxy(
  action: string,
  workspaceId: string,
  body?: Record<string, unknown>
) {
  const base = process.env.TELEGRAM_CONNECTOR_URL;
  const secret = process.env.TELEGRAM_CONNECTOR_SECRET;

  if (!base || !secret) {
    throw new Error('TELEGRAM_CONNECTOR_NOT_CONFIGURED');
  }

  const method = action === 'status' ? 'GET' : 'POST';

  const url = new URL(`/v1/login/${action}`, base);

  if (method === 'GET') {
    url.searchParams.set('workspaceId', workspaceId);
  }

  const response = await fetch(url, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-connector-secret': secret,
    },
    body:
      method === 'POST'
        ? JSON.stringify({
            workspaceId,
            ...(body || {}),
          })
        : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });

  const result = await response
    .json()
    .catch(() => ({
      error: 'Connector returned an invalid response.',
    }));

  return NextResponse.json(result, {
    status: response.status,
  });
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  const { action } = await context.params;

  if (!ALLOWED.has(action) || action === 'status') {
    return NextResponse.json(
      { error: 'Unsupported action.' },
      { status: 404 }
    );
  }

  try {
    const workspaceId = await getWorkspaceId();

    const body = await request.json().catch(() => ({}));

    if (
      action === 'start' &&
      (
        typeof body.phone !== 'string' ||
        !/^\+[1-9]\d{7,14}$/.test(body.phone.trim())
      )
    ) {
      return NextResponse.json(
        {
          error:
            'Enter your phone number in international format, e.g. +2348012345678.',
        },
        { status: 400 }
      );
    }

    if (
      action === 'code' &&
      (
        typeof body.code !== 'string' ||
        !/^\d{4,8}$/.test(body.code.trim())
      )
    ) {
      return NextResponse.json(
        { error: 'Enter the numeric Telegram code.' },
        { status: 400 }
      );
    }

    if (
      action === 'password' &&
      (
        typeof body.password !== 'string' ||
        !body.password ||
        body.password.length > 512
      )
    ) {
      return NextResponse.json(
        {
          error:
            'Enter your Telegram two-step verification password.',
        },
        { status: 400 }
      );
    }

    return await proxy(action, workspaceId, body);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Request failed.';

    const status =
      message === 'AUTH_REQUIRED'
        ? 401
        : message === 'WORKSPACE_NOT_FOUND'
          ? 404
          : 500;

    return NextResponse.json(
      {
        error:
          status === 500
            ? 'Telegram connector is unavailable or not configured.'
            : message,
      },
      { status }
    );
  }
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  const { action } = await context.params;

  if (action !== 'status') {
    return NextResponse.json(
      { error: 'Unsupported action.' },
      { status: 404 }
    );
  }

  try {
    const workspaceId = await getWorkspaceId();

    return await proxy('status', workspaceId);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Request failed.';

    return NextResponse.json(
      {
        error:
          message === 'AUTH_REQUIRED'
            ? 'Please sign in.'
            : 'Telegram connector is unavailable.',
      },
      {
        status: message === 'AUTH_REQUIRED' ? 401 : 500,
      }
    );
  }
}