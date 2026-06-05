'use client';
import { useState } from 'react';

export default function Home() {
  const [url, setUrl] = useState('');
  const [html, setHtml] = useState('');
  const [bundledHtml, setBundledHtml] = useState('');
  const [cssFiles, setCssFiles] = useState<string[]>([]);
  const [jsFiles, setJsFiles] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingAsset, setLoadingAsset] = useState(false);
  const [error, setError] = useState('');
  
  const [viewingMode, setViewingMode] = useState('HTML'); 
  const [currentContent, setCurrentContent] = useState('');
  
  // State baru untuk indikator tombol copy
  const [copied, setCopied] = useState(false);

  const handleFetchSource = async () => {
    if (!url) return;
    setLoading(true);
    setHtml('');
    setBundledHtml('');
    setCurrentContent('');
    setCssFiles([]);
    setJsFiles([]);
    setError('');
    setViewingMode('HTML');
    setCopied(false);
    
    try {
      const res = await fetch(`/api/scrape?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      
      if (res.ok) {
        setHtml(data.html);
        setCurrentContent(data.html);
        setCssFiles(data.cssFiles);
        setJsFiles(data.jsFiles);
      } else {
        setError(data.error || 'Terjadi kesalahan.');
      }
    } catch (err) {
      setError('Gagal menyambung ke server.');
    } finally {
      setLoading(false);
    }
  };

  const handleCombineAll = async () => {
    if (!url) return;
    setCopied(false);
    if (bundledHtml) {
      setCurrentContent(bundledHtml);
      setViewingMode('HTML Bundle (All-in-One)');
      return;
    }

    setLoadingAsset(true);
    setViewingMode('Menggabungkan Aset...');
    try {
      const res = await fetch(`/api/scrape?url=${encodeURIComponent(url)}&bundle=true`);
      const data = await res.json();
      if (res.ok) {
        setBundledHtml(data.bundledHtml);
        setCurrentContent(data.bundledHtml);
        setViewingMode('HTML Bundle (All-in-One)');
      } else {
        setError(data.error || 'Gagal menggabungkan bundel.');
      }
    } catch {
      setError('Gagal memproses bundel ke server.');
    } finally {
      setLoadingAsset(false);
    }
  };

  const handleFetchAssetContent = async (assetUrl: string, type: 'CSS' | 'JS') => {
    setLoadingAsset(true);
    setCopied(false);
    setViewingMode(`${type} (${assetUrl.split('/').pop()})`);
    try {
      const res = await fetch(`/api/fetch-asset?url=${encodeURIComponent(assetUrl)}`);
      const data = await res.json();
      if (res.ok) {
        setCurrentContent(data.content);
      } else {
        setCurrentContent(`/* Error: ${data.error} */`);
      }
    } catch {
      setCurrentContent('/* Gagal memuat konten aset */');
    } finally {
      setLoadingAsset(false);
    }
  };

  // Fungsi baru untuk menyalin kode + trigger efek visual
  const handleCopyCode = async () => {
    if (!currentContent) return;
    try {
      await navigator.clipboard.writeText(currentContent);
      setCopied(true);
      
      // Kembalikan tombol ke semula setelah 2 detik
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (err) {
      console.error('Gagal menyalin teks', err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-2 text-blue-400">Web Frontend Cloner & Bundle Editor</h1>
        <p className="text-gray-400 mb-6">Pilih mode terpisah untuk analisa komponen, atau gabungkan menjadi satu file mandiri.</p>
        
        {/* Input Bar */}
        <div className="flex gap-2 mb-6">
          <input 
            type="text" 
            placeholder="Masukkan URL lengkap (cth: https://quotes.toscrape.com/)" 
            value={url} 
            onChange={(e) => setUrl(e.target.value)}
            className="flex-1 p-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
          <button 
            onClick={handleFetchSource} 
            disabled={loading || !url}
            className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-6 py-3 rounded-lg disabled:bg-gray-800 transition-all"
          >
            {loading ? 'Mengambil...' : 'Ambil Data'}
          </button>
        </div>

        {error && <div className="bg-red-900/50 border border-red-500 text-red-200 p-4 rounded-lg mb-6">{error}</div>}

        {/* Main Content Split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Sisi Kiri: Editor / Textarea */}
          <div className="lg:col-span-2 border border-gray-800 rounded-lg overflow-hidden">
            <div className="bg-gray-900 px-4 py-2 border-b border-gray-800 text-sm font-mono text-gray-400 flex justify-between items-center">
              <span className="text-amber-400 font-semibold">Viewing: {viewingMode}</span>
              
              <div className="flex gap-2">
                {html && (
                  <>
                    <button 
                      onClick={() => { setCurrentContent(html); setViewingMode('HTML'); setCopied(false); }}
                      className={`text-xs px-2 py-1 rounded transition-all ${viewingMode === 'HTML' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                      HTML Terpisah
                    </button>
                    <button 
                      onClick={handleCombineAll}
                      className={`text-xs px-2 py-1 rounded transition-all ${viewingMode.includes('Bundle') ? 'bg-emerald-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                      ⚡ Gabungkan Semua
                    </button>
                  </>
                )}
                {currentContent && !loadingAsset && (
                  <button 
                    onClick={handleCopyCode}
                    className={`text-xs px-3 py-1 rounded font-semibold transition-all ml-4 min-w-[90px] ${
                      copied 
                        ? 'bg-emerald-600 text-white scale-105' 
                        : 'bg-gray-700 hover:bg-gray-600 text-white'
                    }`}
                  >
                    {copied ? '✓ Copied!' : 'Copy Code'}
                  </button>
                )}
              </div>
            </div>
            <textarea 
              value={loadingAsset ? 'Sedang memproses permintaan kode aset...' : currentContent} 
              readOnly 
              placeholder="Hasil kode akan muncul di sini..."
              rows={25} 
              className="w-full font-mono bg-gray-950 text-emerald-400 p-4 focus:outline-none resize-none text-sm leading-relaxed"
            />
          </div>

          {/* Sisi Kanan: List Aset Mandiri */}
          <div className="space-y-6">
            <div className="border border-gray-800 rounded-lg overflow-hidden bg-gray-900/30 p-4">
              <h3 className="text-md font-bold text-blue-400 mb-3 border-b border-gray-800 pb-2">
                CSS Files Found ({cssFiles.length})
              </h3>
              <ul className="space-y-2 max-h-60 overflow-y-auto text-xs font-mono text-gray-400">
                {cssFiles.length > 0 ? (
                  cssFiles.map((file, i) => (
                    <li 
                      key={i} 
                      onClick={() => handleFetchAssetContent(file, 'CSS')}
                      className="bg-gray-900 p-2 rounded break-all border border-gray-800/50 hover:border-blue-500 hover:text-blue-300 cursor-pointer transition-all"
                    >
                      {file.split('/').pop() || file}
                    </li>
                  ))
                ) : (
                  <p className="text-gray-600 italic">Belum ada CSS terdeteksi.</p>
                )}
              </ul>
            </div>

            <div className="border border-gray-800 rounded-lg overflow-hidden bg-gray-900/30 p-4">
              <h3 className="text-md font-bold text-yellow-400 mb-3 border-b border-gray-800 pb-2">
                JS Files Found ({jsFiles.length})
              </h3>
              <ul className="space-y-2 max-h-60 overflow-y-auto text-xs font-mono text-gray-400">
                {jsFiles.length > 0 ? (
                  jsFiles.map((file, i) => (
                    <li 
                      key={i} 
                      onClick={() => handleFetchAssetContent(file, 'JS')}
                      className="bg-gray-900 p-2 rounded break-all border border-gray-800/50 hover:border-yellow-500 hover:text-yellow-300 cursor-pointer transition-all"
                    >
                      {file.split('/').pop() || file}
                    </li>
                  ))
                ) : (
                  <p className="text-gray-600 italic">Belum ada JS terdeteksi.</p>
                )}
              </ul>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}