export type RiskLevel = 'low' | 'medium' | 'high'
export type URLStatus = 'safe' | 'suspicious' | 'malicious'
export type FileStatus = 'safe' | 'suspicious' | 'infected'

export interface ScanMeta {
  scanId: string
  scanTimeMs: number
  timestamp: string
}

export interface URLScanRequest {
  url: string
}

export interface URLScanResult extends ScanMeta {
  url: string
  status: URLStatus
  riskLevel: RiskLevel
  riskScore: number
  threats: string[]
  riskFactors: string[]
  safetyFeatures: string[]
  detailedAnalysis: any
}

export interface FileScanContentAnalysis {
  signatureAnalysis?: any
  peAnalysis?: any
  entropyAnalysis?: any
  stringAnalysis?: any
  behaviorAnalysis?: any
  hashAnalysis?: any
}

export interface FileScanResult extends ScanMeta {
  fileName: string
  fileSize: number
  status: FileStatus
  riskLevel: RiskLevel
  riskScore: number
  threats: string[]
  riskFactors: string[]
  safetyFeatures: string[]
  detailedAnalysis: FileScanContentAnalysis
}

export interface ExtractedFile {
  name: string
  buffer: Buffer
}

export interface MultiFileScanResponse {
  results: FileScanResult[]
  totals: {
    files: number
    safe: number
    suspicious: number
    infected: number
    averageRisk: number
  }
}



