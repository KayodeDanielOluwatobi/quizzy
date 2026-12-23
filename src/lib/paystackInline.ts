const PAYSTACK_INLINE_URL = "https://js.paystack.co/v2/inline.js";

export interface PaystackPopCallbacks {
  onSuccess?: (transaction: { reference?: string }) => void;
  onCancel?: () => void;
  onError?: (error: { message?: string }) => void;
}

interface PaystackPopInstance {
  resumeTransaction: (accessCode: string, callbacks?: PaystackPopCallbacks) => void;
}

declare global {
  interface Window {
    PaystackPop?: new () => PaystackPopInstance;
  }
}

let loadPromise: Promise<boolean> | null = null;

function loadPaystackInlineScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.PaystackPop) return Promise.resolve(true);
  if (loadPromise) return loadPromise;

  loadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${PAYSTACK_INLINE_URL}"]`
    );
    if (existing) {
      if (window.PaystackPop) {
        resolve(true);
        return;
      }
      existing.addEventListener("load", () => resolve(Boolean(window.PaystackPop)), {
        once: true,
      });
      existing.addEventListener("error", () => {
        loadPromise = null;
        resolve(false);
      }, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = PAYSTACK_INLINE_URL;
    script.async = true;
    script.onload = () => resolve(Boolean(window.PaystackPop));
    script.onerror = () => {
      loadPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}

/**
 * Opens Paystack's in-page checkout modal using a server-generated accessCode.
 * Returns false if the inline script fails to load so the caller can fall back.
 */
export async function openPaystackInlineModal(
  accessCode: string,
  callbacks: PaystackPopCallbacks
): Promise<boolean> {
  const ready = await loadPaystackInlineScript();
  if (!ready || !window.PaystackPop) return false;
  const popup = new window.PaystackPop();
  popup.resumeTransaction(accessCode, callbacks);
  return true;
}
