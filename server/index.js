import express from 'express'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { marked } from 'marked'
import matter from 'gray-matter'

const app = express()
const PORT = 3001

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const CONTENT_DIR = path.join(__dirname, 'content')

app.use(express.json())

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Parse a .md file and return all useful fields */
function parsePage(slug) {
  const filePath = path.join(CONTENT_DIR, `${slug}.md`)
  const raw = fs.readFileSync(filePath, 'utf-8')
  const { data, content } = matter(raw)     // split YAML frontmatter from body
  const title = extractTitle(content) || data.title || slug
  const category = data.category || 'Uncategorised'
  const tags = Array.isArray(data.tags) ? data.tags : []
  return { slug, title, category, tags, content, raw }
}

/** Extract the first # heading from markdown body */
function extractTitle(markdown) {
  const match = markdown.match(/^#\s+(.+)$/m)
  return match ? match[1].trim() : null
}

/** Count words — strips common markdown syntax */
function countWords(markdown) {
  const plain = markdown
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*?([^*]+)\*\*?/g, '$1')
    .replace(/`[^`]+`/g, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[_*~>#\-=|]/g, '')
    .trim()
  return plain.split(/\s+/).filter(w => w.length > 0).length
}

/**
 * Extract a short snippet around a match.
 * Returns the surrounding ~120 characters with the match wrapped in <mark>.
 */
function buildSnippet(text, query) {
  const lower = text.toLowerCase()
  const idx = lower.indexOf(query.toLowerCase())
  if (idx === -1) return null
  const start = Math.max(0, idx - 60)
  const end = Math.min(text.length, idx + query.length + 60)
  let snippet = text.slice(start, end).trim()
  if (start > 0) snippet = '…' + snippet
  if (end < text.length) snippet = snippet + '…'
  // Wrap all occurrences of the query in <mark> (case-insensitive)
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  snippet = snippet.replace(new RegExp(escaped, 'gi'), m => `<mark>${m}</mark>`)
  return snippet
}

/** Strip markdown syntax for plain-text search */
function toPlainText(markdown) {
  return markdown
    .replace(/```[\s\S]*?```/g, '')          // fenced code blocks
    .replace(/`[^`]+`/g, '')                 // inline code
    .replace(/^#{1,6}\s+/gm, '')             // headings
    .replace(/!\[.*?\]\(.*?\)/g, '')         // images
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')// links → label
    .replace(/[*_~>|]/g, '')                 // misc symbols
    .replace(/\n{2,}/g, '\n')
    .trim()
}

// ─── Routes ──────────────────────────────────────────────────────────────────

// GET /api/pages — list all pages with category + tags
app.get('/api/pages', (req, res) => {
  const files = fs.readdirSync(CONTENT_DIR).filter(f => f.endsWith('.md'))
  const pages = files.map(file => {
    const slug = file.replace('.md', '')
    const { title, category, tags } = parsePage(slug)
    return { slug, title, category, tags }
  })
  res.json(pages)
})

// GET /api/pages/:slug — single page as HTML + raw markdown
app.get('/api/pages/:slug', (req, res) => {
  const { slug } = req.params
  // Security: reject any slug that tries to escape the content folder
  if (!/^[a-zA-Z0-9_-]+$/.test(slug)) {
    return res.status(400).json({ error: 'Invalid slug' })
  }
  const filePath = path.join(CONTENT_DIR, `${slug}.md`)
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Page not found' })
  }
  const { title, category, tags, content, raw } = parsePage(slug)
  const html = marked(content)
  const wordCount = countWords(content)
  res.json({ slug, title, category, tags, html, markdown: raw, wordCount })
})

// PUT /api/pages/:slug — save updated markdown to disk
app.put('/api/pages/:slug', (req, res) => {
  const { slug } = req.params
  if (!/^[a-zA-Z0-9_-]+$/.test(slug)) {
    return res.status(400).json({ error: 'Invalid slug' })
  }
  const filePath = path.join(CONTENT_DIR, `${slug}.md`)
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Page not found' })
  }
  const { markdown } = req.body
  if (typeof markdown !== 'string' || markdown.trim() === '') {
    return res.status(400).json({ error: 'markdown field is required' })
  }
  // Write the new content to disk
  fs.writeFileSync(filePath, markdown, 'utf-8')
  // Return the freshly rendered result
  const { title, category, tags, content } = parsePage(slug)
  const html = marked(content)
  const wordCount = countWords(content)
  res.json({ slug, title, category, tags, html, markdown, wordCount })
})

// GET /api/search?q=... — server-side full-text search with highlighted snippets
app.get('/api/search', (req, res) => {
  const query = (req.query.q || '').trim()
  if (query.length < 2) {
    return res.json([])
  }
  const files = fs.readdirSync(CONTENT_DIR).filter(f => f.endsWith('.md'))
  const results = []

  for (const file of files) {
    const slug = file.replace('.md', '')
    const { title, category, tags, content } = parsePage(slug)
    const plainBody = toPlainText(content)
    const lowerQuery = query.toLowerCase()

    const titleMatch = title.toLowerCase().includes(lowerQuery)
    const bodyMatch = plainBody.toLowerCase().includes(lowerQuery)

    if (!titleMatch && !bodyMatch) continue

    // Build up to 2 snippets from the body
    const snippets = []
    let searchFrom = plainBody
    let remaining = searchFrom
    for (let i = 0; i < 2; i++) {
      const snip = buildSnippet(remaining, query)
      if (!snip) break
      snippets.push(snip)
      // Advance past this match so next snippet is from a different location
      const lowerRemaining = remaining.toLowerCase()
      const idx = lowerRemaining.indexOf(lowerQuery)
      if (idx === -1) break
      remaining = remaining.slice(idx + lowerQuery.length)
    }

    // Highlight the title if it matches
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const highlightedTitle = titleMatch
      ? title.replace(new RegExp(escaped, 'gi'), m => `<mark>${m}</mark>`)
      : title

    results.push({ slug, title: highlightedTitle, category, tags, snippets })
  }

  res.json(results)
})

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
})
