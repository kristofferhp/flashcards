import { useState, useEffect } from 'react'

export default function Flashcard({ card, onNext, onPrev, current, total }) {
  const [flipped, setFlipped] = useState(false)

  useEffect(() => {
    setFlipped(false)
  }, [card.id])

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-2xl mx-auto">
      <div className="text-sm font-medium text-indigo-400 tracking-wide uppercase">
        {card.category}
      </div>

      <div
        className="card-scene w-full cursor-pointer"
        style={{ height: '320px' }}
        onClick={() => setFlipped(f => !f)}
      >
        <div className={`card-inner ${flipped ? 'flipped' : ''}`}>
          {/* Front */}
          <div className="card-face card-front rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm flex items-center justify-center p-8">
            <p className="text-xl font-semibold text-white text-center leading-relaxed">
              {card.front}
            </p>
          </div>
          {/* Back */}
          <div className="card-face card-back rounded-2xl border border-indigo-500/30 bg-indigo-950/60 backdrop-blur-sm flex items-center justify-center p-8">
            <p className="text-base text-indigo-100 text-center leading-relaxed">
              {card.back}
            </p>
          </div>
        </div>
      </div>

      <p className="text-xs text-white/40">
        {flipped ? 'answer' : 'click card to reveal answer'}
      </p>

      <div className="flex items-center gap-4">
        <button
          onClick={onPrev}
          className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors disabled:opacity-30"
          disabled={current === 0}
        >
          ← Prev
        </button>
        <span className="text-white/50 text-sm tabular-nums">
          {current + 1} / {total}
        </span>
        <button
          onClick={onNext}
          className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors disabled:opacity-30"
          disabled={current === total - 1}
        >
          Next →
        </button>
      </div>
    </div>
  )
}
