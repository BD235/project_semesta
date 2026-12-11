import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';

interface CollapsedTooltipProps {
  label: string;
  enabled: boolean;
  bg: string;
  textColor: string;
  borderColor?: string;
  children: React.ReactElement;
}

export const CollapsedTooltip: React.FC<CollapsedTooltipProps> = ({
  label,
  enabled,
  bg,
  textColor,
  borderColor,
  children,
}) => {
  const triggerRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null
  );

  const handleEnter = () => {
    if (!enabled || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setCoords({
      top: rect.top + rect.height / 2,
      left: rect.right + 12,
    });
  };

  const handleLeave = () => {
    setCoords(null);
  };

  return (
    <div
      ref={triggerRef}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      className="flex justify-center"
    >
      {children}
      {enabled &&
        coords &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              transform: 'translateY(-50%)',
              zIndex: 9999,
              pointerEvents: 'none',
              backgroundColor: bg,
              color: textColor,
              border: borderColor ? `1px solid ${borderColor}` : undefined,
            }}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shadow-xl"
          >
            {label}
          </div>,
          document.body
        )}
    </div>
  );
};
