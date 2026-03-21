import { useEffect, useRef } from 'react'
import hljs from 'highlight.js'

function Content({ html, loading, wordCount, articleRef }) {
  // articleRef is passed in from App so TableOfContents can also read it
  const internalRef = useRef(null)
  const ref = articleRef || internalRef

  // Run after every html change — highlight all code blocks and inject Copy buttons
  useEffect(() => {
    if (!ref.current) return

    const blocks = ref.current.querySelectorAll('pre code')
    blocks.forEach(codeEl => {
      const pre = codeEl.parentElement

      // Skip if already processed
      if (pre.classList.contains('hljs-processed')) return
      pre.classList.add('hljs-processed')

      // Highlight the code
      hljs.highlightElement(codeEl)

      // Detect language label from hljs class (e.g. "language-javascript" → "javascript")
      const langClass = [...codeEl.classList].find(c => c.startsWith('language-'))
      const lang = langClass
        ? langClass.replace('language-', '')
        : (codeEl.result?.language || '')

      // Wrap pre in a relative container so the button can be positioned
      const wrapper = document.createElement('div')
      wrapper.className = 'code-wrapper'
      pre.parentNode.insertBefore(wrapper, pre)
      wrapper.appendChild(pre)

      // Language badge
      if (lang) {
        const badge = document.createElement('span')
        badge.className = 'code-lang'
        badge.textContent = lang
        wrapper.appendChild(badge)
      }

      // Copy button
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
        const text = codeEl.innerText
        navigator.clipboard.writeText(text).then(() => {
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
  }, [html])

  if (loading) {
    return (
      <div className="content-loading">
        <div className="spinner" />
        <span>Loading...</span>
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

  return (
    <>
      {/* Metadata bar — word count */}
      {wordCount != null && (
        <div className="meta-bar">
          <span className="meta-item">
            <svg className="meta-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="1" y="2" width="14" height="1.5" rx="0.75" fill="currentColor"/>
              <rect x="1" y="6" width="10" height="1.5" rx="0.75" fill="currentColor"/>
              <rect x="1" y="10" width="12" height="1.5" rx="0.75" fill="currentColor"/>
              <rect x="1" y="14" width="7"  height="1.5" rx="0.75" fill="currentColor"/>
            </svg>
            {wordCount.toLocaleString()} words
          </span>
        </div>
      )}

      <article
        ref={ref}
        className="content-body"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </>
  )
}

export default Content
