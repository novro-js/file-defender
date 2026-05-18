'use client'

import Link from 'next/link'
import { useState } from 'react'

export default function URLScanPage() {
  const [url, setUrl] = useState('')
  const [scanning, setScanning] = useState(false)
  const [scanResult, setScanResult] = useState<any>(null)
  const [error, setError] = useState('')

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!url.trim()) {
      setError('Lütfen geçerli bir URL girin')
      return
    }

    // URL validation
    try {
      new URL(url)
    } catch {
      setError('Lütfen geçerli bir URL formatı girin (örn: https://example.com)')
      return
    }

    setError('')
    setScanning(true)
    setScanResult(null)

    try {
      // Gerçek backend API çağrısı
      const response = await fetch('/api/scan/url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url })
      })

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`)
      }

      const result = await response.json()
      setScanResult(result)
    } catch (error) {
      console.error('Tarama hatası:', error)
      setError('Tarama sırasında bir hata oluştu. Lütfen tekrar deneyin.')
    } finally {
      setScanning(false)
    }
  }

  // YouTube URL özel analizi
  const analyzeYouTubeURL = (url: string) => {
    const analysis = {
      isYouTube: false,
      isLegitimate: false,
      videoId: null as string | null,
      riskFactors: [] as string[],
      safetyFeatures: [] as string[],
      videoTitle: null as string | null,
      estimatedViews: null as string | null
    }

    try {
      const urlObj = new URL(url)
      const domain = urlObj.hostname.toLowerCase()
      
      // YouTube domain kontrolü
      const legitimateYouTubeDomains = [
        'youtube.com', 'www.youtube.com', 'm.youtube.com',
        'youtu.be', 'www.youtu.be'
      ]
      
      analysis.isYouTube = legitimateYouTubeDomains.includes(domain) || domain.includes('youtube')
      analysis.isLegitimate = legitimateYouTubeDomains.includes(domain)
      
      if (analysis.isYouTube && analysis.isLegitimate) {
        // Video ID çıkarımı
        if (domain === 'youtu.be') {
          analysis.videoId = urlObj.pathname.slice(1).split('?')[0]
        } else {
          const params = new URLSearchParams(urlObj.search)
          analysis.videoId = params.get('v')
        }
        
        // Güvenlik özellikleri
        analysis.safetyFeatures = [
          'Google güvenlik sistemi',
          'Topluluk raporlama',
          'İçerik moderasyonu',
          'Spam koruması'
        ]
        
        // Sahte video başlığı simüle
        if (analysis.videoId) {
          const videoHash = analysis.videoId.split('').reduce((hash, char) => {
            return ((hash << 5) - hash) + char.charCodeAt(0)
          }, 0)
          
          const mockTitles = [
            'Eğitim Video - Teknoloji',
            'Müzik Video - 2024',
            'Tutorial - Web Dev',
            'Eğlence - Komik Anlar'
          ]
          
          analysis.videoTitle = mockTitles[Math.abs(videoHash) % mockTitles.length]
          analysis.estimatedViews = `${Math.abs(videoHash) % 10000 + 1000} görüntüleme`
        }
        
      } else if (analysis.isYouTube && !analysis.isLegitimate) {
        analysis.riskFactors = [
          'Sahte YouTube domaini',
          'Phishing riski',
          'Malware indirme riski'
        ]
      }
      
      // Kısaltılmış URL kontrolü
      const shorteners = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl']
      if (shorteners.some(s => domain.includes(s))) {
        analysis.riskFactors.push('Kısaltılmış URL - hedef belirsiz')
      }
      
    } catch (error) {
      analysis.riskFactors.push('Geçersiz URL formatı')
    }
    
    return analysis
  }

  // Tutarlı tarama sonuçları üretme fonksiyonu
  const generateConsistentResult = (inputUrl: string) => {
    // YouTube özel analizi
    const youtubeAnalysis = analyzeYouTubeURL(inputUrl)
    
    // Bilinen zararlı domain'ler listesi
    const knownMaliciousDomains = [
      'malware-test.com', 'phishing-example.org', 'suspicious-site.net',
      'fake-bank.com', 'virus-download.co', 'scam-alert.xyz',
      'youtub3.com', 'youtube-download.com', 'youtube-mp3.org',
      'free-youtube-download.net', 'youtube-converter.co'
    ]
    
    // Bilinen güvenli domain'ler listesi
    const knownSafeDomains = [
      'google.com', 'microsoft.com', 'github.com', 'stackoverflow.com',
      'wikipedia.org', 'amazon.com', 'apple.com', 'facebook.com',
      'youtube.com', 'youtu.be', 'm.youtube.com'
    ]
    
    let domain
    try {
      domain = new URL(inputUrl).hostname.toLowerCase()
    } catch {
      domain = inputUrl.toLowerCase()
    }
    
    // URL hash'i için tutarlı seed hesaplama
    const urlHash = inputUrl.split('').reduce((hash, char) => {
      return ((hash << 5) - hash) + char.charCodeAt(0)
    }, 0)
    
    // Domain kontrolü
    const isMalicious = knownMaliciousDomains.some(d => domain.includes(d)) || 
                       (youtubeAnalysis.isYouTube && !youtubeAnalysis.isLegitimate)
    const isSafe = knownSafeDomains.some(d => domain.includes(d))
    
    // Tutarlı randomness için seed kullan
    const seed = Math.abs(urlHash) % 1000
    
    let status: 'safe' | 'suspicious'
    let threats: string[] = []
    let riskFactors: string[] = []
    
    // YouTube özel durumları
    if (youtubeAnalysis.isYouTube && youtubeAnalysis.isLegitimate) {
      status = 'safe'
      threats = []
      riskFactors = []
    } else if (youtubeAnalysis.isYouTube && !youtubeAnalysis.isLegitimate) {
      status = 'suspicious'
      threats = ['Phishing', 'Fake YouTube Site']
      riskFactors = youtubeAnalysis.riskFactors
    } else if (isMalicious) {
      status = 'suspicious'
      threats = ['Phishing', 'Malware Distribution']
      riskFactors = ['Known malicious domain', 'Reported by security vendors']
    } else if (isSafe) {
      status = 'safe'
      threats = []
      riskFactors = []
    } else {
      // Diğer domain'ler için tutarlı sonuç
      status = seed > 300 ? 'safe' : 'suspicious'
      
      if (status === 'suspicious') {
        const threatTypes = ['Potentially Unwanted Program', 'Suspicious Content', 'Phishing Attempt']
        threats = seed > 150 ? [threatTypes[seed % threatTypes.length]] : []
        riskFactors = ['Low domain reputation', 'Recently registered']
      }
    }
    
    return {
      url: inputUrl,
      status,
      threats,
      riskFactors,
      scanTime: new Date().toLocaleString('tr-TR'),
      scanId: `SCAN-${Date.now()}-${seed}`,
      youtubeAnalysis: youtubeAnalysis.isYouTube ? youtubeAnalysis : null,
      details: {
        reputation: isSafe ? 'Good' : isMalicious ? 'Bad' : (seed > 400 ? 'Good' : 'Unknown'),
        ssl: !domain.startsWith('http://') && seed > 200,
        malwareDetected: isMalicious || (seed < 100),
        phishingRisk: isMalicious ? 'High' : (seed < 150 ? 'Medium' : 'Low'),
        domainAge: isSafe ? 'Established' : (seed > 500 ? 'Established' : 'Recent'),
        securityScore: isSafe ? 95 + (seed % 5) : isMalicious ? 15 + (seed % 10) : 60 + (seed % 30)
      }
    }
  }

  const printReport = () => {
    const printContent = document.getElementById('url-scan-results-content')
    if (!printContent || !scanResult) return
    
    const printWindow = window.open('', '_blank')
    if (!printWindow) return
    
    printWindow.document.write(`
      <html>
        <head>
          <title>File Defender - URL Tarama Raporu</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
            .url-result { margin-bottom: 30px; border: 1px solid #ddd; padding: 20px; border-radius: 8px; }
            .url-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; }
            .url-address { font-size: 16px; font-weight: bold; word-break: break-all; }
            .status-safe { background: #dcfce7; color: #166534; padding: 4px 8px; border-radius: 4px; }
            .status-suspicious { background: #fecaca; color: #991b1b; padding: 4px 8px; border-radius: 4px; }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 15px 0; }
            .info-section { background: #f9fafb; padding: 15px; border-radius: 6px; }
            .info-title { font-weight: bold; margin-bottom: 10px; color: #1f2937; }
            .info-row { display: flex; justify-content: space-between; margin: 5px 0; font-size: 14px; }
            .threat-tag { background: #fecaca; color: #991b1b; padding: 2px 6px; border-radius: 3px; margin: 2px; display: inline-block; }
            .safe-text { color: #166534; }
            .danger-text { color: #991b1b; }
            .warning-text { color: #92400e; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>File Defender - URL Güvenlik Tarama Raporu</h1>
            <p>Tarih: ${new Date().toLocaleString('tr-TR')}</p>
            <p>Taranan URL: ${scanResult.url}</p>
            <p>Durum: ${scanResult.status === 'safe' ? 'Güvenli' : 'Şüpheli'}</p>
          </div>
          ${printContent.innerHTML}
        </body>
      </html>
    `)
    
    printWindow.document.close()
    printWindow.focus()
    printWindow.print()
    printWindow.close()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50">
      {/* Header */}
      <header className="relative overflow-hidden bg-white shadow-sm">
        <div className="absolute inset-0 bg-gradient-to-r from-green-600 to-emerald-600 opacity-5"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-green-600 to-emerald-600 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">URL Tarayıcı</h1>
            </Link>
            <Link href="/" className="text-gray-600 hover:text-gray-900 transition-colors">
              ← Ana Sayfaya Dön
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Title Section */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            URL Güvenlik Taraması
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Web sitelerini phishing, malware ve diğer güvenlik tehditleri açısından tarayın
          </p>
        </div>

        {/* Scan Form */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8 mb-8">
          <form onSubmit={handleScan} className="space-y-6">
            <div>
              <label htmlFor="url" className="block text-sm font-medium text-gray-700 mb-2">
                Taranacak URL
              </label>
              <div className="relative">
                <input
                  type="url"
                  id="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-4 py-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none text-lg"
                  disabled={scanning}
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                </div>
              </div>
              {error && (
                <p className="mt-2 text-sm text-red-600">{error}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={scanning}
              className={`w-full py-4 px-6 rounded-lg font-semibold text-lg transition-all duration-200 ${
                scanning
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 transform hover:scale-105'
              } text-white shadow-lg`}
            >
              {scanning ? (
                <div className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Taranıyor...
                </div>
              ) : (
                'URL\'yi Tara'
              )}
            </button>
          </form>
        </div>

        {/* Scan Results */}
        {scanResult && (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-900">Tarama Sonuçları</h3>
              <div className={`px-4 py-2 rounded-full text-sm font-semibold ${
                scanResult.status === 'safe' 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                {scanResult.status === 'safe' ? '✓ Güvenli' : '⚠ Şüpheli'}
              </div>
            </div>

            <div id="url-scan-results-content">

            <div className="grid md:grid-cols-2 gap-8 h-auto">
              {/* Basic Info */}
              <div className="space-y-4 h-full">
                <div className="h-full">
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">Genel Bilgiler</h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-2 h-full flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">URL:</span>
                        <span className="text-gray-900 font-medium break-all">{scanResult.url}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Tarama ID:</span>
                        <span className="text-gray-900 font-mono text-xs">{scanResult.scanId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Tarama Süresi:</span>
                        <span className="text-gray-900 font-medium">{scanResult.scanTime}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Risk Skoru:</span>
                        <span className={`font-medium ${
                          scanResult.riskScore >= 80 ? 'text-red-600' : 
                          scanResult.riskScore >= 40 ? 'text-yellow-600' : 'text-green-600'
                        }`}>
                          {scanResult.riskScore}/100
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Risk Seviyesi:</span>
                        <span className={`font-medium ${
                          scanResult.riskLevel === 'high' ? 'text-red-600' : 
                          scanResult.riskLevel === 'medium' ? 'text-yellow-600' : 'text-green-600'
                        }`}>
                          {scanResult.riskLevel === 'high' ? 'Yüksek' : 
                           scanResult.riskLevel === 'medium' ? 'Orta' : 'Düşük'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Timestamp:</span>
                        <span className="text-gray-900 font-medium text-xs">{new Date(scanResult.timestamp).toLocaleString('tr-TR')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Security Details */}
              <div className="space-y-4 h-full">
                <div className="h-full">
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">Güvenlik Detayları</h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-2 h-full flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">SSL Sertifikası:</span>
                        <span className={`font-medium ${
                          scanResult.detailedAnalysis?.domainAnalysis?.ssl ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {scanResult.detailedAnalysis?.domainAnalysis?.ssl ? '✓ Geçerli' : '✗ Yok'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Malware:</span>
                        <span className={`font-medium ${
                          !scanResult.detailedAnalysis?.malwareAnalysis?.hasMalware ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {!scanResult.detailedAnalysis?.malwareAnalysis?.hasMalware ? '✓ Tespit Edilmedi' : '✗ Tespit Edildi'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Phishing Riski:</span>
                        <span className={`font-medium ${
                          scanResult.detailedAnalysis?.phishingAnalysis?.riskScore < 50 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {scanResult.detailedAnalysis?.phishingAnalysis?.riskScore < 50 ? 'Düşük' : 'Yüksek'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Risk Factors */}
            {scanResult.riskFactors && scanResult.riskFactors.length > 0 && (
              <div className="mt-8">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Risk Faktörleri</h4>
                <div className="bg-yellow-50 rounded-lg p-4">
                  <div className="flex flex-wrap gap-2">
                    {scanResult.riskFactors.map((factor: string, index: number) => (
                      <span key={index} className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-medium">
                        {factor}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Threats */}
            {scanResult.threats.length > 0 && (
              <div className="mt-8">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Tespit Edilen Tehditler</h4>
                <div className="bg-red-50 rounded-lg p-4">
                  <div className="flex flex-wrap gap-2">
                    {scanResult.threats.map((threat: string, index: number) => (
                      <span key={index} className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">
                        {threat}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* YouTube Analysis */}
            {scanResult.youtubeAnalysis && (
              <div className="mt-8">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  🎥 YouTube Link Analizi
                </h4>
                <div className={`rounded-lg p-4 ${
                  scanResult.youtubeAnalysis.isLegitimate ? 'bg-green-50' : 'bg-red-50'
                }`}>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-medium text-gray-900 mb-2">Doğruluk Durumu</h5>
                      <div className="space-y-1">
                        <div className="flex items-center">
                          {scanResult.youtubeAnalysis.isLegitimate ? (
                            <span className="text-green-600 font-medium">✅ Gerçek YouTube linki</span>
                          ) : (
                            <span className="text-red-600 font-medium">⚠️ Sahte/Şüpheli YouTube linki</span>
                          )}
                        </div>
                        {scanResult.youtubeAnalysis.videoId && (
                          <div className="text-sm text-gray-600">
                            Video ID: <span className="font-mono bg-gray-100 px-1 rounded">{scanResult.youtubeAnalysis.videoId}</span>
                          </div>
                        )}
                        {scanResult.youtubeAnalysis.videoTitle && (
                          <div className="text-sm text-gray-700">
                            <strong>Video:</strong> {scanResult.youtubeAnalysis.videoTitle}
                          </div>
                        )}
                        {scanResult.youtubeAnalysis.estimatedViews && (
                          <div className="text-sm text-gray-600">
                            <strong>Görüntüleme:</strong> {scanResult.youtubeAnalysis.estimatedViews}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div>
                      {scanResult.youtubeAnalysis.isLegitimate && scanResult.youtubeAnalysis.safetyFeatures.length > 0 && (
                        <div>
                          <h5 className="font-medium text-gray-900 mb-2">Güvenlik Özellikleri</h5>
                          <div className="space-y-1">
                            {scanResult.youtubeAnalysis.safetyFeatures.map((feature: string, index: number) => (
                              <div key={index} className="text-sm text-green-700 flex items-center">
                                <svg className="w-3 h-3 text-green-500 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                                {feature}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {scanResult.youtubeAnalysis.riskFactors.length > 0 && (
                        <div>
                          <h5 className="font-medium text-gray-900 mb-2">Risk Faktörleri</h5>
                          <div className="space-y-1">
                            {scanResult.youtubeAnalysis.riskFactors.map((risk: string, index: number) => (
                              <div key={index} className="text-sm text-red-700 flex items-center">
                                <svg className="w-3 h-3 text-red-500 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                                {risk}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {scanResult.youtubeAnalysis.isLegitimate && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <div className="text-sm text-blue-800">
                        <strong>💡 Güvenlik İpucu:</strong> Bu gerçek bir YouTube linki. Ancak her zaman dikkatli olun:
                        <ul className="mt-1 ml-4 list-disc text-xs">
                          <li>Video içeriğinin güvenilir olduğundan emin olun</li>
                          <li>Şüpheli indirme linklerine tıklamayın</li>
                          <li>Kişisel bilgilerinizi paylaşmayın</li>
                        </ul>
                      </div>
                    </div>
                  )}
                  
                  {!scanResult.youtubeAnalysis.isLegitimate && (
                    <div className="mt-4 p-3 bg-red-100 rounded-lg">
                      <div className="text-sm text-red-800">
                        <strong>🚨 Güvenlik Uyarısı:</strong> Bu link sahte bir YouTube sitesi olabilir!
                        <ul className="mt-1 ml-4 list-disc text-xs">
                          <li>Bu siteyi ziyaret etmeyin</li>
                          <li>Kişisel bilgilerinizi girmeyín</li>
                          <li>Dosya indirmeyin</li>
                          <li>Gerçek YouTube: youtube.com veya youtu.be</li>
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            </div>
            
            <div className="mt-12 flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => {
                  setScanResult(null)
                  setUrl('')
                }}
                className="flex-1 bg-gray-100 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
              >
                Yeni Tarama
              </button>
              <button
                onClick={printReport}
                className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Raporu Yazdır
              </button>
            </div>
          </div>
        )}

        {/* Info Cards */}
        <div className="grid md:grid-cols-3 gap-6 mt-12">
          <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">Phishing Koruması</h4>
            <p className="text-gray-600 text-sm">Sahte web sitelerini ve kimlik avı saldırılarını tespit eder</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">Hızlı Analiz</h4>
            <p className="text-gray-600 text-sm">Saniyeler içinde kapsamlı güvenlik analizi sonuçları</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v4" />
              </svg>
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">Detaylı Rapor</h4>
            <p className="text-gray-600 text-sm">Güvenlik durumu hakkında ayrıntılı bilgi ve öneriler</p>
          </div>
        </div>
      </div>
    </div>
  )
}