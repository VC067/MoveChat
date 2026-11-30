import { useEffect, useRef, useState } from 'react';
import type { CaptureStatus } from '../../shared/types';
import { t } from '../../i18n';

export function useCapture() {
  const port = useRef<chrome.runtime.Port | null>(null);
  const [status, setStatus] = useState<CaptureStatus>({});

  useEffect(() => {
    if (!globalThis.chrome?.runtime?.connect) return;
    const connection = chrome.runtime.connect({ name: 'movechat-capture-status' });
    port.current = connection;
    connection.onMessage.addListener(setStatus);
    connection.onDisconnect.addListener(() => {
      const error = chrome.runtime.lastError?.message;
      if (port.current !== connection) return;
      port.current = null;
      setStatus(previous => previous.progress || error
        ? { error: t('error_disconnected') }
        : previous);
    });

    return () => {
      port.current = null;
      connection.disconnect();
    };
  }, []);

  const capture = async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) throw new Error(t('error_no_active_tab'));
      if (!port.current) throw new Error(t('error_reopen_popup'));
      port.current.postMessage({ tab: { id: tab.id, url: tab.url } });
    } catch (error) {
      setStatus({ error: error instanceof Error ? error.message : t('error_capture_failed') });
    }
  };

  return { capture, status };
}
