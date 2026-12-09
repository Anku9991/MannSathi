/**
 * Custom line icon set (24×24 grid, 1.8 stroke, round caps). Drawn for MannSaathi —
 * no icon font or emoji. Decorative by default; give a label to the parent control.
 */
import React from 'react';
import Svg, { Circle, Path, Polyline, Rect } from 'react-native-svg';
import { decorative } from '@/utils/a11y';

export type IconName =
  | 'home'
  | 'insights'
  | 'help'
  | 'settings'
  | 'breathe'
  | 'sounds'
  | 'talk'
  | 'phone'
  | 'lock'
  | 'shield'
  | 'trash'
  | 'bell'
  | 'moon'
  | 'sun'
  | 'check'
  | 'chevronRight'
  | 'chevronLeft'
  | 'close'
  | 'mic'
  | 'play'
  | 'pause'
  | 'stop'
  | 'timer'
  | 'streak'
  | 'band'
  | 'heart'
  | 'plus'
  | 'minus'
  | 'globe'
  | 'export'
  | 'note'
  | 'leaf'
  | 'rain'
  | 'wave'
  | 'tree'
  | 'piano'
  | 'noise'
  | 'calendar'
  | 'info'
  | 'sparkle'
  | 'chat'
  | 'send'
  | 'hospital'
  | 'user';

interface Props {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 24, color, strokeWidth = 1.8 }: Props) {
  const s = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...decorative}>
      {render(name, s, color)}
    </Svg>
  );
}

type S = {
  stroke: string;
  strokeWidth: number;
  strokeLinecap: 'round';
  strokeLinejoin: 'round';
  fill: string;
};

function render(name: IconName, s: S, color: string): React.ReactNode {
  switch (name) {
    case 'home':
      return (
        <>
          <Path {...s} d="M3.5 10.5 12 4l8.5 6.5" />
          <Path {...s} d="M5.5 9v9.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9" />
          <Path {...s} d="M10 20v-5.5h4V20" />
        </>
      );
    case 'insights':
      return (
        <>
          <Path {...s} d="M4 19.5h16" />
          <Path {...s} d="M4.5 15.5 9 11l3.5 3 7-7.5" />
          <Polyline {...s} points="15.5,6.5 19.5,6.5 19.5,10.5" />
        </>
      );
    case 'help':
      return (
        <>
          <Path
            {...s}
            d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"
          />
          <Path {...s} d="M8.5 12.5h2l1-2 1.6 4 1-2h1.4" />
        </>
      );
    case 'settings':
      return (
        <>
          <Path {...s} d="M4 7h2.8M11.2 7H20M4 17h8.8M17.2 17H20" />
          <Circle {...s} cx="9" cy="7" r="2.2" />
          <Circle {...s} cx="15" cy="17" r="2.2" />
        </>
      );
    case 'breathe':
      return (
        <>
          <Path {...s} d="M3.5 9h10a2.75 2.75 0 1 0-2.75-2.75" />
          <Path {...s} d="M3.5 13h14a2.75 2.75 0 1 1-2.75 2.75" />
          <Path {...s} d="M3.5 17h6" />
        </>
      );
    case 'sounds':
      return (
        <>
          <Path {...s} d="M4 12h1.5" />
          <Path {...s} d="M8 8.5v7" />
          <Path {...s} d="M11.5 5v14" />
          <Path {...s} d="M15 9v6" />
          <Path {...s} d="M18.5 11v2" />
        </>
      );
    case 'talk':
      return (
        <>
          <Path
            {...s}
            d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16h-6.5l-4 3.5V16H7a2.5 2.5 0 0 1-2.5-2.5Z"
          />
          <Path {...s} d="M9 9.5h6M9 12.5h3.5" />
        </>
      );
    case 'phone':
      return (
        <Path
          {...s}
          d="M8.2 4.5 6 4.6a1.8 1.8 0 0 0-1.6 2c.6 6.6 6.4 12.4 13 13a1.8 1.8 0 0 0 2-1.6l.1-2.2a1 1 0 0 0-.7-1l-3-1a1 1 0 0 0-1.1.3l-1.2 1.5a11 11 0 0 1-5.1-5.1l1.5-1.2a1 1 0 0 0 .3-1.1l-1-3a1 1 0 0 0-1-.7Z"
        />
      );
    case 'lock':
      return (
        <>
          <Rect {...s} x="5" y="10.5" width="14" height="9.5" rx="2.5" />
          <Path {...s} d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
          <Path {...s} d="M12 14.5v2" />
        </>
      );
    case 'shield':
      return (
        <>
          <Path {...s} d="M12 3.5 5 6v5.5c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6Z" />
          <Path {...s} d="m9 12 2.2 2.2L15.5 10" />
        </>
      );
    case 'trash':
      return (
        <>
          <Path {...s} d="M4.5 7h15" />
          <Path {...s} d="M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2" />
          <Path {...s} d="M6.5 7l.8 11.6A1.6 1.6 0 0 0 8.9 20h6.2a1.6 1.6 0 0 0 1.6-1.4L17.5 7" />
        </>
      );
    case 'bell':
      return (
        <>
          <Path {...s} d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5Z" />
          <Path {...s} d="M10 20.5a2.2 2.2 0 0 0 4 0" />
        </>
      );
    case 'moon':
      return <Path {...s} d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />;
    case 'sun':
      return (
        <>
          <Circle {...s} cx="12" cy="12" r="4" />
          <Path
            {...s}
            d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1"
          />
        </>
      );
    case 'check':
      return <Path {...s} d="m5 12.5 4.5 4.5L19 7.5" />;
    case 'chevronRight':
      return <Path {...s} d="m9.5 5.5 6.5 6.5-6.5 6.5" />;
    case 'chevronLeft':
      return <Path {...s} d="M14.5 5.5 8 12l6.5 6.5" />;
    case 'close':
      return <Path {...s} d="M6.5 6.5l11 11M17.5 6.5l-11 11" />;
    case 'mic':
      return (
        <>
          <Rect {...s} x="9" y="3.5" width="6" height="11" rx="3" />
          <Path {...s} d="M6 11.5a6 6 0 0 0 12 0M12 17.5v3" />
        </>
      );
    case 'play':
      return <Path {...s} d="M8 5.5v13l10.5-6.5Z" fill={color} />;
    case 'pause':
      return (
        <>
          <Rect {...s} x="7" y="5.5" width="3.2" height="13" rx="1" fill={color} />
          <Rect {...s} x="13.8" y="5.5" width="3.2" height="13" rx="1" fill={color} />
        </>
      );
    case 'stop':
      return <Rect {...s} x="6.5" y="6.5" width="11" height="11" rx="2.5" fill={color} />;
    case 'timer':
      return (
        <>
          <Circle {...s} cx="12" cy="13" r="7.5" />
          <Path {...s} d="M12 9v4l2.5 2M10 3h4" />
        </>
      );
    case 'streak':
      return (
        <Path
          {...s}
          d="M12 21c-3.6 0-6-2.5-6-5.8 0-3.6 3-5.4 3.5-9.2 2.6 1.4 4 3.7 4.2 6 .7-.6 1.2-1.6 1.3-2.7 1.9 1.5 3 3.6 3 5.9C18 18.5 15.6 21 12 21Z"
        />
      );
    case 'band':
      return (
        <>
          <Rect {...s} x="7" y="7" width="10" height="10" rx="3" />
          <Path {...s} d="M9 7V3.5h6V7M9 17v3.5h6V17" />
          <Path {...s} d="M9.5 12h1.3l.8-1.5 1.2 3 .8-1.5h.9" />
        </>
      );
    case 'heart':
      return <Path {...s} d="M12 19.5s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10Z" />;
    case 'plus':
      return <Path {...s} d="M12 5.5v13M5.5 12h13" />;
    case 'minus':
      return <Path {...s} d="M5.5 12h13" />;
    case 'globe':
      return (
        <>
          <Circle {...s} cx="12" cy="12" r="8.5" />
          <Path
            {...s}
            d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.2 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.2-3.5-8.5S9.6 5.9 12 3.5Z"
          />
        </>
      );
    case 'export':
      return (
        <>
          <Path {...s} d="M12 14.5V4M8 7.5 12 3.5l4 4" />
          <Path {...s} d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
        </>
      );
    case 'note':
      return (
        <>
          <Path {...s} d="M6.5 3.5h7.5l4 4v11a2 2 0 0 1-2 2h-9.5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" />
          <Path {...s} d="M8.5 12h7M8.5 15.5h5" />
        </>
      );
    case 'leaf':
      return (
        <>
          <Path {...s} d="M5 19c0-8 5-13.5 14.5-14-.3 9.5-5.8 14.5-13 14.5" />
          <Path {...s} d="M5 19c3-4 6-6.5 9.5-8.5" />
        </>
      );
    case 'rain':
      return (
        <>
          <Path {...s} d="M7 14.5a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17 7.5a3.5 3.5 0 0 1 .5 7Z" />
          <Path {...s} d="M8.5 17.5 7.5 20M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" />
        </>
      );
    case 'wave':
      return (
        <>
          <Path
            {...s}
            d="M3 10c1.5 0 1.5-1.5 3-1.5S7.5 10 9 10s1.5-1.5 3-1.5 1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5"
          />
          <Path
            {...s}
            d="M3 15c1.5 0 1.5-1.5 3-1.5S7.5 15 9 15s1.5-1.5 3-1.5 1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5"
          />
        </>
      );
    case 'tree':
      return (
        <>
          <Path {...s} d="M12 3.5 6.5 11h3L6 16h12l-3.5-5h3Z" />
          <Path {...s} d="M12 16v4.5" />
        </>
      );
    case 'piano':
      return (
        <>
          <Rect {...s} x="3.5" y="5" width="17" height="14" rx="2.5" />
          <Path {...s} d="M8 5v14M12 5v14M16 5v14" />
          <Path {...s} d="M6.5 5v7.5h3V5M14.5 5v7.5h3V5" fill={color} strokeWidth={0} />
        </>
      );
    case 'noise':
      return <Path {...s} d="M3 12h2l1.5-4 2 9 2-12 2 14 2-10 2 7 1.5-4H21" />;
    case 'calendar':
      return (
        <>
          <Rect {...s} x="4" y="5.5" width="16" height="14.5" rx="2.5" />
          <Path {...s} d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
        </>
      );
    case 'info':
      return (
        <>
          <Circle {...s} cx="12" cy="12" r="8.5" />
          <Path {...s} d="M12 11v5.5M12 7.8v.2" />
        </>
      );
    case 'sparkle':
      return <Path {...s} d="M12 4c.6 3.9 2.1 5.4 6 6-3.9.6-5.4 2.1-6 6-.6-3.9-2.1-5.4-6-6 3.9-.6 5.4-2.1 6-6Z" />;
    case 'chat':
      return (
        <>
          <Path
            {...s}
            d="M12 4.5c4.4 0 8 2.9 8 6.6s-3.6 6.6-8 6.6c-.9 0-1.8-.1-2.6-.3L5.5 19.5l.9-3.4C5 14.9 4 13.1 4 11.1c0-3.7 3.6-6.6 8-6.6Z"
          />
          <Path {...s} d="M8.8 11.2h.1M12 11.2h.1M15.2 11.2h.1" strokeWidth={s.strokeWidth + 0.8} />
        </>
      );
    case 'send':
      return (
        <>
          <Path {...s} d="M4.5 11.6 19.5 4.5l-4.4 15-3.3-6.2-7.3-1.7Z" />
          <Path {...s} d="m11.8 13.3 7.7-8.8" />
        </>
      );
    case 'hospital':
      return (
        <>
          <Rect {...s} x="4" y="4" width="16" height="16" rx="3" />
          <Path {...s} d="M12 8.5v7M8.5 12h7" />
        </>
      );
    case 'user':
      return (
        <>
          <Circle {...s} cx="12" cy="8.5" r="3.5" />
          <Path {...s} d="M5.5 19.5a6.5 6.5 0 0 1 13 0" />
        </>
      );
  }
}
