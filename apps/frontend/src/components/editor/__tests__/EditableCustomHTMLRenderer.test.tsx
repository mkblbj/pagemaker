import React from 'react'
import { act, render, screen, waitFor } from '@/test-utils'
import { vi } from 'vitest'
import { EditableCustomHTMLRenderer } from '../EditableCustomHTMLRenderer'

vi.mock('@/components/feature/ImageSelectorDialog', () => ({
  default: () => null
}))

function getMockRangeRect() {
  return {
    x: 10,
    y: 10,
    width: 80,
    height: 20,
    top: 10,
    right: 90,
    bottom: 30,
    left: 10,
    toJSON: () => ({})
  } as DOMRect
}

function mockRangeRect(rangeClass: typeof Range) {
  Object.defineProperty(rangeClass.prototype, 'getBoundingClientRect', {
    configurable: true,
    value: getMockRangeRect
  })
}

function selectIframeText(iframe: HTMLIFrameElement, text: string) {
  const iframeDoc = iframe.contentDocument
  if (!iframeDoc) throw new Error('iframe document is not available')

  const textNode = iframeDoc.body.firstChild?.firstChild
  if (!textNode) throw new Error('iframe text node is not available')

  const start = textNode.textContent?.indexOf(text) ?? -1
  if (start < 0) throw new Error(`text "${text}" not found`)

  const range = iframeDoc.createRange()
  range.setStart(textNode, start)
  range.setEnd(textNode, start + text.length)

  const selection = iframeDoc.getSelection()
  if (!selection) throw new Error('iframe selection is not available')
  selection.removeAllRanges()
  selection.addRange(range)

  iframeDoc.dispatchEvent(new Event('selectionchange'))
}

describe('EditableCustomHTMLRenderer', () => {
  beforeEach(() => {
    mockRangeRect(Range)
  })

  it('进入文字编辑态后应常驻显示工具条', async () => {
    render(<EditableCustomHTMLRenderer html="<p>测试文字内容</p>" />)

    const iframe = screen.getByTitle('Custom HTML Content') as HTMLIFrameElement

    await waitFor(() => {
      expect(iframe.contentDocument?.body).toHaveTextContent('测试文字内容')
    })

    act(() => {
      iframe.contentDocument?.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    })

    await waitFor(() => {
      expect(screen.getByTitle('加粗 (B)')).toBeDisabled()
    })
  })

  it('拖选文字时应在首次 selectionchange 就显示浮动工具条', async () => {
    render(<EditableCustomHTMLRenderer html="<p>测试文字内容</p>" />)

    const iframe = screen.getByTitle('Custom HTML Content') as HTMLIFrameElement

    await waitFor(() => {
      expect(iframe.contentDocument?.body).toHaveTextContent('测试文字内容')
    })

    const iframeRange = (iframe.contentWindow as unknown as { Range?: typeof Range } | null)?.Range
    if (iframeRange) {
      mockRangeRect(iframeRange)
    }

    act(() => {
      iframe.contentDocument?.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
      selectIframeText(iframe, '文字')
    })

    await waitFor(() => {
      expect(screen.getByTitle('加粗 (B)')).not.toBeDisabled()
    })
  })
})
