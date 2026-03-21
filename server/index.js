import express from 'express'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { marked } from 'marked'

const app = express()
const PORT = 3001

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const CONTENT_DIR = path.join(__dirname, 'content')

// Extract the first # heading from markdown as the page title
function extractTitle(markdown) {
  const match = markdown.match(/^#\s+(.+)$/m)
  return match ? match[1].trim() : 'Untitled'
}

// GET /api/pages — list all pages
app.get('/api/pages', (req, res) => {
  const files = fs.readdirSync(CONTENT_DIR).filter(f => f.endsWith('.md'))
  const pages = files.map(file => {
    const slug = file.replace('.md', '')
    const content = fs.readFileSync(path.join(CONTENT_DIR, file), 'utf-8')
    const title = extractTitle(content)
    return { slug, title }
  })
  res.json(pages)
})

// GET /api/pages/:slug — single page as HTML
app.get('/api/pages/:slug', (req, res) => {
  const { slug } = req.params
  const filePath = path.join(CONTENT_DIR, `${slug}.md`)
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Page not found' })
  }
  const markdown = fs.readFileSync(filePath, 'utf-8')
  const html = marked(markdown)
  res.json({ slug, html })
})

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
})
