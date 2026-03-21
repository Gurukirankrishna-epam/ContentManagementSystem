function Content({ html, loading }) {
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
    <article
      className="content-body"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export default Content
