export function WireFrameLogo() {
  return (
    <svg
      width="28"
      height="16"
      viewBox="0 0 1804 985"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="wfp-logo-frame"
          x1="0"
          y1="0"
          x2="886"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop
            offset="0"
            style={{ stopColor: 'var(--logo-frame-start, #4b5563)' }}
          />
          <stop offset="1" stopColor="#239aa7" />
        </linearGradient>
        <linearGradient
          id="wfp-logo-mid"
          x1="0"
          y1="0"
          x2="0"
          y2="985"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#25a2ae" />
          <stop offset="1" stopColor="#22929d" />
        </linearGradient>
        <linearGradient
          id="wfp-logo-brace"
          x1="0"
          y1="0"
          x2="0"
          y2="985"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#0da440" />
          <stop offset="1" stopColor="#0b913d" />
        </linearGradient>
        <linearGradient
          id="wfp-logo-lines"
          x1="1019"
          y1="0"
          x2="1562"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#18e6f3" />
          <stop offset="1" stopColor="#12c07f" />
        </linearGradient>
      </defs>
      <path
        d="M 831 0 H 105 Q 0 0 0 105 V 880 Q 0 985 105 985 H 831"
        stroke="url(#wfp-logo-frame)"
        strokeWidth="53"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g style={{ stroke: 'var(--logo-dashes, #404040)' }} strokeLinecap="butt">
        <line
          x1="112"
          y1="118"
          x2="793"
          y2="868"
          strokeWidth="20"
          strokeDasharray="60 44"
        />
        <line
          x1="107"
          y1="867"
          x2="788"
          y2="117"
          strokeWidth="20"
          strokeDasharray="60 44"
        />
        <line x1="410" y1="470" x2="490" y2="515" strokeWidth="32" />
        <line x1="410" y1="515" x2="490" y2="470" strokeWidth="32" />
      </g>
      <g stroke="url(#wfp-logo-mid)" strokeLinecap="round">
        <line x1="1022" y1="4" x2="880" y2="112" strokeWidth="53" />
        <line x1="880" y1="873" x2="836" y2="981" strokeWidth="53" />
      </g>
      <path
        fill="url(#wfp-logo-mid)"
        d="M 854 100 L 907 100 L 907 430 Q 907 480 854 480 Z"
      />
      <path
        fill="url(#wfp-logo-mid)"
        d="M 907 510 L 907 862 L 854 862 L 854 570 Q 865 505 907 510 Z"
      />
      <g stroke="url(#wfp-logo-brace)" strokeLinecap="round">
        <line x1="1547" y1="4" x2="1678" y2="112" strokeWidth="53" />
        <line x1="1547" y1="981" x2="1678" y2="873" strokeWidth="53" />
        <line x1="1678" y1="398" x2="1798" y2="498" strokeWidth="50" />
        <line x1="1678" y1="602" x2="1798" y2="502" strokeWidth="50" />
      </g>
      <rect
        x="1652"
        y="112"
        width="53"
        height="751"
        rx="26"
        fill="url(#wfp-logo-brace)"
      />
      <g fill="url(#wfp-logo-lines)">
        <rect x="1019" y="280" width="421" height="50" rx="25" />
        <rect x="1113" y="469" width="449" height="47" rx="23.5" />
        <rect x="1019" y="655" width="331" height="50" rx="25" />
      </g>
    </svg>
  );
}
