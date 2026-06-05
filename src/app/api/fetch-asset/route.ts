import { NextResponse } from 'next/server';
import { css as beautifyCss, js as beautifyJs } from 'js-beautify';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const assetUrl = searchParams.get('url');

  if (!assetUrl) {
    return NextResponse.json({ error: 'URL Aset wajib diisi' }, { status: 400 });
  }

  try {
    const response = await fetch(assetUrl);
    
    if (!response.ok) {
      return NextResponse.json({ error: `Gagal fetch ke server target: ${response.status}` }, { status: response.status });
    }

    const textContent = await response.text();
    let formattedContent = textContent;

    // Menggunakan named import yang jauh lebih aman untuk Next.js & TS
    if (assetUrl.includes('.css')) {
      formattedContent = beautifyCss(textContent, { indent_size: 2 });
    } else if (assetUrl.includes('.js')) {
      formattedContent = beautifyJs(textContent, { indent_size: 2 });
    }

    return NextResponse.json({ content: formattedContent });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Gagal mengambil isi aset ini' }, { status: 500 });
  }
}