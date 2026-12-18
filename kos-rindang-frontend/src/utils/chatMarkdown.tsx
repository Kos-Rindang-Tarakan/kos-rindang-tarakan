import { Fragment, type ReactNode } from 'react'

type TableAlignment = 'left' | 'center' | 'right'

const TABLE_SEPARATOR_PATTERN =
  /^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$/
const SINGLE_COL_SEPARATOR_PATTERN = /^\s*\|?\s*:?-{2,}:?\s*\|?\s*$/
const HORIZONTAL_RULE_PATTERN = /^\s*(?:[-*_]\s*){3,}$/
const HEADING_PATTERN = /^(#{1,4})\s+(.+)$/
const UNORDERED_LIST_PATTERN = /^\s*[-*•]\s+(.+)$/
const ORDERED_LIST_PATTERN = /^\s*\d+[.)]\s+(.+)$/
const BLOCKQUOTE_PATTERN = /^\s*>\s?(.*)$/

function isSafeHref(rawHref: string): boolean {
  const trimmed = rawHref.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true
  if (trimmed.startsWith('#')) return true
  try {
    const parsed = new URL(trimmed)
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    )
  } catch {
    return false
  }
}

function splitTableCells(row: string): string[] {
  let content = row.trim()
  if (content.startsWith('|')) {
    content = content.slice(1)
  }
  if (content.endsWith('|') && !content.endsWith('\\|')) {
    content = content.slice(0, -1)
  }

  const cells: string[] = []
  let current = ''
  for (let i = 0; i < content.length; i += 1) {
    const ch = content[i]
    if (ch === '\\' && content[i + 1] === '|') {
      current += '|'
      i += 1
      continue
    }
    if (ch === '|') {
      cells.push(current.trim())
      current = ''
      continue
    }
    current += ch
  }
  cells.push(current.trim())
  return cells
}

function isTableSeparatorLine(line: string, headerColumnCount: number): boolean {
  if (!line.includes('|') && headerColumnCount > 1) return false
  if (headerColumnCount === 1) {
    return SINGLE_COL_SEPARATOR_PATTERN.test(line)
  }
  return TABLE_SEPARATOR_PATTERN.test(line)
}

function parseTableAlignments(
  separatorLine: string,
  columnCount: number,
): TableAlignment[] {
  const rawCells = splitTableCells(separatorLine)
  return Array.from({ length: columnCount }, (_, index) => {
    const cell = rawCells[index] ?? ''
    const startsColon = cell.startsWith(':')
    const endsColon = cell.endsWith(':')
    if (startsColon && endsColon) return 'center'
    if (endsColon) return 'right'
    return 'left'
  })
}

function alignmentClass(alignment: TableAlignment): string {
  if (alignment === 'center') return 'text-center'
  if (alignment === 'right') return 'text-right'
  return 'text-left'
}

function isWordChar(ch: string | undefined): boolean {
  return Boolean(ch && /[A-Za-z0-9]/.test(ch))
}

function findMatchingClosingMarker(
  text: string,
  start: number,
  marker: string,
  allowWordBoundaryOnly = false,
): number {
  let index = text.indexOf(marker, start)
  while (index !== -1) {
    if (index > start) {
      const prevChar = text[index - 1]
      const nextChar = text[index + marker.length]
      const notPrecededBySpace = !/\s/.test(prevChar)
      const boundaryOk = !allowWordBoundaryOnly || !isWordChar(nextChar)
      if (notPrecededBySpace && boundaryOk) {
        return index
      }
    }
    index = text.indexOf(marker, index + 1)
  }
  return -1
}

function splitBareUrlTrailingPunctuation(rawUrl: string): {
  href: string
  trailing: string
} {
  let href = rawUrl
  let trailing = ''
  while (href.length > 0 && /[.,!?;:)]$/.test(href)) {
    const lastChar = href[href.length - 1]
    if (lastChar === ')') {
      const openParens = (href.match(/\(/g) ?? []).length
      const closeParens = (href.match(/\)/g) ?? []).length
      if (closeParens <= openParens) break
    }
    trailing = lastChar + trailing
    href = href.slice(0, -1)
  }
  return { href, trailing }
}

function findClosingLinkParen(
  text: string,
  startAfterOpenParen: number,
): number {
  let parenDepth = 1
  for (let idx = startAfterOpenParen; idx < text.length; idx += 1) {
    const ch = text[idx]
    if (ch === '\n' || /\s/.test(ch)) {
      return -1
    }
    if (ch === '(') {
      parenDepth += 1
    } else if (ch === ')') {
      parenDepth -= 1
      if (parenDepth === 0) return idx
    }
  }
  return -1
}

export function renderInlineMarkdown(text: string, depth = 0): ReactNode[] {
  if (!text) return []
  if (depth > 4) return [text]

  const nodes: ReactNode[] = []
  let buffer = ''
  let i = 0
  let keySeq = 0

  const flushBuffer = () => {
    if (buffer) {
      nodes.push(buffer)
      buffer = ''
    }
  }

  const nextKey = (prefix: string): string => {
    keySeq += 1
    return `${prefix}-${depth}-${keySeq}`
  }

  while (i < text.length) {
    const ch = text[i]

    if (ch === '\\' && i + 1 < text.length && /[\\`*_{}[\]()#+\-.!|~]/.test(text[i + 1])) {
      buffer += text[i + 1]
      i += 2
      continue
    }

    if (ch === '`') {
      const closeIdx = text.indexOf('`', i + 1)
      if (closeIdx > i + 1) {
        flushBuffer()
        nodes.push(
          <code
            key={nextKey('code')}
            className="px-1 py-0.5 rounded bg-rindang-50 border border-rindang-900/10 text-rindang-900 font-mono text-[11px]"
          >
            {text.slice(i + 1, closeIdx)}
          </code>,
        )
        i = closeIdx + 1
        continue
      }
    }

    if (ch === '[') {
      const closeBracket = text.indexOf(']', i + 1)
      if (closeBracket > i + 1 && text[closeBracket + 1] === '(') {
        const closeParen = findClosingLinkParen(text, closeBracket + 2)
        if (closeParen > closeBracket + 2) {
          const label = text.slice(i + 1, closeBracket)
          const rawHref = text.slice(closeBracket + 2, closeParen).trim()
          flushBuffer()
          if (isSafeHref(rawHref)) {
            const isExternal = /^https?:\/\//i.test(rawHref)
            nodes.push(
              <a
                key={nextKey('link')}
                href={rawHref}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                className="text-rindang-700 font-semibold underline underline-offset-2 hover:text-rindang-900 break-all"
              >
                {renderInlineMarkdown(label, depth + 1)}
              </a>,
            )
          } else {
            nodes.push(
              <Fragment key={nextKey('unsafe-link')}>
                {renderInlineMarkdown(label, depth + 1)}
              </Fragment>,
            )
          }
          i = closeParen + 1
          continue
        }
      }
    }

    if (text.startsWith('**', i) || text.startsWith('__', i)) {
      const marker = text.slice(i, i + 2)
      if (i + 2 < text.length && !/\s/.test(text[i + 2])) {
        const closeIdx = findMatchingClosingMarker(text, i + 2, marker)
        if (closeIdx !== -1) {
          flushBuffer()
          nodes.push(
            <strong key={nextKey('bold')} className="font-bold text-rindang-900">
              {renderInlineMarkdown(text.slice(i + 2, closeIdx), depth + 1)}
            </strong>,
          )
          i = closeIdx + 2
          continue
        }
      }
    }

    if (text.startsWith('~~', i)) {
      if (i + 2 < text.length && !/\s/.test(text[i + 2])) {
        const closeIdx = findMatchingClosingMarker(text, i + 2, '~~')
        if (closeIdx !== -1) {
          flushBuffer()
          nodes.push(
            <del key={nextKey('del')} className="line-through text-ink-muted">
              {renderInlineMarkdown(text.slice(i + 2, closeIdx), depth + 1)}
            </del>,
          )
          i = closeIdx + 2
          continue
        }
      }
    }

    if (ch === '*' || ch === '_') {
      const prevChar = i > 0 ? text[i - 1] : undefined
      const nextChar = text[i + 1]
      const canOpen =
        nextChar !== undefined &&
        nextChar !== ch &&
        !/\s/.test(nextChar) &&
        (ch === '*' || !isWordChar(prevChar))
      if (canOpen) {
        const closeIdx = findMatchingClosingMarker(
          text,
          i + 1,
          ch,
          ch === '_',
        )
        if (closeIdx !== -1) {
          flushBuffer()
          nodes.push(
            <em key={nextKey('em')} className="italic">
              {renderInlineMarkdown(text.slice(i + 1, closeIdx), depth + 1)}
            </em>,
          )
          i = closeIdx + 1
          continue
        }
      }
    }

    if (text.startsWith('https://', i) || text.startsWith('http://', i)) {
      const match = text.slice(i).match(/^https?:\/\/[^\s<>]+/)
      if (match) {
        const { href, trailing } = splitBareUrlTrailingPunctuation(match[0])
        if (href && isSafeHref(href)) {
          flushBuffer()
          nodes.push(
            <a
              key={nextKey('autolink')}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-rindang-700 font-semibold underline underline-offset-2 hover:text-rindang-900 break-all"
            >
              {href}
            </a>,
          )
          i += href.length
          if (trailing) {
            buffer += trailing
            i += trailing.length
          }
          continue
        }
      }
    }

    buffer += ch
    i += 1
  }

  flushBuffer()
  return nodes
}

function isBlockStarter(lines: string[], index: number): boolean {
  const line = lines[index]
  if (!line || !line.trim()) return true
  if (line.trim().startsWith('```')) return true
  if (HORIZONTAL_RULE_PATTERN.test(line)) return true
  if (HEADING_PATTERN.test(line)) return true
  if (BLOCKQUOTE_PATTERN.test(line)) return true
  if (UNORDERED_LIST_PATTERN.test(line)) return true
  if (ORDERED_LIST_PATTERN.test(line)) return true
  if (line.includes('|') && index + 1 < lines.length) {
    const headerCells = splitTableCells(line)
    if (isTableSeparatorLine(lines[index + 1], headerCells.length)) {
      return true
    }
  }
  return false
}

export function renderChatMarkdown(markdown: string): ReactNode {
  const normalized = markdown.replace(/\r\n?/g, '\n').trim()
  if (!normalized) return null

  const lines = normalized.split('\n')
  const blocks: ReactNode[] = []
  let i = 0
  let blockKey = 0

  const nextBlockKey = (prefix: string): string => {
    blockKey += 1
    return `${prefix}-${blockKey}`
  }

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i += 1
      continue
    }

    if (trimmed.startsWith('```')) {
      const codeLines: string[] = []
      i += 1
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i += 1
      }
      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i += 1
      }
      blocks.push(
        <pre
          key={nextBlockKey('pre')}
          className="w-full overflow-x-auto rounded-xl bg-rindang-950 text-emerald-100 p-2.5 text-[11px] font-mono leading-relaxed"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      )
      continue
    }

    if (line.includes('|') && i + 1 < lines.length) {
      const headers = splitTableCells(line)
      if (
        headers.length > 0 &&
        isTableSeparatorLine(lines[i + 1], headers.length)
      ) {
        const alignments = parseTableAlignments(lines[i + 1], headers.length)
        i += 2
        const rows: string[][] = []
        while (
          i < lines.length &&
          lines[i].trim() !== '' &&
          lines[i].includes('|') &&
          !HEADING_PATTERN.test(lines[i]) &&
          !lines[i].trim().startsWith('```')
        ) {
          const parsedRow = splitTableCells(lines[i])
          const normalizedRow = Array.from(
            { length: headers.length },
            (_, colIdx) => parsedRow[colIdx] ?? '',
          )
          rows.push(normalizedRow)
          i += 1
        }

        blocks.push(
          <div
            key={nextBlockKey('table')}
            className="w-full overflow-x-auto rounded-xl border border-rindang-900/15 bg-white"
          >
            <table className="w-full border-collapse text-[11px] leading-snug">
              <thead className="bg-rindang-50 text-rindang-900 border-b border-rindang-900/15">
                <tr>
                  {headers.map((cell, colIdx) => (
                    <th
                      key={colIdx}
                      className={`px-2.5 py-1.5 font-bold whitespace-nowrap ${alignmentClass(
                        alignments[colIdx] ?? 'left',
                      )}`}
                    >
                      {renderInlineMarkdown(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((row, rowIdx) => (
                  <tr key={rowIdx} className="even:bg-rindang-50/40">
                    {row.map((cell, colIdx) => (
                      <td
                        key={colIdx}
                        className={`px-2.5 py-1.5 align-top text-gray-700 ${alignmentClass(
                          alignments[colIdx] ?? 'left',
                        )}`}
                      >
                        {renderInlineMarkdown(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        )
        continue
      }
    }

    if (HORIZONTAL_RULE_PATTERN.test(line)) {
      blocks.push(
        <hr
          key={nextBlockKey('hr')}
          className="border-0 border-t border-rindang-900/15 my-1"
        />,
      )
      i += 1
      continue
    }

    const headingMatch = line.match(HEADING_PATTERN)
    if (headingMatch) {
      const level = headingMatch[1].length
      const content = renderInlineMarkdown(headingMatch[2])
      const key = nextBlockKey(`h${level}`)
      if (level <= 2) {
        blocks.push(
          <h3 key={key} className="font-bold text-rindang-900 text-[13px] leading-snug">
            {content}
          </h3>,
        )
      } else {
        blocks.push(
          <h4 key={key} className="font-bold text-rindang-900 text-xs leading-snug">
            {content}
          </h4>,
        )
      }
      i += 1
      continue
    }

    if (BLOCKQUOTE_PATTERN.test(line)) {
      const quoteLines: string[] = []
      while (i < lines.length) {
        const match = lines[i].match(BLOCKQUOTE_PATTERN)
        if (!match) break
        quoteLines.push(match[1])
        i += 1
      }
      blocks.push(
        <blockquote
          key={nextBlockKey('quote')}
          className="border-l-2 border-coklat-muda pl-2.5 text-ink-muted italic space-y-1"
        >
          {renderChatMarkdown(quoteLines.join('\n'))}
        </blockquote>,
      )
      continue
    }

    if (UNORDERED_LIST_PATTERN.test(line)) {
      const items: string[] = []
      while (i < lines.length) {
        const match = lines[i].match(UNORDERED_LIST_PATTERN)
        if (match) {
          items.push(match[1])
          i += 1
          continue
        }
        if (
          items.length > 0 &&
          /^\s{2,}\S/.test(lines[i]) &&
          !ORDERED_LIST_PATTERN.test(lines[i])
        ) {
          items[items.length - 1] += ` ${lines[i].trim()}`
          i += 1
          continue
        }
        break
      }
      blocks.push(
        <ul key={nextBlockKey('ul')} className="list-disc pl-4 space-y-0.5">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ul>,
      )
      continue
    }

    if (ORDERED_LIST_PATTERN.test(line)) {
      const items: string[] = []
      while (i < lines.length) {
        const match = lines[i].match(ORDERED_LIST_PATTERN)
        if (match) {
          items.push(match[1])
          i += 1
          continue
        }
        if (
          items.length > 0 &&
          /^\s{2,}\S/.test(lines[i]) &&
          !UNORDERED_LIST_PATTERN.test(lines[i])
        ) {
          items[items.length - 1] += ` ${lines[i].trim()}`
          i += 1
          continue
        }
        break
      }
      blocks.push(
        <ol key={nextBlockKey('ol')} className="list-decimal pl-4 space-y-0.5">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ol>,
      )
      continue
    }

    const paragraphLines: string[] = []
    while (i < lines.length && !isBlockStarter(lines, i)) {
      paragraphLines.push(lines[i])
      i += 1
    }

    if (paragraphLines.length === 0) {
      paragraphLines.push(line)
      i += 1
    }

    blocks.push(
      <p key={nextBlockKey('p')} className="leading-relaxed">
        {paragraphLines.map((pLine, idx) => (
          <span key={idx}>
            {idx > 0 && <br />}
            {renderInlineMarkdown(pLine)}
          </span>
        ))}
      </p>,
    )
  }

  return <>{blocks}</>
}
