function SearchBar({ query, onChange }) {
  return (
    <div className="searchbar">
      {/* Magnifier icon — matches epam.com search icon style */}
      <svg className="searchbar-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="8.5" cy="8.5" r="5" stroke="currentColor" strokeWidth="1.6" />
        <line x1="12.5" y1="12.5" x2="17.5" y2="17.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
      </svg>
      <input
        type="text"
        className="searchbar-input"
        placeholder="Search pages..."
        value={query}
        onChange={e => onChange(e.target.value)}
        aria-label="Search pages"
      />
      {query && (
        <button
          className="searchbar-clear"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          ×
        </button>
      )}
    </div>
  )
}

export default SearchBar
