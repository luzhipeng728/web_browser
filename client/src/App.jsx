import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FaWindows, FaApple, FaLinux, FaPlay, FaStop, FaTrash, FaDesktop, FaEdit, FaPlus, FaSpinner, FaRocket, FaCog, FaShieldAlt, FaFingerprint, FaGlobe, FaClock, FaServer } from 'react-icons/fa';

const API_BASE = 'https://api.browser.luzhipeng.com/api';

function App() {
  const [profiles, setProfiles] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(null);
  const [newProfile, setNewProfile] = useState({
    name: '',
    osType: 'windows',
    proxy: ''
  });

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState({});
  const [stats, setStats] = useState({ total: 0, running: 0, stopped: 0 });

  useEffect(() => {
    fetchProfiles();
    const interval = setInterval(fetchProfiles, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const running = profiles.filter(p => p.status === 'running').length;
    const stopped = profiles.filter(p => p.status === 'stopped').length;
    setStats({ total: profiles.length, running, stopped });
  }, [profiles]);

  const fetchProfiles = async () => {
    try {
      const res = await axios.get(`${API_BASE}/profiles`);
      // 确保返回的是数组
      if (Array.isArray(res.data)) {
        setProfiles(res.data);
      } else {
        console.error('API returned non-array data:', res.data);
        setProfiles([]);
      }
    } catch (err) {
      console.error('Failed to fetch profiles:', err);
      setProfiles([]);
    }
  };

  const handleCreate = async () => {
    if (!newProfile.name) {
      alert('请输入环境名称');
      return;
    }

    setLoading(true);
    try {
      if (editingProfile) {
        await axios.put(`${API_BASE}/profiles/${editingProfile.id}`, newProfile);
      } else {
        await axios.post(`${API_BASE}/profiles`, newProfile);
      }
      setIsModalOpen(false);
      setEditingProfile(null);
      setNewProfile({ name: '', osType: 'windows', proxy: '' });
      fetchProfiles();
    } catch (err) {
      alert('操作失败: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (profile) => {
    setEditingProfile(profile);
    setNewProfile({
      name: profile.name,
      osType: profile.osType,
      proxy: profile.proxy || ''
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('确定要删除此环境吗？所有数据将永久丢失！')) {
      return;
    }

    setActionLoading({ ...actionLoading, [id]: 'deleting' });
    try {
      await axios.delete(`${API_BASE}/profiles/${id}`);
      fetchProfiles();
    } catch (err) {
      alert('删除失败: ' + (err.response?.data?.error || err.message));
    } finally {
      setActionLoading({ ...actionLoading, [id]: null });
    }
  };

  const handleStart = async (id) => {
    setActionLoading({ ...actionLoading, [id]: 'starting' });

    // 先同步打开窗口（避免被浏览器拦截）
    const newWindow = window.open('about:blank', '_blank');
    if (newWindow) {
      newWindow.document.write('<div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;font-size:18px;">正在连接浏览器...</div>');
    }

    try {
      const res = await axios.post(`${API_BASE}/profiles/${id}/start`);

      if (res.data && res.data.url) {
        const { url, status } = res.data;

        // 如果是新启动的容器，等待5秒让容器完全就绪
        if (status === 'started') {
          await new Promise(resolve => setTimeout(resolve, 5000));
        }

        // 跳转到实际URL
        if (newWindow) {
          newWindow.location.href = url;
        }
      } else {
        if (newWindow) newWindow.close();
        alert('启动成功但连接信息缺失');
      }

      fetchProfiles();
    } catch (err) {
      if (newWindow) newWindow.close();
      alert('启动失败: ' + (err.response?.data?.error || err.message));
    } finally {
      setActionLoading({ ...actionLoading, [id]: null });
    }
  };

  const handleStop = async (id) => {
    setActionLoading({ ...actionLoading, [id]: 'stopping' });
    try {
      await axios.post(`${API_BASE}/profiles/${id}/stop`);
      fetchProfiles();
    } catch (err) {
      alert('停止失败: ' + (err.response?.data?.error || err.message));
    } finally {
      setActionLoading({ ...actionLoading, [id]: null });
    }
  };

  const getIcon = (os) => {
    if (os === 'windows') return <FaWindows className="text-blue-400 text-2xl" />;
    if (os === 'macos') return <FaApple className="text-gray-300 text-2xl" />;
    return <FaLinux className="text-yellow-400 text-2xl" />;
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProfile(null);
    setNewProfile({ name: '', osType: 'windows', proxy: '' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900">
      {/* 顶部导航栏 */}
      <nav className="bg-black/20 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-3 rounded-xl">
                <FaFingerprint className="text-white text-2xl" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Browser Farm Pro</h1>
                <p className="text-gray-400 text-sm">高级指纹浏览器管理平台</p>
              </div>
            </div>

            {/* 统计信息 */}
            <div className="flex items-center space-x-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-white">{stats.total}</div>
                <div className="text-xs text-gray-400">总环境数</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">{stats.running}</div>
                <div className="text-xs text-gray-400">运行中</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-400">{stats.stopped}</div>
                <div className="text-xs text-gray-400">已停止</div>
              </div>
            </div>

            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-3 rounded-xl transition-all transform hover:scale-105 flex items-center space-x-2 shadow-lg shadow-purple-500/50"
            >
              <FaPlus />
              <span className="font-semibold">创建环境</span>
            </button>
          </div>
        </div>
      </nav>

      {/* 主内容区 */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {profiles.length === 0 ? (
          <div className="text-center py-32">
            <div className="inline-block bg-gradient-to-r from-purple-500/20 to-pink-500/20 p-8 rounded-full mb-6">
              <FaRocket className="text-purple-400 text-6xl" />
            </div>
            <h3 className="text-3xl font-bold text-white mb-3">开始您的指纹浏览器之旅</h3>
            <p className="text-gray-400 text-lg mb-8">创建您的第一个独立浏览器环境</p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-4 rounded-xl transition-all transform hover:scale-105 flex items-center space-x-3 shadow-xl shadow-purple-500/50 mx-auto"
            >
              <FaPlus className="text-xl" />
              <span className="text-lg font-semibold">立即创建</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {profiles.map(p => (
              <div
                key={p.id}
                className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 backdrop-blur-lg rounded-2xl border border-white/10 hover:border-purple-500/50 transition-all duration-300 overflow-hidden group shadow-xl hover:shadow-purple-500/20"
              >
                {/* 卡片头部 */}
                <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 p-4 border-b border-white/10">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getIcon(p.osType)}
                      <div>
                        <h3 className="text-lg font-bold text-white">{p.name}</h3>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                            p.status === 'running'
                              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                              : 'bg-gray-700/50 text-gray-400 border border-gray-600/30'
                          }`}>
                            {actionLoading[p.id] ? (
                              <span className="flex items-center space-x-1">
                                <FaSpinner className="animate-spin" />
                                <span>{actionLoading[p.id]}</span>
                              </span>
                            ) : (
                              <span className="flex items-center space-x-1">
                                <span className={`w-1.5 h-1.5 rounded-full ${p.status === 'running' ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`}></span>
                                <span>{p.status === 'running' ? '运行中' : '已停止'}</span>
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 卡片内容 */}
                <div className="p-4 space-y-3">
                  <div className="flex items-start space-x-2 text-sm">
                    <FaShieldAlt className="text-purple-400 mt-1 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-gray-400 text-xs mb-1">操作系统</div>
                      <div className="text-white font-medium capitalize">{p.osType}</div>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2 text-sm">
                    <FaDesktop className="text-blue-400 mt-1 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-gray-400 text-xs mb-1">分辨率</div>
                      <div className="text-white font-medium">{p.screenResolution || p.windowSize}</div>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2 text-sm">
                    <FaGlobe className="text-green-400 mt-1 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-gray-400 text-xs mb-1">代理</div>
                      <div className="text-white font-medium truncate">{p.proxy || '无'}</div>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2 text-sm">
                    <FaServer className="text-cyan-400 mt-1 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-gray-400 text-xs mb-1">端口</div>
                      <div className="text-white font-medium font-mono">{p.port}</div>
                    </div>
                  </div>

                  {p.renderer && (
                    <div className="flex items-start space-x-2 text-sm">
                      <FaCog className="text-yellow-400 mt-1 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="text-gray-400 text-xs mb-1">GPU</div>
                        <div className="text-white font-medium truncate" title={p.renderer}>
                          {p.renderer.substring(0, 30)}...
                        </div>
                      </div>
                    </div>
                  )}

                  {p.timezone && (
                    <div className="flex items-start space-x-2 text-sm">
                      <FaClock className="text-pink-400 mt-1 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="text-gray-400 text-xs mb-1">时区</div>
                        <div className="text-white font-medium">{p.timezone}</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 操作按钮 */}
                <div className="p-4 pt-0 space-y-2">
                  {p.status === 'running' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleStart(p.id)}
                        className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white py-2.5 rounded-xl flex items-center justify-center space-x-2 transition-all transform hover:scale-105 font-semibold shadow-lg"
                      >
                        <FaDesktop />
                        <span>打开</span>
                      </button>
                      <button
                        onClick={() => handleStop(p.id)}
                        className="bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white py-2.5 rounded-xl flex items-center justify-center space-x-2 transition-all transform hover:scale-105 font-semibold shadow-lg"
                        disabled={actionLoading[p.id]}
                      >
                        <FaStop />
                        <span>停止</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleStart(p.id)}
                      className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white py-2.5 rounded-xl flex items-center justify-center space-x-2 transition-all transform hover:scale-105 font-semibold shadow-lg"
                      disabled={actionLoading[p.id]}
                    >
                      <FaPlay />
                      <span>启动</span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleEdit(p)}
                      className="bg-gray-700/50 hover:bg-gray-600/50 text-white py-2.5 rounded-xl flex items-center justify-center space-x-2 transition-all font-semibold border border-gray-600/30"
                      disabled={p.status === 'running' || actionLoading[p.id]}
                    >
                      <FaEdit />
                      <span>编辑</span>
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="bg-red-900/30 hover:bg-red-800/40 text-red-400 py-2.5 rounded-xl flex items-center justify-center space-x-2 transition-all font-semibold border border-red-500/30"
                      disabled={actionLoading[p.id]}
                    >
                      <FaTrash />
                      <span>删除</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 创建/编辑模态框 */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-2xl w-full max-w-md border border-white/10 overflow-hidden">
            {/* 模态框头部 */}
            <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 p-6 border-b border-white/10">
              <div className="flex items-center space-x-3">
                <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-2 rounded-lg">
                  <FaFingerprint className="text-white text-xl" />
                </div>
                <h2 className="text-2xl font-bold text-white">
                  {editingProfile ? '编辑环境' : '创建新环境'}
                </h2>
              </div>
            </div>

            {/* 模态框内容 */}
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-2">
                  环境名称 *
                </label>
                <input
                  className="w-full bg-gray-900/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  placeholder="例如：工作环境、个人浏览、测试环境"
                  value={newProfile.name}
                  onChange={e => setNewProfile({...newProfile, name: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-2">
                  操作系统 *
                </label>
                <select
                  className="w-full bg-gray-900/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all cursor-pointer"
                  value={newProfile.osType}
                  onChange={e => setNewProfile({...newProfile, osType: e.target.value})}
                >
                  <option value="windows">🪟 Windows</option>
                  <option value="macos">🍎 macOS</option>
                  <option value="linux">🐧 Linux</option>
                </select>
                <p className="text-xs text-gray-500 mt-2 flex items-center space-x-1">
                  <FaShieldAlt className="text-purple-400" />
                  <span>将自动生成该系统的真实指纹</span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-2">
                  代理设置（可选）
                </label>
                <input
                  className="w-full bg-gray-900/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  placeholder="http://user:pass@host:port"
                  value={newProfile.proxy}
                  onChange={e => setNewProfile({...newProfile, proxy: e.target.value})}
                />
                <p className="text-xs text-gray-500 mt-2">
                  支持 HTTP、HTTPS、SOCKS5 代理
                </p>
              </div>

              <div className="bg-gradient-to-r from-purple-900/30 to-pink-900/30 p-4 rounded-xl border border-purple-500/20">
                <h4 className="font-semibold text-purple-300 mb-3 flex items-center space-x-2">
                  <FaFingerprint />
                  <span>自动生成的指纹特征</span>
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs text-gray-300">
                  <div className="flex items-center space-x-2">
                    <span className="text-green-400">✓</span>
                    <span>真实User Agent</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-green-400">✓</span>
                    <span>屏幕分辨率</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-green-400">✓</span>
                    <span>Canvas指纹</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-green-400">✓</span>
                    <span>WebGL指纹</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-green-400">✓</span>
                    <span>Audio指纹</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-green-400">✓</span>
                    <span>硬件规格</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-green-400">✓</span>
                    <span>时区语言</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-green-400">✓</span>
                    <span>GPU渲染器</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 模态框按钮 */}
            <div className="p-6 pt-0 flex justify-end space-x-3">
              <button
                onClick={closeModal}
                className="px-6 py-2.5 text-gray-300 hover:text-white font-semibold transition-all"
                disabled={loading}
              >
                取消
              </button>
              <button
                onClick={handleCreate}
                className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl font-semibold transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 shadow-lg"
                disabled={loading}
              >
                {loading && <FaSpinner className="animate-spin" />}
                <span>{editingProfile ? '更新' : '创建'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
