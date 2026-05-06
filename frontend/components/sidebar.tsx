"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  BookOpen,
  Search,
  Bell,
  Menu,
  X,
  Archive,
  type LucideIcon,
} from "lucide-react"
import { useState } from "react"

interface MenuItem {
  href: string
  label: string
  icon: LucideIcon
}

const menuItems: MenuItem[] = [
  { href: "/introduction", label: "소개글", icon: BookOpen },
  { href: "/search-engine", label: "정보검색엔진", icon: Search },
  { href: "/search-archive", label: "검색 정리함", icon: Archive },
  { href: "/notices", label: "공지사항", icon: Bell },
]

export function Sidebar() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 p-2 bg-sidebar text-sidebar-foreground rounded-sm md:hidden"
        aria-label="메뉴 열기"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-foreground/50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed md:sticky top-0 left-0 z-40 h-screen w-64 bg-sidebar border-r border-sidebar-border flex flex-col transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="p-6 border-b border-sidebar-border">
          <Link href="/" onClick={() => setIsOpen(false)}>
            <h1 className="text-xl font-bold text-sidebar-foreground tracking-tight">
              작가의 서재
            </h1>
            <p className="text-xs text-sidebar-foreground/60 mt-1">
              창작을 위한 공간
            </p>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon
              const isActive =
                item.href === "/search-archive"
                  ? pathname === "/search-archive" || pathname.startsWith("/search-archive/")
                  : pathname === item.href
              
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-sm transition-colors px-4 py-3 text-sm",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-sidebar-border">
          <p className="text-xs text-sidebar-foreground/40 text-center">
            &copy; 2026 작가의 서재
          </p>
        </div>
      </aside>
    </>
  )
}
