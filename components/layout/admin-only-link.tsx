"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/lib/utils";

/**
 * A link to a private page. For me it's an ordinary link; for everyone else
 * it's greyed out with a lock and can't be clicked.
 */
export function AdminOnlyLink({
  href,
  className,
  children,
  onClick,
  showLock = true,
}: {
  href: string;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
  showLock?: boolean;
}) {
  const { isAdmin } = useAuth();
  if (isAdmin) {
    return (
      <Link href={href} className={className} onClick={onClick}>
        {children}
      </Link>
    );
  }
  return (
    <span
      aria-disabled="true"
      title="Private"
      className={cn(className, "pointer-events-none cursor-not-allowed select-none opacity-50")}
    >
      {children}
      {showLock && <Lock size={12} className="ml-auto shrink-0 self-center" aria-label="Locked" />}
    </span>
  );
}
