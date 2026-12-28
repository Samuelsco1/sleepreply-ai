import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as tdl from 'tdl';
import { getTdjson } from 'prebuilt-tdlib';

// Load the packaged TDLib native shared library instead of relying on
// libtdjson.so being installed globally on the host (Render/Linux).
tdl.configure({ tdjson: getTdjson() });

const app = express();
app.use(helmet());
app.use(express.json({ limit: '32kb' }));

const PORT = Number(process.env.PORT || 8787);
const SERVICE_SECRET = process.env.TELEGRAM_CONNECTOR_SECRET || '';
const API_ID = Number(process.env.TELEGRAM_API_ID || 0);
const API_HASH = process.env.TELEGRAM_API_HASH || '';

// Environment variable names are case-sensitive. Render should use TDLIB_DATA_DIR.
const DATA_DIR = process.env.TDLIB_DATA_DIR || './tdlib-data';

if (!SERVICE_SECRET || !API_ID || !API_HASH) {
  throw new Error(
    'Set TELEGRAM_CONNECTOR_SECRET, TELEGRAM_API_ID and TELEGRAM_API_HASH before starting.'
  );
}

fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });

// In-memory orchestration state. TDLib persists each authenticated user's local database
// under a per-workspace folder on a persistent service volume. Do not deploy on ephemeral serverless.
type Deferred = {
  resolve: (value: string) => void;
  reject: (error: Error) => void;
};

type Session = {
  client: ReturnType<typeof tdl.createClient>;
  phone: string;
  phase: 'phone' | 'code' | 'password' | 'ready' | 'error';
  waiting?: Deferred;
  profile?: {
    id: number;
    first_name?: string;
    last_name?: string;
    username?: string;
  };
  lastError?: string;
  connectedAt?: string;
  loginTask?: Promise<void>;
};

const sessions = new Map<string, Session>();

function safeKey(workspaceId: string) {
  // Never use a caller-supplied raw ID as a filesystem path.
  return crypto.createHash('sha256').update(workspaceId).digest('hex');
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const supplied = req.header('x-connector-secret') || '';
  const a = Buffer.from(supplied);
  const b = Buffer.from(SERVICE_SECRET);

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Unauthorized connector request' });
  }

  next();
}

function getSession(workspaceId: string) {
  const session = sessions.get(workspaceId);

  if (!session) {
    throw new Error('No login session found. Start Telegram connection again.');
  }

  return session;
}

function waitForInput(session: Session, phase: Session['phase']): Promise<string> {
  session.phase = phase;

  return new Promise<string>((resolve, reject) => {
    session.waiting = { resolve, reject };
  });
}

function submitInput(session: Session, value: string, expected: Session['phase']) {
  if (session.phase !== expected || !session.waiting) {
    throw new Error(`Telegram is not currently waiting for ${expected}.`);
  }

  const pending = session.waiting;
  session.waiting = undefined;
  pending.resolve(value);
}

function requireWorkspaceId(value: unknown): string {
  const workspaceId = String(value || '').trim();

  if (!workspaceId || workspaceId.length > 200) {
    throw new Error('Provide a valid workspaceId.');
  }

  return workspaceId;
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'sleepreply-telegram-tdlib' });
});

app.use('/v1', requireAuth);

app.post('/v1/login/start', async (req, res) => {
  try {
    const workspaceId = requireWorkspaceId(req.body?.workspaceId);
    const phone = String(req.body?.phone || '').trim();

    if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
      return res.status(400).json({
        error: 'Provide a phone number in international format, e.g. +2348012345678.',
      });
    }

    const old = sessions.get(workspaceId);
    if (old) {
      try {
        await old.client.close();
      } catch {}
      sessions.delete(workspaceId);
    }

    const directory = path.resolve(DATA_DIR, safeKey(workspaceId));
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });

    const client = tdl.createClient({
      apiId: API_ID,
      apiHash: API_HASH,
      databaseDirectory: directory,
      filesDirectory: path.join(directory, 'files'),
      tdlibParameters: {
        use_message_database: true,
        use_secret_chats: false,
        system_language_code: 'en',
        device_model: 'SleepReply AI Connector',
        application_version: '0.1.0',
      },
    });

    client.on('error', (error: unknown) => {
      console.error(
        'TDLib client error',
        error instanceof Error ? error.message : 'unknown'
      );
    });

    const session: Session = {
      client,
      phone,
      phase: 'phone',
    };

    sessions.set(workspaceId, session);

    session.loginTask = client
      .login({
        async getPhoneNumber() {
          return phone;
        },
        async getAuthCode(retry) {
          if (retry) {
            session.lastError = 'Telegram rejected the code. Enter the newest code.';
          }
          return waitForInput(session, 'code');
        },
        async getPassword(_hint, retry) {
          if (retry) {
            session.lastError = 'Telegram rejected the two-step password.';
          }
          return waitForInput(session, 'password');
        },
        async getName() {
          return { firstName: 'SleepReply User', lastName: '' };
        },
      })
      .then(async () => {
        const me = (await client.invoke({ _: 'getMe' })) as Session['profile'];
        session.profile = me;
        session.phase = 'ready';
        session.connectedAt = new Date().toISOString();
        session.lastError = undefined;
      })
      .catch((error: unknown) => {
        session.phase = 'error';
        session.lastError =
          error instanceof Error ? error.message : 'Telegram login failed';
        console.error('Telegram login failed:', session.lastError);
      });

    // Allow TDLib's login helper time to request the authentication code.
    await new Promise((resolve) => setTimeout(resolve, 800));

    return res.json({
      ok: true,
      phase: session.phase,
      message: 'Login started. Enter the Telegram code when prompted.',
      error: session.lastError || null,
    });
  } catch (error) {
    return res.status(400).json({
      error: error instanceof Error ? error.message : 'Unable to start login.',
    });
  }
});

app.post('/v1/login/code', async (req, res) => {
  try {
    const workspaceId = requireWorkspaceId(req.body?.workspaceId);
    const session = getSession(workspaceId);
    const code = String(req.body?.code || '').trim();

    if (!/^\d{4,8}$/.test(code)) {
      return res.status(400).json({ error: 'Enter the numeric Telegram login code.' });
    }

    submitInput(session, code, 'code');
    await new Promise((resolve) => setTimeout(resolve, 900));

    return res.json({
      ok: true,
      phase: session.phase,
      message:
        session.phase === 'password'
          ? 'Two-step verification password required.'
          : session.phase === 'ready'
            ? 'Telegram account connected.'
            : 'Code submitted.',
      error: session.lastError || null,
    });
  } catch (error) {
    return res.status(400).json({
      error: error instanceof Error ? error.message : 'Unable to submit code.',
    });
  }
});

app.post('/v1/login/password', async (req, res) => {
  try {
    const workspaceId = requireWorkspaceId(req.body?.workspaceId);
    const session = getSession(workspaceId);
    const password = String(req.body?.password || '');

    if (!password || password.length > 512) {
      return res.status(400).json({
        error: 'Enter your Telegram 2-step verification password.',
      });
    }

    submitInput(session, password, 'password');
    await new Promise((resolve) => setTimeout(resolve, 1200));

    return res.json({
      ok: true,
      phase: session.phase,
      message:
        session.phase === 'ready'
          ? 'Telegram account connected.'
          : 'Password submitted.',
      error: session.lastError || null,
    });
  } catch (error) {
    return res.status(400).json({
      error: error instanceof Error ? error.message : 'Unable to submit password.',
    });
  }
});

app.get('/v1/login/status', async (req, res) => {
  try {
    const workspaceId = requireWorkspaceId(req.query.workspaceId);
    const session = sessions.get(workspaceId);

    if (!session) {
      return res.json({
        phase: 'disconnected',
        profile: null,
        connectedAt: null,
        error: null,
      });
    }

    return res.json({
      phase: session.phase,
      profile: session.profile
        ? {
            id: session.profile.id,
            first_name: session.profile.first_name,
            last_name: session.profile.last_name,
            username: session.profile.username,
          }
        : null,
      connectedAt: session.connectedAt || null,
      error: session.lastError || null,
    });
  } catch (error) {
    return res.status(400).json({
      error: error instanceof Error ? error.message : 'Unable to read login status.',
    });
  }
});

app.post('/v1/login/disconnect', async (req, res) => {
  try {
    const workspaceId = requireWorkspaceId(req.body?.workspaceId);
    const session = sessions.get(workspaceId);

    if (session) {
      try {
        await session.client.invoke({ _: 'logOut' });
      } catch {}
      try {
        await session.client.close();
      } catch {}
      sessions.delete(workspaceId);
    }

    return res.json({ ok: true, phase: 'disconnected' });
  } catch (error) {
    return res.status(400).json({
      error: error instanceof Error ? error.message : 'Unable to disconnect.',
    });
  }
});

// Telegram inbox endpoints. These expose chats/messages to SleepReply's authenticated
// backend only; the connector secret must never be sent to browser code.
app.get('/v1/inbox/chats', async (req, res) => {
  try {
    const workspaceId = requireWorkspaceId(req.query.workspaceId);
    const session = getSession(workspaceId);
    if (session.phase !== 'ready') {
      return res.status(409).json({ error: 'Telegram account is not connected.' });
    }

    const limit = Math.min(Math.max(Number(req.query.limit || 50), 1), 100);
    const result = await session.client.invoke({
      _: 'getChats',
      chat_list: { _: 'chatListMain' },
      limit,
    } as any);

    const chatIds = (result as any)?.chat_ids || [];
    const chats = await Promise.all(
      chatIds.map(async (chatId: number) => {
        try {
          return await session.client.invoke({ _: 'getChat', chat_id: chatId } as any);
        } catch {
          return null;
        }
      })
    );

    return res.json({
      ok: true,
      chats: chats.filter(Boolean).map((chat: any) => ({
        id: String(chat.id),
        title: chat.title || '',
        type: chat.type?._ || 'unknown',
        unread_count: Number(chat.unread_count || 0),
        last_message: chat.last_message || null,
        photo: chat.photo?.small?.id || null,
      })),
    });
  } catch (error) {
    return res.status(400).json({
      error: error instanceof Error ? error.message : 'Unable to load Telegram chats.',
    });
  }
});

app.get('/v1/inbox/chats/:chatId/messages', async (req, res) => {
  try {
    const workspaceId = requireWorkspaceId(req.query.workspaceId);
    const session = getSession(workspaceId);
    if (session.phase !== 'ready') {
      return res.status(409).json({ error: 'Telegram account is not connected.' });
    }

    const chatId = Number(req.params.chatId);
    if (!Number.isSafeInteger(chatId) || chatId === 0) {
      return res.status(400).json({ error: 'Provide a valid Telegram chat ID.' });
    }

    const limit = Math.min(Math.max(Number(req.query.limit || 50), 1), 100);
    const fromMessageId = Number(req.query.fromMessageId || 0);
    const history = await session.client.invoke({
      _: 'getChatHistory',
      chat_id: chatId,
      from_message_id: Number.isSafeInteger(fromMessageId) ? fromMessageId : 0,
      offset: 0,
      limit,
      only_local: false,
    } as any);

    return res.json({
      ok: true,
      messages: ((history as any)?.messages || []).map((message: any) => ({
        id: String(message.id),
        chat_id: String(message.chat_id),
        date: message.date,
        is_outgoing: Boolean(message.is_outgoing),
        sender_id: message.sender_id || null,
        text: message.content?.text?.text || '',
        content_type: message.content?._ || 'unknown',
        sending_state: message.sending_state?._ || null,
      })),
    });
  } catch (error) {
    return res.status(400).json({
      error: error instanceof Error ? error.message : 'Unable to load Telegram messages.',
    });
  }
});

app.post('/v1/inbox/chats/:chatId/messages', async (req, res) => {
  try {
    const workspaceId = requireWorkspaceId(req.body?.workspaceId);
    const session = getSession(workspaceId);
    if (session.phase !== 'ready') {
      return res.status(409).json({ error: 'Telegram account is not connected.' });
    }

    const chatId = Number(req.params.chatId);
    const text = String(req.body?.text || '').trim();
    if (!Number.isSafeInteger(chatId) || chatId === 0) {
      return res.status(400).json({ error: 'Provide a valid Telegram chat ID.' });
    }
    if (!text || text.length > 4000) {
      return res.status(400).json({ error: 'Message must be between 1 and 4000 characters.' });
    }

    const sent = await session.client.invoke({
      _: 'sendMessage',
      chat_id: chatId,
      input_message_content: {
        _: 'inputMessageText',
        text: { _: 'formattedText', text },
        link_preview_options: { _: 'linkPreviewOptionsDisabled' },
      },
    } as any);

    return res.json({
      ok: true,
      message: {
        id: String((sent as any)?.id || ''),
        chat_id: String(chatId),
        text,
        is_outgoing: true,
        date: (sent as any)?.date || Math.floor(Date.now() / 1000),
      },
    });
  } catch (error) {
    return res.status(400).json({
      error: error instanceof Error ? error.message : 'Unable to send Telegram message.',
    });
  }
});

// Note: these routes provide direct chat/history/send access. A separate callback or
// polling worker is still needed to continuously mirror new Telegram updates into Supabase.
app.listen(PORT, '0.0.0.0', () => {
  console.log(`SleepReply TDLib connector listening on port ${PORT}`);
});
