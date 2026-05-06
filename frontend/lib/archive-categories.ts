export const ARCHIVE_CATEGORIES = [
  "무협 문파/세가",
  "무협 무공/심법",
  "무협 경지/수련",
  "무협 강호 사건/역사",
  "무협 인물/관계",
  "무협 지리/세력",
  "무협 비급/무기/영약",
  "판타지 종족/문화",
  "판타지 마법/주문",
  "판타지 신화/종교",
  "판타지 국가/정치",
  "판타지 길드/조직",
  "판타지 던전/몬스터",
  "판타지 유물/장비",
  "판타지 퀘스트/플롯",
  "공통 세계관",
  "무협 기타",
  "판타지 기타",
  "기타",
] as const

export const ARCHIVE_ALL_CATEGORY = "전체" as const

export type ArchiveCategory = (typeof ARCHIVE_CATEGORIES)[number]
export type ArchiveFilterCategory = typeof ARCHIVE_ALL_CATEGORY | ArchiveCategory

const ARCHIVE_CATEGORY_SLUGS: Record<ArchiveCategory, string> = {
  "무협 문파/세가": "wuxia-factions",
  "무협 무공/심법": "wuxia-martial-arts",
  "무협 경지/수련": "wuxia-training",
  "무협 강호 사건/역사": "wuxia-history",
  "무협 인물/관계": "wuxia-characters",
  "무협 지리/세력": "wuxia-regions",
  "무협 비급/무기/영약": "wuxia-items",
  "판타지 종족/문화": "fantasy-races",
  "판타지 마법/주문": "fantasy-magic",
  "판타지 신화/종교": "fantasy-myth-religion",
  "판타지 국가/정치": "fantasy-politics",
  "판타지 길드/조직": "fantasy-guilds",
  "판타지 던전/몬스터": "fantasy-dungeons",
  "판타지 유물/장비": "fantasy-artifacts",
  "판타지 퀘스트/플롯": "fantasy-quests",
  "공통 세계관": "shared-worldbuilding",
  "무협 기타": "wuxia-misc",
  "판타지 기타": "fantasy-misc",
  "기타": "misc",
}

const ARCHIVE_SLUG_TO_CATEGORY = Object.fromEntries(
  Object.entries(ARCHIVE_CATEGORY_SLUGS).map(([category, slug]) => [slug, category])
) as Record<string, ArchiveCategory>

const ARCHIVE_SLUG_ALIASES: Record<string, ArchiveCategory> = {
  world: "공통 세계관",
  story: "판타지 퀘스트/플롯",
  character: "무협 인물/관계",
  combat: "무협 무공/심법",
  magic: "판타지 마법/주문",
  faction: "판타지 길드/조직",
  race: "판타지 종족/문화",
  item: "판타지 유물/장비",
  dungeon: "판타지 던전/몬스터",
  martial: "무협 무공/심법",
}

const BROAD_ARCHIVE_CATEGORY_SET = new Set<ArchiveCategory>([
  "공통 세계관",
  "무협 기타",
  "판타지 기타",
  "기타",
])

const WUXIA_CONTEXT_KEYWORDS = [
  "무협",
  "무림",
  "강호",
  "문파",
  "세가",
  "정파",
  "사파",
  "협객",
  "비무",
  "내공",
  "심법",
  "중원",
  "주화입마",
  "jianghu",
]

const FANTASY_CONTEXT_KEYWORDS = [
  "판타지",
  "마법",
  "마나",
  "퀘스트",
  "던전",
  "길드",
  "드래곤",
  "엘프",
  "오크",
  "네크로맨서",
  "성기사",
  "신전",
  "이세계",
  "fantasy",
]

const CATEGORY_RULES: ReadonlyArray<{
  category: ArchiveCategory
  keywords: ReadonlyArray<string>
}> = [
  {
    category: "무협 문파/세가",
    keywords: [
      "문파",
      "세가",
      "남궁",
      "제갈",
      "당가",
      "팽가",
      "모용",
      "화산파",
      "무당파",
      "소림",
      "개방",
      "마교",
      "정파",
      "사파",
      "무림맹",
    ],
  },
  {
    category: "무협 무공/심법",
    keywords: [
      "무공",
      "심법",
      "검법",
      "권법",
      "장법",
      "창법",
      "보법",
      "경공",
      "내공",
      "내력",
      "초식",
      "검기",
      "절기",
      "합공",
    ],
  },
  {
    category: "무협 경지/수련",
    keywords: [
      "경지",
      "수련",
      "입문",
      "돌파",
      "폐관",
      "득도",
      "운기",
      "연공",
      "주화입마",
      "내상",
      "기혈",
      "병목",
      "심득",
      "수행",
    ],
  },
  {
    category: "무협 강호 사건/역사",
    keywords: [
      "강호",
      "무림사",
      "정사대전",
      "혈사",
      "암투",
      "대전",
      "원한",
      "복수전",
      "동맹",
      "배신",
      "중원전쟁",
      "강호행",
    ],
  },
  {
    category: "무협 인물/관계",
    keywords: [
      "협객",
      "고수",
      "장문인",
      "사형",
      "사제",
      "동문",
      "원수",
      "라이벌",
      "혈연",
      "가문관계",
      "인물관계",
      "사제관계",
      "주인공",
    ],
  },
  {
    category: "무협 지리/세력",
    keywords: [
      "중원",
      "강남",
      "변방",
      "산문",
      "본산",
      "무림맹",
      "세력권",
      "영지",
      "문파영역",
      "강호지도",
      "교국",
      "도시",
    ],
  },
  {
    category: "무협 비급/무기/영약",
    keywords: [
      "비급",
      "비전",
      "무기",
      "보검",
      "신병이기",
      "암기",
      "영약",
      "단약",
      "영물",
      "신물",
      "약초",
      "제련",
    ],
  },
  {
    category: "판타지 종족/문화",
    keywords: [
      "종족",
      "엘프",
      "드워프",
      "오크",
      "수인",
      "용족",
      "마족",
      "언데드",
      "문화",
      "관습",
      "부족",
      "민족",
      "족장",
      "race",
    ],
  },
  {
    category: "판타지 마법/주문",
    keywords: [
      "마법",
      "주문",
      "마나",
      "룬",
      "속성",
      "마법진",
      "시전",
      "스펠",
      "아케인",
      "원소",
      "스킬",
      "spell",
      "magic",
    ],
  },
  {
    category: "판타지 신화/종교",
    keywords: [
      "신화",
      "신전",
      "교단",
      "성직자",
      "사제",
      "성기사",
      "신탁",
      "가호",
      "천사",
      "신족",
      "제의",
      "계시",
      "religion",
      "myth",
    ],
  },
  {
    category: "판타지 국가/정치",
    keywords: [
      "왕국",
      "제국",
      "황실",
      "귀족",
      "공작",
      "영주",
      "정치",
      "외교",
      "동맹",
      "내전",
      "왕위",
      "국경",
      "empire",
      "kingdom",
    ],
  },
  {
    category: "판타지 길드/조직",
    keywords: [
      "길드",
      "기사단",
      "암살단",
      "마탑",
      "아카데미",
      "협회",
      "연합",
      "조직",
      "길드의뢰",
      "랭크",
      "guild",
      "order",
    ],
  },
  {
    category: "판타지 던전/몬스터",
    keywords: [
      "던전",
      "미궁",
      "보스",
      "몬스터",
      "마수",
      "마물",
      "필드",
      "레이드",
      "사냥",
      "드랍",
      "층계",
      "탐사",
      "dungeon",
      "monster",
    ],
  },
  {
    category: "판타지 유물/장비",
    keywords: [
      "유물",
      "아티팩트",
      "장비",
      "무구",
      "전설무기",
      "인챈트",
      "강화",
      "레어",
      "신기",
      "성유물",
      "artifact",
      "relic",
      "equipment",
    ],
  },
  {
    category: "판타지 퀘스트/플롯",
    keywords: [
      "퀘스트",
      "의뢰",
      "시나리오",
      "플롯",
      "서브스토리",
      "메인스토리",
      "전개",
      "회수",
      "복선",
      "분기",
      "퀘",
      "quest",
      "plot",
      "story",
    ],
  },
  {
    category: "공통 세계관",
    keywords: [
      "세계관",
      "설정",
      "룰",
      "법칙",
      "연대기",
      "역사",
      "지도",
      "지리",
      "경제",
      "사회",
      "문화",
      "문명",
      "worldbuilding",
      "lore",
    ],
  },
]

function scoreKeywordMatches(text: string, keywords: ReadonlyArray<string>): number {
  let score = 0

  for (const keyword of keywords) {
    const normalizedKeyword = keyword.toLowerCase().trim()
    if (!normalizedKeyword) {
      continue
    }

    if (text.includes(normalizedKeyword)) {
      score += normalizedKeyword.length >= 3 ? 2 : 1

      if (text.startsWith(normalizedKeyword)) {
        score += 1
      }
    }
  }

  return score
}

export function normalizeArchiveCategory(input?: string | null): ArchiveCategory {
  if (!input) {
    return "기타"
  }

  const matched = ARCHIVE_CATEGORIES.find((category) => category === input)
  return matched || "기타"
}

export function isBroadArchiveCategory(category: ArchiveCategory): boolean {
  return BROAD_ARCHIVE_CATEGORY_SET.has(category)
}

export function detectArchiveCategory(text: string): ArchiveCategory {
  const normalizedText = (text || "").toLowerCase()
  let bestCategory: ArchiveCategory | null = null
  let bestScore = 0

  for (const rule of CATEGORY_RULES) {
    const score = scoreKeywordMatches(normalizedText, rule.keywords)

    if (score > bestScore) {
      bestScore = score
      bestCategory = rule.category
    }
  }

  if (bestCategory && bestScore > 0) {
    return bestCategory
  }

  const wuxiaScore = scoreKeywordMatches(normalizedText, WUXIA_CONTEXT_KEYWORDS)
  const fantasyScore = scoreKeywordMatches(normalizedText, FANTASY_CONTEXT_KEYWORDS)

  if (wuxiaScore === 0 && fantasyScore === 0) {
    return "기타"
  }

  return wuxiaScore >= fantasyScore ? "무협 기타" : "판타지 기타"
}

export function archiveCategoryToSlug(category: ArchiveCategory): string {
  return ARCHIVE_CATEGORY_SLUGS[category]
}

export function archiveSlugToCategory(slug?: string | null): ArchiveCategory | null {
  if (!slug) {
    return null
  }

  let decodedSlug = slug.toLowerCase()

  try {
    decodedSlug = decodeURIComponent(slug).toLowerCase()
  } catch {
    decodedSlug = slug.toLowerCase()
  }

  return ARCHIVE_SLUG_TO_CATEGORY[decodedSlug] || ARCHIVE_SLUG_ALIASES[decodedSlug] || null
}

export function getArchiveCategoryPath(category: ArchiveCategory): string {
  return `/search-archive/${archiveCategoryToSlug(category)}`
}
