"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { X } from "lucide-react"

interface PostEditorProps {
  initialTitle?: string
  initialContent?: string
  initialCategory?: string
  categories?: readonly string[]
  onSave: (title: string, content: string, category?: string) => void
  onCancel: () => void
}

export function PostEditor({ 
  initialTitle = "", 
  initialContent = "", 
  initialCategory,
  categories,
  onSave, 
  onCancel 
}: PostEditorProps) {
  const [title, setTitle] = useState(initialTitle)
  const [content, setContent] = useState(initialContent)
  const [category, setCategory] = useState(initialCategory || categories?.[0] || "")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) {
      alert("제목과 내용을 모두 입력해주세요")
      return
    }

    if (categories?.length && !category) {
      alert("카테고리를 선택해주세요")
      return
    }

    onSave(title.trim(), content.trim(), categories?.length ? category : undefined)
  }

  return (
    <div className="fixed inset-0 bg-foreground/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-sm w-full max-w-2xl max-h-[90vh] flex flex-col shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">
            {initialTitle ? "글 수정" : "새 글 작성"}
          </h2>
          <button
            onClick={onCancel}
            className="p-1 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-foreground mb-2">
                제목
              </label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="글 제목을 입력하세요"
                className="w-full"
                autoFocus
              />
            </div>

            {categories?.length ? (
              <div>
                <label htmlFor="category" className="block text-sm font-medium text-foreground mb-2">
                  카테고리
                </label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 rounded-sm border border-input bg-background px-3 text-sm text-foreground"
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="flex-1">
              <label htmlFor="content" className="block text-sm font-medium text-foreground mb-2">
                내용
              </label>
              <Textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="내용을 입력하세요"
                className="w-full min-h-[300px] resize-none"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex gap-3 p-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              취소
            </Button>
            <Button type="submit" className="flex-1">
              {initialTitle ? "수정" : "등록"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
