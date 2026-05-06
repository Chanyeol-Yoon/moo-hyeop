"use client"

import { format } from "date-fns"
import { ko } from "date-fns/locale"
import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Archive, Edit, FileText, ListChecks, SquareDashedBottomCode, Trash2 } from "lucide-react"

interface Post {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt?: string
  category?: string
  customCategory?: string
}

interface PostCardProps {
  post: Post
  onEdit: () => void
  onDelete: () => void
  onAssignCustomCategory?: () => void
  showActions?: boolean
}

type OrganizedItem = {
  label: string
  value: string
}

type OrganizedContent = {
  summary: string[]
  keyPoints: string[]
  details: OrganizedItem[]
}

export function PostCard({
  post,
  onEdit,
  onDelete,
  onAssignCustomCategory,
  showActions,
}: PostCardProps) {
  const organizedContent = useMemo(() => parseOrganizedContent(post.content), [post.content])

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), "yyyy년 M월 d일 HH:mm", { locale: ko })
  }

  const renderFallbackContent = (content: string) => {
    const lines = content.split("\n")

    return (
      <div className="space-y-2">
        {lines.map((line, index) => {
          const trimmed = line.trim()

          if (!trimmed) {
            return <div key={`space-${index}`} className="h-2" />
          }

          const sectionMatch = trimmed.match(/^\[(.+)\]$/)
          if (sectionMatch) {
            return (
              <h3
                key={`section-${index}`}
                className="text-sm font-semibold text-foreground mt-3 first:mt-0"
              >
                {sectionMatch[1]}
              </h3>
            )
          }

          const keyValueMatch = trimmed.match(/^([^:\n]+?)\s*:\s*(.+)$/)
          if (keyValueMatch) {
            return (
              <div
                key={`kv-${index}`}
                className="grid gap-1 rounded-sm border border-border/70 bg-muted/20 px-3 py-2 md:grid-cols-[120px_1fr] md:gap-3"
              >
                <p className="text-xs font-medium text-muted-foreground">{keyValueMatch[1].trim()}</p>
                <ExpandableText
                  text={keyValueMatch[2].trim()}
                  threshold={170}
                  className="text-sm leading-6 text-foreground/90"
                />
              </div>
            )
          }

          if (/^-\s+/.test(trimmed)) {
            return (
              <ExpandableText
                key={`bullet-${index}`}
                text={`• ${trimmed.replace(/^-\s+/, "")}`}
                threshold={160}
                className="pl-4 text-sm leading-6 text-foreground/85"
              />
            )
          }

          if (/^\d+\.\s+/.test(trimmed)) {
            return (
              <ExpandableText
                key={`ordered-${index}`}
                text={trimmed}
                threshold={160}
                className="pl-4 text-sm leading-6 text-foreground/85"
              />
            )
          }

          return (
            <ExpandableText
              key={`text-${index}`}
              text={trimmed}
              threshold={180}
              className="text-sm leading-6 text-foreground/85"
            />
          )
        })}
      </div>
    )
  }

  const renderStructuredContent = () => {
    const summary = organizedContent.summary[0]

    return (
      <div className="space-y-4">
        {summary ? (
          <section className="rounded-sm border border-emerald-200/80 bg-emerald-50/70 p-4 dark:border-emerald-500/30 dark:bg-emerald-900/20">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <FileText className="h-3.5 w-3.5" />
              핵심 요약
            </div>
            <ExpandableText
              text={summary}
              threshold={180}
              className="text-sm leading-6 text-foreground"
            />
          </section>
        ) : null}

        {organizedContent.keyPoints.length > 0 ? (
          <section className="rounded-sm border border-sky-200/80 bg-sky-50/65 p-4 dark:border-sky-500/30 dark:bg-sky-900/20">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-sky-800 dark:text-sky-200">
              <ListChecks className="h-4 w-4" />
              핵심 포인트
            </div>
            <ul className="space-y-2">
              {organizedContent.keyPoints.map((point, index) => (
                <li key={`${point}-${index}`} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-100 text-[11px] font-semibold text-sky-700 dark:bg-sky-900/60 dark:text-sky-200">
                    {index + 1}
                  </span>
                  <ExpandableText
                    text={point}
                    threshold={130}
                    className="text-sm leading-6 text-foreground/90"
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {organizedContent.details.length > 0 ? (
          <section className="rounded-sm border border-amber-200/80 bg-amber-50/60 p-4 dark:border-amber-500/30 dark:bg-amber-900/15">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-200">
              <SquareDashedBottomCode className="h-4 w-4" />
              정리 내용
            </div>
            <div className="space-y-2">
              {organizedContent.details.map((item, index) => (
                <div
                  key={`${item.label}-${index}`}
                  className="grid gap-1 rounded-sm border border-amber-200/80 bg-background/80 px-3 py-2.5 dark:border-amber-400/30 dark:bg-amber-950/20 md:grid-cols-[110px_1fr] md:gap-3"
                >
                  <p className="text-xs font-medium text-amber-700/80 dark:text-amber-200/80">{item.label || `항목 ${index + 1}`}</p>
                  <ExpandableText
                    text={item.value}
                    threshold={170}
                    className="text-sm leading-6 text-foreground/90"
                  />
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    )
  }

  return (
    <article className="bg-card border border-border rounded-sm p-6 hover:border-foreground/20 transition-colors shadow-sm">
      <header className="mb-4">
        <div className="flex items-start justify-between gap-3 mb-2">
          <h2 className="text-lg md:text-xl font-semibold text-foreground leading-snug">
            {post.title}
          </h2>
          <div className="flex flex-wrap justify-end gap-1.5">
            {post.customCategory ? (
              <span className="inline-flex items-center rounded-sm bg-primary/10 px-2 py-1 text-xs text-primary whitespace-nowrap">
                압축 · {post.customCategory}
              </span>
            ) : null}
            {post.category ? (
              <span className="inline-flex items-center rounded-sm bg-secondary px-2 py-1 text-xs text-foreground whitespace-nowrap">
                {post.category}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <time dateTime={post.createdAt}>
            {formatDate(post.createdAt)}
          </time>
          {post.updatedAt && (
            <span className="text-muted-foreground/60">
              (수정됨: {formatDate(post.updatedAt)})
            </span>
          )}
        </div>
      </header>

      <div className="max-w-none leading-relaxed">
        {organizedContent.hasStructuredSections
          ? renderStructuredContent()
          : renderFallbackContent(post.content)}
      </div>

      {(showActions || onAssignCustomCategory) && (
        <footer className="mt-6 pt-4 border-t border-border flex gap-2">
          {onAssignCustomCategory ? (
            <Button variant="outline" size="sm" onClick={onAssignCustomCategory} className="gap-2">
              <Archive className="h-3 w-3" />
              압축 카테고리 지정
            </Button>
          ) : null}
          {showActions ? (
            <>
              <Button variant="outline" size="sm" onClick={onEdit} className="gap-2">
                <Edit className="h-3 w-3" />
                수정
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onDelete}
                className="gap-2 text-destructive hover:text-destructive"
              >
                <Trash2 className="h-3 w-3" />
                삭제
              </Button>
            </>
          ) : null}
        </footer>
      )}
    </article>
  )
}

interface ExpandableTextProps {
  text: string
  className: string
  threshold?: number
}

function ExpandableText({ text, className, threshold = 160 }: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false)
  const normalizedText = text.trim()

  if (normalizedText.length <= threshold) {
    return <p className={className}>{normalizedText}</p>
  }

  const preview = `${normalizedText.slice(0, threshold).trimEnd()}...`

  return (
    <div>
      <p className={className}>{expanded ? normalizedText : preview}</p>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setExpanded((prev) => !prev)}
        className="mt-1 h-auto px-0 py-0 text-xs font-medium text-primary hover:bg-transparent hover:text-primary/80"
      >
        {expanded ? "접기" : "더보기"}
      </Button>
    </div>
  )
}

function normalizeValue(text: string): string {
  return text
    .replace(/^[-*•]+\s+/, "")
    .replace(/^\d+[.)]\s+/, "")
    .trim()
}

function parseOrganizedContent(content: string): OrganizedContent & { hasStructuredSections: boolean } {
  const summary: string[] = []
  const keyPoints: string[] = []
  const details: OrganizedItem[] = []

  let currentSection: "summary" | "keyPoints" | "details" | null = null
  let hasStructuredSections = false

  for (const rawLine of content.split("\n")) {
    const trimmed = rawLine.trim()
    if (!trimmed) {
      continue
    }

    if (trimmed === "[요약]") {
      currentSection = "summary"
      hasStructuredSections = true
      continue
    }

    if (trimmed === "[핵심 포인트]") {
      currentSection = "keyPoints"
      hasStructuredSections = true
      continue
    }

    if (trimmed === "[정리 내용]") {
      currentSection = "details"
      hasStructuredSections = true
      continue
    }

    const keyValueMatch = trimmed.match(/^([^:\n]+?)\s*:\s*(.+)$/)
    const value = normalizeValue((keyValueMatch ? keyValueMatch[2] : trimmed).trim())
    if (!value) {
      continue
    }

    if (currentSection === "summary") {
      summary.push(value)
      continue
    }

    if (currentSection === "keyPoints") {
      keyPoints.push(value)
      continue
    }

    const label = keyValueMatch ? keyValueMatch[1].trim() : ""
    details.push({
      label,
      value,
    })
  }

  return {
    summary,
    keyPoints,
    details,
    hasStructuredSections,
  }
}
