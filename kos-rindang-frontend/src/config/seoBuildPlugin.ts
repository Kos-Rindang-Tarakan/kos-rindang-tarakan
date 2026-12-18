import type { Plugin } from 'vite'
import {
  STATIC_HTML_ROUTES,
  applySeoToHtmlString,
  resolveRouteSeo,
} from './seoMetadata.ts'

export function seoStaticPagesPlugin(): Plugin {
  return {
    name: 'kos-rindang-seo-static-pages',
    enforce: 'post',
    transformIndexHtml(html) {
      return applySeoToHtmlString(html, resolveRouteSeo('/'))
    },
    generateBundle(_options, bundle) {
      const indexEntry = bundle['index.html']
      if (
        !indexEntry ||
        indexEntry.type !== 'asset' ||
        typeof indexEntry.source !== 'string'
      ) {
        return
      }

      const baseHtml = indexEntry.source

      for (const route of STATIC_HTML_ROUTES) {
        const resolved = resolveRouteSeo(route.path)
        this.emitFile({
          type: 'asset',
          fileName: route.outputFile,
          source: applySeoToHtmlString(baseHtml, resolved),
        })
      }
    },
  }
}
