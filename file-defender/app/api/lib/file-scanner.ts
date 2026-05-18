import crypto from 'crypto'
import JSZip from 'jszip'
import { ThreatIntelligenceManager } from './threat-intelligence'
import type { FileScanResult, MultiFileScanResponse, ExtractedFile, RiskLevel } from './types'

function scoreToLevel(score: number): RiskLevel {
  if (score >= 80) return 'high'
  if (score >= 40) return 'medium'
  return 'low'
}

export async function scanFileBuffer(fileName: string, buffer: Buffer): Promise<FileScanResult> {
  const scanId = `FILE-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  const startTime = Date.now()

  const threatIntel = new ThreatIntelligenceManager()

  const [hashAnalysis, signatureAnalysis, peAnalysis, entropyAnalysis, stringAnalysis, behaviorAnalysis, threatIntelligence] = await Promise.all([
    calculateFileHashes(buffer),
    analyzeFileSignature(buffer, fileName),
    analyzePEFile(buffer),
    calculateEntropy(buffer),
    analyzeStrings(buffer),
    analyzeBehaviorIndicators(buffer, fileName),
    (async () => {
      const hashes = await calculateFileHashes(buffer)
      return await threatIntel.checkFileHashThreatIntelligence(hashes.sha256)
    })()
  ])

  let totalRiskScore = 0
  let threats: string[] = []
  let riskFactors: string[] = []
  let safetyFeatures: string[] = []

  ;[hashAnalysis, signatureAnalysis, peAnalysis, entropyAnalysis, stringAnalysis, behaviorAnalysis].forEach(analysis => {
    totalRiskScore += analysis.riskScore
    threats.push(...analysis.threats)
    riskFactors.push(...analysis.riskFactors)
    if ('safetyFeatures' in analysis) safetyFeatures.push(...(analysis as any).safetyFeatures)
  })

  if (threatIntelligence) {
    totalRiskScore += threatIntelligence.aggregateRiskScore
    threats.push(...threatIntelligence.threatIntelligenceThreats)
    riskFactors.push(`Threat Intelligence: ${threatIntelligence.consensus}`)
  }

  const riskLevel = scoreToLevel(totalRiskScore)
  const status: 'safe' | 'suspicious' | 'infected' = riskLevel === 'high' ? 'infected' : riskLevel === 'medium' ? 'suspicious' : 'safe'

  return {
    scanId,
    fileName,
    fileSize: buffer.length,
    status,
    riskLevel,
    riskScore: totalRiskScore,
    threats: [...new Set(threats)],
    riskFactors: [...new Set(riskFactors)],
    safetyFeatures: [...new Set(safetyFeatures)],
    scanTimeMs: Date.now() - startTime,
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

export async function scanMultiple(files: { name: string; buffer: Buffer }[]): Promise<MultiFileScanResponse> {
  const results = await Promise.all(files.map(f => scanFileBuffer(f.name, f.buffer)))
  const totals = {
    files: results.length,
    safe: results.filter(r => r.status === 'safe').length,
    suspicious: results.filter(r => r.status === 'suspicious').length,
    infected: results.filter(r => r.status === 'infected').length,
    averageRisk: Math.round(results.reduce((a, b) => a + b.riskScore, 0) / Math.max(1, results.length))
  }
  return { results, totals }
}

export async function extractZipFiles(fileName: string, zipBuffer: Buffer): Promise<ExtractedFile[]> {
  const zip = await JSZip.loadAsync(zipBuffer)
  const extracted: ExtractedFile[] = []
  const entries = Object.values(zip.files)
  for (const entry of entries) {
    if (entry.dir) continue
    const content = await entry.async('nodebuffer')
    extracted.push({ name: entry.name, buffer: content })
  }
  if (extracted.length === 0) throw new Error('ZIP has no files')
  return extracted
}

// ANALYSIS HELPERS (static)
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
  const knownMalwareHashes = ['d41d8cd98f00b204e9800998ecf8427e']
  if (knownMalwareHashes.includes(analysis.md5)) {
    analysis.isKnownMalware = true
    analysis.riskScore += 100
    analysis.threats.push('Known Malware Hash')
    analysis.riskFactors.push('File hash matches known malware signature')
  }
  return analysis
}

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
  const extension = fileName.toLowerCase().split('.').pop() || ''
  const extensionMap: { [key: string]: string } = {
    'exe': 'Windows Executable', 'zip': 'ZIP Archive', 'pdf': 'PDF Document', 'jpg': 'JPEG Image'
  }
  analysis.expectedType = extensionMap[extension] || 'unknown'
  if (analysis.detectedType !== 'unknown' && analysis.expectedType !== 'unknown' && analysis.detectedType !== analysis.expectedType) {
    analysis.mismatch = true
    analysis.riskScore += 40
    analysis.threats.push('File Type Spoofing')
    analysis.riskFactors.push(`Extension-content mismatch: ${analysis.expectedType} vs ${analysis.detectedType}`)
  }
  return analysis
}

async function analyzePEFile(buffer: Buffer) {
  const analysis = { isPE: false, hasSuspiciousImports: false, isPackedOrObfuscated: false, riskScore: 0, threats: [] as string[], riskFactors: [] as string[] }
  if (buffer.length < 64 || buffer[0] !== 0x4D || buffer[1] !== 0x5A) return analysis
  analysis.isPE = true
  const entropy = calculateBufferEntropy(buffer.subarray(0, Math.min(10240, buffer.length)))
  if (entropy > 7.5) {
    analysis.isPackedOrObfuscated = true
    analysis.riskScore += 25
    analysis.threats.push('Packed/Encrypted')
    analysis.riskFactors.push(`High entropy: ${entropy.toFixed(2)}`)
  }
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

function calculateBufferEntropy(buffer: Buffer): number {
  const freq: { [key: number]: number } = {}
  for (let i = 0; i < buffer.length; i++) freq[buffer[i]] = (freq[buffer[i]] || 0) + 1
  let entropy = 0
  for (const count of Object.values(freq)) {
    const p = count / buffer.length
    entropy -= p * Math.log2(p)
  }
  return entropy
}

async function calculateEntropy(buffer: Buffer) {
  const analysis = { overallEntropy: calculateBufferEntropy(buffer), isHighEntropy: false, riskScore: 0, threats: [] as string[], riskFactors: [] as string[] }
  if (analysis.overallEntropy > 7.5) {
    analysis.isHighEntropy = true
    analysis.riskScore += 30
    analysis.threats.push('High Entropy Content')
    analysis.riskFactors.push(`Very high entropy: ${analysis.overallEntropy.toFixed(2)}`)
  }
  return analysis
}

async function analyzeStrings(buffer: Buffer) {
  const analysis = { suspiciousStrings: [] as string[], urlsFound: [] as string[], riskScore: 0, threats: [] as string[], riskFactors: [] as string[] }
  try {
    const content = buffer.toString('ascii', 0, Math.min(buffer.length, 100000))
    const urlRegex = /https?:\/\/[^\s<>"'{}|\\^`\[\]]+/gi
    const urls = content.match(urlRegex) || []
    analysis.urlsFound = [...new Set(urls)].slice(0, 10)
    if (analysis.urlsFound.length > 0) {
      analysis.riskScore += Math.min(analysis.urlsFound.length * 5, 25)
      analysis.riskFactors.push(`Contains ${analysis.urlsFound.length} URLs`)
    }
    const maliciousStrings = ['virus', 'trojan', 'malware', 'backdoor', 'keylogger', 'crack', 'keygen', 'CreateProcess', 'WriteProcessMemory']
    const lower = content.toLowerCase()
    maliciousStrings.forEach(str => { if (lower.includes(str)) { analysis.suspiciousStrings.push(str); analysis.riskScore += 8 } })
    if (analysis.suspiciousStrings.length > 0) {
      analysis.threats.push('Malicious Strings')
      analysis.riskFactors.push(`Suspicious strings: ${analysis.suspiciousStrings.slice(0, 5).join(', ')}`)
    }
  } catch {
    analysis.riskScore += 5
    analysis.riskFactors.push('String analysis failed')
  }
  return analysis
}

async function analyzeBehaviorIndicators(buffer: Buffer, fileName: string) {
  const analysis = { networkActivity: false, processManipulation: false, riskScore: 0, threats: [] as string[], riskFactors: [] as string[] }
  try {
    const content = buffer.toString('ascii', 0, Math.min(buffer.length, 50000)).toLowerCase()
    const networkIndicators = ['socket', 'connect', 'http', 'tcp', 'udp']
    if (networkIndicators.some(indicator => content.includes(indicator))) {
      analysis.networkActivity = true
      analysis.riskScore += 15
      analysis.riskFactors.push('Network activity indicators')
    }
    const processOps = ['createprocess', 'terminateprocess', 'writeprocessmemory']
    if (processOps.some(op => content.includes(op))) {
      analysis.processManipulation = true
      analysis.riskScore += 25
      analysis.threats.push('Process Manipulation')
      analysis.riskFactors.push('Process manipulation capabilities')
    }
  } catch {
    analysis.riskScore += 5
    analysis.riskFactors.push('Behavior analysis failed')
  }
  return analysis
}





