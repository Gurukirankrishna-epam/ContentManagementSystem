function Sidebar({ pages, activePage, onSelect }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-heading">Pages</div>
      <nav className="sidebar-nav">
        {pages.length === 0 && (
          <p className="sidebar-empty">No pages found</p>
        )}
        {pages.map(page => (
          <button
            key={page.slug}
            className={`sidebar-item ${activePage === page.slug ? 'active' : ''}`}
            onClick={() => onSelect(page.slug)}
          >
            {page.title}
          </button>
        ))}
      </nav>
    </aside>
  )
}

export default Sidebar
