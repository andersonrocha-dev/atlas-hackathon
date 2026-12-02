import { describe, expect, it } from 'vitest';
import { routeNotification, subscribeNotificationRouter, type PharmacyNotification } from '../../services/notification-service/routeNotification';
import { submitRequest } from '../../services/request-service/submitRequest';
import { createHarness, user } from '../support/harness';

describe('routeNotification', () => {
  it('routes to the target pharmacy inbox', () => {
    const notification = routeNotification({
      type: 'RequestSubmitted',
      requestId: 'REQ-1002',
      targetPharmacyId: 'PH-102',
      submittedBy: 'U-EMP-102',
      submittedAt: '2026-11-15T10:00:00.000Z',
    });
    expect(notification.recipientInbox).toBe('inbox:PH-102:operations');
    expect(notification.pharmacyId).toBe('PH-102');
  });

  it('delivers one notification per employee submission', () => {
    const { deps, eventBus } = createHarness();
    const delivered: PharmacyNotification[] = [];
    subscribeNotificationRouter(eventBus, (notification) => delivered.push(notification));

    submitRequest(deps, { actor: user('U-EMP-102'), requestId: 'REQ-1002' });

    expect(delivered).toEqual([
      expect.objectContaining({ recipientInbox: 'inbox:PH-102:operations', requestId: 'REQ-1002' }),
    ]);
  });
});
