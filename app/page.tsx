'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Label } from '@/components/ui/label'
import {
  FiSearch,
  FiExternalLink,
  FiCopy,
  FiDownload,
  FiX,
  FiCheck,
  FiAlertTriangle,
  FiAlertCircle,
  FiInfo,
  FiLink,
  FiGlobe,
  FiTrendingUp,
  FiTag,
  FiHome,
  FiClock,
  FiChevronDown,
  FiChevronUp,
  FiRefreshCw,
  FiBarChart2,
  FiTarget,
  FiFileText
} from 'react-icons/fi'

// ─── Types ──────────────────────────────────────────────────────────────────

interface AuditIssue {
  type: string
  severity: string
  description: string
  recommendation: string
}

interface ContentScore {
  page_url: string
  overall_score: number
  heading_structure_score: number
  keyword_density_score: number
  content_length_score: number
  readability_score: number
  image_alt_score: number
  issues: AuditIssue[]
  recommendations: string[]
}

interface KeywordOpportunity {
  keyword: string
  search_intent: string
  difficulty: string
  relevance_score: number
  current_coverage: string
  recommendation: string
}

interface MetaTag {
  page_url: string
  current_title: string
  optimized_title: string
  title_length: number
  current_description: string
  optimized_description: string
  description_length: number
  keywords_included: string[]
}

interface LinkSuggestion {
  source_page: string
  target_page: string
  anchor_text: string
  context: string
  priority: string
}

interface TopicalCluster {
  cluster_name: string
  pages: string[]
}

interface AuditSummary {
  overall_score: number
  content_score: number
  keywords_score: number
  meta_tags_score: number
  linking_score: number
  url_audited: string
  pages_analyzed: number
  summary: string
}

interface AuditData {
  audit_summary: AuditSummary
  content_analysis: {
    content_scores: ContentScore[]
    summary: string
  }
  keyword_research: {
    keyword_opportunities: KeywordOpportunity[]
    keyword_gaps: string[]
    summary: string
  }
  meta_tags: {
    meta_tags: MetaTag[]
    summary: string
  }
  internal_linking: {
    link_suggestions: LinkSuggestion[]
    orphan_pages: string[]
    topical_clusters: TopicalCluster[]
    summary: string
  }
}

interface HistoryEntry {
  id: string
  url: string
  date: string
  overallScore: number
  pagesAnalyzed: number
  data: AuditData
}

// ─── Constants ──────────────────────────────────────────────────────────────

const AGENT_ID = '699adef54dcab70276dd3cce'

const SAMPLE_AUDIT_DATA: AuditData = {
  audit_summary: {
    overall_score: 72,
    content_score: 68,
    keywords_score: 75,
    meta_tags_score: 62,
    linking_score: 80,
    url_audited: 'https://example.com',
    pages_analyzed: 12,
    summary: 'The website shows solid SEO fundamentals with room for improvement in meta tag optimization and content depth. Internal linking structure is well-organized with good topical clustering.'
  },
  content_analysis: {
    content_scores: [
      {
        page_url: 'https://example.com/',
        overall_score: 74,
        heading_structure_score: 82,
        keyword_density_score: 65,
        content_length_score: 70,
        readability_score: 78,
        image_alt_score: 60,
        issues: [
          { type: 'Missing Alt Text', severity: 'warning', description: '3 images are missing alt text attributes', recommendation: 'Add descriptive alt text to all images for accessibility and SEO.' },
          { type: 'Thin Content', severity: 'info', description: 'Page content is under 800 words', recommendation: 'Expand content to at least 1,200 words for better topical coverage.' },
          { type: 'Duplicate H1', severity: 'critical', description: 'Multiple H1 tags found on the page', recommendation: 'Use only one H1 tag per page. Move secondary headings to H2 or H3.' }
        ],
        recommendations: ['Add structured data markup for rich snippets', 'Include FAQ section targeting long-tail keywords', 'Optimize hero image file size for faster loading']
      },
      {
        page_url: 'https://example.com/about',
        overall_score: 65,
        heading_structure_score: 70,
        keyword_density_score: 58,
        content_length_score: 55,
        readability_score: 80,
        image_alt_score: 72,
        issues: [
          { type: 'Low Keyword Density', severity: 'warning', description: 'Primary keyword appears only twice in 600 words', recommendation: 'Naturally integrate primary keyword 4-6 times.' }
        ],
        recommendations: ['Add team member schema markup', 'Include testimonials section']
      }
    ],
    summary: 'Content quality is moderate. Primary issues include thin content on secondary pages and inconsistent heading hierarchy. Readability scores are strong across all pages.'
  },
  keyword_research: {
    keyword_opportunities: [
      { keyword: 'sustainable web design', search_intent: 'informational', difficulty: 'low', relevance_score: 92, current_coverage: 'not covered', recommendation: 'Create a dedicated blog post targeting this keyword with practical tips.' },
      { keyword: 'eco-friendly hosting', search_intent: 'commercial', difficulty: 'medium', relevance_score: 85, current_coverage: 'partially covered', recommendation: 'Expand existing hosting page to include eco-friendly comparisons.' },
      { keyword: 'carbon neutral website', search_intent: 'informational', difficulty: 'low', relevance_score: 88, current_coverage: 'not covered', recommendation: 'Create a landing page about carbon-neutral web practices.' },
      { keyword: 'best web design tools 2024', search_intent: 'commercial', difficulty: 'high', relevance_score: 70, current_coverage: 'partially covered', recommendation: 'Create a comprehensive comparison guide with original research.' }
    ],
    keyword_gaps: ['green web development', 'website carbon calculator', 'sustainable UX design', 'energy efficient web apps'],
    summary: 'Several high-relevance, low-difficulty keyword opportunities exist in the sustainability niche. The site has strong potential for informational content targeting eco-conscious developers.'
  },
  meta_tags: {
    meta_tags: [
      {
        page_url: 'https://example.com/',
        current_title: 'Example - Home',
        optimized_title: 'Example | Sustainable Web Design & Eco-Friendly Solutions',
        title_length: 55,
        current_description: 'Welcome to our website.',
        optimized_description: 'Discover sustainable web design solutions that reduce your digital carbon footprint. Expert eco-friendly hosting, green development practices, and carbon-neutral websites.',
        description_length: 158,
        keywords_included: ['sustainable web design', 'eco-friendly', 'carbon-neutral']
      },
      {
        page_url: 'https://example.com/about',
        current_title: 'About Us',
        optimized_title: 'About Example | Our Mission for Sustainable Digital Solutions',
        title_length: 58,
        current_description: 'Learn about our team.',
        optimized_description: 'Meet the team behind Example. We are committed to building sustainable digital experiences that minimize environmental impact while maximizing user engagement.',
        description_length: 155,
        keywords_included: ['sustainable digital', 'environmental impact']
      }
    ],
    summary: 'Current meta tags are generic and underutilize keyword opportunities. Optimized versions incorporate target keywords while maintaining natural readability and optimal character counts.'
  },
  internal_linking: {
    link_suggestions: [
      { source_page: '/blog/web-performance', target_page: '/services/hosting', anchor_text: 'eco-friendly hosting solutions', context: 'When discussing server optimization, link to hosting services page.', priority: 'high' },
      { source_page: '/about', target_page: '/blog/sustainability', anchor_text: 'our sustainability commitment', context: 'In the mission section, reference the sustainability blog post.', priority: 'medium' },
      { source_page: '/services', target_page: '/case-studies', anchor_text: 'see our recent projects', context: 'After listing services, direct users to relevant case studies.', priority: 'high' }
    ],
    orphan_pages: ['/privacy-policy', '/terms', '/old-blog-post-2022'],
    topical_clusters: [
      { cluster_name: 'Sustainable Web Design', pages: ['/blog/sustainability', '/services/green-hosting', '/about'] },
      { cluster_name: 'Web Performance', pages: ['/blog/web-performance', '/services/optimization', '/tools/speed-test'] }
    ],
    summary: 'Internal linking structure has 3 orphan pages that need connections. Two strong topical clusters have been identified. Adding suggested cross-links will strengthen topical authority.'
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getScoreColor(score: number): string {
  if (score >= 70) return 'text-emerald-700 bg-emerald-50 border-emerald-200'
  if (score >= 40) return 'text-amber-700 bg-amber-50 border-amber-200'
  return 'text-red-700 bg-red-50 border-red-200'
}

function getScoreTextColor(score: number): string {
  if (score >= 70) return 'text-emerald-600'
  if (score >= 40) return 'text-amber-600'
  return 'text-red-600'
}

function getSeverityConfig(severity: string) {
  switch (severity?.toLowerCase()) {
    case 'critical':
      return { icon: FiAlertCircle, color: 'text-red-600 bg-red-50 border-red-200', label: 'Critical' }
    case 'warning':
      return { icon: FiAlertTriangle, color: 'text-amber-600 bg-amber-50 border-amber-200', label: 'Warning' }
    default:
      return { icon: FiInfo, color: 'text-blue-600 bg-blue-50 border-blue-200', label: 'Info' }
  }
}

function getDifficultyConfig(difficulty: string) {
  switch (difficulty?.toLowerCase()) {
    case 'low':
      return { color: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    case 'medium':
      return { color: 'bg-amber-50 text-amber-700 border-amber-200' }
    case 'high':
      return { color: 'bg-red-50 text-red-700 border-red-200' }
    default:
      return { color: 'bg-muted text-muted-foreground border-border' }
  }
}

function getPriorityConfig(priority: string) {
  switch (priority?.toLowerCase()) {
    case 'high':
      return { color: 'bg-red-50 text-red-700 border-red-200' }
    case 'medium':
      return { color: 'bg-amber-50 text-amber-700 border-amber-200' }
    case 'low':
      return { color: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    default:
      return { color: 'bg-muted text-muted-foreground border-border' }
  }
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return dateStr
  }
}

// ─── Inline Components ──────────────────────────────────────────────────────

function ScoreBadge({ score, label, size = 'md' }: { score: number; label: string; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClasses = size === 'lg' ? 'w-24 h-24 text-2xl' : size === 'md' ? 'w-16 h-16 text-lg' : 'w-12 h-12 text-sm'
  const labelSize = size === 'lg' ? 'text-sm' : 'text-xs'
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`${sizeClasses} rounded-full border-2 flex items-center justify-center font-bold ${getScoreColor(score)}`}>
        {score ?? '--'}
      </div>
      <span className={`${labelSize} text-muted-foreground font-medium`}>{label}</span>
    </div>
  )
}

function SeverityBadge({ severity }: { severity: string }) {
  const config = getSeverityConfig(severity)
  const IconComp = config.icon
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
      <IconComp className="w-3 h-3" />
      {config.label}
    </span>
  )
}

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    const ok = await copyToClipboard(text)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }
  return (
    <button onClick={handleCopy} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors p-1 rounded hover:bg-muted" title="Copy to clipboard">
      {copied ? <FiCheck className="w-3.5 h-3.5 text-emerald-600" /> : <FiCopy className="w-3.5 h-3.5" />}
    </button>
  )
}

function LoadingOverlay({ step }: { step: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-8">
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 rounded-full border-4 border-muted" />
        <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <FiSearch className="w-8 h-8 text-primary" />
        </div>
      </div>
      <div className="text-center space-y-3">
        <h3 className="text-lg font-semibold text-foreground">Running SEO Audit</h3>
        <p className="text-sm text-muted-foreground animate-pulse">{step}</p>
      </div>
      <div className="w-full max-w-sm space-y-4">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-3/5" />
        <div className="grid grid-cols-2 gap-4 mt-6">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    </div>
  )
}

function AgentStatusSection({ activeAgentId, loading }: { activeAgentId: string | null; loading: boolean }) {
  const agents = [
    { id: AGENT_ID, name: 'SEO Audit Coordinator', purpose: 'Orchestrates content, keyword, meta, and linking sub-agents' }
  ]
  return (
    <Card className="glass-card">
      <CardContent className="py-3 px-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium">Powered by:</span>
          {agents.map((a) => (
            <span key={a.id} className="inline-flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${loading && activeAgentId === a.id ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'}`} />
              <span>{a.name}</span>
            </span>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Content Audit Tab ──────────────────────────────────────────────────────

function ContentAuditTab({ data }: { data: AuditData }) {
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({})
  const contentScores = Array.isArray(data?.content_analysis?.content_scores) ? data.content_analysis.content_scores : []

  const toggleExpand = (id: string) => {
    setExpandedCards(prev => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className="space-y-6">
      {data?.content_analysis?.summary && (
        <Card className="glass-card">
          <CardContent className="py-4 px-5">
            <div className="text-sm text-muted-foreground">{renderMarkdown(data.content_analysis.summary)}</div>
          </CardContent>
        </Card>
      )}
      {contentScores.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <FiFileText className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No content analysis data available.</p>
        </div>
      )}
      {contentScores.map((page, idx) => {
        const pageKey = `page-${idx}`
        const isExpanded = expandedCards[pageKey] ?? false
        const issues = Array.isArray(page?.issues) ? page.issues : []
        const recs = Array.isArray(page?.recommendations) ? page.recommendations : []
        return (
          <Card key={pageKey} className="glass-card overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-sm font-semibold truncate">{page?.page_url ?? 'Unknown Page'}</CardTitle>
                  <a href={page?.page_url ?? '#'} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline inline-flex items-center gap-1 mt-0.5">
                    <FiExternalLink className="w-3 h-3" /> View Page
                  </a>
                </div>
                <ScoreBadge score={page?.overall_score ?? 0} label="Score" size="sm" />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { label: 'Headings', score: page?.heading_structure_score ?? 0 },
                  { label: 'Keywords', score: page?.keyword_density_score ?? 0 },
                  { label: 'Length', score: page?.content_length_score ?? 0 },
                  { label: 'Readability', score: page?.readability_score ?? 0 },
                  { label: 'Image Alt', score: page?.image_alt_score ?? 0 }
                ].map((metric) => (
                  <div key={metric.label} className="text-center">
                    <div className={`text-lg font-bold ${getScoreTextColor(metric.score)}`}>{metric.score}</div>
                    <div className="text-xs text-muted-foreground">{metric.label}</div>
                  </div>
                ))}
              </div>

              {issues.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Issues ({issues.length})</h4>
                  {issues.map((issue, iIdx) => {
                    const sevConfig = getSeverityConfig(issue?.severity ?? 'info')
                    const SevIcon = sevConfig.icon
                    return (
                      <div key={iIdx} className={`p-3 rounded-lg border ${sevConfig.color}`}>
                        <div className="flex items-start gap-2">
                          <SevIcon className="w-4 h-4 mt-0.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-sm">{issue?.type ?? 'Issue'}</span>
                              <SeverityBadge severity={issue?.severity ?? 'info'} />
                            </div>
                            <p className="text-xs mt-1 opacity-90">{issue?.description ?? ''}</p>
                            {issue?.recommendation && (
                              <p className="text-xs mt-1.5 font-medium opacity-80">Fix: {issue.recommendation}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {recs.length > 0 && (
                <div>
                  <button onClick={() => toggleExpand(pageKey)} className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors">
                    Recommendations ({recs.length})
                    {isExpanded ? <FiChevronUp className="w-3.5 h-3.5" /> : <FiChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  {isExpanded && (
                    <ul className="mt-2 space-y-1.5">
                      {recs.map((rec, rIdx) => (
                        <li key={rIdx} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <FiCheck className="w-3.5 h-3.5 mt-0.5 text-emerald-500 shrink-0" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

// ─── Keyword Opportunities Tab ──────────────────────────────────────────────

function KeywordTab({ data }: { data: AuditData }) {
  const opportunities = Array.isArray(data?.keyword_research?.keyword_opportunities) ? data.keyword_research.keyword_opportunities : []
  const gaps = Array.isArray(data?.keyword_research?.keyword_gaps) ? data.keyword_research.keyword_gaps : []

  return (
    <div className="space-y-6">
      {data?.keyword_research?.summary && (
        <Card className="glass-card">
          <CardContent className="py-4 px-5">
            <div className="text-sm text-muted-foreground">{renderMarkdown(data.keyword_research.summary)}</div>
          </CardContent>
        </Card>
      )}

      {opportunities.length > 0 && (
        <Card className="glass-card overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FiTarget className="w-4 h-4 text-primary" />
              Keyword Opportunities
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Keyword</TableHead>
                    <TableHead className="text-xs">Intent</TableHead>
                    <TableHead className="text-xs">Difficulty</TableHead>
                    <TableHead className="text-xs">Relevance</TableHead>
                    <TableHead className="text-xs">Coverage</TableHead>
                    <TableHead className="text-xs">Recommendation</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {opportunities.map((kw, idx) => {
                    const diffConfig = getDifficultyConfig(kw?.difficulty ?? '')
                    return (
                      <TableRow key={idx}>
                        <TableCell className="font-medium text-sm">{kw?.keyword ?? ''}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs capitalize">{kw?.search_intent ?? 'N/A'}</Badge>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${diffConfig.color}`}>{kw?.difficulty ?? 'N/A'}</span>
                        </TableCell>
                        <TableCell>
                          <span className={`font-bold text-sm ${getScoreTextColor(kw?.relevance_score ?? 0)}`}>{kw?.relevance_score ?? 0}</span>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground capitalize">{kw?.current_coverage ?? 'unknown'}</TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-xs">{kw?.recommendation ?? ''}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {gaps.length > 0 && (
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FiTrendingUp className="w-4 h-4 text-amber-500" />
              Keyword Gaps
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {gaps.map((gap, idx) => (
                <Badge key={idx} variant="outline" className="text-xs">{gap}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {opportunities.length === 0 && gaps.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <FiTarget className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No keyword data available.</p>
        </div>
      )}
    </div>
  )
}

// ─── Meta Tags Tab ──────────────────────────────────────────────────────────

function MetaTagsTab({ data }: { data: AuditData }) {
  const metaTags = Array.isArray(data?.meta_tags?.meta_tags) ? data.meta_tags.meta_tags : []

  return (
    <div className="space-y-6">
      {data?.meta_tags?.summary && (
        <Card className="glass-card">
          <CardContent className="py-4 px-5">
            <div className="text-sm text-muted-foreground">{renderMarkdown(data.meta_tags.summary)}</div>
          </CardContent>
        </Card>
      )}

      {metaTags.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <FiTag className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No meta tag data available.</p>
        </div>
      )}

      {metaTags.map((mt, idx) => {
        const kwIncluded = Array.isArray(mt?.keywords_included) ? mt.keywords_included : []
        return (
          <Card key={idx} className="glass-card overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <FiGlobe className="w-4 h-4 text-primary shrink-0" />
                <CardTitle className="text-sm font-semibold truncate">{mt?.page_url ?? 'Unknown Page'}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Title comparison */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Title Tag</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-red-50/50 border border-red-100">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-red-600">Current</span>
                      <span className="text-xs text-muted-foreground">{mt?.title_length ?? 0} chars</span>
                    </div>
                    <p className="text-sm">{mt?.current_title ?? 'No title'}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-100">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-emerald-600">Optimized</span>
                      <CopyBtn text={mt?.optimized_title ?? ''} />
                    </div>
                    <p className="text-sm font-medium">{mt?.optimized_title ?? 'No suggestion'}</p>
                  </div>
                </div>
              </div>

              {/* Description comparison */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Meta Description</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-red-50/50 border border-red-100">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-red-600">Current</span>
                      <span className="text-xs text-muted-foreground">{mt?.description_length ?? 0} chars</span>
                    </div>
                    <p className="text-sm">{mt?.current_description ?? 'No description'}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-100">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-emerald-600">Optimized</span>
                      <CopyBtn text={mt?.optimized_description ?? ''} />
                    </div>
                    <p className="text-sm font-medium">{mt?.optimized_description ?? 'No suggestion'}</p>
                  </div>
                </div>
              </div>

              {kwIncluded.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Keywords Included</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {kwIncluded.map((kw, kIdx) => (
                      <Badge key={kIdx} variant="secondary" className="text-xs">{kw}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

// ─── Internal Linking Tab ───────────────────────────────────────────────────

function InternalLinkingTab({ data }: { data: AuditData }) {
  const linkSuggestions = Array.isArray(data?.internal_linking?.link_suggestions) ? data.internal_linking.link_suggestions : []
  const orphanPages = Array.isArray(data?.internal_linking?.orphan_pages) ? data.internal_linking.orphan_pages : []
  const topicalClusters = Array.isArray(data?.internal_linking?.topical_clusters) ? data.internal_linking.topical_clusters : []

  return (
    <div className="space-y-6">
      {data?.internal_linking?.summary && (
        <Card className="glass-card">
          <CardContent className="py-4 px-5">
            <div className="text-sm text-muted-foreground">{renderMarkdown(data.internal_linking.summary)}</div>
          </CardContent>
        </Card>
      )}

      {/* Link Suggestions */}
      {linkSuggestions.length > 0 && (
        <Card className="glass-card overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FiLink className="w-4 h-4 text-primary" />
              Link Suggestions ({linkSuggestions.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {linkSuggestions.map((link, idx) => {
              const prioConfig = getPriorityConfig(link?.priority ?? '')
              return (
                <div key={idx} className="p-3 rounded-lg border border-border bg-background/50 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${prioConfig.color}`}>{link?.priority ?? 'N/A'}</span>
                    <span className="text-xs text-muted-foreground">priority</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm flex-wrap">
                    <code className="px-2 py-0.5 rounded bg-muted text-xs font-mono">{link?.source_page ?? ''}</code>
                    <FiLink className="w-3.5 h-3.5 text-primary shrink-0" />
                    <code className="px-2 py-0.5 rounded bg-muted text-xs font-mono">{link?.target_page ?? ''}</code>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    <span className="font-medium">Anchor:</span>{' '}
                    <span className="text-primary font-medium">{link?.anchor_text ?? ''}</span>
                  </div>
                  {link?.context && (
                    <p className="text-xs text-muted-foreground">{link.context}</p>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}

      {/* Orphan Pages */}
      {orphanPages.length > 0 && (
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FiAlertTriangle className="w-4 h-4 text-amber-500" />
              Orphan Pages ({orphanPages.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {orphanPages.map((page, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2 rounded-lg bg-amber-50/50 border border-amber-100 text-sm">
                  <FiAlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <code className="text-xs font-mono">{page}</code>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Topical Clusters */}
      {topicalClusters.length > 0 && (
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FiBarChart2 className="w-4 h-4 text-primary" />
              Topical Clusters ({topicalClusters.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {topicalClusters.map((cluster, idx) => {
              const clusterPages = Array.isArray(cluster?.pages) ? cluster.pages : []
              return (
                <div key={idx} className="p-3 rounded-lg border border-border bg-background/50">
                  <h4 className="text-sm font-semibold mb-2">{cluster?.cluster_name ?? 'Unnamed Cluster'}</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {clusterPages.map((pg, pIdx) => (
                      <Badge key={pIdx} variant="outline" className="text-xs font-mono">{pg}</Badge>
                    ))}
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}

      {linkSuggestions.length === 0 && orphanPages.length === 0 && topicalClusters.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <FiLink className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No internal linking data available.</p>
        </div>
      )}
    </div>
  )
}

// ─── ErrorBoundary ──────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function Page() {
  // State
  const [currentView, setCurrentView] = useState<'dashboard' | 'results' | 'history'>('dashboard')
  const [auditResult, setAuditResult] = useState<AuditData | null>(null)
  const [auditHistory, setAuditHistory] = useState<HistoryEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [urlInput, setUrlInput] = useState('')
  const [keywords, setKeywords] = useState<string[]>([])
  const [keywordInput, setKeywordInput] = useState('')
  const [activeTab, setActiveTab] = useState('content')
  const [loadingStep, setLoadingStep] = useState('Initializing audit...')
  const [showSampleData, setShowSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [historySearch, setHistorySearch] = useState('')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const stepIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('seo_audit_history')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setAuditHistory(parsed)
        }
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  // Sample data toggle effect
  useEffect(() => {
    if (showSampleData && !auditResult) {
      setAuditResult(SAMPLE_AUDIT_DATA)
      setUrlInput('https://example.com')
      setKeywords(['sustainable web design', 'eco-friendly'])
      setCurrentView('results')
    } else if (!showSampleData && auditResult === SAMPLE_AUDIT_DATA) {
      setAuditResult(null)
      setUrlInput('')
      setKeywords([])
      setCurrentView('dashboard')
    }
  }, [showSampleData, auditResult])

  // Add keyword chip
  const addKeyword = useCallback((kw: string) => {
    const trimmed = kw.trim()
    if (trimmed && !keywords.includes(trimmed)) {
      setKeywords(prev => [...prev, trimmed])
    }
    setKeywordInput('')
  }, [keywords])

  const removeKeyword = useCallback((kw: string) => {
    setKeywords(prev => prev.filter(k => k !== kw))
  }, [])

  // Run audit
  const runAudit = useCallback(async () => {
    if (!urlInput.trim()) {
      setError('Please enter a valid URL to audit.')
      return
    }
    setLoading(true)
    setError(null)
    setLoadingStep('Initializing audit...')
    setActiveAgentId(AGENT_ID)
    setCurrentView('results')

    const steps = [
      'Analyzing content structure...',
      'Researching keyword opportunities...',
      'Generating optimized meta tags...',
      'Mapping internal link structure...',
      'Compiling comprehensive report...'
    ]
    let stepIndex = 0
    stepIntervalRef.current = setInterval(() => {
      stepIndex = (stepIndex + 1) % steps.length
      setLoadingStep(steps[stepIndex])
    }, 4000)

    const message = `Perform a comprehensive SEO audit for the following website: ${urlInput.trim()}${keywords.length > 0 ? `. Target keywords: ${keywords.join(', ')}` : ''}. Analyze all pages accessible from the main URL. Provide detailed scores, issues, keyword opportunities, optimized meta tags, and internal linking recommendations.`

    try {
      const result = await callAIAgent(message, AGENT_ID)

      if (stepIntervalRef.current) {
        clearInterval(stepIntervalRef.current)
        stepIntervalRef.current = null
      }

      if (result.success) {
        let data = result?.response?.result as any

        // Unwrap potential nesting
        if (data?.result && typeof data.result === 'object' && (data.result.audit_summary || data.result.content_analysis)) {
          data = data.result
        }
        if (data?.response && typeof data.response === 'object' && (data.response.audit_summary || data.response.content_analysis)) {
          data = data.response
        }

        // Try parsing if it's a string
        if (typeof data === 'string') {
          try { data = JSON.parse(data) } catch { /* leave as is */ }
        }

        const auditData: AuditData = {
          audit_summary: {
            overall_score: data?.audit_summary?.overall_score ?? 0,
            content_score: data?.audit_summary?.content_score ?? 0,
            keywords_score: data?.audit_summary?.keywords_score ?? 0,
            meta_tags_score: data?.audit_summary?.meta_tags_score ?? 0,
            linking_score: data?.audit_summary?.linking_score ?? 0,
            url_audited: data?.audit_summary?.url_audited ?? urlInput.trim(),
            pages_analyzed: data?.audit_summary?.pages_analyzed ?? 0,
            summary: data?.audit_summary?.summary ?? ''
          },
          content_analysis: {
            content_scores: Array.isArray(data?.content_analysis?.content_scores) ? data.content_analysis.content_scores : [],
            summary: data?.content_analysis?.summary ?? ''
          },
          keyword_research: {
            keyword_opportunities: Array.isArray(data?.keyword_research?.keyword_opportunities) ? data.keyword_research.keyword_opportunities : [],
            keyword_gaps: Array.isArray(data?.keyword_research?.keyword_gaps) ? data.keyword_research.keyword_gaps : [],
            summary: data?.keyword_research?.summary ?? ''
          },
          meta_tags: {
            meta_tags: Array.isArray(data?.meta_tags?.meta_tags) ? data.meta_tags.meta_tags : [],
            summary: data?.meta_tags?.summary ?? ''
          },
          internal_linking: {
            link_suggestions: Array.isArray(data?.internal_linking?.link_suggestions) ? data.internal_linking.link_suggestions : [],
            orphan_pages: Array.isArray(data?.internal_linking?.orphan_pages) ? data.internal_linking.orphan_pages : [],
            topical_clusters: Array.isArray(data?.internal_linking?.topical_clusters) ? data.internal_linking.topical_clusters : [],
            summary: data?.internal_linking?.summary ?? ''
          }
        }

        setAuditResult(auditData)

        // Save to history
        const historyEntry: HistoryEntry = {
          id: Date.now().toString(),
          url: urlInput.trim(),
          date: new Date().toISOString(),
          overallScore: auditData.audit_summary.overall_score,
          pagesAnalyzed: auditData.audit_summary.pages_analyzed,
          data: auditData
        }
        setAuditHistory(prev => {
          const updated = [historyEntry, ...prev]
          try {
            localStorage.setItem('seo_audit_history', JSON.stringify(updated))
          } catch { /* storage full */ }
          return updated
        })
      } else {
        setError(result?.error ?? 'Audit failed. Please try again.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unexpected error occurred.')
    }

    if (stepIntervalRef.current) {
      clearInterval(stepIntervalRef.current)
      stepIntervalRef.current = null
    }
    setLoading(false)
    setActiveAgentId(null)
  }, [urlInput, keywords])

  // Export report as JSON
  const exportReport = useCallback(() => {
    if (!auditResult) return
    const blob = new Blob([JSON.stringify(auditResult, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `seo-audit-${(auditResult?.audit_summary?.url_audited ?? 'report').replace(/[^a-z0-9]/gi, '-')}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [auditResult])

  // Open history entry
  const openHistoryEntry = useCallback((entry: HistoryEntry) => {
    setAuditResult(entry.data)
    setUrlInput(entry.url)
    setCurrentView('results')
  }, [])

  // Clear history
  const clearHistory = useCallback(() => {
    setAuditHistory([])
    try { localStorage.removeItem('seo_audit_history') } catch { /* ignore */ }
  }, [])

  // Filter history
  const filteredHistory = auditHistory.filter(entry =>
    (entry?.url ?? '').toLowerCase().includes(historySearch.toLowerCase())
  )

  return (
    <ErrorBoundary>
      <div className="min-h-screen gradient-bg text-foreground flex flex-col" style={{ letterSpacing: '-0.01em', lineHeight: '1.55' }}>
        {/* Header */}
        <header className="sticky top-0 z-50 glass-card border-b border-border/50 px-4 py-3">
          <div className="flex items-center justify-between max-w-full">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
                <FiSearch className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-serif font-semibold tracking-tight text-foreground">SEO Audit</h1>
                <p className="text-xs text-muted-foreground">Comprehensive Website Analysis</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
              </div>
            </div>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <aside className={`${sidebarCollapsed ? 'w-14' : 'w-52'} shrink-0 border-r border-border/50 glass-card transition-all duration-300 flex flex-col`}>
            <nav className="flex-1 p-2 space-y-1 mt-2">
              <button
                onClick={() => { setCurrentView('dashboard'); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${currentView === 'dashboard' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
              >
                <FiHome className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span>Dashboard</span>}
              </button>
              <button
                onClick={() => { setCurrentView('results'); }}
                disabled={!auditResult}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${currentView === 'results' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
              >
                <FiBarChart2 className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span>Results</span>}
              </button>
              <button
                onClick={() => { setCurrentView('history'); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${currentView === 'history' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
              >
                <FiClock className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span>History</span>}
              </button>
            </nav>
            <div className="p-2 border-t border-border/50">
              <button onClick={() => setSidebarCollapsed(prev => !prev)} className="w-full flex items-center justify-center py-2 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted">
                {sidebarCollapsed ? <FiChevronDown className="w-4 h-4 rotate-[-90deg]" /> : <FiChevronDown className="w-4 h-4 rotate-90" />}
              </button>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto">
            <ScrollArea className="h-full">
              <div className="max-w-5xl mx-auto p-6 space-y-6">
                {/* ═══ Dashboard View ═══ */}
                {currentView === 'dashboard' && (
                  <div className="space-y-6">
                    {/* Hero / Input Card */}
                    <Card className="glass-card">
                      <CardContent className="p-8">
                        <div className="text-center mb-8">
                          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                            <FiSearch className="w-8 h-8 text-primary" />
                          </div>
                          <h2 className="text-2xl font-serif font-bold text-foreground mb-2">Run an SEO Audit</h2>
                          <p className="text-sm text-muted-foreground max-w-md mx-auto">
                            Enter a website URL to get a comprehensive analysis of content quality, keyword opportunities, meta tags, and internal linking structure.
                          </p>
                        </div>

                        <div className="max-w-2xl mx-auto space-y-4">
                          {/* URL Input */}
                          <div className="space-y-1.5">
                            <Label htmlFor="url-input" className="text-sm font-medium">Website URL</Label>
                            <div className="relative">
                              <FiGlobe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                              <Input
                                id="url-input"
                                type="url"
                                placeholder="Enter website URL (e.g., https://example.com)"
                                value={urlInput}
                                onChange={(e) => setUrlInput(e.target.value)}
                                className="pl-10 h-12 text-sm"
                                onKeyDown={(e) => { if (e.key === 'Enter' && !loading) runAudit() }}
                              />
                            </div>
                          </div>

                          {/* Keyword chips input */}
                          <div className="space-y-1.5">
                            <Label htmlFor="kw-input" className="text-sm font-medium">
                              Seed Keywords <span className="text-muted-foreground font-normal">(optional)</span>
                            </Label>
                            <div className="flex items-center gap-2">
                              <div className="relative flex-1">
                                <FiTag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                  id="kw-input"
                                  placeholder="Type a keyword and press Enter"
                                  value={keywordInput}
                                  onChange={(e) => setKeywordInput(e.target.value)}
                                  className="pl-10 h-10 text-sm"
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault()
                                      addKeyword(keywordInput)
                                    }
                                  }}
                                />
                              </div>
                              <Button variant="outline" size="sm" onClick={() => addKeyword(keywordInput)} disabled={!keywordInput.trim()}>Add</Button>
                            </div>
                            {keywords.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {keywords.map((kw) => (
                                  <Badge key={kw} variant="secondary" className="pl-2 pr-1 py-0.5 flex items-center gap-1">
                                    <span className="text-xs">{kw}</span>
                                    <button onClick={() => removeKeyword(kw)} className="ml-0.5 p-0.5 rounded-full hover:bg-muted-foreground/20 transition-colors">
                                      <FiX className="w-3 h-3" />
                                    </button>
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Error display */}
                          {error && (
                            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700">
                              <FiAlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                              <div className="flex-1">
                                <p className="text-sm">{error}</p>
                                <button onClick={() => setError(null)} className="text-xs underline mt-1 hover:opacity-80">Dismiss</button>
                              </div>
                            </div>
                          )}

                          {/* Run button */}
                          <Button onClick={runAudit} disabled={loading || !urlInput.trim()} className="w-full h-12 text-sm font-semibold">
                            {loading ? (
                              <span className="flex items-center gap-2">
                                <FiRefreshCw className="w-4 h-4 animate-spin" />
                                Running Audit...
                              </span>
                            ) : (
                              <span className="flex items-center gap-2">
                                <FiSearch className="w-4 h-4" />
                                Run SEO Audit
                              </span>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Recent Audits */}
                    {auditHistory.length > 0 && (
                      <Card className="glass-card">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm font-semibold flex items-center gap-2">
                            <FiClock className="w-4 h-4 text-primary" />
                            Recent Audits
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {auditHistory.slice(0, 5).map((entry) => (
                              <button
                                key={entry.id}
                                onClick={() => openHistoryEntry(entry)}
                                className="w-full flex items-center justify-between p-3 rounded-xl border border-border/50 hover:border-primary/30 hover:bg-primary/5 transition-all text-left"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold border ${getScoreColor(entry.overallScore)}`}>
                                    {entry.overallScore}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium truncate">{entry.url}</p>
                                    <p className="text-xs text-muted-foreground">{formatDate(entry.date)} - {entry.pagesAnalyzed} pages</p>
                                  </div>
                                </div>
                                <FiChevronDown className="w-4 h-4 text-muted-foreground -rotate-90 shrink-0" />
                              </button>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Agent status */}
                    <AgentStatusSection activeAgentId={activeAgentId} loading={loading} />
                  </div>
                )}

                {/* ═══ Results View ═══ */}
                {currentView === 'results' && (
                  <div className="space-y-6">
                    {loading ? (
                      <LoadingOverlay step={loadingStep} />
                    ) : auditResult ? (
                      <>
                        {/* Summary Score Card */}
                        <Card className="glass-card overflow-hidden">
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between mb-6">
                              <div>
                                <h2 className="text-xl font-serif font-bold text-foreground">Audit Results</h2>
                                <p className="text-sm text-muted-foreground mt-1">
                                  {auditResult?.audit_summary?.url_audited ?? urlInput} - {auditResult?.audit_summary?.pages_analyzed ?? 0} pages analyzed
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={() => { setCurrentView('dashboard'); }}>
                                  <FiRefreshCw className="w-3.5 h-3.5 mr-1.5" />
                                  New Audit
                                </Button>
                                <Button variant="outline" size="sm" onClick={exportReport}>
                                  <FiDownload className="w-3.5 h-3.5 mr-1.5" />
                                  Export
                                </Button>
                              </div>
                            </div>

                            {/* Score display */}
                            <div className="flex flex-col sm:flex-row items-center gap-8">
                              <ScoreBadge score={auditResult?.audit_summary?.overall_score ?? 0} label="Overall" size="lg" />
                              <Separator orientation="vertical" className="hidden sm:block h-16" />
                              <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-4 w-full">
                                <ScoreBadge score={auditResult?.audit_summary?.content_score ?? 0} label="Content" />
                                <ScoreBadge score={auditResult?.audit_summary?.keywords_score ?? 0} label="Keywords" />
                                <ScoreBadge score={auditResult?.audit_summary?.meta_tags_score ?? 0} label="Meta Tags" />
                                <ScoreBadge score={auditResult?.audit_summary?.linking_score ?? 0} label="Linking" />
                              </div>
                            </div>

                            {/* Summary text */}
                            {auditResult?.audit_summary?.summary && (
                              <div className="mt-6 p-4 rounded-xl bg-muted/50 border border-border/50">
                                <div className="text-sm text-muted-foreground">{renderMarkdown(auditResult.audit_summary.summary)}</div>
                              </div>
                            )}
                          </CardContent>
                        </Card>

                        {/* Tabs */}
                        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                          <TabsList className="w-full grid grid-cols-4 h-11">
                            <TabsTrigger value="content" className="text-xs sm:text-sm gap-1.5">
                              <FiFileText className="w-3.5 h-3.5 hidden sm:block" />
                              Content
                            </TabsTrigger>
                            <TabsTrigger value="keywords" className="text-xs sm:text-sm gap-1.5">
                              <FiTarget className="w-3.5 h-3.5 hidden sm:block" />
                              Keywords
                            </TabsTrigger>
                            <TabsTrigger value="meta" className="text-xs sm:text-sm gap-1.5">
                              <FiTag className="w-3.5 h-3.5 hidden sm:block" />
                              Meta Tags
                            </TabsTrigger>
                            <TabsTrigger value="linking" className="text-xs sm:text-sm gap-1.5">
                              <FiLink className="w-3.5 h-3.5 hidden sm:block" />
                              Linking
                            </TabsTrigger>
                          </TabsList>

                          <TabsContent value="content" className="mt-4">
                            <ContentAuditTab data={auditResult} />
                          </TabsContent>
                          <TabsContent value="keywords" className="mt-4">
                            <KeywordTab data={auditResult} />
                          </TabsContent>
                          <TabsContent value="meta" className="mt-4">
                            <MetaTagsTab data={auditResult} />
                          </TabsContent>
                          <TabsContent value="linking" className="mt-4">
                            <InternalLinkingTab data={auditResult} />
                          </TabsContent>
                        </Tabs>

                        {/* Agent status */}
                        <AgentStatusSection activeAgentId={activeAgentId} loading={loading} />
                      </>
                    ) : (
                      <div className="text-center py-16 text-muted-foreground">
                        <FiBarChart2 className="w-12 h-12 mx-auto mb-4 opacity-30" />
                        <h3 className="text-lg font-semibold mb-2 text-foreground">No Results Yet</h3>
                        <p className="text-sm mb-4">Run an audit from the Dashboard to see results here.</p>
                        <Button variant="outline" onClick={() => setCurrentView('dashboard')}>
                          <FiHome className="w-4 h-4 mr-2" />
                          Go to Dashboard
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* ═══ History View ═══ */}
                {currentView === 'history' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-xl font-serif font-bold text-foreground">Audit History</h2>
                        <p className="text-sm text-muted-foreground mt-1">{auditHistory.length} audit{auditHistory.length !== 1 ? 's' : ''} recorded</p>
                      </div>
                      {auditHistory.length > 0 && (
                        <Button variant="outline" size="sm" onClick={clearHistory} className="text-destructive hover:text-destructive">
                          <FiX className="w-3.5 h-3.5 mr-1.5" />
                          Clear All
                        </Button>
                      )}
                    </div>

                    {auditHistory.length > 0 ? (
                      <>
                        {/* Search */}
                        <div className="relative">
                          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            placeholder="Search by URL..."
                            value={historySearch}
                            onChange={(e) => setHistorySearch(e.target.value)}
                            className="pl-10 h-10 text-sm"
                          />
                        </div>

                        {/* History Table */}
                        <Card className="glass-card overflow-hidden">
                          <CardContent className="p-0">
                            <div className="overflow-x-auto">
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead className="text-xs">URL</TableHead>
                                    <TableHead className="text-xs">Date</TableHead>
                                    <TableHead className="text-xs text-center">Score</TableHead>
                                    <TableHead className="text-xs text-center">Pages</TableHead>
                                    <TableHead className="text-xs text-right">Actions</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {filteredHistory.length === 0 ? (
                                    <TableRow>
                                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground text-sm">
                                        No audits matching &quot;{historySearch}&quot;
                                      </TableCell>
                                    </TableRow>
                                  ) : (
                                    filteredHistory.map((entry) => (
                                      <TableRow key={entry.id} className="cursor-pointer hover:bg-muted/50" onClick={() => openHistoryEntry(entry)}>
                                        <TableCell className="max-w-xs">
                                          <div className="flex items-center gap-2">
                                            <FiGlobe className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                            <span className="text-sm font-medium truncate">{entry.url}</span>
                                          </div>
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(entry.date)}</TableCell>
                                        <TableCell className="text-center">
                                          <span className={`inline-flex items-center justify-center w-10 h-7 rounded-md text-xs font-bold border ${getScoreColor(entry.overallScore)}`}>
                                            {entry.overallScore}
                                          </span>
                                        </TableCell>
                                        <TableCell className="text-center text-sm text-muted-foreground">{entry.pagesAnalyzed}</TableCell>
                                        <TableCell className="text-right">
                                          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); openHistoryEntry(entry) }}>
                                            <FiExternalLink className="w-3.5 h-3.5" />
                                          </Button>
                                        </TableCell>
                                      </TableRow>
                                    ))
                                  )}
                                </TableBody>
                              </Table>
                            </div>
                          </CardContent>
                        </Card>
                      </>
                    ) : (
                      <div className="text-center py-16 text-muted-foreground">
                        <FiClock className="w-12 h-12 mx-auto mb-4 opacity-30" />
                        <h3 className="text-lg font-semibold mb-2 text-foreground">No Audit History</h3>
                        <p className="text-sm mb-4">Run your first audit and it will appear here.</p>
                        <Button variant="outline" onClick={() => setCurrentView('dashboard')}>
                          <FiHome className="w-4 h-4 mr-2" />
                          Go to Dashboard
                        </Button>
                      </div>
                    )}

                    {/* Agent status */}
                    <AgentStatusSection activeAgentId={activeAgentId} loading={loading} />
                  </div>
                )}
              </div>
            </ScrollArea>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
