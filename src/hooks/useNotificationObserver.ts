import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { router, useSegments, type Href } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { useAuth } from '@/context/AuthContext';
import { extractPushData, resolveNotificationHref } from '@/lib/pushNotifications';
import { queryKeys } from '@/queries';
import { notificationsApi } from '@/services/notifications.service';

export function useNotificationObserver() {
  const { isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const segments = useSegments();
  /**
   * A truthy root navigation state (or even the (tabs) group having
   * mounted) is not enough - the "/" index route's own <Redirect> to
   * /home is still racing to replace it at that point. Latching once the
   * CURRENT segment is seen inside the authenticated (tabs) group
   * guarantees that redirect has already completed and Home is the real
   * base of the stack, so a deep-linked push lands on top of it instead
   * of becoming the root itself (R5/R6 - the "Back exits the app" bug).
   * It stays latched afterwards so navigating to a pushed detail screen
   * (segments no longer start with (tabs)) doesn't undo readiness for a
   * later notification tap while the app is already open.
   */
  const seenTabsRef = useRef(false);

  const pendingHrefRef = useRef<Href | null>(null);
  const pendingNotificationIdRef = useRef<string | null>(null);
  const authReadyRef = useRef(false);
  const appStackReadyRef = useRef(false);
  // De-dupes the SAME push response from being consumed twice - it can
  // reach us via both addNotificationResponseReceivedListener and
  // getLastNotificationResponseAsync on a cold start (R7).
  const consumedIdentifiersRef = useRef<Set<string>>(new Set());

  const consume = useCallback(
    (href: Href, notificationId: string | null) => {
      router.push(href);
      if (notificationId) notificationsApi.markRead(notificationId).catch(() => undefined);
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
    [queryClient],
  );

  const handleResponse = useCallback(
    (response: Notifications.NotificationResponse) => {
      const identifier = response.notification.request.identifier;
      if (identifier) {
        if (consumedIdentifiersRef.current.has(identifier)) return;
        consumedIdentifiersRef.current.add(identifier);
      }

      const data = extractPushData(response.notification.request);
      const href = resolveNotificationHref(data);
      const notificationId = data?.notificationId ?? null;

      if (authReadyRef.current && appStackReadyRef.current) {
        consume(href, notificationId);
      } else {
        pendingHrefRef.current = href;
        pendingNotificationIdRef.current = notificationId;
      }
    },
    [consume],
  );

  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener(() => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    });
    return () => sub.remove();
  }, [queryClient]);

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => sub.remove();
  }, [handleResponse]);

  useEffect(() => {
    let mounted = true;
    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (mounted && response) handleResponse(response);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [handleResponse]);

  useEffect(() => {
    if (segments[0] === '(tabs)') seenTabsRef.current = true;

    authReadyRef.current = isAuthenticated && !isLoading;
    appStackReadyRef.current = seenTabsRef.current;

    if (!authReadyRef.current || !appStackReadyRef.current) return;
    const href = pendingHrefRef.current;
    if (!href) return;

    const notificationId = pendingNotificationIdRef.current;
    pendingHrefRef.current = null;
    pendingNotificationIdRef.current = null;
    consume(href, notificationId);
  }, [isAuthenticated, isLoading, segments, consume]);
}
