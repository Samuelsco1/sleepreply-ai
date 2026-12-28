import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED = new Set(['start', 'code', 'password', 'status', 'disconnect']);
const CONNECTOR_TIMEOUT_MS = 20000;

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
    console.error('Telegram workspace lookup failed:', error.message);
    throw new Error('WORKSPACE_LOOKUP_FAILED');
  }

  if (!workspace) {
    throw new Error('WORKSPACE_NOT_FOUND');
  }

  return String(workspace.id);
}

async function proxy(
  action: string,
  workspaceId: string,
  body?: Record<string, unknown>
) {
  const base = process.env.TELEGRAM_CONNECTOR_URL?.trim();
  const secret = process.env.TELEGRAM_CONNECTOR_SECRET;

  if (!base || !secret) {
    throw new Error('TELEGRAM_CONNECTOR_NOT_CONFIGURED');
  }

  let url: URL;
  try {
    url = new URL(`/v1/login/${action}`, base);
  } catch {
    throw new Error('TELEGRAM_CONNECTOR_URL_INVALID');
  }

  const method = action === 'status' ? 'GET' : 'POST';

  if (method === 'GET') {
    url.searchParams.set('workspaceId', workspaceId);
  }

  let response: Response;
  try {
    response = await fetch(url, {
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
      signal: AbortSignal.timeout(CONNECTOR_TIMEOUT_MS),
    });
  } catch (error) {
    const reason =
      error instanceof Error && error.name === 'TimeoutError'
        ? 'TELEGRAM_CONNECTOR_TIMEOUT'
        : 'TELEGRAM_CONNECTOR_NETWORK_ERROR';
    console.error(`Telegram ${action} proxy request failed:`, reason);
    throw new Error(reason);
  }

  const text = await response.text();
  let result: Record<string, unknown>;

  try {
    result = text ? JSON.parse(text) : {};
  } catch {
    console.error(
      `Telegram connector returned non-JSON response for ${action}; status ${response.status}`
    );
    result = { error: 'Connector returned an invalid response.' };
  }

  if (!response.ok) {
    console.error(
      `Telegram connector ${action} returned HTTP ${response.status}:`,
      typeof result.error === 'string' ? result.error : 'Unknown upstream error'
    );
  }

  return NextResponse.json(result, { status: response.status });
}

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : 'REQUEST_FAILED';

  const mapping: Record<string, { status: number; text: string }> = {
    AUTH_REQUIRED: { status: 401, text: 'Please sign in.' },
    WORKSPACE_NOT_FOUND: { status: 404, text: 'Workspace not found.' },
    WORKSPACE_LOOKUP_FAILED: { status: 500, text: 'Unable to load your workspace.' },
    TELEGRAM_CONNECTOR_NOT_CONFIGURED: {
      status: 500,
      text: 'Telegram connector environment variables are missing.',
    },
    TELEGRAM_CONNECTOR_URL_INVALID: {
      status: 500,
      text: 'Telegram connector URL is invalid.',
    },
    TELEGRAM_CONNECTOR_TIMEOUT: {
      status: 504,
      text: 'Telegram connector timed out. The service may be waking up; try again shortly.',
    },
    TELEGRAM_CONNECTOR_NETWORK_ERROR: {
      status: 502,
      text: 'Could not reach the Telegram connector service.',
    },
  };

  const known = mapping[message];
  if (known) {
    return NextResponse.json(
      { error: known.text, code: message },
      { status: known.status }
    );
  }

  console.error('Telegram proxy route error:', message);
  return NextResponse.json(
    { error: 'Telegram connector request failed.', code: 'PROXY_ERROR' },
    { status: 500 }
  );
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  const { action } = await context.params;

  if (!ALLOWED.has(action) || action === 'status') {
    return NextResponse.json({ error: 'Unsupported action.' }, { status: 404 });
  }

  try {
    const workspaceId = await getWorkspaceId();
    const body = await request.json().catch(() => ({}));

    if (
      action === 'start' &&
      (typeof body.phone !== 'string' ||
        !/^\+[1-9]\d{7,14}$/.test(body.phone.trim()))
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
      (typeof body.code !== 'string' || !/^\d{4,8}$/.test(body.code.trim()))
    ) {
      return NextResponse.json(
        { error: 'Enter the numeric Telegram code.' },
        { status: 400 }
      );
    }

    if (
      action === 'password' &&
      (typeof body.password !== 'string' ||
        !body.password ||
        body.password.length > 512)
    ) {
      return NextResponse.json(
        { error: 'Enter your Telegram two-step verification password.' },
        { status: 400 }
      );
    }

    return await proxy(action, workspaceId, body);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  const { action } = await context.params;

  if (action !== 'status') {
    return NextResponse.json({ error: 'Unsupported action.' }, { status: 404 });
  }

  try {
    const workspaceId = await getWorkspaceId();
    return await proxy('status', workspaceId);
  } catch (error) {
    return errorResponse(error);
  }
}
