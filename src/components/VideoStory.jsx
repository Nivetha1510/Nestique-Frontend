// Video version of "From timber to home" and "Built in layers": scrolling moves the video forwards and backwards.
import { useEffect, useRef, useState } from 'react'
import { useAnimationFrame, useInView, useReducedMotion, useScroll } from 'framer-motion'
import { lastFrame, seekTowards, useVideoFile } from './useVideoFile'

// the caption with the latest start time that the video has reached; a blank start means an equal share
function captionAt(time, layers, duration) {
  let best = 0
  let bestStart = -1
  for (let i = 0; i < 4; i++) {
    const set = layers[i]?.video_start
    const start = typeof set === 'number' ? set : ((duration || 4) * i) / 4 // length unknown until loaded
    if (time + 0.001 >= start && start >= bestStart) { best = i; bestStart = start }
  }
  return best
}

export default function VideoStory({ c, mode, onError }) {
  const reduce = useReducedMotion()
  const track = useRef()
  const video = useRef()
  const near = useInView(track, { once: true, margin: '150% 0px' })
  const [ratio, setRatio] = useState(16 / 9)
  const [time, setTime] = useState({ now: 0, duration: 0 })
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] })
  const layers = c.layers || []
  const step = captionAt(time.now, layers, time.duration)
  // captions follow the picture that is actually on screen
  const follow = (e) => setTime({ now: e.currentTarget.currentTime, duration: e.currentTarget.duration || 0 })

  const src = useVideoFile(c.video, near, onError)

  useAnimationFrame(() => {
    const v = video.current
    if (reduce || !v || !(v.duration > 0)) return
    seekTowards(v, Math.min(scrollYProgress.get() / 0.95, 1) * lastFrame(v))
  })

  // reduced motion: a still picture of the finished piece
  const showEnd = () => { const v = video.current; if (reduce && v?.duration > 0) v.currentTime = lastFrame(v) }
  useEffect(showEnd, [reduce])

  return (
    <section ref={track} className={`story video ${mode === 'explode' ? 'explode' : ''} ${reduce ? 'still' : ''}`}>
      <div className="story-stick">
        <header><p className="kicker">{c.kicker}</p><h2>{c.title} <em>{c.accent}</em></h2></header>
        <div className="story-media">
          <div className="story-frame" style={{ '--ratio': ratio }}>
            <video ref={video} src={src || undefined} poster={c.poster || undefined} muted playsInline preload="auto"
              aria-label={`${c.title || ''} ${c.accent || ''}`.trim()}
              onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth) setRatio(v.videoWidth / v.videoHeight) }}
              onLoadedData={(e) => { follow(e); showEnd() }} onSeeked={follow} onError={() => { if (src) onError() }} />
          </div>
        </div>
        <ol>
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className={reduce || i === step ? 'on' : ''}><b>{layers[i]?.name}</b><span>{layers[i]?.text}</span></li>
          ))}
        </ol>
      </div>
    </section>
  )
}
