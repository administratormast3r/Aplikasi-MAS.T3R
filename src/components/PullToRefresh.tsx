import React, { useCallback, useRef, useState } from 'react';
import { ArrowDown, RefreshCw } from 'lucide-react';

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void;
  disabled?: boolean;
  children: React.ReactNode;
}

const TRIGGER_THRESHOLD = 64;
const MAX_PULL_DISTANCE = 104;

function shouldIgnoreTouchStart(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;

  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION') {
    return true;
  }

  let el: Element | null = target;
  while (el && el !== document.body) {
    if (
      el.getAttribute('role') === 'dialog' ||
      el.getAttribute('aria-modal') === 'true' ||
      el.hasAttribute('data-no-ptr')
    ) {
      return true;
    }

    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      el.scrollHeight > el.clientHeight + 2 &&
      el.scrollTop > 2
    ) {
      return true;
    }
    el = el.parentElement;
  }

  return false;
}

export const PullToRefresh: React.FC<PullToRefreshProps> = ({
  onRefresh,
  disabled = false,
  children,
}) => {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const canPullRef = useRef(false);
  const pullingRef = useRef(false);
  const pullDistanceRef = useRef(0);

  const resetGesture = useCallback(() => {
    canPullRef.current = false;
    pullingRef.current = false;
    pullDistanceRef.current = 0;
    setPullDistance(0);
  }, []);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (disabled || refreshing || e.touches.length !== 1) {
        canPullRef.current = false;
        return;
      }

      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      if (scrollTop > 2 || shouldIgnoreTouchStart(e.target)) {
        canPullRef.current = false;
        return;
      }

      startXRef.current = e.touches[0].clientX;
      startYRef.current = e.touches[0].clientY;
      canPullRef.current = true;
      pullingRef.current = false;
      pullDistanceRef.current = 0;
    },
    [disabled, refreshing]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (!canPullRef.current || refreshing || e.touches.length !== 1) return;

      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      if (scrollTop > 2 && !pullingRef.current) {
        canPullRef.current = false;
        return;
      }

      const dx = e.touches[0].clientX - startXRef.current;
      const dy = e.touches[0].clientY - startYRef.current;

      if (!pullingRef.current) {
        if (dy < -8 || Math.abs(dx) > Math.abs(dy) * 0.9) {
          canPullRef.current = false;
          return;
        }
        if (dy > 14 && dy > Math.abs(dx) * 1.25) {
          pullingRef.current = true;
        } else {
          return;
        }
      }

      const damped = Math.min(MAX_PULL_DISTANCE, Math.max(0, (dy - 14) * 0.48));
      pullDistanceRef.current = damped;
      setPullDistance(damped);
    },
    [refreshing]
  );

  const handleTouchEnd = useCallback(async () => {
    if (!pullingRef.current) {
      canPullRef.current = false;
      return;
    }

    const reached = pullDistanceRef.current >= TRIGGER_THRESHOLD;
    canPullRef.current = false;
    pullingRef.current = false;

    if (!reached) {
      pullDistanceRef.current = 0;
      setPullDistance(0);
      return;
    }

    setRefreshing(true);
    setPullDistance(56);
    try {
      await onRefresh();
    } finally {
      window.setTimeout(() => {
        setRefreshing(false);
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }, 250);
    }
  }, [onRefresh]);

  const readyToTrigger = pullDistance >= TRIGGER_THRESHOLD;
  const showIndicator = refreshing || pullDistance > 6;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={resetGesture}
      className="relative"
    >
      {showIndicator && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-3 z-[60] -translate-x-1/2 transition-transform duration-150 ease-out no-print"
          style={{
            transform: `translate(-50%, ${Math.max(0, Math.min(pullDistance - 16, 48))}px)`,
          }}
        >
          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-lg backdrop-blur-md ${
              refreshing || readyToTrigger
                ? 'border-blue-200 bg-[#00529B] text-white'
                : 'border-slate-200 bg-white/95 text-slate-700'
            }`}
          >
            {refreshing ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>Menyegarkan halaman...</span>
              </>
            ) : readyToTrigger ? (
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Lepaskan untuk refresh</span>
              </>
            ) : (
              <>
                <ArrowDown className="h-3.5 w-3.5 text-[#00529B]" />
                <span>Tarik ke bawah untuk refresh</span>
              </>
            )}
          </div>
        </div>
      )}

      <div
        className={pullDistance === 0 && !refreshing ? 'transition-transform duration-200 ease-out' : ''}
        style={{
          transform: pullDistance > 0 ? `translateY(${Math.round(pullDistance * 0.45)}px)` : undefined,
        }}
      >
        {children}
      </div>
    </div>
  );
};
