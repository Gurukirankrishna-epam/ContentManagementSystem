import { useState, useEffect, useRef, useCallback } from 'react'
import Sidebar from './components/Sidebar'
import Content from './components/Content'
import SearchBar from './components/SearchBar'
import TableOfContents from './components/TableOfContents'
import './App.css'

function App() {
  const [pages, setPages] = useState([])
  const [filteredPages, setFilteredPages] = useState([])
  const [activePage, setActivePage] = useState(null)
  const [pageData, setPageData] = useState(null)   // { html, markdown, wordCount, category, tags }
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState(null)  // null = not searching
  const [searchLoading, setSearchLoading] = useState(false)
  const [activeTag, setActiveTag] = useState(null)
  const articleRef = useRef(null)
  const searchTimeout = useRef(null)

  // Load page list on mount
  useEffect(() => {
    fetch('/api/pages')
      .then(r => r.json())
      .then(data => {
        setPages(data)
        setFilteredPages(data)
        if (data.length > 0) {
          loadPage(data[0].slug)
        }
      })
  }, [])

  // Filter sidebar by tag
  useEffect(() => {
    let result = pages
    if (activeTag) {
      result = result.filter(p => (p.tags || []).includes(activeTag))
    }
    setFilteredPages(result)
  }, [activeTag, pages])

  // Server-side search with debounce (fires after 300 ms of no typing)
  useEffect(() => {
    clearTimeout(searchTimeout.current)
    if (searchQuery.trim().length < 2) {
      setSearchResults(null)
      return
    }
    setSearchLoading(true)
    searchTimeout.current = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`)
        .then(r => r.json())
        .then(data => {
          setSearchResults(data)
          setSearchLoading(false)
        })
        .catch(() => setSearchLoading(false))
    }, 300)
    return () => clearTimeout(searchTimeout.current)
  }, [searchQuery])

  function loadPage(slug) {
    setLoading(true)
    setActivePage(slug)
    setSearchQuery('')        // clear search when navigating to a page
    setSearchResults(null)
    fetch(`/api/pages/${slug}`)
      .then(r => r.json())
      .then(data => {
        setPageData(data)
        setLoading(false)
      })
  }

  // Called by Content when the user clicks Save
  async function handleSave(newMarkdown) {
    const res = await fetch(`/api/pages/${activePage}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markdown: newMarkdown }),
    })
    if (!res.ok) throw new Error('Save failed')
    const updated = await res.json()
    setPageData(updated)
    // Refresh sidebar (title/category/tags might have changed)
    fetch('/api/pages')
      .then(r => r.json())
      .then(data => {
        setPages(data)
        setFilteredPages(
          activeTag ? data.filter(p => (p.tags || []).includes(activeTag)) : data
        )
      })
  }

  // Breadcrumb title
  const activeTitle = pages.find(p => p.slug === activePage)?.title || ''

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-logo">
          <span className="logo-epam">EPAM</span>
          <span className="logo-divider" />
          <span className="logo-title">Knowledge Portal</span>
        </div>
        <SearchBar query={searchQuery} onChange={setSearchQuery} loading={searchLoading} />
      </header>

      <div className="layout">
        {/* Left Sidebar */}
        <Sidebar
          pages={filteredPages}
          activePage={activePage}
          onSelect={loadPage}
          activeTag={activeTag}
          onTagClick={setActiveTag}
        />

        {/* Main Content */}
        <main className="main">
          {/* Breadcrumb */}
          <nav className="breadcrumb">
            <span>Home</span>
            {!searchResults && activeTitle && (
              <>
                <span className="breadcrumb-sep">/</span>
                <span className="breadcrumb-active">{activeTitle}</span>
              </>
            )}
            {searchResults && (
              <>
                <span className="breadcrumb-sep">/</span>
                <span className="breadcrumb-active">Search results</span>
              </>
            )}
          </nav>

          <div className="content-with-toc">
            <div className="content-scroll-area">
              <Content
                html={pageData?.html || ''}
                loading={loading}
                wordCount={pageData?.wordCount ?? null}
                articleRef={articleRef}
                markdown={pageData?.markdown || ''}
                onSave={handleSave}
                searchResults={searchResults}
                onSearchResultClick={loadPage}
                searchQuery={searchQuery}
              />
            </div>
            {/* Only show TOC when not in search mode */}
            {!searchResults && <TableOfContents contentRef={articleRef} />}
          </div>
        </main>
      </div>
    </div>
  )
}

export default App
