// Converts tools/scraped-raw.json into flashcard stubs
// Run: node tools/links-to-flashcards.js
//
// For each external link found, generates a stub card:
//   front: "What does <link text> cover?" (you fill in back)
// Also produces a deduplicated link list ranked by how many lessons reference it.

import { readFileSync, writeFileSync } from 'fs'

const raw = JSON.parse(readFileSync('tools/scraped-raw.json', 'utf8'))

// Deduplicate links across all lessons, track which lessons reference each
const linkMap = new Map()

for (const lesson of raw.lessons) {
  for (const link of lesson.links ?? []) {
    if (!linkMap.has(link.href)) {
      linkMap.set(link.href, {
        href: link.href,
        text: link.text,
        lessons: [],
        count: 0,
      })
    }
    const entry = linkMap.get(link.href)
    entry.lessons.push(lesson.lessonTitle || lesson.url)
    entry.count++
  }
}

const allLinks = [...linkMap.values()].sort((a, b) => b.count - a.count)

// Generate stub flashcards — one per link
const stubs = allLinks.map((link, i) => ({
  id: `stub-${i + 1}`,
  category: guessCategoryFromLesson(link.lessons[0] || ''),
  front: link.text
    ? `What is covered at: "${link.text}"?`
    : `Describe the resource at ${link.href}`,
  back: 'TODO — visit ' + link.href,
  sourceLink: link.href,
  referencedInLessons: link.lessons,
}))

const output = {
  generatedAt: new Date().toISOString(),
  totalLinks: allLinks.length,
  allLinks,
  flashcardStubs: stubs,
}

writeFileSync('tools/flashcard-stubs.json', JSON.stringify(output, null, 2))

console.log(`✅ Generated ${stubs.length} flashcard stubs → tools/flashcard-stubs.json`)
console.log('\nTop referenced links:')
allLinks.slice(0, 10).forEach((l) => {
  console.log(`  (×${l.count}) ${l.text || l.href}`)
  console.log(`         ${l.href}`)
})

function guessCategoryFromLesson(lessonTitle) {
  const t = lessonTitle.toLowerCase()
  if (t.includes('hook') || t.includes('effect') || t.includes('ref')) return 'Hooks'
  if (t.includes('state')) return 'State'
  if (t.includes('jsx')) return 'JSX'
  if (t.includes('component')) return 'Components'
  if (t.includes('event')) return 'Event Handling'
  if (t.includes('router')) return 'React Router'
  if (t.includes('typescript')) return 'TypeScript'
  if (t.includes('javascript') || t.includes('async') || t.includes('promise')) return 'JavaScript'
  return 'Core Concepts & Tooling'
}
