import { useEffect, useState, useRef } from 'react'

function TableOfContents({ contentRef }) {
  const [headings, setHeadings] = useState([])
  const [activeId, setActiveId] = useState(null)
  const observerRef = useRef(null)

  // Parse headings from the rendered content whenever it changes
  useEffect(() => {
    if (!contentRef.current) return

    const els = contentRef.current.querySelectorAll('h1, h2, h3')
    if (els.length === 0) {
      setHeadings([])
      return
    }

    const parsed = []
    els.forEach((el, i) => {
      // Assign a stable id if missing
      if (!el.id) {
        el.id = `toc-heading-${i}`
      }
      parsed.push({
        id: el.id,
        text: el.textContent,
        level: parseInt(el.tagName[1], 10), // 1, 2, or 3
      })
    })
    setHeadings(parsed)
    setActiveId(parsed[0]?.id || null)
  }, [contentRef.current?.innerHTML])

  // Intersection Observer — highlight the heading most visible in the viewport
  useEffect(() => {
    if (headings.length === 0) return
    if (observerRef.current) observerRef.current.disconnect()

    const scrollContainer = contentRef.current?.closest('.main')

    const callback = (entries) => {
      // Pick the topmost intersecting heading
      const visible = entries
        .filter(e => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)

      if (visible.length > 0) {
        setActiveId(visible[0].target.id)
      }
    }

    observerRef.current = new IntersectionObserver(callback, {
      root: scrollContainer || null,
      rootMargin: '-10% 0px -70% 0px',
      threshold: 0,
    })

    headings.forEach(({ id }) => {
      const el = document.getElementById(id)
      if (el) observerRef.current.observe(el)
    })

    return () => observerRef.current?.disconnect()
  }, [headings])

  function handleClick(e, id) {
    e.preventDefault()
    const el = document.getElementById(id)
    if (!el) return

    const scrollContainer = contentRef.current?.closest('.main')
    if (scrollContainer) {
      const containerTop = scrollContainer.getBoundingClientRect().top
      const elTop = el.getBoundingClientRect().top
      const offset = elTop - containerTop + scrollContainer.scrollTop - 20
      scrollContainer.scrollTo({ top: offset, behavior: 'smooth' })
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    setActiveId(id)
  }

  if (headings.length === 0) return null

  return (
    <aside className="toc">
      <div className="toc-label">On this page</div>
      <nav className="toc-nav">
        {headings.map(({ id, text, level }) => (
          <a
            key={id}
            href={`#${id}`}
            className={[
              'toc-item',
              `toc-h${level}`,
              activeId === id ? 'toc-active' : '',
            ].join(' ')}
            onClick={(e) => handleClick(e, id)}
          >
            {text}
          </a>
        ))}
      </nav>
    </aside>
  )
}

export default TableOfContents
