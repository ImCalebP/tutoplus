"use client";

import { type AnchorHTMLAttributes, type ButtonHTMLAttributes } from "react";
import Link from "next/link";
import "./floating-dots-cta.css";

export interface FloatingDotsCtaProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
}

export default function FloatingDotsCta({
  label = "Faire sa demande",
  className,
  type = "button",
  ...props
}: FloatingDotsCtaProps) {
  return (
    <button type={type} className={["fdc-button", className].filter(Boolean).join(" ")} {...props}>
      <FloatingDotsContent label={label} />
    </button>
  );
}

function FloatingDotsContent({ label }: { label: string }) {
  return (
    <>
      <span className="fdc-points_wrapper" aria-hidden="true">
        {Array.from({ length: 10 }).map((_, i) => <i key={i} className="fdc-point" />)}
      </span>
      <span className="fdc-inner">
        {label}
        <svg className="fdc-icon" aria-hidden="true" width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}>
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </span>
    </>
  );
}

type FloatingDotsLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  label?: string;
};

export function FloatingDotsLink({
  label = "Faire sa demande",
  className,
  href,
  ...props
}: FloatingDotsLinkProps) {
  return (
    <Link href={href} className={["fdc-button", className].filter(Boolean).join(" ")} {...props}>
      <FloatingDotsContent label={label} />
    </Link>
  );
}
