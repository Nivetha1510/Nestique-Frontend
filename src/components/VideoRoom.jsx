// Video version of "furnish the room": scrolling plays the room furnishing itself. Once it has
// finished, the style buttons wipe between the finished-room photos.
import { useEffect, useRef, useState } from 'react'
import { useAnimationFrame, useInView, useReducedMotion, useScroll } from 'framer-motion'
import { Furnished, RoomHeader, ShopLook, defaultStyle } from './roomParts'
import { lastFrame, seekTowards, useVideoFile } from './useVideoFile'

const FINISH = 0.8 // the video ends here; the rest of the scroll holds the finished room

// the frame on screen as a picture, so it can wipe back in like the photos do
function snapshot(v) {
  try {
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    canvas.getContext('2d').drawImage(v, 0, 0)
    return canvas.toDataURL('image/jpeg', 0.92)
  } catch { return '' } // videos from other websites cannot be copied
}

export default function VideoRoom({ c, styles, parse, onError }) {
  const reduce = useReducedMotion()
  const home = defaultStyle(c, styles) // the style the video shows
  const [choice, setChoice] = useState(null) // { index, src } once a button has been used
  const [ended, setEnded] = useState(false)
  const [ratio, setRatio] = useState(1)
  const root = useRef()
  const track = useRef()
  const video = useRef()
  const near = useInView(root, { once: true, margin: '100% 0px' })
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] })
  const selected = Math.min(choice ? choice.index : home, styles.length - 1)
  const style = styles[selected]
  // reduced motion: a still photo of the finished room; the video is only needed if there is none
  const still = reduce && style.image
  const src = useVideoFile(c.video, near && !still, onError)

  useAnimationFrame(() => {
    const v = video.current
    if (reduce || !v || !(v.duration > 0)) return
    seekTowards(v, Math.min(scrollYProgress.get() / FINISH, 1) * lastFrame(v))
  })

  const look = (v) => {
    const done = v.duration > 0 && v.currentTime >= lastFrame(v) - 0.1
    setEnded(done)
    if (!done && !reduce) setChoice(null) // scrolling back shows the video again
  }
  const showEnd = (v) => { if (reduce && v.duration > 0) v.currentTime = lastFrame(v) }

  // load the photos early so the first wipe has its picture ready
  const photos = styles.map((s) => s.image).filter(Boolean).join('\n')
  useEffect(() => { if (near && photos) photos.split('\n').forEach((url) => { new Image().src = url }) }, [near, photos])

  const select = (index) => {
    const frame = () => (video.current ? snapshot(video.current) : '')
    const photo = styles[index].image
    // going back to the video's own style shows its last frame, which matches what was just on screen
    const picture = index === home ? frame() || photo : photo || frame()
    setChoice({ index, src: picture })
  }

  return (
    <div ref={root}>
      <section ref={track} className={`room film ${reduce ? 'still' : ''}`}>
        <div className="room-stick">
          <RoomHeader c={c} styles={styles} selected={selected} onSelect={select} locked={!reduce && !ended}
            hint={!reduce && <p className={`room-hint muted small ${ended ? 'done' : ''}`}>Scroll to furnish ↓</p>} />
          <div className="room-stage">
            <figure className="room-frame" style={still ? undefined : { '--ratio': ratio }}>
              {still ? <img src={style.image} alt={`${style.name} furnished room`} /> : (
                <>
                  <video ref={video} src={src || undefined} poster={c.poster || undefined} muted playsInline preload="auto"
                    aria-label={`${c.title || ''} ${c.accent || ''}`.trim()}
                    onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth) setRatio(v.videoWidth / v.videoHeight) }}
                    onLoadedData={(e) => { showEnd(e.currentTarget); look(e.currentTarget) }}
                    onSeeked={(e) => look(e.currentTarget)} onError={() => { if (src) onError() }} />
                  {choice?.src && <Furnished src={choice.src} name={style.name} wipeFirst />}
                </>
              )}
            </figure>
          </div>
        </div>
      </section>
      <ShopLook c={c} style={style} parse={parse} />
    </div>
  )
}
