import Link from "next/link"
import { BookOpen, Search, Bell, ArrowRight, Archive } from "lucide-react"

const features = [
  {
    href: "/introduction",
    icon: BookOpen,
    title: "소개글",
    description: "사이트와 작가에 대한 소개를 확인하세요",
  },
  {
    href: "/search-engine",
    icon: Search,
    title: "정보검색엔진",
    description: "AI 기반 창작 도우미로 무협, 판타지 설정을 탐구하세요",
  },
  {
    href: "/search-archive",
    icon: Archive,
    title: "검색 정리함",
    description: "검색엔진에서 얻은 정보를 정리하고 보관하세요",
  },
  {
    href: "/notices",
    icon: Bell,
    title: "공지사항",
    description: "사이트의 새로운 소식과 업데이트를 확인하세요",
  },
]

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[60vh] flex items-center justify-center bg-foreground text-background">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.1)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.1)_1px,transparent_1px)] bg-[size:4rem_4rem]" />
        <div className="relative text-center px-6 max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 text-balance">
            작가의 서재
          </h1>
          <p className="text-lg md:text-xl text-background/70 leading-relaxed text-pretty">
            무협과 판타지의 세계를 탐험하고,
            <br className="hidden md:block" />
            당신만의 이야기를 창조하세요
          </p>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-12 text-foreground">
            둘러보기
          </h2>
          
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon
              
              return (
                <Link
                  key={feature.href}
                  href={feature.href}
                  className="group p-6 bg-card border border-border rounded-sm hover:border-foreground/30 transition-all duration-300"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-secondary rounded-sm">
                      <Icon className="h-5 w-5 text-foreground" />
                    </div>
                    <h3 className="font-semibold text-foreground">
                      {feature.title}
                    </h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                    {feature.description}
                  </p>
                  <div className="flex items-center text-sm text-foreground/60 group-hover:text-foreground transition-colors">
                    <span>자세히 보기</span>
                    <ArrowRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Quote Section */}
      <section className="py-16 px-6 bg-secondary">
        <div className="max-w-2xl mx-auto text-center">
          <blockquote className="text-xl md:text-2xl italic text-foreground/80 leading-relaxed">
            &ldquo;이야기는 영혼의 양식이며, 창작은 세상을 바꾸는 힘이다&rdquo;
          </blockquote>
        </div>
      </section>
    </div>
  )
}
