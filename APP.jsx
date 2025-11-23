import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Calendar, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Plus, 
  BarChart2, 
  Clock, 
  Target, 
  Trash2, 
  ChevronRight, 
  Activity, 
  BookOpen, 
  Briefcase, 
  Coffee,
  Flag,
  Sparkles, 
  Loader,   
  MessageSquare,
  Sun,       
  Wind,
  Edit2,
  Bell,
  Settings,
  Save
} from 'lucide-react';

// --- 常量配置 ---

const CATEGORIES = {
  WORK: { id: 'work', label: '工作·核心', color: 'bg-blue-50 text-blue-700', icon: Briefcase, border: 'border-blue-200' },
  LIFE: { id: 'life', label: '生活·规律', color: 'bg-green-50 text-green-700', icon: Coffee, border: 'border-green-200' },
  STUDY: { id: 'study', label: '学习·进阶', color: 'bg-purple-50 text-purple-700', icon: BookOpen, border: 'border-purple-200' },
  EXERCISE: { id: 'exercise', label: '锻炼·根基', color: 'bg-orange-50 text-orange-700', icon: Activity, border: 'border-orange-200' },
};

const PRIORITIES = {
  HIGH: { id: 'high', label: '高优先级', color: 'text-rose-600' },
  MEDIUM: { id: 'medium', label: '中优先级', color: 'text-amber-600' },
  LOW: { id: 'low', label: '低优先级', color: 'text-slate-500' },
};

const STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
};

const LLM_PROVIDERS = {
  GEMINI: { id: 'gemini', name: 'Google Gemini', defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent' },
  DEEPSEEK: { id: 'deepseek', name: 'DeepSeek (深度求索)', defaultBaseUrl: 'https://api.deepseek.com/chat/completions', model: 'deepseek-chat' },
  QWEN: { id: 'qwen', name: 'Qwen (通义千问)', defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', model: 'qwen-plus' },
  CUSTOM: { id: 'custom', name: 'Custom (OpenAI Compatible)', defaultBaseUrl: '', model: '' }
};

// --- 工具函数 ---

const generateId = () => Math.random().toString(36).substr(2, 9);

const getCurrentDateTimeString = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
};

const formatDisplayTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleString('zh-CN', { 
        month: 'short', 
        day: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
    });
};

// --- 本地数据库封装 (LocalStorage) ---
const DB_KEY = 'calm_life_plans_v1';
const SETTINGS_KEY = 'calm_life_settings_v1';

const localDB = {
    getPlans: () => {
        try {
            const data = localStorage.getItem(DB_KEY);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error("读取本地数据失败", e);
            return [];
        }
    },
    savePlans: (plans) => {
        try {
            localStorage.setItem(DB_KEY, JSON.stringify(plans));
        } catch (e) {
            console.error("保存本地数据失败", e);
            alert("存储空间不足或保存失败");
        }
    },
    getSettings: () => {
        try {
            const data = localStorage.getItem(SETTINGS_KEY);
            return data ? JSON.parse(data) : {
                provider: 'GEMINI',
                apiKey: '',
                baseUrl: LLM_PROVIDERS.GEMINI.defaultBaseUrl,
                model: ''
            };
        } catch (e) { return {}; }
    },
    saveSettings: (settings) => {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }
};

// --- 子组件 (独立定义以解决 IME 输入法问题) ---

const CategoryBadge = ({ category }) => {
    const conf = CATEGORIES[category] || CATEGORIES.WORK;
    const Icon = conf.icon;
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${conf.color} border ${conf.border} bg-opacity-50`}>
        <Icon className="w-3 h-3 mr-1" />
        {conf.label.split('·')[1] || conf.label} 
      </span>
    );
};

const PriorityBadge = ({ priority }) => {
    const conf = PRIORITIES[priority] || PRIORITIES.MEDIUM;
    return (
      <span className={`inline-flex items-center text-xs font-medium ${conf.color}`}>
        <Flag className="w-3 h-3 mr-1" />
        {conf.label}
      </span>
    );
};

// 计划编辑/添加弹窗
const PlanModal = ({ title, onClose, onSubmit, isEdit = false, initialData, isGenerating, onGenerateAI, aiResults, onAddAiResult }) => {
    const [formData, setFormData] = useState(initialData);

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    return (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <h3 className="font-bold text-slate-700">{title}</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><XCircle className="w-6 h-6" /></button>
                </div>
                <div className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">内容</label>
                        <div className="flex gap-2">
                            <input 
                                type="text" 
                                value={formData.title}
                                onChange={e => handleChange('title', e.target.value)}
                                className="flex-1 p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                                autoFocus
                                placeholder="输入您的计划..."
                            />
                            {!isEdit && (
                                <button 
                                    onClick={() => onGenerateAI(formData.title)}
                                    disabled={isGenerating || !formData.title.trim()}
                                    className="bg-blue-50 text-blue-600 px-3 rounded-lg text-xs font-bold whitespace-nowrap hover:bg-blue-100 disabled:opacity-50"
                                >
                                    {isGenerating ? "..." : "AI 拆解"}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* AI Results */}
                    {!isEdit && aiResults && aiResults.length > 0 && (
                        <div className="bg-blue-50/50 p-2 rounded text-xs space-y-1">
                            <div className="text-blue-400 text-[10px] mb-1 px-1">点击 + 添加到计划</div>
                            {aiResults.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-center bg-white p-2 rounded border border-blue-100 hover:border-blue-300 transition-colors">
                                    <span className="truncate mr-2">{item.title}</span>
                                    <button onClick={() => onAddAiResult(item, idx)} className="text-blue-500 hover:bg-blue-50 rounded p-1"><Plus className="w-4 h-4"/></button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">领域</label>
                            <select 
                                value={formData.category}
                                onChange={e => handleChange('category', e.target.value)}
                                className="w-full p-2 border border-slate-300 rounded-lg outline-none text-sm"
                            >
                                {Object.keys(CATEGORIES).map(key => (
                                <option key={key} value={key}>{CATEGORIES[key].label}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">优先级</label>
                            <select 
                                value={formData.priority}
                                onChange={e => handleChange('priority', e.target.value)}
                                className="w-full p-2 border border-slate-300 rounded-lg outline-none text-sm"
                            >
                                {Object.keys(PRIORITIES).map(key => (
                                <option key={key} value={key}>{PRIORITIES[key].label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">截止时间</label>
                        <input 
                            type="datetime-local" 
                            value={formData.deadline}
                            onChange={e => handleChange('deadline', e.target.value)}
                            className="w-full p-2 border border-slate-300 rounded-lg outline-none text-sm"
                        />
                    </div>

                    <button 
                        onClick={() => onSubmit(formData)}
                        className="w-full py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors mt-2 shadow-md shadow-blue-200"
                    >
                        {isEdit ? "保存修改" : "确认添加"}
                    </button>
                </div>
            </div>
        </div>
    );
};

// 设置弹窗
const SettingsModal = ({ onClose, settings, onSave }) => {
    const [localSettings, setLocalSettings] = useState(settings);

    const handleSave = () => {
        onSave(localSettings);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <h3 className="font-bold text-slate-700 flex items-center"><Settings className="w-4 h-4 mr-2"/> 模型设置</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><XCircle className="w-6 h-6" /></button>
                </div>
                <div className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">AI 提供商</label>
                        <select 
                            value={localSettings.provider}
                            onChange={e => {
                                const newProvider = e.target.value;
                                setLocalSettings({
                                    ...localSettings, 
                                    provider: newProvider,
                                    baseUrl: LLM_PROVIDERS[newProvider].defaultBaseUrl,
                                    model: LLM_PROVIDERS[newProvider].model || ''
                                });
                            }}
                            className="w-full p-2 border border-slate-300 rounded-lg outline-none text-sm"
                        >
                            {Object.values(LLM_PROVIDERS).map(p => (
                                <option key={p.id} value={p.id.toUpperCase()}>{p.name}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">API Key <span className="text-slate-400 text-xs">(本地存储)</span></label>
                        <input 
                            type="password" 
                            value={localSettings.apiKey}
                            onChange={e => setLocalSettings({...localSettings, apiKey: e.target.value})}
                            placeholder="sk-..."
                            className="w-full p-2 border border-slate-300 rounded-lg outline-none text-sm font-mono"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">API Base URL</label>
                        <input 
                            type="text" 
                            value={localSettings.baseUrl}
                            onChange={e => setLocalSettings({...localSettings, baseUrl: e.target.value})}
                            placeholder="https://..."
                            className="w-full p-2 border border-slate-300 rounded-lg outline-none text-sm font-mono text-slate-500"
                        />
                    </div>
                    
                    {localSettings.provider !== 'GEMINI' && (
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Model Name</label>
                            <input 
                                type="text" 
                                value={localSettings.model}
                                onChange={e => setLocalSettings({...localSettings, model: e.target.value})}
                                placeholder="例如: deepseek-chat"
                                className="w-full p-2 border border-slate-300 rounded-lg outline-none text-sm font-mono"
                            />
                        </div>
                    )}

                    <div className="bg-slate-50 p-3 rounded text-xs text-slate-500 border border-slate-100">
                        {localSettings.provider === 'GEMINI' ? '使用 Google Gemini API 协议。' : '使用 OpenAI 兼容协议 (Messages API)。'}
                    </div>

                    <button 
                        onClick={handleSave}
                        className="w-full py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors mt-2 flex items-center justify-center"
                    >
                        <Save className="w-4 h-4 mr-2"/> 保存配置
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- 主应用组件 ---

export default function App() {
  // State
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState(localDB.getSettings());
  
  // UI State
  const [activeTab, setActiveTab] = useState('dashboard'); 
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showFailModal, setShowFailModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [editingPlanData, setEditingPlanData] = useState(null);
  const [failReason, setFailReason] = useState('');
  const [notification, setNotification] = useState(null);

  // AI State
  const [isGeneratingPlans, setIsGeneratingPlans] = useState(false);
  const [generatedPlans, setGeneratedPlans] = useState([]); 
  const [aiReview, setAiReview] = useState("");
  const [isGeneratingReview, setIsGeneratingReview] = useState(false);

  // Effects
  useEffect(() => {
    const loaded = localDB.getPlans();
    loaded.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    setPlans(loaded);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!loading) {
        localDB.savePlans(plans);
    }
  }, [plans, loading]);

  useEffect(() => {
      const interval = setInterval(() => {
          const now = new Date();
          plans.forEach(plan => {
              if (plan.status === STATUS.PENDING) {
                  const deadline = new Date(plan.deadline);
                  const timeDiff = deadline - now;
                  if (Math.abs(timeDiff) < 10000 && !plan.reminded) {
                       showNotification(`🔔 提醒：计划 "${plan.title}" 时间到了！`);
                       plan.reminded = true; 
                  }
              }
          });
      }, 5000); 
      return () => clearInterval(interval);
  }, [plans]);

  const showNotification = (msg) => {
      setNotification(msg);
      setTimeout(() => setNotification(null), 5000);
  };

  // LLM API Logic
  const callLLM = async (prompt) => {
      if (!settings.apiKey && settings.provider !== 'CUSTOM') {
          // 在本地运行模式下，没有预置Key，必须提示用户输入
          alert("请先点击右上角设置图标，配置您的 API Key");
          return null;
      }

      const keyToUse = settings.apiKey;
      const baseUrl = settings.baseUrl;

      try {
          if (settings.provider === 'GEMINI') {
             const url = `${baseUrl}?key=${keyToUse}`;
             const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
             });
             if (!response.ok) throw new Error('Gemini API Error');
             const data = await response.json();
             return data.candidates?.[0]?.content?.parts?.[0]?.text || "";

          } else {
             const response = await fetch(baseUrl, {
                 method: 'POST',
                 headers: {
                     'Content-Type': 'application/json',
                     'Authorization': `Bearer ${keyToUse}`
                 },
                 body: JSON.stringify({
                     model: settings.model,
                     messages: [
                         { role: "system", content: "You are a helpful assistant." },
                         { role: "user", content: prompt }
                     ],
                     stream: false
                 })
             });
             if (!response.ok) {
                 const errText = await response.text();
                 throw new Error(`API Error: ${response.status} - ${errText}`);
             }
             const data = await response.json();
             return data.choices?.[0]?.message?.content || "";
          }
      } catch (error) {
          console.error("LLM Call Failed:", error);
          alert(`AI 调用失败: ${error.message}`);
          return null;
      }
  };

  // Core Logic Actions
  const handleAddPlan = (formData) => {
    if (!formData.title.trim()) return;
    const newPlan = {
        id: generateId(),
        title: formData.title,
        category: formData.category,
        priority: formData.priority,
        deadline: formData.deadline,
        status: STATUS.PENDING,
        createdAt: new Date().toISOString(),
        completedAt: null,
        failedAt: null,
        failReason: null,
    };
    setPlans(prev => [newPlan, ...prev]);
    setShowAddModal(false);
    setGeneratedPlans([]); 
  };

  const handleUpdatePlan = (formData) => {
      setPlans(prev => prev.map(p => p.id === selectedPlanId ? {
          ...p,
          title: formData.title,
          category: formData.category,
          priority: formData.priority,
          deadline: formData.deadline
      } : p));
      setShowEditModal(false);
  };

  const markComplete = (id) => {
    setPlans(prev => prev.map(p => p.id === id ? { ...p, status: STATUS.COMPLETED, completedAt: new Date().toISOString() } : p));
  };

  const markFailed = () => {
    setPlans(prev => prev.map(p => p.id === selectedPlanId ? { 
      ...p, 
      status: STATUS.FAILED, 
      failedAt: new Date().toISOString(),
      failReason: failReason || '暂无记录'
    } : p));
    setShowFailModal(false);
  };

  const deletePlan = (id) => {
    if(confirm('确定要移除这个计划吗？')) {
        setPlans(prev => prev.filter(p => p.id !== id));
    }
  };

  const handleAIPlanGeneration = async (goalTitle) => {
    if (!goalTitle) { alert("请输入目标"); return; }
    setIsGeneratingPlans(true);
    setGeneratedPlans([]);
    
    const prompt = `目标："${goalTitle}"。请拆解为 3 个具体执行步骤。要求：返回纯 JSON 数组，不含Markdown。属性: "title", "category" (WORK/LIFE/STUDY/EXERCISE), "priority" (HIGH/MEDIUM/LOW), "hoursOffset" (整数).`;
    const resultText = await callLLM(prompt);
    setIsGeneratingPlans(false);

    if (resultText) {
        try {
            const cleanJson = resultText.replace(/```json|```/g, '').trim();
            const parsedPlans = JSON.parse(cleanJson);
            if (Array.isArray(parsedPlans)) setGeneratedPlans(parsedPlans);
        } catch (e) { console.error("JSON Parse Error", e); }
    }
  };

  const handleAddGeneratedPlan = (planItem, index) => {
      const now = new Date();
      now.setHours(now.getHours() + (planItem.hoursOffset || 2));
      const deadlineStr = now.toISOString().slice(0, 16);
      handleAddPlan({ title: planItem.title, category: planItem.category, priority: planItem.priority, deadline: deadlineStr });
      setGeneratedPlans(prev => { const next = [...prev]; next.splice(index, 1); return next; });
  };

  const generateAIReview = async () => {
      setIsGeneratingReview(true);
      const failedItems = plans.filter(p => p.status === STATUS.FAILED).slice(0, 5);
      const failureTexts = failedItems.map(f => `- ${f.title}: ${f.failReason}`).join("\n");
      const total = plans.length;
      const completed = plans.filter(p => p.status === STATUS.COMPLETED).length;
      const prompt = `基于本周数据生成简短复盘（100字内），风格从容、鼓励。总计划: ${total}, 已达成: ${completed}. 调整记录: ${failureTexts}. 请给出建议。`;
      const text = await callLLM(prompt);
      if (text) setAiReview(text);
      setIsGeneratingReview(false);
  };

  const stats = useMemo(() => {
    const total = plans.length;
    const completed = plans.filter(p => p.status === STATUS.COMPLETED).length;
    const failed = plans.filter(p => p.status === STATUS.FAILED).length;
    const pending = plans.filter(p => p.status === STATUS.PENDING).length;
    
    const byCategory = Object.keys(CATEGORIES).map(key => {
      const catPlans = plans.filter(p => p.category === key);
      const catCompleted = catPlans.filter(p => p.status === STATUS.COMPLETED).length;
      return {
        key,
        label: CATEGORIES[key].label,
        total: catPlans.length,
        completed: catCompleted,
        rate: catPlans.length ? Math.round((catCompleted / catPlans.length) * 100) : 0
      };
    });
    return { total, completed, failed, pending, byCategory };
  }, [plans]);

  // Views
  const DashboardView = () => {
    const now = new Date();
    const activePlans = plans.filter(p => {
        if (p.status === STATUS.PENDING) return true;
        const actionDate = new Date(p.completedAt || p.failedAt);
        return actionDate.toDateString() === now.toDateString();
    }).sort((a, b) => {
        if (a.status === STATUS.PENDING && b.status !== STATUS.PENDING) return -1;
        if (a.status !== STATUS.PENDING && b.status === STATUS.PENDING) return 1;
        return new Date(a.deadline) - new Date(b.deadline);
    });

    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 relative">
          {notification && (
             <div className="absolute top-4 right-4 left-4 bg-amber-500 text-white p-3 rounded-lg shadow-lg flex items-center animate-in slide-in-from-top-2 z-20">
                 <Bell className="w-5 h-5 mr-2 animate-bounce" />
                 <span className="font-bold">{notification}</span>
             </div>
          )}

          <h2 className="text-xl font-bold text-slate-700 flex items-center mb-4">
            <Sun className="w-5 h-5 mr-2 text-amber-500" />
            今日 · 清晰
          </h2>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-slate-50 rounded-lg text-center">
              <div className="text-2xl font-bold text-slate-600">{stats.pending}</div>
              <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">进行中</div>
            </div>
            <div className="p-4 bg-green-50 rounded-lg text-center">
              <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
              <div className="text-xs text-green-400 font-medium uppercase tracking-wider">已达成</div>
            </div>
            <div className="p-4 bg-amber-50 rounded-lg text-center">
              <div className="text-2xl font-bold text-amber-600">{stats.failed}</div>
              <div className="text-xs text-amber-400 font-medium uppercase tracking-wider">已调整</div>
            </div>
          </div>
          
          <div className="space-y-3">
            {activePlans.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Wind className="w-12 h-12 mx-auto mb-3 text-slate-200" />
                <p>此刻很从容。若有新想法，点击右下角记录。</p>
              </div>
            ) : (
              activePlans.map(plan => {
                  const isExpired = new Date() > new Date(plan.deadline);
                  const canEdit = plan.status === STATUS.PENDING && !isExpired;

                  return (
                    <div key={plan.id} className={`group flex items-center justify-between p-4 rounded-lg border transition-all ${
                      plan.status === STATUS.COMPLETED ? 'bg-green-50/50 border-green-100 opacity-70' : 
                      plan.status === STATUS.FAILED ? 'bg-amber-50/50 border-amber-100 opacity-70' :
                      'bg-white border-slate-200 hover:border-blue-300 hover:shadow-sm'
                    }`}>
                      <div className="flex-1 min-w-0 pr-4">
                        <div className="flex items-center space-x-2 mb-1">
                          <CategoryBadge category={plan.category} />
                          <PriorityBadge priority={plan.priority} />
                          {isExpired && plan.status === STATUS.PENDING && (
                            <span className="text-xs text-rose-500 font-bold flex items-center animate-pulse">
                              <AlertCircle className="w-3 h-3 mr-1" /> 时间到
                            </span>
                          )}
                        </div>
                        <h3 className={`text-sm font-medium truncate ${plan.status !== STATUS.PENDING ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                          {plan.title}
                        </h3>
                        <p className="text-xs text-slate-400 flex items-center mt-1">
                          <Clock className="w-3 h-3 mr-1" /> 
                          {formatDisplayTime(plan.deadline)}
                        </p>
                      </div>

                      <div className="flex items-center space-x-1">
                        {plan.status === STATUS.PENDING && (
                          <>
                            {canEdit && (
                                <button 
                                    onClick={() => {
                                        setEditingPlanData({
                                            title: plan.title,
                                            category: plan.category,
                                            priority: plan.priority,
                                            deadline: plan.deadline
                                        });
                                        setSelectedPlanId(plan.id);
                                        setShowEditModal(true);
                                    }}
                                    className="p-2 rounded-full text-blue-400 hover:bg-blue-50 transition-colors"
                                    title="编辑计划"
                                >
                                    <Edit2 className="w-5 h-5" />
                                </button>
                            )}
                            <button 
                              onClick={() => markComplete(plan.id)}
                              className="p-2 rounded-full text-green-600 hover:bg-green-100 transition-colors"
                              title="达成"
                            >
                              <CheckCircle className="w-6 h-6" />
                            </button>
                            <button 
                              onClick={() => {
                                  setSelectedPlanId(plan.id);
                                  setFailReason('');
                                  setShowFailModal(true);
                              }}
                              className="p-2 rounded-full text-slate-400 hover:bg-slate-100 transition-colors"
                              title="暂缓/调整"
                            >
                              <ChevronRight className="w-6 h-6" />
                            </button>
                          </>
                        )}
                        {plan.status === STATUS.COMPLETED && <span className="text-green-600 font-bold text-sm">已达成</span>}
                        {plan.status === STATUS.FAILED && <span className="text-amber-500 font-medium text-sm">已调整</span>}
                      </div>
                    </div>
                  );
              })
            )}
          </div>
        </div>
      </div>
    );
  };

  const StatsView = () => (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h2 className="text-xl font-bold text-slate-700 flex items-center mb-6">
            <BarChart2 className="w-5 h-5 mr-2 text-blue-500" />
            生活 · 复盘
          </h2>
          <div className="space-y-4">
             {stats.byCategory.map(cat => (
                 <div key={cat.key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{cat.label}</span>
                      <span>{cat.completed}/{cat.total}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2"><div className="h-2 rounded-full bg-blue-400" style={{width:`${cat.rate}%`}}></div></div>
                 </div>
             ))}
          </div>
        </div>
         <div className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
             <div className="relative z-10">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold flex items-center"><Sparkles className="w-4 h-4 mr-2"/>AI 伙伴</h3>
                    <button onClick={generateAIReview} disabled={isGeneratingReview} className="bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full text-xs transition-colors">
                        {isGeneratingReview ? "思考中..." : "生成本周建议"}
                    </button>
                </div>
                {aiReview && <p className="text-sm bg-white/10 p-3 rounded leading-relaxed">{aiReview}</p>}
             </div>
         </div>
      </div>
  );

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-400"><Loader className="w-6 h-6 animate-spin mr-2"/> 正在从本地读取数据...</div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20 md:pb-0">
      <header className="bg-white border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-sm shadow-blue-200">C</div>
            <h1 className="text-lg font-bold text-slate-700 tracking-tight">从容 · 生活</h1>
          </div>
          <div className="flex items-center space-x-3">
             <button onClick={() => setShowSettingsModal(true)} className="text-slate-400 hover:text-blue-600 transition-colors">
                 <Settings className="w-5 h-5" />
             </button>
             <div className="text-sm text-slate-400 hidden sm:block">
                {new Date().toLocaleDateString('zh-CN', { weekday: 'long', month: 'short', day: 'numeric' })}
             </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        <div className="flex space-x-1 bg-slate-200/60 p-1 rounded-lg mb-6">
          <button onClick={() => setActiveTab('dashboard')} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all flex items-center justify-center ${activeTab === 'dashboard' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            <Sun className="w-4 h-4 mr-1.5" /> 今日
          </button>
          <button onClick={() => setActiveTab('stats')} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all flex items-center justify-center ${activeTab === 'stats' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            <BarChart2 className="w-4 h-4 mr-1.5" /> 复盘
          </button>
        </div>

        {activeTab === 'dashboard' ? <DashboardView /> : <StatsView />}
      </main>

      <button onClick={() => setShowAddModal(true)} className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg shadow-blue-300 flex items-center justify-center hover:bg-blue-700 hover:scale-105 transition-all z-20">
        <Plus className="w-8 h-8" />
      </button>

      {showAddModal && (
        <PlanModal 
            title="清晰规划" 
            onClose={() => setShowAddModal(false)} 
            onSubmit={handleAddPlan}
            initialData={{ title: '', category: 'WORK', deadline: getCurrentDateTimeString(), priority: 'MEDIUM', }}
            isGenerating={isGeneratingPlans}
            onGenerateAI={handleAIPlanGeneration}
            aiResults={generatedPlans}
            onAddAiResult={handleAddGeneratedPlan}
        />
      )}

      {showEditModal && editingPlanData && (
        <PlanModal 
            title="调整计划" 
            onClose={() => setShowEditModal(false)} 
            onSubmit={handleUpdatePlan} 
            isEdit={true}
            initialData={editingPlanData}
        />
      )}

      {showSettingsModal && (
          <SettingsModal 
            settings={settings}
            onClose={() => setShowSettingsModal(false)}
            onSave={(newSettings) => { setSettings(newSettings); localDB.saveSettings(newSettings); }}
          />
      )}

      {showFailModal && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-4 bg-amber-50 border-b border-amber-100 flex items-center text-amber-700">
              <Sun className="w-5 h-5 mr-2" />
              <h3 className="font-bold">调整与复盘</h3>
            </div>
            <div className="p-6">
              <p className="text-slate-600 text-sm mb-4">记录下原因，是为了下次节奏更自然。</p>
              <textarea 
                value={failReason}
                onChange={e => setFailReason(e.target.value)}
                placeholder="遇到了什么阻碍？"
                className="w-full p-3 border border-slate-300 rounded-lg h-32 focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none resize-none mb-4"
                autoFocus
              ></textarea>
              <div className="flex space-x-3">
                <button onClick={() => setShowFailModal(false)} className="flex-1 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50">取消</button>
                <button onClick={markFailed} className="flex-1 py-2 bg-amber-500 text-white rounded-lg font-bold hover:bg-amber-600 transition-colors">确认调整</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}