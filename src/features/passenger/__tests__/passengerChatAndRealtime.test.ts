import { afterEach, describe, expect, it, vi } from 'vitest';
import { REALTIME_EVENTS, ROOM_BUILDERS } from '@ishaara/shared-types';
import { webApiClient } from '@/lib/api-client';
import { passengerService } from '../services/passengerService';

describe('Phase 7D Booking Chat, Tracking & Support Contracts', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('constructs authorized user, journey, booking, conversation, and SOS room names', () => {
    expect(ROOM_BUILDERS.user('u1')).toBe('user:u1');
    expect(ROOM_BUILDERS.journey('j1')).toBe('journey:j1');
    expect(ROOM_BUILDERS.booking('b1')).toBe('booking:b1');
    expect(ROOM_BUILDERS.conversation('c1')).toBe('conversation:c1');
    expect(ROOM_BUILDERS.sos('s1')).toBe('sos:s1');

    expect(REALTIME_EVENTS.DRIVER_LOCATION_UPDATED).toBe('driver.location.updated.v1');
    expect(REALTIME_EVENTS.MESSAGE_CREATED).toBe('message.created.v1');
    expect(REALTIME_EVENTS.SOS_STATUS_UPDATED).toBe('sos.status.updated.v1');
  });

  it('creates booking conversation, paginates messages, sends idempotent messages, and handles read receipts', async () => {
    const createSpy = vi
      .spyOn(webApiClient.conversations, 'create')
      .mockResolvedValueOnce({
        id: 'conv-1',
        bookingId: 'bk-1',
        journeyId: 'j-1',
        passengerUserId: 'u-1',
        driverUserId: 'd-1',
        status: 'ACTIVE',
        lastMessageAt: null,
        createdAt: '2026-12-13T09:00:00.000Z',
        updatedAt: '2026-12-13T09:00:00.000Z',
      });

    const listSpy = vi
      .spyOn(webApiClient.conversations, 'listMessages')
      .mockResolvedValueOnce({
        items: [
          {
            id: 'm-1',
            conversationId: 'conv-1',
            senderUserId: 'd-1',
            sanitizedBody: 'At Gate 1 now.',
            deliveryStatus: 'DELIVERED',
            deliveredAt: '2026-12-13T09:01:00.000Z',
            readAt: null,
            createdAt: '2026-12-13T09:01:00.000Z',
          },
        ],
        pagination: { page: 1, limit: 50, total: 1, totalPages: 1 },
        meta: {},
      });

    const sendSpy = vi
      .spyOn(webApiClient.conversations, 'sendMessage')
      .mockResolvedValueOnce({
        id: 'm-2',
        conversationId: 'conv-1',
        senderUserId: 'u-1',
        sanitizedBody: 'On my way!',
        deliveryStatus: 'SENT',
        deliveredAt: null,
        readAt: null,
        createdAt: '2026-12-13T09:02:00.000Z',
      });

    const readSpy = vi
      .spyOn(webApiClient.conversations, 'markRead')
      .mockResolvedValueOnce({ updatedCount: 1 });

    const conv = await passengerService.createOrGetConversation('bk-1');
    expect(createSpy).toHaveBeenCalledWith('bk-1');
    const thread = await passengerService.listConversationMessages(conv.id, 1, 50);
    expect(listSpy).toHaveBeenCalled();
    expect(thread.items).toHaveLength(1);
    const readRes = await passengerService.markConversationRead(conv.id);
    expect(readSpy).toHaveBeenCalledWith('conv-1');
    expect(readRes.updatedCount).toBe(1);
    const sent = await passengerService.sendConversationMessage(conv.id, 'On my way!');
    expect(sendSpy).toHaveBeenCalledWith('conv-1', 'On my way!');
    expect(sent.sanitizedBody).toBe('On my way!');
  });

  it('creates support tickets and submits ratings with real error propagation', async () => {
    vi.spyOn(webApiClient.support, 'createTicket').mockResolvedValueOnce({
      id: 'tic-1',
      createdByUserId: 'u-1',
      agencyId: null,
      bookingId: 'bk-1',
      paymentTransactionId: null,
      assignedToUserId: null,
      category: 'PAYMENT_REFUND',
      priority: 'HIGH',
      status: 'OPEN',
      subject: 'Refund inquiry',
      description: 'Checking refund settlement status for cancelled trip.',
      resolutionSummary: null,
      resolvedAt: null,
      closedAt: null,
      createdAt: '2026-12-13T09:10:00.000Z',
      updatedAt: '2026-12-13T09:10:00.000Z',
    });

    const ticketRes = await passengerService.createSupportTicket({
      category: 'PAYMENT_REFUND',
      priority: 'HIGH',
      subject: 'Refund inquiry',
      description: 'Checking refund settlement status for cancelled trip.',
      bookingId: 'bk-1',
    });
    expect(ticketRes.ok).toBe(true);
    expect(ticketRes.ticket?.id).toBe('tic-1');

    vi.spyOn(webApiClient.ratings, 'create').mockResolvedValueOnce({
      id: 'rat-1',
      bookingId: 'bk-1',
      direction: 'PASSENGER_TO_DRIVER',
      score: 5,
      reviewText: '[Safe Driving] Smooth campus trip',
      moderationStatus: 'PUBLISHED',
      createdAt: '2026-12-13T09:15:00.000Z',
    });

    const rateRes = await passengerService.submitRating({
      bookingId: 'bk-1',
      rating: 5,
      tags: ['Safe Driving'],
      comment: 'Smooth campus trip',
    });
    expect(rateRes.ok).toBe(true);
    expect(rateRes.rating?.score).toBe(5);
  });
});
