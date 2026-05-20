import { useState, useMemo } from 'react'
import allCards from '../flashcards.json'
import Flashcard from './components/Flashcard'

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const ALL = 'All'

export default function App() {
  const categories = useMemo(() => {
    const cats = [...new Set(allCards.map(c => c.category))]
    return [ALL, ...cats]
  }, [])

  const [activeCategory, setActiveCategory] = useState(ALL)
  const [shuffled, setShuffled] = useState(false)
  const [index, setIndex] = useState(0)

  const deck = useMemo(() => {
    const filtered = activeCategory === ALL
      ? allCards
      : allCards.filter(c => c.category === activeCategory)
    return shuffled ? shuffle(filtered) : filtered
  }, [activeCategory, shuffled])

  // Reset index when deck changes
  const [prevDeckKey, setPrevDeckKey] = useState('')
  const deckKey = activeCategory + shuffled
  if (deckKey !== prevDeckKey) {
    setPrevDeckKey(deckKey)
    setIndex(0)
  }

  const card = deck[index]

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <h1 className="text-lg font-bold tracking-tight">
          React Flashcards
          <span className="ml-2 text-xs font-normal text-indigo-400">certificates.dev</span>
        </h1>
        <button
          onClick={() => setShuffled(s => !s)}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            shuffled
              ? 'bg-indigo-600 text-white'
              : 'bg-white/10 text-white/70 hover:bg-white/20'
          }`}
        >
          {shuffled ? 'Shuffled' : 'Shuffle'}
        </button>
      </header>

      <nav className="flex gap-2 flex-wrap px-6 py-3 border-b border-white/10">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
              activeCategory === cat
                ? 'bg-indigo-600 text-white'
                : 'bg-white/10 text-white/60 hover:bg-white/20'
            }`}
          >
            {cat}
            {cat !== ALL && (
              <span className="ml-1 opacity-60">
                ({allCards.filter(c => c.category === cat).length})
              </span>
            )}
          </button>
        ))}
      </nav>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        {deck.length === 0 ? (
          <p className="text-white/40">No cards in this category.</p>
        ) : (
          <Flashcard
            card={card}
            current={index}
            total={deck.length}
            onPrev={() => setIndex(i => Math.max(0, i - 1))}
            onNext={() => setIndex(i => Math.min(deck.length - 1, i + 1))}
          />
        )}
      </main>

      <footer className="text-center text-xs text-white/20 pb-4">
        {deck.length} cards · click card to flip
      </footer>
    </div>
  )
}
