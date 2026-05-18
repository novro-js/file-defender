import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { ThreatIntelligenceManager } from '../../lib/threat-intelligence'

// Dosya güvenlik analizi için ana endpoint
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    
    if (!file) {
      return NextResponse.json({ error: 'Dosya gerekli' }, { status: 400 })
    }

    // Dosya boyutu kontrolü (500MB limit)
    if (file.size > 500 * 1024 * 1024) {
      return NextResponse.json({ 
        error: 'Dosya boyutu çok büyük (maksimum 500MB)' 
      }, { status: 413 })
    }

    // Dosya buffer'ını al
    const buffer = await file.arrayBuffer()
    const fileBuffer = Buffer.from(buffer)

    // Kapsamlı güvenlik analizi başlat
    const analysisResult = await performFileSecurityAnalysis(file, fileBuffer)
    
    return NextResponse.json(analysisResult)
  } catch (error) {
    console.error('Dosya tarama hatası:', error)
    return NextResponse.json(
      { error: 'Tarama sırasında hata oluştu' }, 
      { status: 500 }
    )
  }
}

// Kapsamlı dosya güvenlik analizi
async function performFileSecurityAnalysis(file: File, buffer: Buffer) {
  const scanId = `FILE-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  const startTime = Date.now()
  
  console.log(`🔍 Dosya Güvenlik Analizi Başlatılıyor: ${file.name} (${file.size} bytes)`)
  
  // Threat Intelligence Manager'\u0131 ba\u015flat
  const threatIntel = new ThreatIntelligenceManager()
  
  // Paralel analiz görevleri (threat intelligence dahil)
  const [
    hashAnalysis,
    signatureAnalysis,
    peAnalysis,
    entropyAnalysis,
    stringAnalysis,
    behaviorAnalysis,
    threatIntelligence
  ] = await Promise.all([
    calculateFileHashes(buffer),
    analyzeFileSignature(buffer, file.name),
    analyzePEFile(buffer),
    calculateEntropy(buffer),
    analyzeStrings(buffer),
    analyzeBehaviorIndicators(buffer, file.name),
    // Hash-based threat intelligence check
    (async () => {
      const hashes = await calculateFileHashes(buffer)
      return await threatIntel.checkFileHashThreatIntelligence(hashes.sha256)
    })()
  ])

  // Risk skorlama sistemi
  let totalRiskScore = 0
  let threats: string[] = []
  let riskFactors: string[] = []
  let safetyFeatures: string[] = []

  // Tüm analizleri skorla
  const analyses = [hashAnalysis, signatureAnalysis, peAnalysis, entropyAnalysis, stringAnalysis, behaviorAnalysis]
  analyses.forEach(analysis => {
    totalRiskScore += analysis.riskScore
    threats.push(...analysis.threats)
    riskFactors.push(...analysis.riskFactors)
    if ('safetyFeatures' in analysis) {
      safetyFeatures.push(...analysis.safetyFeatures)
    }
  })

  // Threat intelligence skorunu ekle
  if (threatIntelligence) {
    totalRiskScore += threatIntelligence.aggregateRiskScore
    threats.push(...threatIntelligence.threatIntelligenceThreats)
    riskFactors.push(`Threat Intelligence: ${threatIntelligence.consensus}`)
  }

  // Genel güvenlik durumu belirleme
  let status: 'safe' | 'suspicious' | 'infected'
  let riskLevel: 'low' | 'medium' | 'high'

  if (totalRiskScore >= 80) {
    status = 'infected'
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
    fileName: file.name,
    fileSize: file.size,
    status,
    riskLevel,
    riskScore: totalRiskScore,
    threats: [...new Set(threats)],
    riskFactors: [...new Set(riskFactors)],
    safetyFeatures: [...new Set(safetyFeatures)],
    scanTime: `${scanTime}ms`,
    timestamp: new Date().toISOString(),
    detailedAnalysis: {
      hashAnalysis,
      signatureAnalysis,
      peAnalysis,
      entropyAnalysis,
      stringAnalysis,
      behaviorAnalysis
    }
  }
}

// Hash analizi
async function calculateFileHashes(buffer: Buffer) {
  const analysis = {
    md5: crypto.createHash('md5').update(buffer).digest('hex'),
    sha1: crypto.createHash('sha1').update(buffer).digest('hex'),
    sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
    isKnownMalware: false,
    riskScore: 0,
    threats: [] as string[],
    riskFactors: [] as string[]
  }

  // Bilinen zararlı hash kontrolü (simülasyon)
  const knownMalwareHashes = ['d41d8cd98f00b204e9800998ecf8427e']
  
  if (knownMalwareHashes.includes(analysis.md5)) {
    analysis.isKnownMalware = true
    analysis.riskScore += 100
    analysis.threats.push('Known Malware Hash')
    analysis.riskFactors.push('File hash matches known malware signature')
  }

  return analysis
}

// Dosya signature analizi
async function analyzeFileSignature(buffer: Buffer, fileName: string) {
  const analysis = {
    detectedType: 'unknown',
    expectedType: 'unknown',
    mismatch: false,
    riskScore: 0,
    threats: [] as string[],
    riskFactors: [] as string[],
    safetyFeatures: [] as string[]
  }

  // Magic number kontrolü
  const magicNumbers = [
    { signature: [0x4D, 0x5A], type: 'Windows Executable', risk: 40 },
    { signature: [0x50, 0x4B, 0x03, 0x04], type: 'ZIP Archive', risk: 15 },
    { signature: [0x25, 0x50, 0x44, 0x46], type: 'PDF Document', risk: 10 },
    { signature: [0xFF, 0xD8, 0xFF], type: 'JPEG Image', risk: 5 }
  ]

  for (const magic of magicNumbers) {
    if (buffer.length >= magic.signature.length) {
      const matches = magic.signature.every((byte, index) => buffer[index] === byte)
      if (matches) {
        analysis.detectedType = magic.type
        analysis.riskScore += magic.risk
        break
      }
    }
  }

  // Extension kontrolü
  const extension = fileName.toLowerCase().split('.').pop() || ''
  const extensionMap: { [key: string]: string } = {
    'exe': 'Windows Executable',
    'zip': 'ZIP Archive',
    'pdf': 'PDF Document',
    'jpg': 'JPEG Image'
  }
  analysis.expectedType = extensionMap[extension] || 'unknown'

  // Mismatch kontrolü
  if (analysis.detectedType !== 'unknown' && 
      analysis.expectedType !== 'unknown' && 
      analysis.detectedType !== analysis.expectedType) {
    analysis.mismatch = true
    analysis.riskScore += 40
    analysis.threats.push('File Type Spoofing')
    analysis.riskFactors.push(`Extension-content mismatch: ${analysis.expectedType} vs ${analysis.detectedType}`)
  }

  return analysis
}

// PE analizi
async function analyzePEFile(buffer: Buffer) {
  const analysis = {
    isPE: false,
    hasSuspiciousImports: false,
    isPackedOrObfuscated: false,
    riskScore: 0,
    threats: [] as string[],
    riskFactors: [] as string[]
  }

  if (buffer.length < 64 || buffer[0] !== 0x4D || buffer[1] !== 0x5A) {
    return analysis
  }

  analysis.isPE = true

  // Entropy kontrolü
  const entropy = calculateBufferEntropy(buffer.subarray(0, Math.min(10240, buffer.length)))
  if (entropy > 7.5) {
    analysis.isPackedOrObfuscated = true
    analysis.riskScore += 25
    analysis.threats.push('Packed/Encrypted')
    analysis.riskFactors.push(`High entropy: ${entropy.toFixed(2)}`)
  }

  // Şüpheli import kontrolü
  const fileString = buffer.toString('ascii', 0, Math.min(buffer.length, 50000))
  const suspiciousImports = ['CreateProcess', 'WriteProcessMemory', 'VirtualAlloc', 'GetProcAddress']
  
  const foundImports = suspiciousImports.filter(imp => fileString.includes(imp))
  if (foundImports.length > 0) {
    analysis.hasSuspiciousImports = true
    analysis.riskScore += 35
    analysis.threats.push('Suspicious API Imports')
    analysis.riskFactors.push(`Dangerous imports: ${foundImports.join(', ')}`)
  }

  return analysis
}

// Entropy hesaplama
function calculateBufferEntropy(buffer: Buffer): number {
  const freq: { [key: number]: number } = {}
  
  for (let i = 0; i < buffer.length; i++) {
    freq[buffer[i]] = (freq[buffer[i]] || 0) + 1
  }
  
  let entropy = 0
  for (const count of Object.values(freq)) {
    const p = count / buffer.length
    entropy -= p * Math.log2(p)
  }
  
  return entropy
}

// Entropy analizi
async function calculateEntropy(buffer: Buffer) {
  const analysis = {
    overallEntropy: calculateBufferEntropy(buffer),
    isHighEntropy: false,
    riskScore: 0,
    threats: [] as string[],
    riskFactors: [] as string[]
  }

  if (analysis.overallEntropy > 7.5) {
    analysis.isHighEntropy = true
    analysis.riskScore += 30
    analysis.threats.push('High Entropy Content')
    analysis.riskFactors.push(`Very high entropy: ${analysis.overallEntropy.toFixed(2)}`)
  }

  return analysis
}

// String analizi
async function analyzeStrings(buffer: Buffer) {
  const analysis = {
    suspiciousStrings: [] as string[],
    urlsFound: [] as string[],
    riskScore: 0,
    threats: [] as string[],
    riskFactors: [] as string[]
  }

  try {
    const content = buffer.toString('ascii', 0, Math.min(buffer.length, 100000))
    
    // URL tespiti
    const urlRegex = /https?:\/\/[^\s<>"'{}|\\^`\[\]]+/gi
    const urls = content.match(urlRegex) || []
    analysis.urlsFound = [...new Set(urls)].slice(0, 10)

    if (analysis.urlsFound.length > 0) {
      analysis.riskScore += Math.min(analysis.urlsFound.length * 5, 25)
      analysis.riskFactors.push(`Contains ${analysis.urlsFound.length} URLs`)
    }

    // Şüpheli string'ler
    const maliciousStrings = [
      'virus', 'trojan', 'malware', 'backdoor', 'keylogger',
      'crack', 'keygen', 'CreateProcess', 'WriteProcessMemory'
    ]

    const lowerContent = content.toLowerCase()
    maliciousStrings.forEach(str => {
      if (lowerContent.includes(str)) {
        analysis.suspiciousStrings.push(str)
        analysis.riskScore += 8
      }
    })

    if (analysis.suspiciousStrings.length > 0) {
      analysis.threats.push('Malicious Strings')
      analysis.riskFactors.push(`Suspicious strings: ${analysis.suspiciousStrings.slice(0, 5).join(', ')}`)
    }

  } catch (error) {
    analysis.riskScore += 5
    analysis.riskFactors.push('String analysis failed')
  }

  return analysis
}

// Davranış analizi
async function analyzeBehaviorIndicators(buffer: Buffer, fileName: string) {
  const analysis = {
    networkActivity: false,
    processManipulation: false,
    riskScore: 0,
    threats: [] as string[],
    riskFactors: [] as string[]
  }

  try {
    const content = buffer.toString('ascii', 0, Math.min(buffer.length, 50000)).toLowerCase()

    // Network göstergeleri
    const networkIndicators = ['socket', 'connect', 'http', 'tcp', 'udp']
    if (networkIndicators.some(indicator => content.includes(indicator))) {
      analysis.networkActivity = true
      analysis.riskScore += 15
      analysis.riskFactors.push('Network activity indicators')
    }

    // Process manipulation
    const processOps = ['createprocess', 'terminateprocess', 'writeprocessmemory']
    if (processOps.some(op => content.includes(op))) {
      analysis.processManipulation = true
      analysis.riskScore += 25
      analysis.threats.push('Process Manipulation')
      analysis.riskFactors.push('Process manipulation capabilities')
    }

  } catch (error) {
    analysis.riskScore += 5
    analysis.riskFactors.push('Behavior analysis failed')
  }

  return analysis
}