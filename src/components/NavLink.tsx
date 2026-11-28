"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

interface NavLinkProps extends Omit<ComponentProps<typeof Link>, "className" | "href"> {
  to: string;
  className?: string;
  activeClassName?: string;
  pendingClassName?: string;
}

export function NavLink({ to, className, activeClassName, pendingClassName: _pendingClassName, ...props }: NavLinkProps) {
  const pathname = usePathname();
  const active = pathname === to || pathname.startsWith(`${to}/`);
  return <Link href={to} aria-current={active ? "page" : undefined} className={cn(className, active && activeClassName)} {...props} />;
}
