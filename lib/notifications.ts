// NED SPEND — notification engine (Batch 9, pure functions, no network).
//
// What this does:
//   1. Defines the customer notification events: order confirmed,
//      shipped, delivered, return requested, refund issued, and order
//      exception (something went wrong with the order).
//   2. Builds the email subject + body and SMS body for each event
//      from plain template functions. Templates use only
//      customer-facing facts (order id, product names, customer total,
//      tracking number) — supplier costs NEVER appear in a message.
//   3. Dispatches through a channel adapter. The only adapter that
//      exists today is the "disabled" provider: it writes the message
//      to an in-memory outbox list instead of sending it, so the
//      engine can be tested end to end without an account. Resend
//      (email) and Twilio (SMS) adapters plug into the same interface
//      later, once those accounts exist — nothing here pretends an
//      email or text was actually sent.

export type NotificationEvent =
  | "order_confirmed"
  | "order_shipped"
  | "order_delivered"
  | "return_requested"
  | "refund_issued"
  | "order_exception";

export interface NotificationRequest {
  event: NotificationEvent;
  orderId: string;
  customerName: string;
  /** Customer email — required for the email channel. */
  email?: string;
  /** Customer mobile, E.164 — required for the SMS channel. */
  phone?: string;
  /** Customer-facing product summary, e.g. "Trunk Command Kit x2". */
  productSummary: string;
  /** Customer total for the order, in cents (never a supplier cost). */
  amountCents?: number;
  trackingNumber?: string;
  carrier?: string;
  /** Plain-language detail for exceptions and returns. */
  detail?: string;
}

export interface EmailMessage {
  to: string;
  subject: string;
  body: string;
}

export interface SmsMessage {
  to: string;
  body: string;
}

export interface BuiltNotification {
  event: NotificationEvent;
  orderId: string;
  email: EmailMessage | null;
  sms: SmsMessage | null;
}

function formatDollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

const EVENT_TITLES: Record<NotificationEvent, string> = {
  order_confirmed: "Your NED SPEND order is confirmed",
  order_shipped: "Your NED SPEND order has shipped",
  order_delivered: "Your NED SPEND order was delivered",
  return_requested: "We received your return request",
  refund_issued: "Your NED SPEND refund has been issued",
  order_exception: "An update on your NED SPEND order",
};

function buildEmail(request: NotificationRequest): EmailMessage | null {
  if (!request.email) return null;
  const greeting = `Hi ${request.customerName},`;
  const footer = `\n\nThanks for shopping with NED SPEND.\nOrder ${request.orderId}`;
  const tracking =
    request.trackingNumber && request.carrier
      ? ` Tracking: ${request.carrier.toUpperCase()} ${request.trackingNumber}.`
      : "";
  const amount =
    request.amountCents !== undefined
      ? ` Total: ${formatDollars(request.amountCents)}.`
      : "";

  switch (request.event) {
    case "order_confirmed":
      return {
        to: request.email,
        subject: `${EVENT_TITLES.order_confirmed} — ${request.orderId}`,
        body:
          `${greeting}\n\nYour order is confirmed and being prepared: ${request.productSummary}.${amount}` +
          `\n\nWe will email you again when it ships.` +
          footer,
      };
    case "order_shipped":
      return {
        to: request.email,
        subject: `${EVENT_TITLES.order_shipped} — ${request.orderId}`,
        body:
          `${greeting}\n\nGood news — your order has shipped: ${request.productSummary}.${tracking}` +
          `\n\nYou can follow its progress in your NED SPEND account under Orders.` +
          footer,
      };
    case "order_delivered":
      return {
        to: request.email,
        subject: `${EVENT_TITLES.order_delivered} — ${request.orderId}`,
        body:
          `${greeting}\n\nYour order was delivered: ${request.productSummary}.${tracking}` +
          `\n\nIf anything is wrong, you can start a return from your NED SPEND account under Orders.` +
          footer,
      };
    case "return_requested":
      return {
        to: request.email,
        subject: `${EVENT_TITLES.return_requested} — ${request.orderId}`,
        body:
          `${greeting}\n\nWe received your return request for ${request.productSummary}.` +
          (request.detail ? ` ${request.detail}` : "") +
          `\n\nWe will review it and email you the next step. No refund has been issued yet.` +
          footer,
      };
    case "refund_issued":
      return {
        to: request.email,
        subject: `${EVENT_TITLES.refund_issued} — ${request.orderId}`,
        body:
          `${greeting}\n\nYour refund has been issued for ${request.productSummary}.${amount}` +
          `\n\nIt can take 3–5 business days to appear on your original payment method.` +
          footer,
      };
    case "order_exception":
      return {
        to: request.email,
        subject: `${EVENT_TITLES.order_exception} — ${request.orderId}`,
        body:
          `${greeting}\n\nThere is an update on your order (${request.productSummary}).` +
          (request.detail ? ` ${request.detail}` : "") +
          `\n\nWe are working on it and will email you as soon as we have more to share.` +
          footer,
      };
  }
}

function buildSms(request: NotificationRequest): SmsMessage | null {
  if (!request.phone) return null;
  const tracking =
    request.trackingNumber && request.carrier
      ? ` Tracking: ${request.carrier.toUpperCase()} ${request.trackingNumber}.`
      : "";
  switch (request.event) {
    case "order_confirmed":
      return {
        to: request.phone,
        body: `NED SPEND: order ${request.orderId} confirmed — ${request.productSummary}. We'll text you when it ships.`,
      };
    case "order_shipped":
      return {
        to: request.phone,
        body: `NED SPEND: order ${request.orderId} has shipped.${tracking} Track it in your account.`,
      };
    case "order_delivered":
      return {
        to: request.phone,
        body: `NED SPEND: order ${request.orderId} was delivered. Reply to this message if anything is wrong.`,
      };
    case "return_requested":
      return {
        to: request.phone,
        body: `NED SPEND: we received your return request for order ${request.orderId}. We'll email you the next step.`,
      };
    case "refund_issued":
      return {
        to: request.phone,
        body: `NED SPEND: your refund for order ${request.orderId} has been issued. It can take 3–5 business days to appear.`,
      };
    case "order_exception":
      return {
        to: request.phone,
        body: `NED SPEND: an update on order ${request.orderId} — ${request.detail ?? "we are working on it and will email you soon."}`,
      };
  }
}

/** Build the email + SMS for a notification event. No sending happens here. */
export function buildNotification(request: NotificationRequest): BuiltNotification {
  if (!request.orderId) throw new Error("notification: orderId is required");
  if (!request.productSummary) throw new Error("notification: productSummary is required");
  return {
    event: request.event,
    orderId: request.orderId,
    email: buildEmail(request),
    sms: buildSms(request),
  };
}

// ---------------------------------------------------------------------------
// Channel adapters. The disabled provider queues messages in the
// caller's outbox instead of sending them. Resend and Twilio adapters
// implement this same interface later; the outbox is the audit trail
// either way, so a message is never silently dropped.
// ---------------------------------------------------------------------------

export interface QueuedMessage {
  channel: "email" | "sms";
  event: NotificationEvent;
  orderId: string;
  to: string;
  subject: string | null;
  body: string;
  queuedAt: string;
  /** Which provider handled it: "disabled" until Resend/Twilio are wired. */
  provider: string;
}

export interface NotificationProvider {
  name: string;
  sendEmail(message: EmailMessage, event: NotificationEvent, orderId: string): QueuedMessage;
  sendSms(message: SmsMessage, event: NotificationEvent, orderId: string): QueuedMessage;
}

export class DisabledNotificationProvider implements NotificationProvider {
  readonly name = "disabled";

  sendEmail(message: EmailMessage, event: NotificationEvent, orderId: string): QueuedMessage {
    return {
      channel: "email",
      event,
      orderId,
      to: message.to,
      subject: message.subject,
      body: message.body,
      queuedAt: new Date().toISOString(),
      provider: "disabled",
    };
  }

  sendSms(message: SmsMessage, event: NotificationEvent, orderId: string): QueuedMessage {
    return {
      channel: "sms",
      event,
      orderId,
      to: message.to,
      subject: null,
      body: message.body,
      queuedAt: new Date().toISOString(),
      provider: "disabled",
    };
  }
}

/** In-memory outbox: every message the engine handled, in order. */
export class NotificationOutbox {
  readonly messages: QueuedMessage[] = [];

  add(message: QueuedMessage): void {
    this.messages.push(message);
  }

  forOrder(orderId: string): QueuedMessage[] {
    return this.messages.filter((m) => m.orderId === orderId);
  }
}

export interface DispatchResult {
  built: BuiltNotification;
  queued: QueuedMessage[];
  /** True when nothing could be sent/queued (no email and no phone). */
  skipped: boolean;
}

/**
 * Build a notification and hand it to the provider, recording every
 * message in the outbox. With the disabled provider nothing leaves
 * the server — the outbox IS the delivery record until Resend/Twilio
 * are connected.
 */
export function dispatchNotification(
  request: NotificationRequest,
  provider: NotificationProvider,
  outbox: NotificationOutbox,
): DispatchResult {
  const built = buildNotification(request);
  const queued: QueuedMessage[] = [];
  if (built.email) {
    const message = provider.sendEmail(built.email, built.event, built.orderId);
    outbox.add(message);
    queued.push(message);
  }
  if (built.sms) {
    const message = provider.sendSms(built.sms, built.event, built.orderId);
    outbox.add(message);
    queued.push(message);
  }
  return { built, queued, skipped: queued.length === 0 };
}
