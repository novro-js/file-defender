'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'

interface ScanStats {
  totalScans: number
  urlScans: number
  fileScans: number
  threatsDetected: number
  todayScans: number
  avgScanTime: string
}

interface RecentActivity {
  id: string
  type: 'url' | 'file'
  target: string
  status: 'safe' | 'threat'
  timestamp: string
}

export default function AdminPanel() {
  const [isClient, setIsClient] = useState(false)
  const [currentTime, setCurrentTime] = useState('')
  
  const [stats, setStats] = useState<ScanStats>({
    totalScans: 12847,
    urlScans: 8234,
    fileScans: 4613,
    threatsDetected: 1289,
    todayScans: 347,
    avgScanTime: '2.3s'
  })

  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([
    { id: '1', type: 'url', target: 'malware-test.com', status: 'threat', timestamp: '2 dakika önce' },
    { id: '2', type: 'file', target: 'document.pdf', status: 'safe', timestamp: '5 dakika önce' },
    { id: '3', type: 'url', target: 'google.com', status: 'safe', timestamp: '8 dakika önce' },
    { id: '4', type: 'file', target: 'suspicious.exe', status: 'threat', timestamp: '12 dakika önce' },
    { id: '5', type: 'url', target: 'github.com', status: 'safe', timestamp: '15 dakika önce' }
  ])

  const [systemStatus, setSystemStatus] = useState({
    cpu: 45,
    memory: 62,
    disk: 78,
    network: 'Normal'
  })

  const [activeTab, setActiveTab] = useState('dashboard')

  useEffect(() => {
    setIsClient(true)
    setCurrentTime(new Date().toLocaleString('tr-TR'))
  }, [])

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-4">
              <Link href="/" className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v4" />
                  </svg>
                </div>
                <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-600">
                {isClient ? `Son güncelleme: ${currentTime}` : 'Yüklüyor...'}
              </div>
              <Link href="/" className="text-gray-600 hover:text-gray-900 transition-colors">
                ← Ana Sayfaya Dön
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Tabs */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              {[
                { id: 'dashboard', name: 'Dashboard', icon: '📊' },
                { id: 'scans', name: 'Tarama Geçmişi', icon: '🔍' },
                { id: 'threats', name: 'Tehdit Analizi', icon: '⚠️' },
                { id: 'settings', name: 'Sistem Ayarları', icon: '⚙️' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`${
                    activeTab === tab.id
                      ? 'border-purple-500 text-purple-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.name}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-100 rounded-md flex items-center justify-center">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v4" />
                      </svg>
                    </div>
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-500">Toplam Tarama</div>
                    <div className="text-2xl font-bold text-gray-900">{stats.totalScans.toLocaleString()}</div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-100 rounded-md flex items-center justify-center">
                      <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                      </svg>
                    </div>
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-500">URL Taraması</div>
                    <div className="text-2xl font-bold text-gray-900">{stats.urlScans.toLocaleString()}</div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-purple-100 rounded-md flex items-center justify-center">
                      <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-500">Dosya Taraması</div>
                    <div className="text-2xl font-bold text-gray-900">{stats.fileScans.toLocaleString()}</div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-red-100 rounded-md flex items-center justify-center">
                      <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                    </div>
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-500">Tespit Edilen Tehdit</div>
                    <div className="text-2xl font-bold text-gray-900">{stats.threatsDetected.toLocaleString()}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* System Status */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Sistem Durumu</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">CPU Kullanımı</span>
                      <span className="font-medium">{systemStatus.cpu}%</span>
                    </div>
                    <div className="mt-1 bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-500 h-2 rounded-full" style={{width: `${systemStatus.cpu}%`}}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Bellek Kullanımı</span>
                      <span className="font-medium">{systemStatus.memory}%</span>
                    </div>
                    <div className="mt-1 bg-gray-200 rounded-full h-2">
                      <div className="bg-green-500 h-2 rounded-full" style={{width: `${systemStatus.memory}%`}}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Disk Kullanımı</span>
                      <span className="font-medium">{systemStatus.disk}%</span>
                    </div>
                    <div className="mt-1 bg-gray-200 rounded-full h-2">
                      <div className="bg-yellow-500 h-2 rounded-full" style={{width: `${systemStatus.disk}%`}}></div>
                    </div>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Ağ Durumu</span>
                    <span className="font-medium text-green-600">{systemStatus.network}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Son Aktiviteler</h3>
                <div className="space-y-3">
                  {recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-center justify-between py-2">
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium ${
                          activity.type === 'url' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
                        }`}>
                          {activity.type === 'url' ? '🔗' : '📄'}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{activity.target}</div>
                          <div className="text-xs text-gray-500">{activity.timestamp}</div>
                        </div>
                      </div>
                      <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                        activity.status === 'safe' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                      }`}>
                        {activity.status === 'safe' ? 'Güvenli' : 'Tehdit'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Other Tabs - Placeholder */}
        {activeTab !== 'dashboard' && (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {activeTab === 'scans' && 'Tarama Geçmişi'}
              {activeTab === 'threats' && 'Tehdit Analizi'}
              {activeTab === 'settings' && 'Sistem Ayarları'}
            </h3>
            <p className="text-gray-600">Bu bölüm yakında gelecek...</p>
            <div className="mt-4">
              <button
                onClick={() => setActiveTab('dashboard')}
                className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
              >
                Dashboard'a Dön
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}