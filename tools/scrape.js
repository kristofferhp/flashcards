// Playwright scraper for certificates.dev React course
// Run: node tools/scrape.js
//
// 1. A browser window opens — log in manually
// 2. Script waits until it detects the training page
// 3. Discovers all lesson URLs from the sidebar
// 4. Visits each lesson and extracts external links + headings
// 5. Writes tools/scraped-raw.json when done

import { chromium } from 'playwright'
import { writeFileSync } from 'fs'

const COURSE_URL =
  'https://certificates.dev/react/dashboard/training/level-2-training'

// ── helpers ──────────────────────────────────────────────────────────────────

async function extractPageData(page, url) {
  // Check all frames (main + any iframes)
  const frames = page.frames()
  let links = []
  let headings = []

  for (const frame of frames) {
    try {
      const result = await frame.evaluate(() => {
        const seen = new Set()
        const foundLinks = []
        const foundHeadings = []

        // External links — search entire document, not just <main>
        document.querySelectorAll('a').forEach((el) => {
          const href = el.getAttribute('href') || ''
          const text = (el.innerText || el.textContent || '').trim()
          const abs = el.href // browser resolves relative URLs

          if (!abs || !abs.startsWith('http')) return
          if (abs.includes(location.hostname)) return
          if (seen.has(abs)) return
          seen.add(abs)
          foundLinks.push({ text: text || abs, href: abs })
        })

        // Headings for context
        document.querySelectorAll('h1,h2,h3').forEach((el) => {
          const t = (el.innerText || el.textContent || '').trim()
          if (t) foundHeadings.push({ tag: el.tagName, text: t })
        })

        return { links: foundLinks, headings: foundHeadings }
      })

      links = links.concat(result.links)
      headings = headings.concat(result.headings)
    } catch {
      // frame may be cross-origin — skip
    }
  }

  // Deduplicate links across frames
  const seen = new Set()
  links = links.filter((l) => {
    if (seen.has(l.href)) return false
    seen.add(l.href)
    return true
  })

  return { url, links, headings }
}

async function getAllLessonUrls(page) {
  // Expand all chapter dropdowns by clicking anything that looks like a toggle
  const toggles = page.locator(
    '[class*="chapter"], [class*="accordion"], [class*="collapse"], details summary'
  )
  const count = await toggles.count()
  for (let i = 0; i < count; i++) {
    try {
      await toggles.nth(i).click({ timeout: 1000 })
      await page.waitForTimeout(300)
    } catch {
      // not clickable — skip
    }
  }

  // Collect all internal lesson hrefs from the sidebar / nav
  const urls = await page.evaluate((host) => {
    const seen = new Set()
    const found = []

    document.querySelectorAll('a[href]').forEach((el) => {
      const abs = el.href
      if (!abs.includes(host)) return
      // lesson URLs contain 'training' and a query string
      if (!abs.includes('training')) return
      if (!abs.includes('chapter') && !abs.includes('part')) return
      if (seen.has(abs)) return
      seen.add(abs)
      found.push({
        url: abs,
        text: (el.innerText || el.textContent || '').trim(),
      })
    })
    return found
  }, new URL(COURSE_URL).hostname)

  return urls
}

// ── main ─────────────────────────────────────────────────────────────────────

async function main() {
  const browser = await chromium.launch({ headless: false, slowMo: 50 })
  const context = await browser.newContext()
  const page = await context.newPage()

  console.log('\n🌐 Opening browser — please log in...\n')
  await page.goto(COURSE_URL)

  // Wait for the user to authenticate — detect sidebar presence
  console.log('⏳ Waiting for you to log in (up to 3 minutes)...')
  await page.waitForSelector(
    '[class*="sidebar"], [class*="chapter"], [class*="lesson"], nav',
    { timeout: 180_000 }
  )
  console.log('✅ Logged in! Discovering lesson pages...\n')

  await page.waitForTimeout(1500) // let SPA settle

  const lessons = await getAllLessonUrls(page)
  console.log(`📋 Found ${lessons.length} lesson URLs in sidebar`)
  lessons.forEach((l, i) => console.log(`  ${i + 1}. ${l.text || l.url}`))
  console.log()

  const results = []

  for (let i = 0; i < lessons.length; i++) {
    const lesson = lessons[i]
    console.log(`[${i + 1}/${lessons.length}] ${lesson.text || lesson.url}`)

    try {
      await page.goto(lesson.url, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(1200) // wait for dynamic content
      // Try to also wait for the main content to appear
      await page
        .waitForSelector('main, article, [class*="content"], [class*="lesson"]', {
          timeout: 5000,
        })
        .catch(() => {})

      const data = await extractPageData(page, lesson.url)
      data.lessonTitle = lesson.text

      results.push(data)

      if (data.links.length > 0) {
        console.log(`   ↳ ${data.links.length} external link(s):`)
        data.links.forEach((l) => console.log(`     • ${l.text} → ${l.href}`))
      } else {
        console.log('   ↳ no external links found')
      }
    } catch (err) {
      console.error(`   ↳ ERROR: ${err.message}`)
      results.push({ url: lesson.url, lessonTitle: lesson.text, error: err.message, links: [], headings: [] })
    }
  }

  await browser.close()

  // Build output
  const output = {
    scrapedAt: new Date().toISOString(),
    totalLessons: results.length,
    totalLinks: results.reduce((n, r) => n + r.links.length, 0),
    lessons: results,
  }

  writeFileSync('tools/scraped-raw.json', JSON.stringify(output, null, 2))

  console.log('\n✅ Done!')
  console.log(`   ${results.length} lessons scraped`)
  console.log(`   ${output.totalLinks} total external links`)
  console.log('   Output: tools/scraped-raw.json\n')
  console.log('Next step: node tools/links-to-flashcards.js')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
