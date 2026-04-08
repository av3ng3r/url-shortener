import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import api from '../api'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

export default function Stats() {
    const { code } = useParams()
    const navigate = useNavigate()
    const [stats, setStats] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        api.get(`/urls/${code}/stats`)
            .then(res => setStats(res.data))
            .catch(err => setError(err.response?.data?.detail || 'Failed to load stats'))
            .finally(() => setLoading(false))
    }, [code])

    if (loading) return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400">
            Loading...
        </div>
    )

    if (error) return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center text-red-500">
            {error}
        </div>
    )

    return (
        <div className="min-h-screen bg-gray-50">
            <nav className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-4">
                <button onClick={() => navigate('/dashboard')}
                    className="text-sm text-gray-500 hover:text-gray-700">
                    ← Back
                </button>
                <h1 className="text-lg font-semibold text-gray-900">Analytics</h1>
            </nav>

            <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                    <p className="text-xs text-gray-400 mb-1">Original URL</p>
                    <p className="text-sm text-gray-700 break-all">{stats.original_url}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white rounded-xl border border-gray-200 p-6">
                        <p className="text-xs text-gray-400 mb-1">Total clicks</p>
                        <p className="text-3xl font-semibold text-gray-900">{stats.total_clicks}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 p-6">
                        <p className="text-xs text-gray-400 mb-1">Unique visitors</p>
                        <p className="text-3xl font-semibold text-gray-900">{stats.unique_visitors}</p>
                    </div>
                </div>

                {stats.clicks_by_day.length > 0 && (
                    <div className="bg-white rounded-xl border border-gray-200 p-6">
                        <h2 className="text-sm font-medium text-gray-900 mb-4">Clicks over time</h2>
                        <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={stats.clicks_by_day}>
                                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                <YAxis tick={{ fontSize: 11 }} />
                                <Tooltip />
                                <Bar dataKey="clicks" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                    {Object.keys(stats.clicks_by_device).length > 0 && (
                        <div className="bg-white rounded-xl border border-gray-200 p-6">
                            <h2 className="text-sm font-medium text-gray-900 mb-4">Devices</h2>
                            <ResponsiveContainer width="100%" height={160}>
                                <PieChart>
                                    <Pie
                                        data={Object.entries(stats.clicks_by_device).map(([name, value]) => ({ name, value }))}
                                        dataKey="value"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={60}
                                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    >
                                        {Object.keys(stats.clicks_by_device).map((_, i) => (
                                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    )}

                    {Object.keys(stats.clicks_by_browser).length > 0 && (
                        <div className="bg-white rounded-xl border border-gray-200 p-6">
                            <h2 className="text-sm font-medium text-gray-900 mb-4">Browsers</h2>
                            <ResponsiveContainer width="100%" height={160}>
                                <PieChart>
                                    <Pie
                                        data={Object.entries(stats.clicks_by_browser).map(([name, value]) => ({ name, value }))}
                                        dataKey="value"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={60}
                                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    >
                                        {Object.keys(stats.clicks_by_browser).map((_, i) => (
                                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>

                {stats.top_referrers.length > 0 && (
                    <div className="bg-white rounded-xl border border-gray-200 p-6">
                        <h2 className="text-sm font-medium text-gray-900 mb-4">Top referrers</h2>
                        <div className="space-y-2">
                            {stats.top_referrers.map((r, i) => (
                                <div key={i} className="flex justify-between text-sm">
                                    <span className="text-gray-600 truncate">{r.referrer}</span>
                                    <span className="text-gray-400 ml-4">{r.clicks} clicks</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}