/** A sender that is not configured was asked to send. The sender run never does: it checks `available`. */
export class SenderUnavailableError extends Error {
  constructor() {
    super('The reminder sender is not configured');
    this.name = 'SenderUnavailableError';
  }
}
