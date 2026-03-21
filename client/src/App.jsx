import { useState, useEffect, useRef } from 'react'
import Sidebar from './components/Sidebar'
import Content from './components/Content'
import SearchBar from './components/SearchBar'
import TableOfContents from './components/TableOfContents'
import './App.css'

function App() {
  const [pages, setPages] = useState([])
  const [filteredPages, setFilteredPages] = useState([])
  const [activePage, setActivePage] = useState(null)
  const [html, setHtml] = useState('')
  const [wordCount, setWordCount] = useState(null)
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const articleRef = useRef(null)

  // Load page list on mount
  useEffect(() => {
    fetch('/api/pages')
      .then(r => r.json())
      .then(data => {
        setPages(data)
        setFilteredPages(data)
        if (data.length > 0) {
          loadPage(data[0].slug)
          setActivePage(data[0].slug)
        }
      })
  }, [])

  // Filter sidebar when search changes
  useEffect(() => {
    const q = searchQuery.toLowerCase()
    setFilteredPages(pages.filter(p => p.title.toLowerCase().includes(q)))
  }, [searchQuery, pages])

  function loadPage(slug) {
    setLoading(true)
    setActivePage(slug)
    fetch(`/api/pages/${slug}`)
      .then(r => r.json())
      .then(data => {
        setHtml(data.html)
        setWordCount(data.wordCount)
        setLoading(false)
      })
  }

  // Breadcrumb: find active page title
  const activeTitle = pages.find(p => p.slug === activePage)?.title || ''

  return (
    <div className="app">
      {/* EPAM Header — black bar, wordmark left, search right */}
      <header className="header">
        <div className="header-logo">
          <span className="logo-epam">EPAM</span>
          <span className="logo-divider" />
          <span className="logo-title">Knowledge Portal</span>
        </div>
        <SearchBar query={searchQuery} onChange={setSearchQuery} />
      </header>

      <div className="layout">
        {/* Left Sidebar */}
        <Sidebar
          pages={filteredPages}
          activePage={activePage}
          onSelect={loadPage}
        />

        {/* Main Content */}
        <main className="main">
          {/* Breadcrumb */}
          <nav className="breadcrumb">
            <span>Home</span>
            {activeTitle && (
              <>
                <span className="breadcrumb-sep">/</span>
                <span className="breadcrumb-active">{activeTitle}</span>
              </>
            )}
          </nav>

          <div className="content-with-toc">
            <div className="content-scroll-area">
              <Content html={html} loading={loading} wordCount={wordCount} articleRef={articleRef} />
            </div>
            <TableOfContents contentRef={articleRef} />
          </div>
        </main>
      </div>
    </div>
  )
}

export default App
