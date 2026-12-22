// Slides mode's sidebar: the deck in order. Slides 1-10 show their number
// key (0 = 10th). The slide on the audience display is marked live.
export default function SlidesList({ slides, activeIndex, cleared, onSelect }) {
  if (slides.length === 0) {
    return (
      <p className="ctl-empty">
        No slides yet. Choose images or import a .pptx in the settings below the preview.
      </p>
    )
  }

  return (
    <ol className="ctl-thumbs">
      {slides.map((slide, index) => {
        const live = index === activeIndex && !cleared
        return (
          <li key={slide.id}>
            <button
              type="button"
              className="ctl-thumb"
              data-live={live || undefined}
              aria-current={live ? 'true' : undefined}
              onClick={() => onSelect(index)}
            >
              <img src={slide.url} alt="" className="ctl-thumb__image" />
              <span className="ctl-thumb__meta">
                {index < 10 && <kbd>{index === 9 ? 0 : index + 1}</kbd>}
                <span className="ctl-thumb__name">{slide.name}</span>
                {live && <span className="ctl-live-tag">Live</span>}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
