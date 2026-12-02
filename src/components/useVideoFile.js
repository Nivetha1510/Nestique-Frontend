// Source for a video that is moved by scrolling.
import { useEffect, useState } from 'react'

export const lastFrame = (v) => Math.max(v.duration - 0.05, 0)

// The whole file is downloaded first: jumping around a video otherwise needs a server that
// can send parts of a file, which Django's development server cannot.
export function useVideoFile(url, wanted, onMissing) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    if (!wanted) return undefined
    const abort = new AbortController()
    let local = ''
    fetch(url, { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Object.assign(new Error('Video not found'), { missing: true })
        return r.blob()
      })
      .then((file) => { local = URL.createObjectURL(file); setSrc(local) })
      .catch((e) => {
        if (abort.signal.aborted) return
        if (e.missing) onMissing()
        else setSrc(url) // another website may block the download but still allow playback
      })
    return () => { abort.abort(); if (local) URL.revokeObjectURL(local) }
  }, [url, wanted])
  return src
}

// call every frame: eases the video towards the wanted time
export function seekTowards(v, target) {
  if (v.seeking) return // never queue a second jump
  const gap = target - v.currentTime
  if (Math.abs(gap) > 0.02) v.currentTime = Math.abs(gap) < 0.08 ? target : v.currentTime + gap * 0.35
}
