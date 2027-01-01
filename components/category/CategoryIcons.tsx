import React from "react";
import type { CategoryIconKey } from "@/lib/category-directory";

interface CategoryTopicIconProps {
  iconKey: CategoryIconKey;
  className?: string;
}

/**
 * Curated, locally rendered 48x48 decorative outline SVGs for health topics.
 * All artwork uses a shared stroke rhythm, rounded caps/joins, and zero embedded text.
 */
export function CategoryTopicIcon({
  iconKey,
  className = "w-full h-full",
}: CategoryTopicIconProps) {
  const sharedProps: React.SVGProps<SVGSVGElement> = {
    viewBox: "0 0 48 48",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: "false",
    className,
  };

  switch (iconKey) {
    case "arthritis":
      // Articulating bone joint with small radiating lines
      return (
        <svg {...sharedProps}>
          {/* Upper bone head */}
          <path d="M19.5 7.5v8.5c0 2.1-3.1 2.7-3.1 5.1 0 1.9 1.6 3.2 3.7 3.2 1.4 0 2.4-.5 3.4-1.1 1 .6 2 1.1 3.4 1.1 2.1 0 3.7-1.3 3.7-3.2 0-2.4-3.1-3-3.1-5.1V7.5" />
          {/* Lower bone head */}
          <path d="M19.5 40.5v-8.5c0-2.1-3.1-2.7-3.1-5.1 0-1.9 1.6-3.2 3.7-3.2 1.4 0 2.4.5 3.4 1.1 1-.6 2-1.1 3.4-1.1 2.1 0 3.7 1.3 3.7 3.2 0 2.4-3.1 3-3.1 5.1v8.5" />
          {/* Radiating sensitivity lines */}
          <path d="M35.5 24h4.5" />
          <path d="M34.2 18.6l3.8-2.2" />
          <path d="M34.2 29.4l3.8 2.2" />
          <path d="M12.5 24H8.5" />
          <path d="M13.6 19.2l-3.2-1.8" />
        </svg>
      );

    case "bone-health":
      // Diagonal bone with small strength glints
      return (
        <svg {...sharedProps}>
          <path d="M16.2 28.4l12.2-12.2c-1.1-1.6-1-3.8.4-5.2a3.7 3.7 0 0 1 5.2 0c.9.9 1.3 2.1 1 3.3 1.2-.3 2.4.1 3.3 1a3.7 3.7 0 0 1 0 5.2c-1.4 1.4-3.6 1.5-5.2.4L20.9 33.1c1.1 1.6 1 3.8-.4 5.2a3.7 3.7 0 0 1-5.2 0c-.9-.9-1.3-2.1-1-3.3-1.2.3-2.4-.1-3.3-1a3.7 3.7 0 0 1 0-5.2c1.4-1.4 3.6-1.5 5.2-.4Z" />
          {/* Subtle glints */}
          <path d="M15 11.5v5M12.5 14h5" />
          <path d="M35.5 31.5v4M33.5 33.5h4" />
        </svg>
      );

    case "cognitive-health":
      // Symmetrical brain with gentle cortical folds
      return (
        <svg {...sharedProps}>
          <path d="M24 12.5v24" />
          {/* Left hemisphere */}
          <path d="M24 13.5c-1.4-2.5-4.8-3.2-7.1-1.5-1.5 1.1-2.1 2.9-1.8 4.6-2.5.4-4.5 2.5-4.6 5.1-.1 2.2 1.1 4.2 3 5.1-1.3 1.8-1.2 4.4.4 6 1.5 1.5 3.8 1.8 5.6.8.7 1.9 2.4 3.1 4.5 3.1" />
          {/* Right hemisphere */}
          <path d="M24 13.5c1.4-2.5 4.8-3.2 7.1-1.5 1.5 1.1 2.1 2.9 1.8 4.6 2.5.4 4.5 2.5 4.6 5.1.1 2.2-1.1 4.2-3 5.1 1.3 1.8 1.2 4.4-.4 6-1.5 1.5-3.8 1.8-5.6.8-.7 1.9-2.4 3.1-4.5 3.1" />
          {/* Inner gyri */}
          <path d="M16.5 18.8c1.5.2 2.8 1.3 2.9 2.9 0 1.4-.9 2.6-2.2 2.9" />
          <path d="M31.5 18.8c-1.5.2-2.8 1.3-2.9 2.9 0 1.4.9 2.6 2.2 2.9" />
          <path d="M16.8 29.2c1.4-.4 3 .2 3.7 1.5" />
          <path d="M31.2 29.2c-1.4-.4-3 .2-3.7 1.5" />
        </svg>
      );

    case "heart-health":
      // Heart outline with crisp ECG pulse line
      return (
        <svg {...sharedProps}>
          <path d="M24 38.5S10 29.8 10 18.8c0-4.8 3.6-8.3 8.1-8.3 2.6 0 4.8 1.3 5.9 3.3 1.1-2 3.3-3.3 5.9-3.3 4.5 0 8.1 3.5 8.1 8.3 0 11-14 19.7-14 19.7Z" />
          <path d="M13.5 23h5.2l2.3-5.2 3.6 9.4 2.6-6.2 1.8 2h5.5" />
        </svg>
      );

    case "immune-health":
      // Shield with centered checkmark
      return (
        <svg {...sharedProps}>
          <path d="M24 8.5L36.5 13v10.2c0 8.4-5.3 14.5-12.5 17.3-7.2-2.8-12.5-8.9-12.5-17.3V13L24 8.5Z" />
          <path d="M18.2 24.3l4 4 7.8-8.2" />
        </svg>
      );

    case "joint-pain":
      // Bent knee profile with gentle focus arc at patella
      return (
        <svg {...sharedProps}>
          {/* Outer bent leg silhouette */}
          <path d="M13 10l12.5 8.8c3.6 2.5 4.4 7.4 1.8 10.9L19.5 40" />
          {/* Inner bent leg silhouette */}
          <path d="M10.5 18.5l8.4 5.6c1.2.8 1.5 2.4.7 3.6L11.5 39" />
          {/* Patella / joint center */}
          <circle cx="24.5" cy="24" r="3.4" />
          {/* Mobility / tension cue arcs */}
          <path d="M32.5 19.8a7.8 7.8 0 0 1 0 8.4" />
          <path d="M36 17.2a11.5 11.5 0 0 1 0 13.6" />
        </svg>
      );

    case "metabolic-health":
      // Energy cycle with two circular arrows around a clean bolt
      return (
        <svg {...sharedProps}>
          {/* Upper cycle arc + arrowhead */}
          <path d="M12.2 21.5A12.2 12.2 0 0 1 33.4 15.5" />
          <path d="M33.8 10.8v5.2h-5.2" />
          {/* Lower cycle arc + arrowhead */}
          <path d="M35.8 26.5A12.2 12.2 0 0 1 14.6 32.5" />
          <path d="M14.2 37.2V32h5.2" />
          {/* Centered energy bolt */}
          <path d="M25.2 16.5L19.5 25h5l-1.7 6.5 5.7-8.5h-5l1.7-6.5Z" />
        </svg>
      );

    case "sleep-relaxation":
      // Crescent moon with gentle stars
      return (
        <svg {...sharedProps}>
          <path d="M32.8 29.8A12.5 12.5 0 0 1 18.2 15.2a12.5 12.5 0 1 0 14.6 14.6Z" />
          <path d="M31.5 11.5v5M29 14h5" />
          <path d="M37 19.5v3M35.5 21h3" />
          <circle cx="25.5" cy="11.5" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );

    case "sports-performance":
      // Balanced dumbbell
      return (
        <svg {...sharedProps}>
          {/* Center bar */}
          <path d="M18.5 24h11" />
          {/* Left outer & inner plates */}
          <rect x="8.5" y="18.5" width="4" height="11" rx="1.6" />
          <rect x="14.5" y="14.5" width="4" height="19" rx="1.8" />
          {/* Right inner & outer plates */}
          <rect x="29.5" y="14.5" width="4" height="19" rx="1.8" />
          <rect x="35.5" y="18.5" width="4" height="11" rx="1.6" />
          {/* Bar end caps */}
          <path d="M6.5 24h2M39.5 24h2" />
        </svg>
      );

    case "stress-cortisol":
      // Serene lotus blossom over calm water line
      return (
        <svg {...sharedProps}>
          {/* Center petal */}
          <path d="M24 12.5c3.4 4.2 4.6 9.5 0 16.5-4.6-7-3.4-12.3 0-16.5Z" />
          {/* Left inner petal */}
          <path d="M22.2 28.8c-6.2-1.8-9.2-6.6-7.6-12 4.5 1.3 7.6 5.2 7.6 12Z" />
          {/* Right inner petal */}
          <path d="M25.8 28.8c6.2-1.8 9.2-6.6 7.6-12-4.5 1.3-7.6 5.2-7.6 12Z" />
          {/* Outer petals */}
          <path d="M18.5 29.8c-5.2.6-9.4-1.5-10.5-6.2 3.8-.8 7.5.6 10.5 6.2Z" />
          <path d="M29.5 29.8c5.2.6 9.4-1.5 10.5-6.2-3.8-.8-7.5.6-10.5 6.2Z" />
          {/* Calm water baseline */}
          <path d="M12.5 34.5h23" />
          <path d="M17.5 38.2h13" />
        </svg>
      );

    case "default":
    default:
      // Open reference book with delicate botanical leaf for any new/unmapped category
      return (
        <svg {...sharedProps}>
          {/* Open book pages */}
          <path d="M24 22.5c-3.2-2.2-8-3-13-2.5v15c5-.5 9.8.3 13 2.5 3.2-2.2 8-3 13-2.5V20c-5-.5-9.8.3-13 2.5Z" />
          <path d="M24 22.5v15" />
          {/* Rising botanical leaf */}
          <path d="M24 19.5V10.5" />
          <path d="M24 15.5c0-4 3.2-6.5 7.2-6.5-.2 4-2.8 6.5-7.2 6.5Z" />
          <path d="M24 17.5c0-3.3-2.6-5.4-6-5.4.2 3.3 2.3 5.4 6 5.4Z" />
        </svg>
      );
  }
}
