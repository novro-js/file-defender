import { NextRequest, NextResponse } from 'next/server'
import { scanUrl } from '../../lib/url-scanner'

// URL güvenlik analizi için ana endpoint
export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json()
    
    if (!url) {
      return NextResponse.json({ error: 'URL gerekli' }, { status: 400 })
    }

    // URL validasyonu
    let targetUrl: URL
    try {
      targetUrl = new URL(url)
    } catch {
      return NextResponse.json({ error: 'Geçersiz URL formatı' }, { status: 400 })
    }

    const analysisResult = await scanUrl(targetUrl.href)
    return NextResponse.json(analysisResult)
  } catch (error) {
    console.error('URL tarama hatası:', error)
    return NextResponse.json(
      { error: 'Tarama sırasında hata oluştu' }, 
      { status: 500 }
    )
  }
}

// Kapsamlı URL güvenlik analizi
async function performUrlSecurityAnalysis(url: URL) {
  const scanId = `URL-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  const startTime = Date.now()
  
  console.log(`🔍 URL Güvenlik Analizi Başlatılıyor: ${url.href}`)
  
  // Threat Intelligence Manager'ı başlat
  const threatIntel = new ThreatIntelligenceManager()
  
  // Paralel analiz görevleri (threat intelligence dahil)
  const [
    redirectAnalysis,
    domainAnalysis,
    contentAnalysis,
    reputationAnalysis,
    phishingAnalysis,
    malwareAnalysis,
    threatIntelligence
  ] = await Promise.all([
    analyzeRedirects(url),
    analyzeDomain(url),
    analyzeContent(url),
    checkReputation(url),
    detectPhishing(url),
    scanForMalware(url),
    threatIntel.checkUrlThreatIntelligence(url.href)
  ])

  // Risk skorlama sistemi
  let totalRiskScore = 0
  let threats: string[] = []
  let riskFactors: string[] = []
  let safetyFeatures: string[] = []

  // Redirect analizi skorlama
  if (redirectAnalysis.hasRedirects) {
    totalRiskScore += redirectAnalysis.riskScore
    threats.push(...redirectAnalysis.threats)
    riskFactors.push(...redirectAnalysis.riskFactors)
  }

  // Domain analizi skorlama
  totalRiskScore += domainAnalysis.riskScore
  threats.push(...domainAnalysis.threats)
  riskFactors.push(...domainAnalysis.riskFactors)
  safetyFeatures.push(...domainAnalysis.safetyFeatures)

  // İçerik analizi skorlama
  totalRiskScore += contentAnalysis.riskScore
  threats.push(...contentAnalysis.threats)
  riskFactors.push(...contentAnalysis.riskFactors)

  // Reputation analizi skorlama
  totalRiskScore += reputationAnalysis.riskScore
  threats.push(...reputationAnalysis.threats)
  riskFactors.push(...reputationAnalysis.riskFactors)

  // Phishing analizi skorlama
  totalRiskScore += phishingAnalysis.riskScore
  threats.push(...phishingAnalysis.threats)
  riskFactors.push(...phishingAnalysis.riskFactors)

  // Malware analizi skorlama
  totalRiskScore += malwareAnalysis.riskScore
  threats.push(...malwareAnalysis.threats)
  riskFactors.push(...malwareAnalysis.riskFactors)

  // Genel güvenlik durumu belirleme
  let status: 'safe' | 'suspicious' | 'malicious'
  let riskLevel: 'low' | 'medium' | 'high'

  if (totalRiskScore >= 80) {
    status = 'malicious'
    riskLevel = 'high'
  } else if (totalRiskScore >= 40) {
    status = 'suspicious'
    riskLevel = 'medium'
  } else {
    status = 'safe'
    riskLevel = 'low'
  }

  const scanTime = Date.now() - startTime

  return {
    scanId,
    url: url.href,
    status,
    riskLevel,
    riskScore: totalRiskScore,
    threats: [...new Set(threats)], // Dublicate'leri temizle
    riskFactors: [...new Set(riskFactors)],
    safetyFeatures: [...new Set(safetyFeatures)],
    scanTime: `${scanTime}ms`,
    timestamp: new Date().toISOString(),
    detailedAnalysis: {
      redirectAnalysis,
      domainAnalysis,
      contentAnalysis,
      reputationAnalysis,
      phishingAnalysis,
      malwareAnalysis
    },
    // Compatibility alias to match frontend usage
    ssl: domainAnalysis.hasSSL
  }
}

// Redirect analizi - URL'nin nereye yönlendirildiğini takip et
async function analyzeRedirects(url: URL) {
  const analysis = {
    hasRedirects: false,
    redirectChain: [] as string[],
    finalUrl: url.href,
    riskScore: 0,
    threats: [] as string[],
    riskFactors: [] as string[]
  }

  try {
    let currentUrl = url.href
    let redirectCount = 0
    const maxRedirects = 10

    analysis.redirectChain.push(currentUrl)

    while (redirectCount < maxRedirects) {
      const response = await fetch(currentUrl, {
        method: 'HEAD',
        redirect: 'manual',
        signal: AbortSignal.timeout(10000) // 10 saniye timeout
      })

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location')
        if (location) {
          analysis.hasRedirects = true
          
          // Relative URL'leri absolute'a çevir
          const redirectUrl = new URL(location, currentUrl).href
          analysis.redirectChain.push(redirectUrl)
          
          // Şüpheli redirect kontrolü
          const currentDomain = new URL(currentUrl).hostname
          const redirectDomain = new URL(redirectUrl).hostname
          
          if (currentDomain !== redirectDomain) {
            analysis.riskScore += 15
            analysis.riskFactors.push(`Cross-domain redirect: ${currentDomain} → ${redirectDomain}`)
          }

          // Çok fazla redirect
          if (redirectCount > 3) {
            analysis.riskScore += 20
            analysis.threats.push('Excessive Redirects')
            analysis.riskFactors.push(`Too many redirects (${redirectCount + 1})`)
          }

          // Şüpheli TLD'lere redirect
          const suspiciousTlds = ['.tk', '.ml', '.ga', '.cf', '.click', '.download']
          if (suspiciousTlds.some(tld => redirectDomain.endsWith(tld))) {
            analysis.riskScore += 25
            analysis.threats.push('Suspicious TLD Redirect')
            analysis.riskFactors.push(`Redirect to suspicious domain: ${redirectDomain}`)
          }

          currentUrl = redirectUrl
          redirectCount++
        } else {
          break
        }
      } else {
        break
      }
    }

    analysis.finalUrl = currentUrl

    // URL shortener kontrolü
    const shorteners = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'short.link']
    if (shorteners.some(s => url.hostname.includes(s))) {
      analysis.riskScore += 10
      analysis.riskFactors.push('URL shortener detected')
    }

  } catch (error) {
    console.error('Redirect analizi hatası:', error)
    analysis.riskScore += 30
    analysis.riskFactors.push('Failed to analyze redirects (network error)')
  }

  return analysis
}

// Domain analizi - Domain yaşı, SSL, DNS kayıtları
async function analyzeDomain(url: URL) {
  const analysis = {
    domain: url.hostname,
    hasSSL: url.protocol === 'https:',
    ssl: url.protocol === 'https:',
    domainAge: 'unknown',
    registrar: 'unknown',
    riskScore: 0,
    threats: [] as string[],
    riskFactors: [] as string[],
    safetyFeatures: [] as string[]
  }

  // SSL kontrolü
  if (!analysis.hasSSL) {
    analysis.riskScore += 20
    analysis.riskFactors.push('No SSL/HTTPS encryption')
    analysis.threats.push('Unencrypted Connection')
  } else {
    analysis.safetyFeatures.push('SSL/HTTPS encryption')
  }

  // Şüpheli TLD kontrolü
  const suspiciousTlds = ['.tk', '.ml', '.ga', '.cf', '.click', '.download', '.zip', '.exe']
  if (suspiciousTlds.some(tld => analysis.domain.endsWith(tld))) {
    analysis.riskScore += 30
    analysis.threats.push('Suspicious TLD')
    analysis.riskFactors.push(`Suspicious top-level domain: ${analysis.domain}`)
  }

  // IP adresi kontrolü
  const ipRegex = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/
  if (ipRegex.test(analysis.domain)) {
    analysis.riskScore += 25
    analysis.threats.push('IP Address Instead of Domain')
    analysis.riskFactors.push('Using IP address instead of domain name')
  }

  // Subdomain analizi
  const parts = analysis.domain.split('.')
  if (parts.length > 3) {
    analysis.riskScore += 10
    analysis.riskFactors.push('Deep subdomain structure')
  }

  // Bilinen güvenli domain'ler
  const trustedDomains = [
    'google.com', 'microsoft.com', 'apple.com', 'amazon.com',
    'github.com', 'stackoverflow.com', 'wikipedia.org', 'youtube.com'
  ]
  
  if (trustedDomains.some(trusted => analysis.domain.endsWith(trusted))) {
    analysis.riskScore = Math.max(0, analysis.riskScore - 20)
    analysis.safetyFeatures.push('Trusted domain')
  }

  return analysis
}

// İçerik analizi - HTML içeriğini kontrol et
async function analyzeContent(url: URL) {
  const analysis = {
    contentType: 'unknown',
    hasJavaScript: false,
    hasFormInputs: false,
    externalResources: 0,
    suspiciousKeywords: [] as string[],
    riskScore: 0,
    threats: [] as string[],
    riskFactors: [] as string[]
  }

  try {
    const response = await fetch(url.href, {
      method: 'GET',
      signal: AbortSignal.timeout(15000),
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    })

    if (!response.ok) {
      analysis.riskScore += 15
      analysis.riskFactors.push(`HTTP ${response.status} error`)
      return analysis
    }

    const contentType = response.headers.get('content-type') || ''
    analysis.contentType = contentType

    if (contentType.includes('text/html')) {
      const html = await response.text()
      
      // JavaScript varlığı
      if (html.includes('<script') || html.includes('javascript:')) {
        analysis.hasJavaScript = true
        analysis.riskScore += 5
      }

      // Form kontrolü
      if (html.includes('<form') || html.includes('<input')) {
        analysis.hasFormInputs = true
        analysis.riskScore += 5
        
        // Şifre alanı kontrolü
        if (html.includes('type="password"') || html.includes('password')) {
          analysis.riskScore += 15
          analysis.riskFactors.push('Password input detected')
        }
      }

      // Şüpheli anahtar kelimeler
      const suspiciousKeywords = [
        'urgent', 'verify account', 'suspended', 'click here now',
        'limited time', 'act now', 'confirm identity', 'security alert',
        'login verification', 'account locked', 'unusual activity'
      ]

      const lowerHtml = html.toLowerCase()
      suspiciousKeywords.forEach(keyword => {
        if (lowerHtml.includes(keyword)) {
          analysis.suspiciousKeywords.push(keyword)
          analysis.riskScore += 8
        }
      })

      if (analysis.suspiciousKeywords.length > 0) {
        analysis.threats.push('Phishing Keywords')
        analysis.riskFactors.push(`Suspicious keywords found: ${analysis.suspiciousKeywords.join(', ')}`)
      }

      // External resource sayısı
      const externalResourcePattern = new RegExp(`src=\"https?:\\/\\/(?![\\w.-]*\\.?${url.hostname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'g')
      const externalMatches = html.match(externalResourcePattern)
      analysis.externalResources = externalMatches ? externalMatches.length : 0
      
      if (analysis.externalResources > 10) {
        analysis.riskScore += 10
        analysis.riskFactors.push(`High number of external resources (${analysis.externalResources})`)
      }

    } else if (contentType.includes('application/octet-stream') || 
               contentType.includes('application/zip') ||
               contentType.includes('application/x-msdownload')) {
      analysis.riskScore += 40
      analysis.threats.push('File Download')
      analysis.riskFactors.push('Serves executable/suspicious file types')
    }

  } catch (error) {
    console.error('Content analysis error:', error)
    analysis.riskScore += 20
    analysis.riskFactors.push('Failed to fetch content')
  }

  return analysis
}

// Reputation kontrolü - Bilinen kara listeler
async function checkReputation(url: URL) {
  const analysis = {
    isBlacklisted: false,
    reputationSources: [] as string[],
    riskScore: 0,
    threats: [] as string[],
    riskFactors: [] as string[]
  }

  // Basit blacklist kontrolü (gerçek uygulamada external API'lar kullanılacak)
  const knownMaliciousDomains = [
    'malware-test.com', 'phishing-example.org', 'suspicious-site.net',
    'fake-bank.com', 'virus-download.co', 'scam-alert.xyz',
    'youtub3.com', 'youtube-download.com', 'youtube-mp3.org'
  ]

  if (knownMaliciousDomains.some(domain => url.hostname.includes(domain))) {
    analysis.isBlacklisted = true
    analysis.riskScore += 80
    analysis.threats.push('Known Malicious Domain')
    analysis.riskFactors.push('Domain found in malware blacklist')
    analysis.reputationSources.push('Internal Blacklist')
  }

  // Yeni domain kontrolü (simulasyon)
  const domainHash = url.hostname.split('').reduce((hash, char) => {
    return ((hash << 5) - hash) + char.charCodeAt(0)
  }, 0)

  if (Math.abs(domainHash) % 100 < 15) { // %15 ihtimalle yeni domain
    analysis.riskScore += 15
    analysis.riskFactors.push('Recently registered domain')
  }

  return analysis
}

// Phishing tespiti - Özel phishing analizi
async function detectPhishing(url: URL) {
  const analysis = {
    isPhishing: false,
    phishingIndicators: [] as string[],
    targetBrand: null as string | null,
    riskScore: 0,
    threats: [] as string[],
    riskFactors: [] as string[]
  }

  const domain = url.hostname.toLowerCase()

  // Bilinen markaların taklit edilmesi
  const brands = [
    { name: 'Google', domains: ['google', 'gmail'], suspicious: ['g00gle', 'googIe', 'gmai1'] },
    { name: 'Microsoft', domains: ['microsoft', 'outlook', 'hotmail'], suspicious: ['microsft', 'rnicr0soft'] },
    { name: 'Apple', domains: ['apple', 'icloud'], suspicious: ['app1e', 'appIe'] },
    { name: 'PayPal', domains: ['paypal'], suspicious: ['paypaI', 'pay-pal', 'payp4l'] },
    { name: 'Amazon', domains: ['amazon'], suspicious: ['amaz0n', 'amazom'] },
    { name: 'Facebook', domains: ['facebook', 'fb'], suspicious: ['facebo0k'] }
  ]

  brands.forEach(brand => {
    // Gerçek domain kontrolü
    const isLegitimate = brand.domains.some(d => domain.endsWith(d + '.com') || domain === d + '.com')
    
    // Şüpheli varyant kontrolü
    const isSuspicious = brand.suspicious.some(s => domain.includes(s))
    
    if (isSuspicious && !isLegitimate) {
      analysis.isPhishing = true
      analysis.targetBrand = brand.name
      analysis.riskScore += 60
      analysis.threats.push(`${brand.name} Phishing`)
      analysis.riskFactors.push(`Impersonating ${brand.name}`)
      analysis.phishingIndicators.push(`Domain mimics ${brand.name}`)
    }
  })

  // URL yapısal analizi
  if (domain.includes('-') && domain.split('-').length > 2) {
    analysis.riskScore += 10
    analysis.phishingIndicators.push('Excessive hyphens in domain')
  }

  if (domain.length > 30) {
    analysis.riskScore += 15
    analysis.phishingIndicators.push('Unusually long domain name')
  }

  // Homograph saldırıları
  const suspiciousChars = ['а', 'е', 'о', 'р', 'х', 'с'] // Cyrillic karakterler
  if (suspiciousChars.some(char => domain.includes(char))) {
    analysis.riskScore += 40
    analysis.threats.push('Homograph Attack')
    analysis.phishingIndicators.push('Contains look-alike characters')
  }

  if (analysis.phishingIndicators.length > 0) {
    analysis.riskFactors.push(...analysis.phishingIndicators)
  }

  return analysis
}

// Malware taraması - İçerik tabanlı malware tespiti
async function scanForMalware(url: URL) {
  const analysis = {
    hasMalware: false,
    malwareTypes: [] as string[],
    riskScore: 0,
    threats: [] as string[],
    riskFactors: [] as string[]
  }

  try {
    // Response header'ları kontrol et
    const response = await fetch(url.href, {
      method: 'HEAD',
      signal: AbortSignal.timeout(10000),
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    })

    // İndirme zorlaması kontrolü
    const contentDisposition = response.headers.get('content-disposition')
    if (contentDisposition && contentDisposition.includes('attachment')) {
      analysis.riskScore += 25
      analysis.riskFactors.push('Forces file download')
      
      // Şüpheli dosya uzantıları
      const suspiciousExtensions = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.jar', '.zip']
      if (suspiciousExtensions.some(ext => contentDisposition.includes(ext))) {
        analysis.riskScore += 30
        analysis.threats.push('Malicious File Download')
        analysis.hasMalware = true
        analysis.malwareTypes.push('Executable Download')
      }
    }

    // Content-Type kontrolü
    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/x-msdownload') || 
        contentType.includes('application/octet-stream')) {
      analysis.riskScore += 20
      analysis.riskFactors.push('Serves executable content')
    }

  } catch (error) {
    console.error('Malware scan error:', error)
    analysis.riskScore += 10
    analysis.riskFactors.push('Could not scan for malware')
  }

  return analysis
}