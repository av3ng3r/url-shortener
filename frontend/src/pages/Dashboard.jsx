import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import api from '../api'

export default function Dashboard() {
    const [urls, setUrls] = useState([])
    const [loading, setLoading] = useState(true)
    const [form, setForm] = useState({ original_url: '', custom_alias: '', expires_in_days: '' })
    const [creating, setCreating] = useState(false)
    const [error, setError] = useState('')
    const [copied, setCopied] = useState(null)
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    useEffect(() => {
        fetchUrls()
    }, [])

    const fetchUrls = async () => {
        try {
            const res = await api.get('/urls/my')
            setUrls(res.data)
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const handleCreate = async (e) => {
        e.preventDefault()
        setCreating(true)
        setError('')
        try {
            const payload = { original_url: form.original_url }
            if (form.custom_alias) payload.custom_alias = form.custom_alias
            if (form.expires_in_days) payload.expires_in_days = parseInt(form.expires_in_days)
            const res = await api.post('/urls', payload)
            setUrls([res.data, ...urls])
            setForm({ original_url: '', custom_alias: '', expires_in_days: '' })
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to create URL')
        } finally {
            setCreating(false)
        }
    }

    const handleDelete = async (code) => {
        try {
            await api.delete(`/urls/${code}`)
            setUrls(urls.filter(u => u.short_code !== code))
        } catch (err) {
            console.error(err)
        }
    }

    const handleCopy = (url) => {
        navigator.clipboard.writeText(url)
        setCopied(url)
        setTimeout(() => setCopied(null), 2000)
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
                <h1 className="text-lg font-semibold text-gray-900">URL Shortener</h1>
                <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-500">@{user?.username}</span>
                    <button onClick={() => { logout(); navigate('/login') }}
                        className="text-sm text-red-500 hover:text-red-700">
                        Logout
                    </button>
                </div>
            </nav>

            <div className="max-w-4xl mx-auto px-6 py-8">
                <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
                    <h2 className="text-base font-medium text-gray-900 mb-4">Shorten a URL</h2>
                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
                            {error}
                        </div>
                    )}
                    <form onSubmit={handleCreate} className="space-y-3">
                        <input
                            type="url"
                            value={form.original_url}
                            onChange={e => setForm({ ...form, original_url: e.target.value })}
                            placeholder="https://your-long-url.com/..."
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                        <div className="flex gap-3">
                            <input
                                type="text"
                                value={form.custom_alias}
                                onChange={e => setForm({ ...form, custom_alias: e.target.value })}
                                placeholder="Custom alias (optional)"
                                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                                type="number"
                                value={form.expires_in_days}
                                onChange={e => setForm({ ...form, expires_in_days: e.target.value })}
                                placeholder="Expires in days"
                                className="w-40 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                min="1"
                            />
                            <button
                                type="submit"
                                disabled={creating}
                                className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
                            >
                                {creating ? 'Shortening...' : 'Shorten'}
                            </button>
                        </div>
                    </form>
                </div>

                <div className="bg-white rounded-xl border border-gray-200">
                    <div className="px-6 py-4 border-b border-gray-200">
                        <h2 className="text-base font-medium text-gray-900">Your URLs</h2>
                    </div>
                    {loading ? (
                        <div className="px-6 py-8 text-center text-gray-400 text-sm">Loading...</div>
                    ) : urls.length === 0 ? (
                        <div className="px-6 py-8 text-center text-gray-400 text-sm">No URLs yet. Shorten your first one above.</div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {urls.map(url => (
                                <div key={url.id} className="px-6 py-4 flex items-center gap-4">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-sm font-medium text-blue-600">{url.short_url}</span>
                                            {url.expires_at && (
                                                <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                                                    Expires {new Date(url.expires_at).toLocaleDateString()}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-400 truncate">{url.original_url}</p>
                                        <p className="text-xs text-gray-400 mt-0.5">{url.click_count} clicks</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => handleCopy(url.short_url)}
                                            className="text-xs text-gray-500 hover:text-gray-700 border border-gray-200 rounded px-3 py-1.5 transition-colors"
                                        >
                                            {copied === url.short_url ? 'Copied!' : 'Copy'}
                                        </button>
                                        <Link
                                            to={`/stats/${url.short_code}`}
                                            className="text-xs text-blue-600 hover:text-blue-700 border border-blue-200 rounded px-3 py-1.5 transition-colors"
                                        >
                                            Stats
                                        </Link>
                                        <button
                                            onClick={() => handleDelete(url.short_code)}
                                            className="text-xs text-red-500 hover:text-red-700 border border-red-200 rounded px-3 py-1.5 transition-colors"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}