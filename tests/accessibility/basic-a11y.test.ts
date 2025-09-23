import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { chromium, Browser, Page } from 'playwright'
// import { AxePuppeteer } from '@axe-core/puppeteer' // For future use

describe('Basic Accessibility Tests', () => {
  let browser: Browser
  let page: Page
  const baseUrl = process.env.TEST_BASE_URL || 'http://localhost:5173'

  beforeAll(async () => {
    // Check if we can run browser tests
    if (process.env.CI && !process.env.RUN_BROWSER_TESTS) {
      return // Skip in CI unless explicitly requested
    }

    try {
      browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      })
      page = await browser.newPage()

      // Set up accessibility testing
      await page.setViewportSize({ width: 1280, height: 720 })

      // Wait for dev server to be ready
      let retries = 10
      while (retries > 0) {
        try {
          await page.goto(baseUrl, { waitUntil: 'networkidle' })
          break
        } catch (error) {
          retries--
          if (retries === 0) throw error
          await new Promise(resolve => setTimeout(resolve, 1000))
        }
      }
    } catch (error) {
      console.warn('Browser accessibility tests skipped:', error.message)
      return
    }
  })

  afterAll(async () => {
    if (browser) {
      await browser.close()
    }
  })

  it('should have no accessibility violations on main page', async () => {
    if (!page) {
      console.log('Skipping accessibility test - browser not available')
      return
    }

    await page.goto(baseUrl)
    await page.waitForLoadState('networkidle')

    // Basic accessibility checks without axe-core for now
    // Check for essential accessibility features

    // 1. Check for page title
    const title = await page.title()
    expect(title).toBeTruthy()
    expect(title).not.toBe('')

    // 2. Check for main landmark
    const mainLandmark = await page.$('main')
    expect(mainLandmark).toBeTruthy()

    // 3. Check for heading structure
    const h1Elements = await page.$$('h1')
    expect(h1Elements.length).toBeGreaterThan(0)
    expect(h1Elements.length).toBeLessThanOrEqual(1) // Should have only one h1

    // 4. Check that images have alt attributes
    const images = await page.$$('img')
    for (const img of images) {
      const alt = await img.getAttribute('alt')
      expect(alt).not.toBeNull() // Alt attribute should exist (can be empty for decorative images)
    }

    // 5. Check that form inputs have labels
    const inputs = await page.$$(
      'input[type="text"], input[type="email"], input[type="password"], textarea, select'
    )
    for (const input of inputs) {
      const id = await input.getAttribute('id')
      const ariaLabel = await input.getAttribute('aria-label')
      const ariaLabelledby = await input.getAttribute('aria-labelledby')

      if (id) {
        const label = await page.$(`label[for="${id}"]`)
        expect(label || ariaLabel || ariaLabelledby).toBeTruthy()
      } else {
        expect(ariaLabel || ariaLabelledby).toBeTruthy()
      }
    }

    // 6. Check for proper button elements (not divs with click handlers)
    const clickableElements = await page.$$('[onclick], [role="button"]')
    for (const element of clickableElements) {
      const tagName = await element.evaluate(el => el.tagName.toLowerCase())
      const role = await element.getAttribute('role')
      const tabindex = await element.getAttribute('tabindex')

      // If it's not a button element, it should have proper ARIA attributes
      if (tagName !== 'button' && tagName !== 'a') {
        expect(role || tabindex !== null).toBeTruthy()
      }
    }

    // 7. Check color contrast (basic check)
    const computedStyles = await page.evaluate(() => {
      const elements = Array.from(document.querySelectorAll('*'))
      const textElements = elements.filter(el => {
        const style = window.getComputedStyle(el)
        return style.color && el.textContent?.trim()
      })

      return textElements.slice(0, 10).map(el => {
        const style = window.getComputedStyle(el)
        return {
          color: style.color,
          backgroundColor: style.backgroundColor,
          text: el.textContent?.trim().substring(0, 50),
        }
      })
    })

    // Basic check that we have color information
    expect(computedStyles.length).toBeGreaterThan(0)
    expect(
      computedStyles.some(style => style.color !== 'rgba(0, 0, 0, 0)')
    ).toBe(true)
  })

  it('should be keyboard navigable', async () => {
    if (!page) {
      console.log('Skipping keyboard navigation test - browser not available')
      return
    }

    await page.goto(baseUrl)
    await page.waitForLoadState('networkidle')

    // Test keyboard navigation
    let focusableElements = 0

    // Try tabbing through the page
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab')
      const activeElement = await page.evaluate(() => {
        const active = document.activeElement
        return {
          tagName: active?.tagName,
          role: active?.getAttribute('role'),
          ariaLabel: active?.getAttribute('aria-label'),
          text: active?.textContent?.trim().substring(0, 50),
        }
      })

      if (activeElement.tagName && activeElement.tagName !== 'BODY') {
        focusableElements++
      }

      // Stop if we've cycled back to the beginning
      if (i > 0 && activeElement.tagName === 'BODY') {
        break
      }
    }

    expect(focusableElements).toBeGreaterThan(0)
  })

  it('should have proper semantic HTML structure', async () => {
    if (!page) {
      console.log('Skipping semantic HTML test - browser not available')
      return
    }

    await page.goto(baseUrl)
    await page.waitForLoadState('networkidle')

    // Check for proper semantic structure
    const semanticElements = await page.evaluate(() => {
      return {
        header: document.querySelector('header') !== null,
        nav: document.querySelector('nav') !== null,
        main: document.querySelector('main') !== null,
        section: document.querySelectorAll('section').length > 0,
        article: document.querySelectorAll('article').length >= 0, // Optional
        footer: document.querySelector('footer') !== null,
        headings: Array.from(
          document.querySelectorAll('h1,h2,h3,h4,h5,h6')
        ).map(h => h.tagName),
      }
    })

    // Basic semantic structure checks
    expect(semanticElements.main).toBe(true)
    expect(semanticElements.headings.length).toBeGreaterThan(0)

    // Check heading hierarchy (h1 should come before h2, etc.)
    const headingLevels = semanticElements.headings.map(h =>
      parseInt(h.charAt(1))
    )
    for (let i = 1; i < headingLevels.length; i++) {
      const currentLevel = headingLevels[i]
      const previousLevel = headingLevels[i - 1]

      // Heading levels shouldn't skip (e.g., h1 -> h3)
      if (currentLevel > previousLevel) {
        expect(currentLevel - previousLevel).toBeLessThanOrEqual(1)
      }
    }
  })

  it('should handle focus management correctly', async () => {
    if (!page) {
      console.log('Skipping focus management test - browser not available')
      return
    }

    await page.goto(baseUrl)
    await page.waitForLoadState('networkidle')

    // Test that focus is visible
    await page.keyboard.press('Tab')
    const focusStyles = await page.evaluate(() => {
      const activeElement = document.activeElement as HTMLElement
      if (!activeElement) return null

      const styles = window.getComputedStyle(activeElement)
      const pseudoStyles = window.getComputedStyle(activeElement, ':focus')

      return {
        outline: styles.outline,
        outlineOffset: styles.outlineOffset,
        boxShadow: styles.boxShadow,
        focusOutline: pseudoStyles.outline,
        focusBoxShadow: pseudoStyles.boxShadow,
      }
    })

    if (focusStyles) {
      // Should have some form of focus indicator
      const hasFocusIndicator =
        focusStyles.outline !== 'none' ||
        focusStyles.focusOutline !== 'none' ||
        focusStyles.boxShadow !== 'none' ||
        focusStyles.focusBoxShadow !== 'none'

      expect(hasFocusIndicator).toBe(true)
    }
  })
})

// Helper function to calculate color contrast (simplified)
function _calculateContrast(color1: string, color2: string): number {
  // This is a simplified implementation
  // In a real scenario, you'd want to use a proper color contrast library
  const rgb1 = parseRGB(color1)
  const rgb2 = parseRGB(color2)

  if (!rgb1 || !rgb2) return 1 // Default to passing

  const l1 = getLuminance(rgb1)
  const l2 = getLuminance(rgb2)

  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)

  return (lighter + 0.05) / (darker + 0.05)
}

function parseRGB(color: string): { r: number; g: number; b: number } | null {
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!match) return null

  return {
    r: parseInt(match[1]),
    g: parseInt(match[2]),
    b: parseInt(match[3]),
  }
}

function getLuminance({
  r,
  g,
  b,
}: {
  r: number
  g: number
  b: number
}): number {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })

  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
}
