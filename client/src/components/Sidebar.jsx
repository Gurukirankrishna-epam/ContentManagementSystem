function Sidebar({ pages, activePage, onSelect, activeTag, onTagClick }) {
  // Group pages by category
  const groups = {}
  for (const page of pages) {
    const cat = page.category || 'Uncategorised'
    if (!groups[cat]) groups[cat] = []
    groups[cat].push(page)
  }

  // Collect all unique tags across visible pages
  const allTags = [...new Set(pages.flatMap(p => p.tags || []))]

  return (
    <aside className="sidebar">
      {/* Tag filter pills */}
      {allTags.length > 0 && (
        <div className="sidebar-tags">
          <div className="sidebar-heading">Filter by tag</div>
          <div className="tag-list">
            {allTags.map(tag => (
              <button
                key={tag}
                className={`tag-pill ${activeTag === tag ? 'active' : ''}`}
                onClick={() => onTagClick(activeTag === tag ? null : tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Pages grouped by category */}
      {Object.entries(groups).map(([category, catPages]) => (
        <div key={category} className="sidebar-group">
          <div className="sidebar-heading">{category}</div>
          <nav className="sidebar-nav">
            {catPages.map(page => (
              <button
                key={page.slug}
                className={`sidebar-item ${activePage === page.slug ? 'active' : ''}`}
                onClick={() => onSelect(page.slug)}
              >
                {page.title}
              </button>
            ))}
          </nav>
        </div>
      ))}

      {pages.length === 0 && (
        <p className="sidebar-empty">No pages found</p>
      )}
    </aside>
  )
}

export default Sidebar
