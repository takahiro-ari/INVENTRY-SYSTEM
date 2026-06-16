import React, { useState, useEffect, useRef } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Search, Plus, Minus, Eye, EyeOff, LogOut, TrendingDown, Package, AlertCircle, History, Download, Filter, CheckSquare } from 'lucide-react';

export default function InventorySystem() {
  const [companies] = useState(['株式会社A', '株式会社B', '株式会社C', '株式会社D', '株式会社E']);
  const [currentCompany, setCurrentCompany] = useState(null);
  const [view, setView] = useState('login'); // login, dashboard, inventory, history
  const [products, setProducts] = useState([]);
  const [history, setHistory] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [stockFilter, setStockFilter] = useState('all'); // all, low, normal, high
  const [selectedProducts, setSelectedProducts] = useState(new Set());
  const [batchQuantity, setBatchQuantity] = useState('1');
  const fileInputRef = useRef(null);

  // Initialize sample data
  useEffect(() => {
    if (currentCompany) {
      const sampleProducts = Array.from({ length: 100 }, (_, i) => ({
        id: `PRD-${String(i + 1).padStart(5, '0')}`,
        name: `商品${i + 1}`,
        category: ['電子機器', '衣類', '食品', '家具', '消耗品'][i % 5],
        quantity: Math.floor(Math.random() * 500),
        minStock: 50,
        maxStock: 300,
        lastUpdated: new Date().toISOString()
      }));
      setProducts(sampleProducts);
      setHistory([]);
      setSelectedProducts(new Set());
    }
  }, [currentCompany]);

  const handleLogin = () => {
    if (password === '1234') {
      setView('dashboard');
      setPassword('');
    }
  };

  const handleLogout = () => {
    setCurrentCompany(null);
    setView('login');
    setPassword('');
  };

  const updateStock = (productId, change) => {
    setProducts(prev => prev.map(p => {
      if (p.id === productId) {
        const newQty = Math.max(0, p.quantity + change);
        setHistory(h => [{
          id: Date.now(),
          productId,
          productName: p.name,
          change,
          newQuantity: newQty,
          timestamp: new Date().toLocaleString('ja-JP'),
          company: currentCompany
        }, ...h]);
        return { ...p, quantity: newQty, lastUpdated: new Date().toISOString() };
      }
      return p;
    }));
  };

  const batchUpdateStock = (change) => {
    if (selectedProducts.size === 0) return;
    
    setProducts(prev => prev.map(p => {
      if (selectedProducts.has(p.id)) {
        const newQty = Math.max(0, p.quantity + change);
        setHistory(h => [{
          id: Date.now() + Math.random(),
          productId: p.id,
          productName: p.name,
          change,
          newQuantity: newQty,
          timestamp: new Date().toLocaleString('ja-JP'),
          company: currentCompany
        }, ...h]);
        return { ...p, quantity: newQty, lastUpdated: new Date().toISOString() };
      }
      return p;
    }));
  };

  const toggleProductSelection = (productId) => {
    const newSelected = new Set(selectedProducts);
    if (newSelected.has(productId)) {
      newSelected.delete(productId);
    } else {
      newSelected.add(productId);
    }
    setSelectedProducts(newSelected);
  };

  const selectAll = () => {
    if (selectedProducts.size === filteredProducts.length) {
      setSelectedProducts(new Set());
    } else {
      setSelectedProducts(new Set(filteredProducts.map(p => p.id)));
    }
  };

  const exportToCSV = () => {
    const headers = ['商品ID', '商品名', 'カテゴリ', '在庫数', '最小在庫', '最大在庫', '最終更新'];
    const rows = filteredProducts.map(p => [
      p.id,
      p.name,
      p.category,
      p.quantity,
      p.minStock,
      p.maxStock,
      p.lastUpdated
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = `inventory_${currentCompany}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getStockStatus = (quantity, minStock, maxStock) => {
    if (quantity <= minStock) return 'low';
    if (quantity >= maxStock) return 'high';
    return 'normal';
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.id.includes(searchTerm) || p.name.includes(searchTerm);
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    
    const status = getStockStatus(p.quantity, p.minStock, p.maxStock);
    let matchesStock = true;
    if (stockFilter === 'low') matchesStock = status === 'low';
    if (stockFilter === 'normal') matchesStock = status === 'normal';
    if (stockFilter === 'high') matchesStock = status === 'high';

    return matchesSearch && matchesCategory && matchesStock;
  });

  const lowStockProducts = products.filter(p => p.quantity <= p.minStock);
  const highStockProducts = products.filter(p => p.quantity >= p.maxStock);

  const categoryStats = products.reduce((acc, p) => {
    const cat = acc.find(c => c.name === p.category);
    if (cat) cat.value++;
    else acc.push({ name: p.category, value: 1 });
    return acc;
  }, []);

  const stockLevelStats = [
    { name: '低在庫', value: lowStockProducts.length },
    { name: '標準', value: products.filter(p => {
      const s = getStockStatus(p.quantity, p.minStock, p.maxStock);
      return s === 'normal';
    }).length },
    { name: '過剰在庫', value: highStockProducts.length }
  ];

  const totalValue = products.reduce((sum, p) => sum + p.quantity, 0);
  const categories = ['all', ...new Set(products.map(p => p.category))];

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
  const STOCK_COLORS = ['#ef4444', '#10b981', '#f59e0b'];

  if (view === 'login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <div className="bg-slate-800 rounded-2xl shadow-2xl p-8 w-full max-w-md border border-slate-700">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <Package className="w-12 h-12 text-blue-400" />
            </div>
            <h1 className="text-3xl font-bold text-white">在庫管理システム</h1>
            <p className="text-slate-400 mt-2">企業向けプラットフォーム</p>
          </div>

          <div className="mb-6">
            <label className="block text-slate-300 font-medium mb-2">企業選択</label>
            <select
              value={currentCompany || ''}
              onChange={(e) => setCurrentCompany(e.target.value)}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="">企業を選択してください</option>
              {companies.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="mb-6">
            <label className="block text-slate-300 font-medium mb-2">パスワード</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                placeholder="パスワード"
                className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-slate-400"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-2">※デモ用パスワード: 1234</p>
          </div>

          <button
            onClick={handleLogin}
            disabled={!currentCompany || !password}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 text-white font-semibold py-3 rounded-lg transition"
          >
            ログイン
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <div className="bg-slate-800 border-b border-slate-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Package className="w-8 h-8 text-blue-400" />
              在庫管理システム
            </h1>
            <p className="text-slate-400 text-sm">{currentCompany}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
          >
            <LogOut size={18} />
            ログアウト
          </button>
        </div>

        {/* Navigation */}
        <div className="border-t border-slate-700 px-6 flex gap-4">
          <button
            onClick={() => setView('dashboard')}
            className={`py-3 px-4 border-b-2 transition ${view === 'dashboard' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-white'}`}
          >
            ダッシュボード
          </button>
          <button
            onClick={() => setView('inventory')}
            className={`py-3 px-4 border-b-2 transition ${view === 'inventory' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-white'}`}
          >
            在庫管理
          </button>
          <button
            onClick={() => setView('history')}
            className={`py-3 px-4 border-b-2 transition flex items-center gap-2 ${view === 'history' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-white'}`}
          >
            <History size={18} />
            履歴
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        {/* Dashboard View */}
        {view === 'dashboard' && (
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 hover:border-blue-500 transition">
                <p className="text-slate-400 text-sm mb-2">総商品数</p>
                <p className="text-3xl font-bold text-white">{products.length}</p>
              </div>
              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 hover:border-green-500 transition">
                <p className="text-slate-400 text-sm mb-2">総在庫数</p>
                <p className="text-3xl font-bold text-green-400">{totalValue.toLocaleString()}</p>
              </div>
              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 hover:border-amber-500 transition">
                <p className="text-slate-400 text-sm mb-2">平均在庫</p>
                <p className="text-3xl font-bold text-amber-400">{Math.round(totalValue / products.length)}</p>
              </div>
              <div className="bg-red-900/30 rounded-xl p-6 border border-red-700 hover:border-red-500 transition">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-300 text-sm mb-2">低在庫アラート</p>
                    <p className="text-3xl font-bold text-red-400">{lowStockProducts.length}</p>
                  </div>
                  <AlertCircle className="w-8 h-8 text-red-400" />
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                <h2 className="text-lg font-semibold text-white mb-4">カテゴリ別在庫分布</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={categoryStats} cx="50%" cy="50%" labelLine={false} label={({ name, value }) => `${name} ${value}`} outerRadius={80} fill="#8884d8" dataKey="value">
                      {categoryStats.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                <h2 className="text-lg font-semibold text-white mb-4">カテゴリ別商品数</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={categoryStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }} />
                    <Bar dataKey="value" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                <h2 className="text-lg font-semibold text-white mb-4">在庫レベル分析</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={stockLevelStats} cx="50%" cy="50%" labelLine={false} label={({ name, value }) => `${name} ${value}`} outerRadius={80} fill="#8884d8" dataKey="value">
                      {stockLevelStats.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={STOCK_COLORS[index]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Low Stock Alert */}
            {lowStockProducts.length > 0 && (
              <div className="bg-red-900/20 border border-red-700 rounded-xl p-6">
                <h2 className="text-lg font-semibold text-red-300 mb-4 flex items-center gap-2">
                  <AlertCircle size={20} />
                  低在庫商品 ({lowStockProducts.length}件)
                </h2>
                <div className="space-y-2">
                  {lowStockProducts.slice(0, 5).map(p => (
                    <div key={p.id} className="flex justify-between items-center bg-slate-800/50 p-3 rounded">
                      <span className="text-white">{p.name}</span>
                      <span className="text-red-400 font-semibold">{p.quantity}個 (最小値: {p.minStock}個)</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* High Stock Alert */}
            {highStockProducts.length > 0 && (
              <div className="bg-amber-900/20 border border-amber-700 rounded-xl p-6">
                <h2 className="text-lg font-semibold text-amber-300 mb-4 flex items-center gap-2">
                  <TrendingDown size={20} />
                  過剰在庫商品 ({highStockProducts.length}件)
                </h2>
                <div className="space-y-2">
                  {highStockProducts.slice(0, 5).map(p => (
                    <div key={p.id} className="flex justify-between items-center bg-slate-800/50 p-3 rounded">
                      <span className="text-white">{p.name}</span>
                      <span className="text-amber-400 font-semibold">{p.quantity}個 (最大値: {p.maxStock}個)</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Inventory Management View */}
        {view === 'inventory' && (
          <div className="space-y-6">
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              {/* Filters and Search */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="relative">
                  <Search className="absolute left-3 top-3 text-slate-400" size={20} />
                  <input
                    type="text"
                    placeholder="商品IDまたは名前で検索..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="all">全カテゴリ</option>
                  {categories.filter(c => c !== 'all').map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>

                <select
                  value={stockFilter}
                  onChange={(e) => setStockFilter(e.target.value)}
                  className="px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="all">全在庫レベル</option>
                  <option value="low">低在庫のみ</option>
                  <option value="normal">標準のみ</option>
                  <option value="high">過剰在庫のみ</option>
                </select>

                <button
                  onClick={exportToCSV}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600/20 hover:bg-green-600/40 text-green-400 rounded-lg transition"
                >
                  <Download size={18} />
                  CSV出力
                </button>
              </div>

              {/* Batch Operations */}
              {selectedProducts.size > 0 && (
                <div className="mb-6 p-4 bg-blue-900/20 border border-blue-700 rounded-lg flex items-center justify-between">
                  <div className="text-blue-300">
                    <p className="font-semibold">{selectedProducts.size}個の商品を選択</p>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      value={batchQuantity}
                      onChange={(e) => setBatchQuantity(e.target.value)}
                      className="w-16 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-white focus:outline-none"
                    />
                    <button
                      onClick={() => batchUpdateStock(-parseInt(batchQuantity) || -1)}
                      className="p-2 bg-red-600/20 hover:bg-red-600/40 text-red-400 rounded transition"
                    >
                      <Minus size={16} />
                      一括削減
                    </button>
                    <button
                      onClick={() => batchUpdateStock(parseInt(batchQuantity) || 1)}
                      className="p-2 bg-green-600/20 hover:bg-green-600/40 text-green-400 rounded transition"
                    >
                      <Plus size={16} />
                      一括増加
                    </button>
                  </div>
                </div>
              )}

              {/* Product Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left py-3 px-4 text-slate-300">
                        <button
                          onClick={selectAll}
                          className="text-slate-300 hover:text-white"
                        >
                          <CheckSquare size={18} />
                        </button>
                      </th>
                      <th className="text-left py-3 px-4 text-slate-300">商品ID</th>
                      <th className="text-left py-3 px-4 text-slate-300">商品名</th>
                      <th className="text-left py-3 px-4 text-slate-300">カテゴリ</th>
                      <th className="text-right py-3 px-4 text-slate-300">在庫数</th>
                      <th className="text-center py-3 px-4 text-slate-300">ステータス</th>
                      <th className="text-center py-3 px-4 text-slate-300">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map(p => {
                      const status = getStockStatus(p.quantity, p.minStock, p.maxStock);
                      const statusColor = status === 'low' ? 'text-red-400' : status === 'high' ? 'text-amber-400' : 'text-green-400';
                      const statusLabel = status === 'low' ? '低在庫' : status === 'high' ? '過剰' : '標準';

                      return (
                        <tr key={p.id} className="border-b border-slate-700 hover:bg-slate-700/30 transition">
                          <td className="py-3 px-4 text-slate-300">
                            <input
                              type="checkbox"
                              checked={selectedProducts.has(p.id)}
                              onChange={() => toggleProductSelection(p.id)}
                              className="w-4 h-4 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-4 text-slate-300">{p.id}</td>
                          <td className="py-3 px-4 text-white">{p.name}</td>
                          <td className="py-3 px-4 text-slate-400">{p.category}</td>
                          <td className={`py-3 px-4 text-right font-semibold ${p.quantity <= p.minStock ? 'text-red-400' : 'text-green-400'}`}>
                            {p.quantity}
                          </td>
                          <td className={`py-3 px-4 text-center font-semibold ${statusColor}`}>
                            {statusLabel}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex gap-2 justify-center">
                              <button
                                onClick={() => updateStock(p.id, -1)}
                                className="p-2 bg-red-600/20 hover:bg-red-600/40 text-red-400 rounded transition"
                              >
                                <Minus size={16} />
                              </button>
                              <button
                                onClick={() => updateStock(p.id, 1)}
                                className="p-2 bg-green-600/20 hover:bg-green-600/40 text-green-400 rounded transition"
                              >
                                <Plus size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-slate-400 text-sm mt-4">
                {filteredProducts.length} / {products.length} 商品を表示
              </p>
            </div>
          </div>
        )}

        {/* History View */}
        {view === 'history' && (
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
            <h2 className="text-lg font-semibold text-white mb-4">在庫変動履歴</h2>
            {history.length === 0 ? (
              <p className="text-slate-400 text-center py-8">履歴がありません</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {history.map(h => (
                  <div key={h.id} className="flex justify-between items-center bg-slate-700/30 p-4 rounded border border-slate-600">
                    <div>
                      <p className="text-white font-semibold">{h.productName}</p>
                      <p className="text-slate-400 text-sm">{h.productId}</p>
                      <p className="text-slate-500 text-xs mt-1">{h.timestamp}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold text-lg ${h.change > 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {h.change > 0 ? '+' : ''}{h.change}
                      </p>
                      <p className="text-slate-400 text-sm">→ {h.newQuantity}個</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
