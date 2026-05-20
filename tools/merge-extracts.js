#!/usr/bin/env node
// Run: node tools/merge-extracts.js tools/extracted-*.json
// Merges all extracted JSON files into a single deduplicated report
// and generates candidate flashcard stubs you can fill in.

import { readFileSync, writeFileSync } from 'fs'
import { resolve } from 'path'

const files = process.argv.slice(2)
if (!files.length) {
  console.error('Usage: node tools/merge-extracts.js tools/extracted-*.json')
  process.exit(1)
}

const allLinks = new Map()  // href -> { text, sources }
const allHeadings = []
const allParagraphs = []

for (const file of files) {
  const data = JSON.parse(readFileSync(resolve(file), 'utf8'))
  const source = data.url

  for (const link of data.links ?? []) {
    if (allLinks.has(link.href)) {
      allLinks.get(link.href).sources.push(source)
    } else {
      allLinks.set(link.href, { text: link.text, href: link.href, sources: [source] })
    }
  }

  for (const h of data.headings ?? []) {
    allHeadings.push({ ...h, source })
  }

  for (const p of data.paragraphs ?? []) {
    if (p.length > 60 && p.length < 500) {
      allParagraphs.push({ text: p, source })
    }
  }
}

// Sort links by how many chapters reference them (most shared = most important)
const sortedLinks = [...allLinks.values()].sort((a, b) => b.sources.length - a.sources.length)

// Generate flashcard stubs from headings
const cardStubs = allHeadings
  .filter(h => h.level !== 'H1')
  .map((h, i) => ({
    id: `stub-${i + 1}`,
    category: 'FILL_IN',
    front: `What is ${h.text}?`,
    back: 'TODO',
    source: h.source
  }))

const report = {
  summary: {
    totalLinks: sortedLinks.length,
    totalHeadings: allHeadings.length,
    totalParagraphs: allParagraphs.length,
    filesProcessed: files.length
  },
  topLinks: sortedLinks.slice(0, 50),
  allLinks: sortedLinks,
  headings: allHeadings,
  flashcardStubs: cardStubs,
}

writeFileSync('tools/merged-report.json', JSON.stringify(report, null, 2))
console.log(`Done!`)
console.log(`  ${sortedLinks.length} unique external links`)
console.log(`  ${allHeadings.length} headings across ${files.length} pages`)
console.log(`  ${cardStubs.length} flashcard stubs generated`)
console.log(`  Output: tools/merged-report.json`)
