import { useEffect, useRef, useState } from 'react'

const CLOUDINARY_TAG = 'birthday-wishes-v2'
const FALLBACK_KEY = 'marvelous-birthday-wishes-v2'

function initials(name) {
  return name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
}

function encodeContextValue(value) {
  return encodeURIComponent(value)
}

function decodeContextValue(value) {
  try { return decodeURIComponent(value) } catch { return value }
}

export default function App() {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState('')
  const [wishes, setWishes] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState(null)
  const fileRef = useRef(null)

  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET

  useEffect(() => {
    let active = true

    async function loadWishes() {
      if (!cloudName) {
        if (active) setLoading(false)
        return
      }

      try {
        const response = await fetch(`https://res.cloudinary.com/${cloudName}/image/list/${CLOUDINARY_TAG}.json?cb=${Date.now()}`)
        if (!response.ok) throw new Error('Cloudinary wish list is not accessible')
        const data = await response.json()

        const cloudWishes = (data.resources || []).map((resource) => {
          const custom = resource.context?.custom || {}
          return {
            id: resource.public_id,
            name: decodeContextValue(custom.name || 'Anonymous'),
            message: decodeContextValue(custom.message || ''),
            photo_url: `https://res.cloudinary.com/${cloudName}/image/upload/v${resource.version}/${resource.public_id}.${resource.format || 'jpg'}`,
            created_at: custom.created_at || resource.created_at
          }
        }).filter((wish) => wish.message)

        const cached = readFallback()
        const combined = [...cloudWishes, ...cached].filter((wish, index, items) =>
          items.findIndex((item) => item.id === wish.id) === index
        )
        combined.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))

        if (active) setWishes(combined)
      } catch {
        if (active) setWishes(readFallback())
      } finally {
        if (active) setLoading(false)
      }
    }

    loadWishes()
    return () => { active = false }
  }, [cloudName])

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])

  function readFallback() {
    try { return JSON.parse(localStorage.getItem(FALLBACK_KEY) || '[]') } catch { return [] }
  }

  function saveFallback(wish) {
    const next = [wish, ...readFallback()].slice(0, 100)
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(next))
  }

  function handlePhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setNotice({ type: 'error', text: 'Please choose an image photo.' })
      event.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setNotice({ type: 'error', text: 'Your photo must be smaller than 5 MB.' })
      event.target.value = ''
      return
    }
    if (preview) URL.revokeObjectURL(preview)
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
    setNotice(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setNotice(null)

    if (!name.trim() || !message.trim() || !photo) {
      setNotice({ type: 'error', text: 'Please enter your name, a message and a photo.' })
      return
    }
    if (!cloudName || !uploadPreset) {
      setNotice({ type: 'error', text: 'Cloudinary is not configured. Add the Cloudinary variables and restart the site.' })
      return
    }

    setSubmitting(true)
    try {
      const createdAt = new Date().toISOString()
      const uploadData = new FormData()
      uploadData.append('file', photo)
      uploadData.append('upload_preset', uploadPreset)
      uploadData.append('folder', 'birthday-wishes-v2')
      uploadData.append('tags', CLOUDINARY_TAG)
      uploadData.append('context', `name=${encodeContextValue(name.trim())}|message=${encodeContextValue(message.trim())}|created_at=${encodeContextValue(createdAt)}`)

      const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: uploadData
      })
      const upload = await uploadResponse.json()
      if (!uploadResponse.ok) throw new Error(upload.error?.message || 'Photo upload failed.')

      const saved = {
        id: upload.public_id,
        name: name.trim(),
        message: message.trim(),
        photo_url: upload.secure_url,
        created_at: createdAt
      }
      saveFallback(saved)
      setWishes((current) => [saved, ...current])

      setName('')
      setMessage('')
      setPhoto(null)
      setPreview('')
      if (fileRef.current) fileRef.current.value = ''
      setNotice({ type: 'success', text: 'Your birthday wish has been collected. Thank you for the love!' })
    } catch (error) {
      setNotice({ type: 'error', text: error.message || 'Something went wrong. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  function exportCsv() {
    const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
    const rows = [['Name', 'Message', 'Photo URL', 'Created'], ...wishes.map((wish) => [wish.name, wish.message, wish.photo_url, wish.created_at])]
    const csv = rows.map((row) => row.map(escape).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'marvelous-birthday-wishes.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main>
      <header className="topbar"><a href="#top" className="brand"><span>MM</span> For Marvelous</a><a className="top-link" href="#leave-wish">Leave a wish</a></header>

      <section id="top" className="hero-section">
        <div className="orb orb-one" /><div className="orb orb-two" />
        <div className="hero-content">
          <div className="heart-mark">♥</div>
          <p className="eyebrow">A birthday wish collection</p>
          <h1>A little love<br /><em>from everyone</em></h1>
          <p className="hero-copy">Send Marvelous a birthday message and a memory captured in a photo.</p>
          <a className="primary-button" href="#leave-wish">Write your wish <span>↓</span></a>
        </div>
      </section>

      <section id="leave-wish" className="wish-section">
        <div className="section-heading">
          <p className="eyebrow">Your words matter</p>
          <h2>Leave her a little love</h2>
          <p>Kind words and a favourite photo will make a beautiful keepsake.</p>
        </div>

        <form className="wish-form" onSubmit={handleSubmit}>
          <div className="field name-field">
            <label htmlFor="name">Your name</label>
            <input id="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={50} placeholder="Full name" />
          </div>
          <div className="field message-field">
            <label htmlFor="message">Birthday message</label>
            <textarea id="message" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} placeholder="Write something from the heart..." />
          </div>
          <div className="field photo-field">
            <label htmlFor="photo">Your photo</label>
            <input ref={fileRef} id="photo" className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} />
            <button type="button" className={`photo-picker ${preview ? 'has-photo' : ''}`} onClick={() => fileRef.current?.click()}>
              {preview ? <img src={preview} alt="Selected photo preview" /> : <><span className="photo-icon">＋</span><strong>Choose a photo</strong><small>JPEG, PNG or WebP · 5 MB max</small></>}
            </button>
          </div>
          <button className="submit-button" type="submit" disabled={submitting}>{submitting ? 'Sending your love...' : 'Send birthday wish'} <span>→</span></button>
          {notice && <p className={`notice ${notice.type}`} role="status">{notice.text}</p>}
        </form>

        <div className="collection-header">
          <div><p className="eyebrow">Collected so far</p><h2>Birthday wishes</h2></div>
          {wishes.length > 0 && <button className="export-button" type="button" onClick={exportCsv}>Export CSV</button>}
        </div>

        {loading ? <div className="empty-state">Loading wishes...</div> : wishes.length === 0 ? <div className="empty-state"><div>♡</div><p>Be the first to leave a wish</p></div> : (
          <div className="wishes-grid">
            {wishes.map((wish) => (
              <article className="wish-card" key={wish.id || `${wish.name}-${wish.created_at}`}>
                {wish.photo_url && <img className="wish-photo" src={wish.photo_url} alt={`Photo from ${wish.name}`} />}
                <span className="quote">“</span>
                <p className="wish-message">{wish.message}</p>
                <div className="wish-author"><span className="avatar">{initials(wish.name)}</span><span><strong>{wish.name}</strong><small>Birthday well-wisher</small></span></div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer><p>Made with love, for Marvelous.</p><span>Birthday wishes collection · v2</span></footer>
    </main>
  )
}
