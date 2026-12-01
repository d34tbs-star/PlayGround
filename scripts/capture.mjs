import { createRequire } from 'node:module'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const runtime = process.env.RUNTIME_DIR
const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
if (!runtime || !url || !output) throw new Error('Set RUNTIME_DIR, CAPTURE_URL, and CAPTURE_DIR.')
await mkdir(output, { recursive: true })
const { startForCapture } = await import(pathToFileURL(join(runtime, 'scripts/capture-start.mjs')).href)

const playwrightDir = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(playwrightDir, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse(await readFile(join(playwrightDir, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
if (process.platform === 'linux') {
  process.env.DISPLAY ||= ':' + (await readFile(join(playwrightDir, 'display'), 'utf8')).trim()
}

const transientStatuses = new Set([408, 429, 500, 502, 503, 504])
let browser
let exitCode = 0
try {
  browser = await chromium.launch({
    ...config.browser.launchOptions,
    timeout: 30000,
    args: [
      '--enable-unsafe-swiftshader',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
      '--disable-dev-shm-usage',
    ],
  }).catch(error => {
    error.exitCode = 75
    throw error
  })
  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height } }).catch(error => {
      error.exitCode = 75
      throw error
    })
    page.setDefaultTimeout(30000)
    const failures = []
    const origin = new URL(url).origin
    page.on('pageerror', error => failures.push(error.message))
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).origin === origin) {
        failures.push(`HTTP ${response.status()}: ${response.url()}`)
      }
    })

    const response = await page.goto(url, { waitUntil: 'commit', timeout: 20000 }).catch(error => {
      error.exitCode = 75
      throw error
    })
    if (!response?.ok()) {
      const status = response?.status()
      throw Object.assign(new Error(`HTTP ${status ?? 'no response'} loading preview`), {
        exitCode: !response || transientStatuses.has(status) ? 75 : 1,
      })
    }
    await page.locator('body').waitFor({ state: 'visible' })
    await page.locator('#play').waitFor({ state: 'visible' })
    const start = await startForCapture(page, { selector: '#play' })
    if (!start.clicked) throw new Error(`Could not start the game: ${start.reason}`)
    console.log(`Capture ${name}: clicked #play`)
    await page.waitForTimeout(1200)

    try {
      await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 60000 })
    } catch (error) {
      if (error.name === 'TimeoutError' || !browser.isConnected()) error.exitCode = 75
      throw error
    }
    if (failures.length) throw new Error(`Page/rendering failures during ${name} capture: ${failures.join('; ')}`)
    await page.close()
  }
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || (error.name === 'TimeoutError' || !browser?.isConnected() ? 75 : 1)
} finally {
  try {
    await browser?.close()
  } catch (error) {
    console.error(`Browser cleanup failed: ${error.message}`)
    exitCode ||= 75
  }
}
process.exitCode = exitCode
