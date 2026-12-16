'use client';

import { useCallback, useEffect, useState } from 'react';
import { Flag, Loader2, MessageSquare, Send, ShieldAlert, Wifi } from 'lucide-react';
import type { ConversationSummaryDto, MessageDto } from '@ishaara/shared-types';
import { REALTIME_EVENTS } from '@ishaara/shared-types';
import { passengerService } from '../services/passengerService';
import { usePassengerRealtime } from '../hooks/usePassengerRealtime';
import commonStyles from './PassengerCommon.module.css';

interface BookingChatPanelProps {
  bookingId: string;
  currentUserId: string;
  driverName: string;
}

export function BookingChatPanel({
  bookingId,
  currentUserId,
  driverName,
}: BookingChatPanelProps) {
  const [conversation, setConversation] = useState<ConversationSummaryDto | null>(
    null,
  );
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  const loadThread = useCallback(
    async (convId: string, signal?: AbortSignal) => {
      const page = await passengerService.listConversationMessages(
        convId,
        1,
        50,
        signal,
      );
      if (signal?.aborted) return;
      const ordered = [...page.items].sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
      );
      setMessages(ordered);
      if (ordered.some((m) => m.senderUserId !== currentUserId && !m.readAt)) {
        void passengerService.markConversationRead(convId).catch(() => {});
      }
    },
    [currentUserId],
  );

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;
    setLoading(true);
    setErrorMessage(null);

    void (async () => {
      try {
        const conv = await passengerService.createOrGetConversation(bookingId);
        if (!mounted || controller.signal.aborted) return;
        setConversation(conv);
        await loadThread(conv.id, controller.signal);
      } catch (err) {
        if (!mounted || controller.signal.aborted) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Booking chat is available only for active booking participants.',
        );
      } finally {
        if (mounted && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [bookingId, loadThread]);

  const { connectionStatus } = usePassengerRealtime({
    enabled: Boolean(conversation?.id && currentUserId),
    userId: currentUserId,
    conversationIds: conversation?.id ? [conversation.id] : [],
    onMessageEvent: (event, rawPayload) => {
      if (!conversation) return;
      const payload = rawPayload as { conversationId?: string };
      if (payload.conversationId !== conversation.id) return;

      if (event === REALTIME_EVENTS.MESSAGE_CREATED) {
        void loadThread(conversation.id);
      } else if (event === REALTIME_EVENTS.MESSAGE_READ) {
        setMessages((prev) =>
          prev.map((m) =>
            m.readAt
              ? m
              : { ...m, deliveryStatus: 'READ', readAt: new Date().toISOString() },
          ),
        );
      }
    },
    onReconnect: () => {
      if (conversation?.id) {
        void loadThread(conversation.id);
      }
    },
  });

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversation || !draft.trim() || sending) return;
    setSending(true);
    setErrorMessage(null);
    try {
      const sent = await passengerService.sendConversationMessage(
        conversation.id,
        draft.trim(),
      );
      setMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev, sent],
      );
      setDraft('');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to send message.',
      );
    } finally {
      setSending(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversation || reportReason.trim().length < 5) return;
    try {
      await passengerService.reportConversation(
        conversation.id,
        reportReason.trim(),
      );
      setReportOpen(false);
      setReportReason('');
      setReportStatus(
        'Conversation reported to ISHAARA safety moderation team.',
      );
    } catch (err) {
      setReportStatus(
        err instanceof Error ? err.message : 'Unable to submit moderation report.',
      );
    }
  };

  return (
    <section className={commonStyles.card} aria-label="Passenger driver chat">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          marginBottom: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <MessageSquare size={18} color="#4035f5" aria-hidden="true" />
          <div>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
              Chat with {driverName}
            </h2>
            <span style={{ fontSize: '0.75rem', color: '#777b9b' }}>
              Booking-scoped messaging
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            className={
              connectionStatus === 'CONNECTED'
                ? commonStyles.pillGreen
                : commonStyles.pillAmber
            }
            style={{ fontSize: '0.72rem' }}
          >
            <Wifi size={12} aria-hidden="true" />
            <span>
              {connectionStatus === 'CONNECTED'
                ? 'Live'
                : connectionStatus === 'RECONNECTING'
                  ? 'Reconnecting'
                  : 'Syncing'}
            </span>
          </span>
          {conversation ? (
            <button
              type="button"
              onClick={() => setReportOpen((v) => !v)}
              aria-label="Report conversation"
              style={{
                border: '1px solid #fecdd3',
                backgroundColor: '#fff3f4',
                color: '#ef3548',
                borderRadius: '999px',
                padding: '5px 10px',
                fontSize: '0.75rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer',
              }}
            >
              <Flag size={12} aria-hidden="true" />
              <span>Report</span>
            </button>
          ) : null}
        </div>
      </div>

      {reportStatus ? (
        <div
          className={commonStyles.feedbackBannerInfo}
          role="status"
          style={{ marginBottom: '10px' }}
        >
          {reportStatus}
        </div>
      ) : null}

      {reportOpen ? (
        <form
          onSubmit={handleReport}
          style={{
            marginBottom: '12px',
            padding: '12px',
            borderRadius: '12px',
            backgroundColor: '#fff3f4',
            border: '1px solid #fecdd3',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#ef3548', fontWeight: 700, fontSize: '0.84rem' }}>
            <ShieldAlert size={15} aria-hidden="true" />
            <span>Report abusive or unsafe messaging</span>
          </div>
          <input
            type="text"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Describe the safety or moderation issue (min 5 chars)"
            style={{
              height: '38px',
              padding: '0 10px',
              borderRadius: '10px',
              border: '1px solid #fecdd3',
            }}
            required
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="submit"
              style={{
                padding: '7px 14px',
                borderRadius: '999px',
                border: 0,
                backgroundColor: '#ef3548',
                color: '#ffffff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Submit Report
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              style={{
                padding: '7px 14px',
                borderRadius: '999px',
                border: '1px solid #d5d9f2',
                backgroundColor: '#ffffff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {loading ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '18px 0',
            color: '#777b9b',
            fontSize: '0.875rem',
          }}
        >
          <Loader2 size={16} aria-hidden="true" />
          <span>Loading conversation...</span>
        </div>
      ) : errorMessage ? (
        <div className={commonStyles.feedbackBannerError} role="alert">
          {errorMessage}
        </div>
      ) : (
        <>
          <div
            style={{
              maxHeight: '260px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              padding: '10px',
              borderRadius: '14px',
              backgroundColor: '#fafbff',
              border: '1px solid #e6e8f6',
              marginBottom: '12px',
            }}
          >
            {messages.length === 0 ? (
              <p
                style={{
                  margin: '12px 0',
                  textAlign: 'center',
                  fontSize: '0.84375rem',
                  color: '#777b9b',
                }}
              >
                No messages yet. Coordinate pickup point details with your driver.
              </p>
            ) : (
              messages.map((msg) => {
                const isMine = msg.senderUserId === currentUserId;
                return (
                  <div
                    key={msg.id}
                    style={{
                      alignSelf: isMine ? 'flex-end' : 'flex-start',
                      maxWidth: '82%',
                      padding: '9px 12px',
                      borderRadius: '14px',
                      backgroundColor: isMine ? '#4035f5' : '#ffffff',
                      color: isMine ? '#ffffff' : '#11152f',
                      border: isMine ? 'none' : '1px solid #e6e8f6',
                      fontSize: '0.875rem',
                    }}
                  >
                    <p style={{ margin: 0, lineHeight: 1.4 }}>{msg.sanitizedBody}</p>
                    <div
                      style={{
                        marginTop: '4px',
                        fontSize: '0.6875rem',
                        opacity: 0.78,
                        textAlign: 'right',
                      }}
                    >
                      {new Date(msg.createdAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {isMine ? ` · ${msg.deliveryStatus}` : ''}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleSend}
            style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Message driver about pickup..."
              maxLength={1000}
              aria-label="Message driver"
              style={{
                flex: 1,
                height: '42px',
                padding: '0 14px',
                borderRadius: '999px',
                border: '1px solid #d5d9f2',
                backgroundColor: '#ffffff',
                fontSize: '0.9rem',
              }}
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className={commonStyles.primaryCta}
              style={{
                width: 'auto',
                padding: '0 18px',
                height: '42px',
                borderRadius: '999px',
              }}
            >
              <Send size={15} aria-hidden="true" />
              <span>{sending ? 'Sending' : 'Send'}</span>
            </button>
          </form>
        </>
      )}
    </section>
  );
}

