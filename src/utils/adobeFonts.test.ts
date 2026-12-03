import { afterEach, describe, expect, it } from 'vitest'
import { loadAdobeFonts } from './adobeFonts'

const KIT_SELECTOR = 'script[src="https://use.typekit.net/upw8sqh.js"]'

describe('loadAdobeFonts', () => {
  afterEach(() => {
    document.querySelectorAll(KIT_SELECTOR).forEach((script) => script.remove())
    document.documentElement.classList.remove('wf-loading', 'wf-inactive')
  })

  it('Adobe Fonts 킷 스크립트를 비동기로 붙인다', () => {
    loadAdobeFonts()

    const script = document.querySelector<HTMLScriptElement>(KIT_SELECTOR)
    expect(script).not.toBeNull()
    expect(script?.async).toBe(true)
    expect(document.documentElement.classList.contains('wf-loading')).toBe(true)
  })

  it('여러 번 불러도 한 번만 붙인다', () => {
    loadAdobeFonts()
    loadAdobeFonts()

    expect(document.querySelectorAll(KIT_SELECTOR)).toHaveLength(1)
  })
})
