import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import beautify from 'js-beautify';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const targetUrl = searchParams.get('url');
  const shouldBundle = searchParams.get('bundle') === 'true';

  if (!targetUrl) return NextResponse.json({ error: 'URL wajib diisi' }, { status: 400 });

  try {
    const response = await fetch(targetUrl);
    const htmlText = await response.text();
    
    const parsedUrl = new URL(targetUrl);
    const baseUrl = `${parsedUrl.protocol}//${parsedUrl.host}`;
    const $ = cheerio.load(htmlText);

    // 1. Kumpulkan daftar aset (untuk mode terpisah)
    const cssFiles: string[] = [];
    $('link[rel="stylesheet"]').each((_, el) => {
      let href = $(el).attr('href') || '';
      if (href && !href.startsWith('http')) href = new URL(href, baseUrl).href;
      if (href) cssFiles.push(href);
    });

    const jsFiles: string[] = [];
    $('script[src]').each((_, el) => {
      let src = $(el).attr('src') || '';
      if (src && !src.startsWith('http')) src = new URL(src, baseUrl).href;
      if (src) jsFiles.push(src);
    });

    // 2. Jika user minta digabung (Bundle Mode)
    if (shouldBundle) {
      // Menyuntikkan isi CSS langsung ke tag <style>
      const cssLinks = $('link[rel="stylesheet"]');
      for (let i = 0; i < cssLinks.length; i++) {
        const el = cssLinks[i];
        const href = $(el).attr('href');
        if (href) {
          const absoluteUrl = href.startsWith('http') ? href : new URL(href, baseUrl).href;
          try {
            const res = await fetch(absoluteUrl);
            if (res.ok) {
              const content = await res.text();
              $(el).replaceWith(`<style>\n/* Inlined: ${absoluteUrl} */\n${content}\n</style>`);
            }
          } catch (e) {
            console.error(`Gagal inline CSS: ${absoluteUrl}`);
          }
        }
      }

      // Menyuntikkan isi JS langsung ke tag <script>
      const jsScripts = $('script[src]');
      for (let i = 0; i < jsScripts.length; i++) {
        const el = jsScripts[i];
        const src = $(el).attr('src');
        if (src) {
          const absoluteUrl = src.startsWith('http') ? src : new URL(src, baseUrl).href;
          try {
            const res = await fetch(absoluteUrl);
            if (res.ok) {
              const content = await res.text();
              $(el).replaceWith(`<script>\n// Inlined: ${absoluteUrl}\n${content}\n</script>`);
            }
          } catch (e) {
            console.error(`Gagal inline JS: ${absoluteUrl}`);
          }
        }
      }

      const bundledHtml = beautify.html($.html(), { indent_size: 2, preserve_newlines: true });
      return NextResponse.json({ bundledHtml });
    }

    // 3. Jalur Biasa (Terpisah)
    const formattedHtml = beautify.html(htmlText, { indent_size: 2, preserve_newlines: true });
    return NextResponse.json({ html: formattedHtml, cssFiles, jsFiles });

  } catch (error) {
    return NextResponse.json({ error: 'Gagal memproses data dari URL' }, { status: 500 });
  }
}