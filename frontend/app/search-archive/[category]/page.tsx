import { notFound } from "next/navigation"
import { SearchArchiveView } from "@/components/search-archive-view"
import {
  ARCHIVE_CATEGORIES,
  archiveCategoryToSlug,
  archiveSlugToCategory,
} from "@/lib/archive-categories"

interface SearchArchiveCategoryPageProps {
  params: { category: string } | Promise<{ category: string }>
}

export function generateStaticParams() {
  return ARCHIVE_CATEGORIES.map((category) => ({
    category: archiveCategoryToSlug(category),
  }))
}

export default async function SearchArchiveCategoryPage({
  params,
}: SearchArchiveCategoryPageProps) {
  const resolvedParams = await Promise.resolve(params)
  const category = archiveSlugToCategory(resolvedParams.category)

  if (!category) {
    notFound()
  }

  return <SearchArchiveView initialCategory={category} />
}
