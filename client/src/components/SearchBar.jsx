function SearchBar({ query, onChange }) {
  return (
    <div className="searchbar">
      <svg className="searchbar-icon" viewBox="0 0 20 20" fill="none">
        <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="1.8" />
        <line x1="13" y1="13" x2="18" y2="18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <input
        type="text"
        className="searchbar-input"
        placeholder="Search pages..."
        value={query}
        onChange={e => onChange(e.target.value)}
      />
      {query && (
        <button className="searchbar-clear" onClick={() => onChange('')} aria-label="Clear">
          ×
        </button>
      )}
    </div>
  )
}

export default SearchBar
