"use client";

import { useId } from "react";
import { cn } from "@our-conversation-book/ui";

type AppBrandMarkProps = {
  className?: string;
  title?: string;
};

export function AppBrandMark({
  className,
  title,
}: AppBrandMarkProps) {
  const gradientId = useId();
  const paperId = useId();

  return (
    <svg
      viewBox="0 0 64 64"
      className={cn("size-10 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={gradientId} x1="12" y1="8" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0070eb" />
          <stop offset="1" stopColor="#0050aa" />
        </linearGradient>
        <linearGradient id={paperId} x1="16" y1="18" x2="48" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#edf5ff" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="52" height="52" rx="16" fill={`url(#${gradientId})`} />
      <path
        d="M16 14.5C24.6 11.1 34 11 46 15.2"
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M18.4 18.3C22.9 16.9 27.5 17.8 31 20.7V42.6C27.2 40.5 22.9 39.7 18.3 39.9C16.2 40 14.4 38.4 14.4 36.3V22.1C14.4 20.4 15.6 18.9 17.2 18.4L18.4 18.3Z"
        fill={`url(#${paperId})`}
      />
      <path
        d="M45.6 18.3C41.1 16.9 36.5 17.8 33 20.7V42.6C36.8 40.5 41.1 39.7 45.7 39.9C47.8 40 49.6 38.4 49.6 36.3V22.1C49.6 20.4 48.4 18.9 46.8 18.4L45.6 18.3Z"
        fill={`url(#${paperId})`}
      />
      <path
        d="M32 20.9V44.1"
        fill="none"
        stroke="#d5e4fa"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M20.3 25.1H27.7"
        fill="none"
        stroke="#0c69d5"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M20.3 29.9H25.5"
        fill="none"
        stroke="#7eb1ee"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M36.3 25.1H43.7"
        fill="none"
        stroke="#0c69d5"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M38.5 29.9H43.7"
        fill="none"
        stroke="#7eb1ee"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M26.6 44.5C28.1 43.5 29.9 43 32 43C34.1 43 35.9 43.5 37.4 44.5"
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
