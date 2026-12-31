import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

export function launchBrowser() {
  return chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_BIN || undefined
  })
}

// Keep generated screenshots separate from the original art and gallery inputs.
export function screenshotDir(name) {
  const directory = new URL('../test-results/' + name + '/', import.meta.url)
  mkdirSync(directory, { recursive: true })
  return fileURLToPath(directory)
}
