import { useState, useEffect, useRef } from 'react'
import hljs from 'highlight.js'

function Content({
  html,
  loading,
  wordCount,
  articleRef,
  // Edit props
  markdown,
  onSave,
  // Search result props
  searchResults,
  onSearchResultClick,
  searchQuery,
}) {
  const internalRef = useRef(null)
  const ref = articleRef || internalRef

  const [editMode, setEditMode] = useState(false)
  const [editText, setEditText] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  // When we switch to a new page, exit edit mode
  useEffect(() => {
    setEditMode(false)
    setSaveError(null)
  }, [html])

  // Seed the editor text whenever the raw markdown changes
  useEffect(() => {
    if (markdown) setEditText(markdown)
  }, [markdown])

  // Syntax highlight + copy buttons (only when not editing)
  useEffect(() => {
    if (editMode || !ref.current) return
    const blocks = ref.current.querySelectorAll('pre code')
    blocks.forEach(codeEl => {
      const pre = codeEl.parentElement
      if (pre.classList.contains('hljs-processed')) return
      pre.classList.add('hljs-processed')
      hljs.highlightElement(codeEl)

      const langClass = [...codeEl.classList].find(c => c.startsWith('language-'))
      const lang = langClass ? langClass.replace('language-', '') : (codeEl.result?.language || '')

      const wrapper = document.createElement('div')
      wrapper.className = 'code-wrapper'
      pre.parentNode.insertBefore(wrapper, pre)
      wrapper.appendChild(pre)

      if (lang) {
        const badge = document.createElement('span')
        badge.className = 'code-lang'
        badge.textContent = lang
        wrapper.appendChild(badge)
      }

      const btn = document.createElement('button')
      btn.className = 'code-copy-btn'
      btn.setAttribute('aria-label', 'Copy code')
      btn.innerHTML = `
        <svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="5" y="1" width="9" height="11" rx="1" stroke="currentColor" stroke-width="1.4"/>
          <rect x="2" y="4" width="9" height="11" rx="1" fill="#1a1a1a" stroke="currentColor" stroke-width="1.4"/>
        </svg>
        <span>Copy</span>
      `
      btn.addEventListener('click', () => {
        navigator.clipboard.writeText(codeEl.innerText).then(() => {
          btn.classList.add('copied')
          btn.querySelector('span').textContent = 'Copied!'
          setTimeout(() => {
            btn.classList.remove('copied')
            btn.querySelector('span').textContent = 'Copy'
          }, 2000)
        })
      })
      wrapper.appendChild(btn)
    })
  }, [html, editMode])

  async function handleSave() {
    setSaving(true)
    setSaveError(null)
    try {
      await onSave(editText)
      setEditMode(false)
    } catch (e) {
      setSaveError('Save failed. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    setEditText(markdown)
    setEditMode(false)
    setSaveError(null)
  }

  if (loading) {
    return (
      <div className="content-loading">
        <div className="spinner" />
        <span>Loading...</span>
      </div>
    )
  }

  // ── Search results view ───────────────────────────────────────────────────
  if (searchResults && searchResults.length > 0) {
    return (
      <div className="search-results">
        <h2 className="search-results-heading">
          {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} for &ldquo;{searchQuery}&rdquo;
        </h2>
        {searchResults.map(result => (
          <div key={result.slug} className="search-result-card" onClick={() => onSearchResultClick(result.slug)}>
            <h3
              className="search-result-title"
              dangerouslySetInnerHTML={{ __html: result.title }}
            />
            <div className="search-result-meta">
              <span className="search-result-category">{result.category}</span>
              {result.tags.map(t => (
                <span key={t} className="tag-pill small">{t}</span>
              ))}
            </div>
            {result.snippets.map((snip, i) => (
              <p
                key={i}
                className="search-result-snippet"
                dangerouslySetInnerHTML={{ __html: snip }}
              />
            ))}
          </div>
        ))}
      </div>
    )
  }

  if (searchResults && searchResults.length === 0 && searchQuery) {
    return (
      <div className="content-empty">
        No results found for &ldquo;{searchQuery}&rdquo;.
      </div>
    )
  }

  if (!html) {
    return (
      <div className="content-empty">
        Select a page from the sidebar to get started.
      </div>
    )
  }

  // ── Normal / Edit view ───────────────────────────────────────────────────
  return (
    <>
      {/* Metadata bar */}
      <div className="meta-bar">
        {wordCount != null && (
          <span className="meta-item">
            <svg className="meta-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="1" y="2" width="14" height="1.5" rx="0.75" fill="currentColor"/>
              <rect x="1" y="6" width="10" height="1.5" rx="0.75" fill="currentColor"/>
              <rect x="1" y="10" width="12" height="1.5" rx="0.75" fill="currentColor"/>
              <rect x="1" y="14" width="7"  height="1.5" rx="0.75" fill="currentColor"/>
            </svg>
            {wordCount.toLocaleString()} words
          </span>
        )}

        {/* Edit / Save / Cancel controls */}
        <div className="meta-actions">
          {!editMode ? (
            <button className="btn-edit" onClick={() => setEditMode(true)}>
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M11.5 2.5l2 2L5 13H3v-2L11.5 2.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
              </svg>
              Edit
            </button>
          ) : (
            <>
              <button className="btn-save" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button className="btn-cancel" onClick={handleCancel} disabled={saving}>
                Cancel
              </button>
            </>
          )}
        </div>
      </div>

      {saveError && <div className="save-error">{saveError}</div>}

      {editMode ? (
        <div className="editor-area">
          <textarea
            className="editor-textarea"
            value={editText}
            onChange={e => setEditText(e.target.value)}
            spellCheck={false}
            aria-label="Edit page markdown"
          />
          <p className="editor-hint">
            Edit using Markdown. The YAML block at the top (between <code>---</code> lines) controls the category and tags.
          </p>
        </div>
      ) : (
        <article
          ref={ref}
          className="content-body"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </>
  )
}

export default Content
