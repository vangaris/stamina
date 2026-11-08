import { describe, expect, it } from 'vitest';
import {
  EmailOutcome,
  SenderUnavailableError,
  createBrevoEmailSender,
  unavailableEmailSender,
  unavailablePushSender,
  type EmailMessage,
} from '../src/reminders/index.ts';

const API_KEY = 'xkeysib-secret-key-123';
const MESSAGE: EmailMessage = {
  to: 'person@example.com',
  subject: 'Time for your daily Check-in',
  text: 'It takes a minute.',
};

describe('createBrevoEmailSender', () => {
  interface Call {
    url: string;
    init: RequestInit;
  }

  function setup(answer: number | Error = 201) {
    const calls: Call[] = [];
    const fetch: typeof globalThis.fetch = async (input, init) => {
      calls.push({ url: String(input), init: init ?? {} });
      if (answer instanceof Error) throw answer;
      return new Response(JSON.stringify({ messageId: '<1@example>' }), { status: answer });
    };
    const sender = createBrevoEmailSender({
      apiKey: API_KEY,
      senderEmail: 'hello@example.eu',
      senderName: 'Stamina',
      fetch,
    });
    return { calls, sender };
  }

  it('posts one plain-text transactional email with the api-key header', async () => {
    const { calls, sender } = setup();

    const outcome = await sender.send(MESSAGE);

    expect(outcome).toBe(EmailOutcome.Sent);
    expect(sender.available).toBe(true);
    expect(calls).toHaveLength(1);
    const [{ url, init }] = calls as [Call];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      'api-key': API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    });
    expect(JSON.parse(init.body as string)).toEqual({
      sender: { email: 'hello@example.eu', name: 'Stamina' },
      to: [{ email: 'person@example.com' }],
      subject: 'Time for your daily Check-in',
      textContent: 'It takes a minute.',
    });
  });

  it.each([
    [200, EmailOutcome.Sent],
    [201, EmailOutcome.Sent],
    [400, EmailOutcome.Failed],
    [401, EmailOutcome.Failed],
    [402, EmailOutcome.Failed],
    [429, EmailOutcome.Failed],
    [500, EmailOutcome.Failed],
  ])('maps the Brevo answer %i to %s', async (status, expected) => {
    const { sender } = setup(status);

    expect(await sender.send(MESSAGE)).toBe(expected);
  });

  it('is Failed, never a throw, when the network fails', async () => {
    const { sender } = setup(new Error('connection reset'));

    expect(await sender.send(MESSAGE)).toBe(EmailOutcome.Failed);
  });
});

describe('the unavailable senders', () => {
  it('are not available and refuse to send, so the sender run never asks them', async () => {
    expect(unavailablePushSender.available).toBe(false);
    expect(unavailableEmailSender.available).toBe(false);
    await expect(
      unavailablePushSender.send(
        { endpoint: 'https://fcm.googleapis.com/x', p256dh: 'a', auth: 'b' },
        {
          title: 't',
          body: 'b',
          url: '/today',
        },
      ),
    ).rejects.toBeInstanceOf(SenderUnavailableError);
    await expect(unavailableEmailSender.send(MESSAGE)).rejects.toBeInstanceOf(
      SenderUnavailableError,
    );
  });
});
