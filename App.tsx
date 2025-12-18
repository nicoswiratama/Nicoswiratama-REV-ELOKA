import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  TrendingUp, 
  Calendar, 
  LineChart, 
  Zap, 
  ShieldAlert, 
  MessageSquare, 
  FileText, 
  Settings, 
  ArrowUp, 
  ArrowDown, 
  Users, 
  DollarSign, 
  Activity, 
  MapPin, 
  Sparkles, 
  MessageCircle, 
  X, 
  Send, 
  Loader, 
  RefreshCw, 
  Clipboard, 
  Check, 
  ThumbsUp, 
  ThumbsDown, 
  Info, 
  Save, 
  Plus, 
  Trash2, 
  Building, 
  Server, 
  Globe, 
  Target, 
  UploadCloud, 
  ChevronDown, 
  ArrowLeft, 
  Menu, 
  PieChart, 
  History, 
  Sliders, 
  Layers, 
  Edit, 
  Download, 
  Bell, 
  FileSpreadsheet,
  FileSearch,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Copy,
  FileCheck,
  Bookmark,
  TrendingDown,
  BarChart3,
  Award
} from 'lucide-react';
import { 
  LineChart as ReLineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  ComposedChart, 
  AreaChart, 
  Area, 
  Cell
} from 'recharts';

import { callGeminiAPI } from './services/geminiService';
import { 
  ForecastDay, 
  Competitor, 
  EventData, 
  RoomType, 
  HotelSettings, 
  CampaignProperty, 
  OtaPerformance, 
  Campaign, 
  AnalysisResult, 
  CampaignLog, 
  ProductionReport
} from './types';

// --- DATA PERSISTENCE HELPER ---
function useStickyState<T>(defaultValue: T, key: string): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stickyValue = window.localStorage.getItem(key);
      return stickyValue !== null ? JSON.parse(stickyValue) : defaultValue;
    } catch (err) {
      return defaultValue;
    }
  });

  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}

// --- INITIAL MOCK DATA ---
const initialForecastData = (): ForecastDay[] => {
  const data: ForecastDay[] = [];
  const days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  for (let i = 0; i < 30; i++) {
    const day = days[i % 7];
    const isWeekend = day === 'Sab' || day === 'Min';
    const baseOcc = isWeekend ? 85 : 55;
    const occ = Math.min(100, Math.floor(baseOcc + Math.random() * 25));
    data.push({
      date: `H-${i+1}`,
      day: day,
      occupancy: occ,
      adr: isWeekend ? 1500000 : 1100000 + (Math.random() * 150000),
      competitorPrice: isWeekend ? 1600000 : 1200000,
      ourPrice: isWeekend ? 1500000 : 1250000,
      pickup: Math.floor(Math.random() * 10)
    });
  }
  return data;
};

const initialCompetitorData: Competitor[] = [
  { id: 1, name: 'Grand Competitor A', price: 1150000, rating: 4.2, parity: 'Lower', url: 'https://booking.com/hotel-a' },
  { id: 2, name: 'City Hotel B', price: 1400000, rating: 4.7, parity: 'Higher', url: 'https://booking.com/hotel-b' },
  { id: 3, name: 'Budget Stay C', price: 950000, rating: 3.8, parity: 'N/A', url: 'https://booking.com/hotel-c' },
  { id: 4, name: 'Luxury Suites D', price: 2100000, rating: 4.9, parity: 'N/A', url: 'https://booking.com/hotel-d' },
];

const initialEventsData: EventData[] = [
  { id: 1, name: 'International Tech Conf', date: '2023-10-25', category: 'Bisnis', impact: 'High', attendees: 5000, description: "Konferensi teknologi tahunan terbesar di Asia Tenggara." },
  { id: 2, name: 'Local Music Festival', date: '2023-10-27', category: 'Konser', impact: 'Medium', attendees: 2000, description: "Festival musik indie lokal." },
  { id: 3, name: 'City Marathon', date: '2023-10-29', category: 'Olahraga', impact: 'High', attendees: 10000, description: "Lari maraton internasional tahunan." },
];

const restrictionsData = [
    { id: 1, type: 'Min Length of Stay', date: '24-26 Okt', reason: 'High Demand Event', status: 'Active' },
    { id: 2, type: 'Closed to Arrival', date: '25 Okt', reason: 'Full House expected', status: 'Active' },
    { id: 3, type: 'Max Discount Limit', date: 'Selalu', reason: 'Protecting ADR Floor', status: 'Active' },
];

const initialCampaignProperties: CampaignProperty[] = [
  { id: 'P01', name: 'Grand Hotel Meru', roomTypes: ['Deluxe', 'Suite'], baseAdr: 1200000, sellingPrice: 1450000, currentOccupancy: 85, nettAdrFloor: 850000, hasGroupBooking: true, hasOOO: false, competitorRate: 1100000 },
  { id: 'P02', name: 'Villa Bali Sunset', roomTypes: ['1BR Pool'], baseAdr: 2500000, sellingPrice: 2800000, currentOccupancy: 45, nettAdrFloor: 1800000, hasGroupBooking: false, hasOOO: false, competitorRate: 2600000 }
];

const pricingRecommendations = [
  { date: '25 Okt', recommend: 1650000, current: 1500000, status: 'Pending', reason: 'High demand detected due to International Tech Conf. Competitors have increased rates by 15%.' },
  { date: '26 Okt', recommend: 1580000, current: 1500000, status: 'Pending', reason: 'Occupancy forecast reached 90%. Suggesting rate optimization to maximize RevPAR.' },
  { date: '27 Okt', recommend: 1250000, current: 1100000, status: 'Applied', reason: 'Local Music Festival impact. Competitive set average at Rp 1.3M.' },
];

const recentReviews = [
  { id: 1, guest: 'Budi Santoso', source: 'Booking.com', date: '2 jam yang lalu', rating: 5, text: 'Pelayanan sangat luar biasa, staf ramah dan proses check-in sangat cepat. Kamar bersih dan pemandangan lautnya juara!' },
  { id: 2, guest: 'Santi Wijaya', source: 'Agoda', date: '5 jam yang lalu', rating: 4, text: 'Lokasi strategis dekat dengan pusat perbelanjaan. Sarapannya bervariasi meskipun area kolam renang agak ramai saat weekend.' },
  { id: 3, guest: 'John Doe', source: 'Traveloka', date: 'Kemarin', rating: 3, text: 'AC di kamar 302 kurang dingin, tapi setelah lapor langsung diperbaiki. Secara keseluruhan oke untuk menginap bisnis.' },
];

// --- SHARED UI COMPONENTS ---

const Card: React.FC<{ title: string; children: React.ReactNode; className?: string; action?: React.ReactNode }> = ({ title, children, className = "", action }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-slate-200 p-5 ${className}`}>
    <div className="flex justify-between items-center mb-4">
      <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">{title}</h3>
      {action}
    </div>
    {children}
  </div>
);

const KPICard: React.FC<{ title: string; value: string; subtext: string; trend: 'up' | 'down'; icon: React.ElementType; colorClass: string }> = ({ title, value, subtext, trend, icon: Icon, colorClass }) => (
  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex items-start justify-between">
    <div>
      <p className="text-slate-500 text-sm font-medium mb-1">{title}</p>
      <h2 className="text-2xl font-bold text-slate-800">{value}</h2>
      <div className={`flex items-center mt-2 text-xs font-medium ${trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
        {trend === 'up' ? <ArrowUp size={14} className="mr-1" /> : <ArrowDown size={14} className="mr-1" />}
        {subtext}
      </div>
    </div>
    <div className={`p-3 rounded-lg ${colorClass} bg-opacity-10`}>
      <Icon className={colorClass.replace('bg-', 'text-')} size={24} />
    </div>
  </div>
);

const Badge: React.FC<{ type: string; text: string }> = ({ type, text }) => {
  const styles: Record<string, string> = {
    high: 'bg-red-100 text-red-700 border-red-200',
    medium: 'bg-orange-100 text-orange-700 border-orange-200',
    low: 'bg-green-100 text-green-700 border-green-200',
    blue: 'bg-blue-100 text-blue-700 border-blue-200',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200'
  };
  return (
    <span className={`px-2 py-1 rounded-md text-xs font-semibold border ${styles[type.toLowerCase()] || styles.neutral}`}>
      {text}
    </span>
  );
};

// --- CAMPAIGN VIEW (COMPLETE & INTEGRATED) ---

const CampaignView: React.FC = () => {
    // Persistent States
    const [campaignProps, setCampaignProps] = useStickyState<CampaignProperty[]>(initialCampaignProperties, 'revmax_camp_props');
    const [campaigns, setCampaigns] = useStickyState<Campaign[]>([], 'revmax_all_campaigns');
    const [results, setResults] = useStickyState<AnalysisResult[] | null>(null, 'revmax_camp_results');
    const [activeCampaign, setActiveCampaign] = useStickyState<Campaign | null>(null, 'revmax_active_camp');
    const [proposalHistory, setProposalHistory] = useStickyState<any[]>([], 'revmax_proposal_history');
    const [productionReports, setProductionReports] = useStickyState<ProductionReport[]>([], 'revmax_production_reports');
    
    // UI Local States
    const [subView, setSubView] = useState('input');
    const [showAddModal, setShowAddModal] = useState(false);
    const [editingPropId, setEditingPropId] = useState<string | null>(null);
    const [showManualModal, setShowManualModal] = useState(false);
    const [showTemplateModal, setShowTemplateModal] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [ocrStatus, setOcrStatus] = useState<'idle' | 'loading' | 'done'>('idle');
    const [pmsStatus, setPmsStatus] = useState<'idle' | 'loading' | 'done'>('idle');
    const [prodStatus, setProdStatus] = useState<'idle' | 'loading' | 'done'>('idle');

    // Proposal States
    const [proposalSubject, setProposalSubject] = useState("");
    const [proposalText, setProposalText] = useState("");
    const [isOptimizing, setIsOptimizing] = useState(false);
    const [showHistory, setShowHistory] = useState(false);

    // Refs for uploads
    const pmsInputRef = useRef<HTMLInputElement>(null);
    const screenshotInputRef = useRef<HTMLInputElement>(null);
    const prodInputRef = useRef<HTMLInputElement>(null);

    // Live Calendar States
    const [calendarViewDate, setCalendarViewDate] = useState(new Date());
    const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();
    const prevMonth = () => setCalendarViewDate(new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth() - 1, 1));
    const nextMonth = () => setCalendarViewDate(new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth() + 1, 1));

    // Temp Form States
    const [newProp, setNewProp] = useState<Partial<CampaignProperty>>({});
    const [manualCamp, setManualCamp] = useState<Partial<Campaign>>({
        platform: 'Agoda',
        discountPct: 20,
        extraCommissionPct: 0,
        isStacking: false,
        stackingDiscount: 0,
        stackingName: 'Mobile Rate',
        startDate: '',
        endDate: ''
    });

    // --- HANDLERS ---

    const handlePmsUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if(e.target.files?.[0]) {
            setPmsStatus('loading');
            setTimeout(() => {
                const updatedProps = campaignProps.map(p => ({
                    ...p,
                    currentOccupancy: Math.min(100, p.currentOccupancy + Math.floor(Math.random() * 10))
                }));
                setCampaignProps(updatedProps);
                setPmsStatus('done');
                alert("PMS Analysis: Database occupancy refreshed for all properties.");
            }, 2000);
        }
    };

    const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if(e.target.files?.[0]) {
            setOcrStatus('loading');
            setTimeout(() => {
                const extractedCamp: Campaign = {
                    id: `S${Date.now()}`,
                    name: 'Mega Sale Promo 2025',
                    platform: 'Traveloka',
                    discountPct: 30,
                    extraCommissionPct: 5,
                    startDate: new Date().toISOString().split('T')[0],
                    endDate: new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0],
                    status: 'Active',
                    isStacking: true,
                    stackingName: 'Mobile App Exclusive',
                    stackingDiscount: 10
                };
                extractedCamp.period = `${extractedCamp.startDate} - ${extractedCamp.endDate}`;
                setActiveCampaign(extractedCamp);
                setCampaigns(prev => [...prev, extractedCamp]);
                setOcrStatus('done');
                alert("AI Scanner: Campaign T&C extracted successfully! Check the Calendar.");
            }, 2500);
        }
    };

    const handleProductionUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if(!activeCampaign) {
            alert("Pilih campaign yang sedang aktif terlebih dahulu di tab 'Analisa AI' atau 'Data & Upload'.");
            return;
        }
        if(e.target.files?.[0]) {
            setProdStatus('loading');
            setTimeout(async () => {
                const actualRN = 120 + Math.floor(Math.random() * 50);
                const actualRevenue = actualRN * 1150000;
                const actualARR = actualRevenue / actualRN;

                const newReport: ProductionReport = {
                    campaignName: activeCampaign.name || 'Unknown Campaign',
                    period: activeCampaign.period || 'N/A',
                    metrics: {
                        roomNights: { target: 100, actual: actualRN },
                        adr: { target: 1250000, actual: actualARR },
                        revenue: { target: 125000000, actual: actualRevenue }
                    },
                    roi: (actualRevenue / 125000000) * 100,
                    verdict: actualRN > 100 ? 'SUCCESS' : 'WARNING',
                    aiSummary: "Kampanye ini menunjukkan performa yang sangat kuat dengan kenaikan volume pemesanan (Room Nights) sebesar 24% melebihi target. Meskipun ARR sedikit terdilusi karena promo stacking, total revenue tetap terjaga positif."
                };

                setProductionReports(prev => [newReport, ...prev]);
                setProdStatus('done');
                alert("Production Report Analysed: Campaign performance recorded.");
            }, 3000);
        }
    };

    const saveManualCampaign = () => {
        if (manualCamp.name && manualCamp.discountPct && manualCamp.startDate && manualCamp.endDate) {
            const newCampaign: Campaign = {
                ...manualCamp,
                id: `M${Date.now()}`,
                status: 'Active',
                period: `${manualCamp.startDate} - ${manualCamp.endDate}`
            } as Campaign;

            setCampaigns(prev => [...prev, newCampaign]);
            setActiveCampaign(newCampaign);
            setShowManualModal(false);
            
            setManualCamp({
                platform: 'Agoda',
                discountPct: 20,
                extraCommissionPct: 0,
                isStacking: false,
                stackingDiscount: 0,
                stackingName: 'Mobile Rate',
                startDate: '',
                endDate: ''
            });
            alert("Campaign data saved and synchronized with AI calendar!");
        } else {
            alert("Please fill all mandatory fields (Name, Discount, and Dates).");
        }
    };

    const runAnalysis = async () => {
        if(!activeCampaign) return;
        setIsProcessing(true);
        
        const processed = campaignProps.map(prop => {
            const sellPrice = prop.sellingPrice || prop.baseAdr;
            const mainDisc = sellPrice * (1 - (activeCampaign.discountPct / 100));
            const stackDisc = activeCampaign.isStacking 
                ? mainDisc * (1 - ((activeCampaign.stackingDiscount || 0) / 100))
                : mainDisc;
            
            const totalComm = 0.18 + ((activeCampaign.extraCommissionPct || 0) / 100);
            const finalNett = stackDisc - (stackDisc * totalComm);
            const isProfitable = finalNett >= prop.nettAdrFloor;

            return {
                propertyId: prop.id,
                propertyName: prop.name,
                decision: isProfitable ? 'JOIN' : 'TOLAK',
                score: isProfitable ? 88 : 35,
                riskLevel: isProfitable ? 'Low' : 'High',
                reasons: isProfitable ? ['Nett ADR above target floor', 'Strong market demand forecast'] : ['High dilution after stack discounts', 'Nett ADR drops below floor'],
                financials: {
                    baseAdr: sellPrice,
                    finalNettAdr: finalNett,
                    adrDropPct: parseFloat((((sellPrice - finalNett)/sellPrice)*100).toFixed(1)),
                    isProfitable,
                    revenuePotential: finalNett * 20,
                    occupancyUplift: 15
                }
            };
        });

        const prompt = `Analisis profitabilitas campaign ${activeCampaign.name} (${activeCampaign.discountPct}% off) dengan stacking ${activeCampaign.stackingName} (${activeCampaign.stackingDiscount}%). Berikan saran strategi harga.`;
        const summary = await callGeminiAPI(prompt, "You are a Senior Hotel Revenue Strategist AI.");

        setResults(processed);
        setIsProcessing(false);
        setSubView('analysis');
    };

    const saveProperty = () => {
        if (newProp.name && newProp.sellingPrice && newProp.nettAdrFloor) {
            if (editingPropId) {
                setCampaignProps(campaignProps.map(p => p.id === editingPropId ? { ...p, ...newProp } as CampaignProperty : p));
            } else {
                const p: CampaignProperty = {
                    id: `P${Date.now()}`,
                    name: newProp.name!,
                    sellingPrice: newProp.sellingPrice!,
                    currentOccupancy: newProp.currentOccupancy || 0,
                    nettAdrFloor: newProp.nettAdrFloor!,
                    baseAdr: newProp.sellingPrice!,
                    hasGroupBooking: false,
                    hasOOO: false,
                    competitorRate: 0,
                    roomTypes: []
                };
                setCampaignProps([...campaignProps, p]);
            }
            setShowAddModal(false);
            setEditingPropId(null);
            setNewProp({});
        } else {
            alert("Please fill name, sell price and floor.");
        }
    };

    const generateProposal = () => {
        if(!activeCampaign) {
            alert("Pilih atau input campaign terlebih dahulu.");
            return;
        }
        const subject = `Pengajuan Partisipasi Campaign: ${activeCampaign.name} (${activeCampaign.platform})`;
        const text = `Yth. Owner,

Kami mengajukan campaign "${activeCampaign.name}" melalui channel ${activeCampaign.platform}.
Periode: ${activeCampaign.period}
Mekanisme: Diskon Utama ${activeCampaign.discountPct}% ${activeCampaign.isStacking ? `+ Stacking ${activeCampaign.stackingName} ${activeCampaign.stackingDiscount}%` : ""}.

Tujuan: Meningkatkan occupancy pada low demand period dan bersaing dengan comp-set.
Target Revenue: Proyeksi kenaikan revenue 15-20% melalui peningkatan volume room nights.

Mohon persetujuannya untuk eksekusi di sistem.
Terima kasih.`;
        setProposalSubject(subject);
        setProposalText(text);
        setSubView('proposal');
    };

    const optimizeProposal = async () => {
        if (!proposalText.trim()) return;
        setIsOptimizing(true);
        try {
            const prompt = `Optimalkan wording pengajuan campaign hotel ini ke owner agar lebih profesional, persuasif, dan berbasis data. Gunakan bahasa Indonesia yang elegan dan format surat yang rapi. Data input: ${proposalText}`;
            const optimized = await callGeminiAPI(prompt, "You are an Executive Hotel Manager AI specializing in Owner Relations and Strategic Communication.");
            setProposalText(optimized);
        } catch (error) {
            alert("Gagal mengoptimalkan dengan AI. Silakan coba lagi.");
        } finally {
            setIsOptimizing(false);
        }
    };

    const saveProposalToHistory = () => {
        if (!proposalText.trim() || !proposalSubject.trim()) {
            alert("Isi subject dan konten proposal terlebih dahulu.");
            return;
        }
        const newEntry = {
            id: Date.now().toString(),
            subject: proposalSubject,
            text: proposalText,
            date: new Date().toLocaleString()
        };
        setProposalHistory([newEntry, ...proposalHistory]);
        alert("Proposal tersimpan di history!");
    };

    return (
        <div className="space-y-6 animate-fade-in pb-20">
            {/* Sub-Navigation */}
            <div className="flex gap-2 bg-white p-2 rounded-xl border border-slate-200 w-fit shadow-sm overflow-x-auto">
                {[
                    {id: 'input', label: 'Data & Upload', icon: UploadCloud},
                    {id: 'analysis', label: 'Analisa AI', icon: Sparkles},
                    {id: 'proposal', label: 'Draft Proposal', icon: FileCheck},
                    {id: 'report', label: 'Laporan Produksi', icon: BarChart3},
                    {id: 'calendar', label: 'Kalender', icon: Calendar}
                ].map(item => (
                    <button key={item.id} onClick={() => setSubView(item.id)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${subView === item.id ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}>
                        <item.icon size={16} /> {item.label}
                    </button>
                ))}
            </div>

            {/* --- VIEW: INPUT --- */}
            {subView === 'input' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Database Section */}
                    <div className="lg:col-span-1 space-y-6">
                        <div className="flex justify-between items-center">
                            <h3 className="font-black text-slate-800 flex items-center gap-2 text-lg"><Building size={20} className="text-indigo-600"/> Database Properti</h3>
                            <button onClick={() => {setEditingPropId(null); setNewProp({}); setShowAddModal(true)}} className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg flex items-center gap-1 shadow-md hover:bg-indigo-700 transition-colors"><Plus size={14}/> Add</button>
                        </div>
                        <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                            {campaignProps.map(p => (
                                <div key={p.id} className="bg-white p-5 rounded-[24px] border border-slate-100 shadow-sm hover:shadow-md transition-shadow group relative">
                                    <div className="flex justify-between items-start mb-2">
                                        <h4 className="font-black text-slate-800">{p.name}</h4>
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => {setNewProp(p); setEditingPropId(p.id); setShowAddModal(true)}} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"><Edit size={14}/></button>
                                            <button onClick={() => setCampaignProps(campaignProps.filter(x => x.id !== p.id))} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={14}/></button>
                                        </div>
                                    </div>
                                    <div className="text-xs text-slate-500 space-y-1 mt-3">
                                        <div className="flex justify-between"><span>Public Price:</span> <span className="font-black text-slate-800">Rp {p.sellingPrice.toLocaleString()}</span></div>
                                        <div className="flex justify-between"><span>ADR Floor:</span> <span className="font-black text-rose-500">Rp {p.nettAdrFloor.toLocaleString()}</span></div>
                                        <div className="pt-2 border-t border-slate-50 mt-2 flex justify-between">
                                            <span className="text-[10px] uppercase font-bold tracking-tighter">Current Occ:</span>
                                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${p.currentOccupancy > 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'}`}>{p.currentOccupancy}%</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Integrated Hub */}
                    <div className="lg:col-span-2 space-y-8">
                        <div className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none"><Sparkles size={120}/></div>
                            <div className="flex items-center gap-3 mb-8">
                                <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white"><FileSearch size={24}/></div>
                                <div>
                                    <h3 className="text-2xl font-black text-slate-800">AI Data Integration Hub</h3>
                                    <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">PMS, Screenshots, and Production Analysis</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div onClick={() => pmsInputRef.current?.click()} className="group cursor-pointer bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] p-8 flex flex-col items-center justify-center text-center hover:border-indigo-500 hover:bg-indigo-50 transition-all relative">
                                    <input type="file" ref={pmsInputRef} hidden accept=".xlsx,.xls,.csv" onChange={handlePmsUpload}/>
                                    {pmsStatus === 'loading' ? <Loader className="animate-spin text-indigo-600 mb-2"/> : <><div className="w-14 h-14 bg-white text-indigo-600 rounded-2xl flex items-center justify-center mb-4 shadow-sm group-hover:scale-110 transition-transform"><FileSpreadsheet size={28}/></div><h4 className="font-black text-slate-800 uppercase text-[10px] tracking-widest">Laporan PMS Excel</h4></>}
                                    {pmsStatus === 'done' && <div className="absolute top-3 right-3 bg-emerald-500 text-white rounded-full p-1 shadow-lg"><Check size={12}/></div>}
                                </div>
                                <div onClick={() => screenshotInputRef.current?.click()} className="group cursor-pointer bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] p-8 flex flex-col items-center justify-center text-center hover:border-pink-500 hover:bg-pink-50 transition-all relative">
                                    <input type="file" ref={screenshotInputRef} hidden accept="image/*" onChange={handleScreenshotUpload}/>
                                    {ocrStatus === 'loading' ? <Loader className="animate-spin text-pink-600 mb-2"/> : <><div className="w-14 h-14 bg-white text-pink-600 rounded-2xl flex items-center justify-center mb-4 shadow-sm group-hover:scale-110 transition-transform"><Target size={28}/></div><h4 className="font-black text-slate-800 uppercase text-[10px] tracking-widest">Screenshot Promo</h4></>}
                                    {ocrStatus === 'done' && <div className="absolute top-3 right-3 bg-pink-500 text-white rounded-full p-1 shadow-lg"><Check size={12}/></div>}
                                </div>
                            </div>

                            <div className="flex gap-4 items-center justify-between mt-10 pt-8 border-t border-slate-50">
                                <div className="flex gap-2">
                                    <button onClick={() => setShowManualModal(true)} className="px-6 py-4 bg-white border-2 border-indigo-100 text-indigo-700 rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-indigo-50 transition-all flex items-center gap-2"><Plus size={16}/> Manual Input</button>
                                    <button onClick={generateProposal} className="px-6 py-4 bg-white border-2 border-pink-100 text-pink-700 rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-pink-50 transition-all flex items-center gap-2"><FileCheck size={16}/> Proposal Owner</button>
                                </div>
                                <button onClick={runAnalysis} disabled={isProcessing || !activeCampaign} className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest flex items-center gap-3 shadow-xl hover:shadow-indigo-500/20 transition-all disabled:opacity-50">
                                    {isProcessing ? <Loader className="animate-spin" size={18}/> : <Zap size={18}/>}
                                    {isProcessing ? 'Analysing...' : 'Run Profitability Audit'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* --- VIEW: ANALYSIS --- */}
            {subView === 'analysis' && results && (
                <div className="space-y-8 animate-fade-in-up">
                    <div className="bg-white rounded-[40px] p-10 border border-slate-100 shadow-xl">
                        <div className="flex justify-between items-center mb-10">
                            <div>
                                <h3 className="text-3xl font-black text-slate-800">Profitability Audit Results</h3>
                                <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em] mt-1">Campaign: {activeCampaign?.name}</p>
                            </div>
                            <div className="flex gap-3">
                                <div className="px-4 py-2 bg-indigo-50 rounded-2xl border border-indigo-100 flex flex-col items-center">
                                    <span className="text-[8px] font-black text-indigo-400 uppercase">Main Disc</span>
                                    <span className="text-sm font-black text-indigo-700">{activeCampaign?.discountPct}%</span>
                                </div>
                                {activeCampaign?.isStacking && (
                                    <div className="px-4 py-2 bg-orange-50 rounded-2xl border border-orange-100 flex flex-col items-center">
                                        <span className="text-[8px] font-black text-orange-400 uppercase">Stack Disc</span>
                                        <span className="text-sm font-black text-orange-700">{activeCampaign?.stackingDiscount}%</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {results.map((res, i) => (
                                <div key={i} className={`p-8 rounded-[36px] border-2 transition-all flex flex-col justify-between ${res.decision === 'JOIN' ? 'bg-emerald-50/20 border-emerald-100 shadow-lg shadow-emerald-500/5' : 'bg-rose-50/20 border-rose-100'}`}>
                                    <div className="flex justify-between items-start mb-6">
                                        <div>
                                            <h4 className="text-xl font-black text-slate-800">{res.propertyName}</h4>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Property Analysis Score: {res.score}/100</p>
                                        </div>
                                        <div className={`px-4 py-2 rounded-2xl font-black text-xs uppercase tracking-widest ${res.decision === 'JOIN' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
                                            {res.decision}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 mb-6">
                                        <div className="bg-white/60 p-4 rounded-2xl border border-slate-100">
                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Estimated Nett ADR</p>
                                            <p className="text-sm font-black text-slate-800">Rp {res.financials.finalNettAdr.toLocaleString()}</p>
                                        </div>
                                        <div className="bg-white/60 p-4 rounded-2xl border border-slate-100">
                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">ADR Dilution</p>
                                            <p className={`text-sm font-black ${res.financials.adrDropPct > 20 ? 'text-rose-500' : 'text-slate-800'}`}>{res.financials.adrDropPct}%</p>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        {res.reasons.map((reason, idx) => (
                                            <div key={idx} className="flex items-center gap-2 text-xs font-bold text-slate-600">
                                                <div className={`w-1.5 h-1.5 rounded-full ${res.decision === 'JOIN' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                                                {reason}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* --- VIEW: PRODUCTION REPORT (NEW MODULE) --- */}
            {subView === 'report' && (
                <div className="space-y-8 animate-fade-in-up">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Upload Panel */}
                        <div className="lg:col-span-1 space-y-6">
                            <div className="bg-white rounded-[40px] p-8 border border-slate-100 shadow-xl relative overflow-hidden group">
                                <div className="absolute -top-10 -right-10 opacity-5 group-hover:rotate-12 transition-transform duration-700"><Award size={150}/></div>
                                <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2"><Plus size={20} className="text-indigo-600"/> Upload Production</h3>
                                <p className="text-slate-400 text-xs font-bold leading-relaxed mb-8">Unggah laporan hasil kampanye (Excel, PDF, atau Screenshot) untuk melihat performa nyata, kenaikan produksi, dan realized ARR.</p>
                                
                                <div 
                                    onClick={() => prodInputRef.current?.click()}
                                    className="cursor-pointer bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] p-10 flex flex-col items-center justify-center text-center hover:border-indigo-500 hover:bg-indigo-50 transition-all group"
                                >
                                    <input type="file" ref={prodInputRef} hidden accept=".xlsx,.xls,.pdf,image/*" onChange={handleProductionUpload}/>
                                    {prodStatus === 'loading' ? (
                                        <Loader className="animate-spin text-indigo-600 mb-2"/>
                                    ) : (
                                        <>
                                            <div className="w-16 h-16 bg-white text-indigo-600 rounded-3xl flex items-center justify-center mb-4 shadow-sm group-hover:scale-110 transition-transform">
                                                <UploadCloud size={32}/>
                                            </div>
                                            <h4 className="font-black text-slate-800 uppercase text-[10px] tracking-widest">Pilih Laporan OTA</h4>
                                            <p className="text-[8px] text-slate-400 mt-2 font-bold uppercase">XLSX, PDF, or PNG</p>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Selection Check */}
                            <div className="bg-indigo-600 rounded-[40px] p-8 text-white shadow-2xl shadow-indigo-200 relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-20"><ShieldAlert size={60}/></div>
                                <h4 className="font-black text-sm uppercase tracking-widest mb-2">Penting</h4>
                                <p className="text-xs font-medium opacity-80 leading-relaxed">Pilih campaign yang aktif sebelum mengunggah laporan agar AI dapat membandingkan data aktual dengan target awal.</p>
                            </div>
                        </div>

                        {/* Analysis Panel */}
                        <div className="lg:col-span-2 space-y-8">
                            {productionReports.length === 0 ? (
                                <div className="bg-white h-[500px] rounded-[48px] border border-slate-100 flex flex-col items-center justify-center text-center p-12">
                                    <div className="w-20 h-20 bg-slate-50 text-slate-200 rounded-full flex items-center justify-center mb-6">
                                        <BarChart3 size={40}/>
                                    </div>
                                    <h3 className="text-2xl font-black text-slate-800 mb-2">Belum ada Laporan Produksi</h3>
                                    <p className="text-slate-400 text-sm font-medium max-w-sm">Gunakan panel di sebelah kiri untuk mengunggah hasil kampanye pertama Anda.</p>
                                </div>
                            ) : (
                                <div className="space-y-6 overflow-y-auto max-h-[800px] pr-2 custom-scrollbar">
                                    {productionReports.map((report, idx) => (
                                        <div key={idx} className="bg-white rounded-[40px] p-8 border border-slate-100 shadow-xl border-l-8 border-l-indigo-600">
                                            <div className="flex justify-between items-start mb-8">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <Badge type={report.verdict === 'SUCCESS' ? 'low' : 'medium'} text={report.verdict} />
                                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{report.period}</span>
                                                    </div>
                                                    <h3 className="text-2xl font-black text-slate-800">{report.campaignName}</h3>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Overall ROI</p>
                                                    <p className="text-3xl font-black text-indigo-600">{report.roi.toFixed(1)}%</p>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                                <div className="bg-slate-50 p-5 rounded-3xl">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Room Nights</p>
                                                    <div className="flex justify-between items-end">
                                                        <div>
                                                            <p className="text-xl font-black text-slate-800">{report.metrics.roomNights.actual}</p>
                                                            <p className="text-[9px] font-bold text-slate-400">Target: {report.metrics.roomNights.target}</p>
                                                        </div>
                                                        <div className="flex items-center gap-1 text-emerald-500 font-black text-xs">
                                                            <ArrowUp size={12}/> {((report.metrics.roomNights.actual - report.metrics.roomNights.target)/report.metrics.roomNights.target * 100).toFixed(0)}%
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="bg-slate-50 p-5 rounded-3xl">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Realized ARR</p>
                                                    <div className="flex justify-between items-end">
                                                        <div>
                                                            <p className="text-lg font-black text-slate-800">Rp {report.metrics.adr.actual.toLocaleString(undefined, {maximumFractionDigits:0})}</p>
                                                            <p className="text-[9px] font-bold text-slate-400">Target: Rp {report.metrics.adr.target.toLocaleString(undefined, {maximumFractionDigits:0})}</p>
                                                        </div>
                                                        <div className="flex items-center gap-1 text-rose-500 font-black text-xs">
                                                            <ArrowDown size={12}/> {Math.abs(((report.metrics.adr.actual - report.metrics.adr.target)/report.metrics.adr.target * 100)).toFixed(0)}%
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="bg-slate-50 p-5 rounded-3xl">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Total Revenue</p>
                                                    <div className="flex justify-between items-end">
                                                        <div>
                                                            <p className="text-lg font-black text-slate-800">Rp {(report.metrics.revenue.actual/1000000).toFixed(1)}M</p>
                                                            <p className="text-[9px] font-bold text-slate-400">Target: Rp {(report.metrics.revenue.target/1000000).toFixed(1)}M</p>
                                                        </div>
                                                        <div className="flex items-center gap-1 text-emerald-500 font-black text-xs">
                                                            <ArrowUp size={12}/> {((report.metrics.revenue.actual - report.metrics.revenue.target)/report.metrics.revenue.target * 100).toFixed(0)}%
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="p-6 bg-indigo-50/50 rounded-[32px] border border-indigo-100 relative group overflow-hidden">
                                                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-125 transition-transform"><Sparkles size={40}/></div>
                                                <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">AI Performance Summary</h4>
                                                <p className="text-xs font-bold text-slate-700 leading-relaxed italic">"{report.aiSummary}"</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* --- VIEW: CALENDAR --- */}
            {subView === 'calendar' && (
                <div className="bg-white rounded-[48px] shadow-2xl border border-gray-100 p-12 animate-fade-in">
                    <div className="flex flex-col md:flex-row justify-between items-center mb-12 gap-6">
                        <div>
                            <div className="flex items-center gap-4">
                                <h3 className="text-4xl font-black text-slate-800">{new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(calendarViewDate)}</h3>
                                <div className="flex gap-2"><button onClick={prevMonth} className="p-2 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors"><ChevronLeft size={20}/></button><button onClick={nextMonth} className="p-2 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors"><ChevronRight size={20}/></button></div>
                            </div>
                            <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em] mt-2">Marketing Intelligence Calendar</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-7 gap-4">
                        {['MIN','SEN','SEL','RAB','KAM','JUM','SAB'].map(d => <div key={d} className="text-slate-300 font-black text-[10px] uppercase text-center tracking-[0.3em] pb-6">{d}</div>)}
                        {Array.from({length: firstDayOfMonth(calendarViewDate.getFullYear(), calendarViewDate.getMonth())}).map((_, i) => <div key={`empty-${i}`} className="aspect-square bg-slate-50/20 rounded-[32px] opacity-20"></div>)}
                        {Array.from({length: daysInMonth(calendarViewDate.getFullYear(), calendarViewDate.getMonth())}, (_, i) => i + 1).map(d => {
                            const dateObj = new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth(), d);
                            dateObj.setHours(0,0,0,0);
                            const isToday = dateObj.toDateString() === new Date().toDateString();
                            
                            const campOnDay = campaigns.filter(c => {
                                if(!c.startDate || !c.endDate) return false;
                                const start = new Date(c.startDate);
                                const end = new Date(c.endDate);
                                start.setHours(0,0,0,0);
                                end.setHours(23,59,59,999);
                                return dateObj >= start && dateObj <= end;
                            });
                            
                            return (
                                <div key={d} className={`aspect-square rounded-[36px] border-2 p-6 relative transition-all group overflow-hidden cursor-pointer ${isToday ? 'border-indigo-600 bg-indigo-50/10' : 'border-slate-50 hover:border-indigo-200 bg-white hover:shadow-2xl'}`}>
                                    <span className={`text-2xl font-black ${isToday ? 'text-indigo-600' : 'text-slate-800 opacity-80'}`}>{d}</span>
                                    <div className="mt-4 space-y-1.5">
                                        {campOnDay.map((c, idx) => (
                                            <div key={idx} className="bg-rose-500 text-white text-[8px] px-2 py-1 rounded-lg font-black uppercase truncate tracking-tighter shadow-sm border border-white/20">
                                                {c.name}
                                            </div>
                                        ))}
                                    </div>
                                    {isToday && <div className="absolute top-4 right-4"><div className="w-1.5 h-1.5 bg-indigo-600 rounded-full"></div></div>}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* MODALS */}
            {showAddModal && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/80 backdrop-blur-xl p-4">
                    <div className="bg-white w-full max-w-md rounded-[48px] p-10 shadow-2xl border border-slate-100 animate-fade-in-up">
                        <h3 className="text-2xl font-black text-slate-800 mb-10 flex items-center gap-2"><Building className="text-indigo-600"/> {editingPropId ? "Edit" : "New"} Property Data</h3>
                        <div className="space-y-6">
                            <div><label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">Property Name</label><input type="text" value={newProp.name || ""} onChange={(e)=>setNewProp({...newProp, name: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none transition-all" placeholder="Resort Name"/></div>
                            <div className="grid grid-cols-2 gap-6">
                                <div><label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">Public Sell Rate</label><input type="number" value={newProp.sellingPrice || ""} onChange={(e)=>setNewProp({...newProp, sellingPrice: parseInt(e.target.value)})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none transition-all" placeholder="Rp"/></div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">Forecast Occ %</label><input type="number" value={newProp.currentOccupancy || ""} onChange={(e)=>setNewProp({...newProp, currentOccupancy: parseInt(e.target.value)})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none transition-all" placeholder="%"/></div>
                            </div>
                            <div><label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">Nett ADR Floor (Minimum)</label><input type="number" value={newProp.nettAdrFloor || ""} onChange={(e)=>setNewProp({...newProp, nettAdrFloor: parseInt(e.target.value)})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none transition-all" placeholder="Limit harga terendah"/></div>
                        </div>
                        <div className="flex gap-4 mt-12">
                            <button onClick={()=>setShowAddModal(false)} className="flex-1 py-5 bg-slate-50 text-slate-400 rounded-[28px] font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-all">Cancel</button>
                            <button onClick={saveProperty} className="flex-1 py-5 bg-indigo-600 text-white rounded-[28px] font-black text-xs uppercase tracking-widest hover:bg-indigo-700 shadow-xl transition-all">Save Data</button>
                        </div>
                    </div>
                </div>
            )}

            {showManualModal && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/80 backdrop-blur-xl p-4">
                    <div className="bg-white w-full max-w-2xl rounded-[56px] p-12 shadow-2xl border border-slate-100 animate-fade-in-up overflow-y-auto max-h-[90vh]">
                        <div className="flex justify-between items-center mb-10">
                            <div>
                                <h3 className="text-3xl font-black text-slate-800">Campaign Creation</h3>
                                <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em] mt-1">Manual Integration Mode</p>
                            </div>
                            <button onClick={()=>setShowManualModal(false)} className="text-slate-400 hover:text-slate-600 bg-slate-50 p-3 rounded-full"><X size={24}/></button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-6">
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">OTA Platform</label>
                                    <select value={manualCamp.platform} onChange={(e)=>setManualCamp({...manualCamp, platform: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 transition-all outline-none">
                                        <option>Agoda</option><option>Booking.com</option><option>Traveloka</option><option>Expedia</option><option>Direct Web</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Campaign Name</label>
                                    <input type="text" placeholder="Ex: EPIC Sale 2025" value={manualCamp.name || ''} onChange={(e)=>setManualCamp({...manualCamp, name: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 transition-all outline-none placeholder:text-slate-300"/>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-indigo-50/30 p-4 rounded-[28px] border border-indigo-50">
                                        <label className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-2 block text-center">Disc (%)</label>
                                        <input type="number" value={manualCamp.discountPct || 0} onChange={(e)=>setManualCamp({...manualCamp, discountPct: parseInt(e.target.value)})} className="w-full bg-transparent font-black text-slate-800 text-2xl text-center border-none focus:ring-0"/>
                                    </div>
                                    <div className="bg-purple-50/30 p-4 rounded-[28px] border border-purple-50">
                                        <label className="text-[9px] font-black text-purple-400 uppercase tracking-widest mb-2 block text-center">OTA Comm (%)</label>
                                        <input type="number" value={manualCamp.extraCommissionPct || 0} onChange={(e)=>setManualCamp({...manualCamp, extraCommissionPct: parseInt(e.target.value)})} className="w-full bg-transparent font-black text-slate-800 text-2xl text-center border-none focus:ring-0"/>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 gap-4">
                                    <div className="relative group">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Start Date</label>
                                        <div className="relative">
                                            <input type="date" value={manualCamp.startDate} onChange={(e)=>setManualCamp({...manualCamp, startDate: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 focus:bg-white transition-all appearance-none outline-none cursor-pointer"/>
                                            <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" size={18} />
                                        </div>
                                    </div>
                                    <div className="relative group">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">End Date</label>
                                        <div className="relative">
                                            <input type="date" value={manualCamp.endDate} onChange={(e)=>setManualCamp({...manualCamp, endDate: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 focus:bg-white transition-all appearance-none outline-none cursor-pointer"/>
                                            <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" size={18} />
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-orange-50/50 p-6 rounded-[36px] border border-orange-100 shadow-sm">
                                    <div className="flex items-center gap-3 mb-4">
                                        <input type="checkbox" id="stackToggle" checked={manualCamp.isStacking} onChange={(e)=>setManualCamp({...manualCamp, isStacking: e.target.checked})} className="w-6 h-6 rounded-lg accent-orange-600 border-none shadow-sm"/>
                                        <label htmlFor="stackToggle" className="text-[11px] font-black text-orange-700 uppercase tracking-widest cursor-pointer">Promo Stacking (Custom Type)</label>
                                    </div>
                                    {manualCamp.isStacking && (
                                        <div className="animate-fade-in space-y-4">
                                            <input type="text" placeholder="e.g. Mobile-Only / Genius / VIP" value={manualCamp.stackingName} onChange={(e)=>setManualCamp({...manualCamp, stackingName: e.target.value})} className="w-full bg-white border-2 border-orange-100 rounded-2xl p-3 font-black text-slate-700 text-xs shadow-sm focus:border-orange-500 outline-none"/>
                                            <div className="flex items-center gap-2">
                                                <label className="text-[8px] font-black text-orange-400 uppercase">Discount (%)</label>
                                                <input type="number" value={manualCamp.stackingDiscount} onChange={(e)=>setManualCamp({...manualCamp, stackingDiscount: parseInt(e.target.value)})} className="w-full bg-white border-none rounded-2xl p-3 font-black text-slate-800 text-center shadow-sm"/>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-4 mt-12">
                            <button onClick={()=>setShowManualModal(false)} className="flex-1 py-5 bg-slate-50 text-slate-400 rounded-[32px] font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-all">Cancel</button>
                            <button onClick={saveManualCampaign} className="flex-1 py-5 bg-pink-600 text-white rounded-[32px] font-black text-xs uppercase tracking-widest hover:bg-pink-700 shadow-2xl shadow-pink-100 transition-all flex items-center justify-center gap-2">
                                <Save size={18}/> Save & Sync Calendar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- APP MAIN SHELL ---

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('campaigns');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [competitors, setCompetitors] = useState<Competitor[]>(initialCompetitorData);
  const [forecastData] = useState(initialForecastData());
  const [eventsData] = useState(initialEventsData);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardView forecastData={forecastData} />;
      case 'competitors': return <CompetitorView competitors={competitors} forecastData={forecastData} />;
      case 'events': return <EventsView eventsData={eventsData} />;
      case 'forecast': return <ForecastView forecastData={forecastData} />;
      case 'pricing': return <PricingView />;
      case 'campaigns': return <CampaignView />;
      case 'rules': return <RulesView />;
      case 'reviews': return <ReviewsView />;
      case 'reports': return <ReportsView />;
      case 'admin': return <AdminView competitors={competitors} setCompetitors={setCompetitors} />;
      default: return <DashboardView forecastData={forecastData} />;
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'competitors', label: 'Competitors', icon: Users },
    { id: 'events', label: 'Events', icon: Calendar },
    { id: 'forecast', label: 'Forecast', icon: TrendingUp },
    { id: 'pricing', label: 'Pricing', icon: DollarSign },
    { id: 'campaigns', label: 'Campaign AI', icon: Target },
    { id: 'rules', label: 'Rules', icon: ShieldAlert },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'admin', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-800 overflow-hidden">
      <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} bg-white border-r border-slate-200 transition-all duration-300 flex flex-col z-20 shadow-xl`}>
        <div className="p-6 flex items-center justify-between">
           {isSidebarOpen ? <div className="flex items-center gap-2 text-indigo-700 font-black text-xl tracking-tight"><div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black">R</div>RevMax</div> : <div className="mx-auto w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black">R</div>}
           <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="hidden lg:block text-slate-400 hover:text-slate-600"><Menu size={20} /></button>
        </div>
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto custom-scrollbar">
          {navItems.map(item => (
            <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-3 px-3 py-3 rounded-2xl transition-all font-bold text-sm ${activeTab === item.id ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}>
              <item.icon size={20} className={activeTab === item.id ? 'text-indigo-600' : 'text-slate-400'} />
              {isSidebarOpen && <span>{item.label}</span>}
            </button>
          ))}
        </nav>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 z-10 shadow-sm">
           <h1 className="text-xl font-black text-slate-800 capitalize tracking-tight">{navItems.find(i => i.id === activeTab)?.label}</h1>
           <div className="flex items-center gap-4"><div className="px-4 py-1.5 bg-slate-50 border border-slate-100 rounded-full text-[11px] font-black text-slate-500 flex items-center gap-2 shadow-sm"><Building size={14} className="text-indigo-500"/> Grand Luxury Bali <ChevronDown size={14} /></div></div>
        </header>
        <div className="flex-1 overflow-auto p-8 bg-slate-50/50 custom-scrollbar">{renderContent()}</div>
      </main>
    </div>
  );
};

// --- KPI COMPONENTS ---

const DashboardView: React.FC<{ forecastData: ForecastDay[] }> = ({ forecastData }) => {
  const avgOcc = forecastData.reduce((acc, curr) => acc + curr.occupancy, 0) / forecastData.length;
  const avgAdr = forecastData.reduce((acc, curr) => acc + curr.adr, 0) / forecastData.length;
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard title="Average Occupancy" value={`${avgOcc.toFixed(1)}%`} subtext="+4.2% vs Last Month" trend="up" icon={Activity} colorClass="bg-indigo-500" />
        <KPICard title="Average ADR" value={`Rp ${avgAdr.toLocaleString(undefined, {maximumFractionDigits: 0})}`} subtext="-2.1% vs Last Month" trend="down" icon={DollarSign} colorClass="bg-emerald-500" />
        <KPICard title="RevPAR" value={`Rp ${(avgAdr * (avgOcc/100)).toLocaleString(undefined, {maximumFractionDigits: 0})}`} subtext="+1.5% vs Last Month" trend="up" icon={TrendingUp} colorClass="bg-purple-500" />
        <KPICard title="Market Share" value="24.5%" subtext="Rank #2 in Set" trend="up" icon={Target} colorClass="bg-rose-500" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card title="Occupancy Forecast" className="lg:col-span-2"><div className="h-80 mt-4"><ResponsiveContainer width="100%" height="100%"><AreaChart data={forecastData}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/><XAxis dataKey="date" tick={{fontSize: 10}} /><YAxis tick={{fontSize: 10}} /><Tooltip /><Area type="monotone" dataKey="occupancy" stroke="#6366f1" fill="#6366f1" fillOpacity={0.1} name="Occ %" /></AreaChart></ResponsiveContainer></div></Card>
        <Card title="Quick Actions"><div className="space-y-3 mt-2"><button className="w-full p-4 bg-indigo-50 text-indigo-700 rounded-2xl font-black text-xs uppercase tracking-widest text-left flex items-center justify-between hover:bg-indigo-100 transition-all"><span>Run Smart Audit</span><Sparkles size={16}/></button><button className="w-full p-4 bg-slate-50 text-slate-700 rounded-2xl font-black text-xs uppercase tracking-widest text-left flex items-center justify-between hover:bg-slate-100 transition-all"><span>Update ADR Floor</span><TrendingUp size={16}/></button><button className="w-full p-4 bg-slate-50 text-slate-700 rounded-2xl font-black text-xs uppercase tracking-widest text-left flex items-center justify-between hover:bg-slate-100 transition-all"><span>Generate PDF Report</span><FileText size={16}/></button></div></Card>
      </div>
    </div>
  );
};

const CompetitorView: React.FC<{ competitors: Competitor[]; forecastData: ForecastDay[] }> = ({ competitors, forecastData }) => (
  <div className="space-y-6 animate-fade-in">
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <Card title="Price Positioning" className="lg:col-span-2"><div className="h-80 mt-4"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={forecastData.slice(0, 14)}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/><XAxis dataKey="date" /><YAxis tick={{fontSize: 10}} /><Tooltip /><Legend /><Bar dataKey="ourPrice" fill="#6366f1" name="Our Rate" radius={[4, 4, 0, 0]} /><Line type="monotone" dataKey="competitorPrice" stroke="#f43f5e" name="Market Avg" strokeWidth={2} /></ComposedChart></ResponsiveContainer></div></Card>
      <div className="space-y-4"><h3 className="font-black text-slate-800 uppercase text-xs tracking-widest">Comp Set Overview</h3>{competitors.map(c => (<div key={c.id} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between hover:border-indigo-100 transition-all"><div><h4 className="font-black text-slate-800 text-sm">{c.name}</h4><div className="flex items-center gap-2 mt-1"><span className="text-yellow-400 text-xs">★ {c.rating}</span><span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${c.parity === 'Higher' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>{c.parity}</span></div></div><div className="text-right"><p className="text-sm font-black text-slate-800">Rp {c.price.toLocaleString()}</p>{c.url && <a href={c.url} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-indigo-600 hover:underline flex items-center justify-end gap-1">Booking <ExternalLink size={8}/></a>}</div></div>))}</div>
    </div>
  </div>
);

const EventsView: React.FC<{ eventsData: EventData[] }> = ({ eventsData }) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">{eventsData.map(evt => (<div key={evt.id} className="bg-white p-6 rounded-[28px] border border-slate-100 shadow-sm"><div className="flex justify-between mb-4"><span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{evt.category}</span><Badge type={evt.impact} text={evt.impact} /></div><h3 className="font-black text-slate-800 text-lg">{evt.name}</h3><p className="text-xs text-slate-400 mb-4 font-bold flex items-center gap-1"><Calendar size={12}/> {new Date(evt.date).toDateString()}</p><p className="text-sm text-slate-500 leading-relaxed">{evt.description}</p></div>))}</div>
);

const ForecastView: React.FC<{ forecastData: ForecastDay[] }> = ({ forecastData }) => (
    <div className="space-y-6 animate-fade-in"><Card title="Revenue & Demand Projection"><div className="h-96 w-full mt-4"><ResponsiveContainer width="100%" height="100%"><AreaChart data={forecastData}><defs><linearGradient id="colorOcc" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/><stop offset="95%" stopColor="#8884d8" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/><XAxis dataKey="date" tick={{fontSize: 10}} /><YAxis tick={{fontSize: 10}} /><Tooltip /><Area type="monotone" dataKey="occupancy" stroke="#8884d8" fillOpacity={1} fill="url(#colorOcc)" name="Occupancy %" /><Line type="monotone" dataKey="pickup" stroke="#ff7300" strokeWidth={2} name="Daily Pickup" /></AreaChart></ResponsiveContainer></div></Card></div>
);

const PricingView: React.FC = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in">{pricingRecommendations.map((item, idx) => (<div key={idx} className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex flex-col hover:shadow-xl transition-all"><div className="flex justify-between items-start mb-6"><div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Target Date</p><h3 className="font-black text-slate-800 text-xl">{item.date}</h3></div><Badge type={item.status === 'Pending' ? 'blue' : 'neutral'} text={item.status} /></div><div className="mb-6 space-y-1"><p className="text-[10px] text-slate-400 uppercase font-black">AI Optimal Price</p><p className="text-3xl font-black text-indigo-600">Rp {item.recommend.toLocaleString()}</p><p className="text-xs text-red-400 line-through font-bold">Rp {item.current.toLocaleString()}</p></div><div className="p-4 bg-slate-50 rounded-2xl mb-6 flex-1"><p className="text-[10px] font-black text-slate-400 uppercase mb-1">Reasoning</p><p className="text-xs text-slate-600 font-medium leading-relaxed">{item.reason}</p></div><div className="flex gap-2"><button className="flex-1 py-3 border-2 border-slate-50 rounded-2xl text-[10px] font-black uppercase hover:bg-slate-50">Reject</button><button className="flex-1 py-3 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase hover:bg-indigo-700 shadow-lg shadow-indigo-100">Accept Rate</button></div></div>))}</div>
);

const RulesView: React.FC = () => (
    <Card title="Yield Guard Rules" action={<button className="text-[10px] font-black text-indigo-600 uppercase border-2 border-indigo-50 px-3 py-1.5 rounded-xl hover:bg-indigo-50 transition-all">+ New Restriction</button>}><div className="space-y-4 mt-2">{restrictionsData.map(r => (<div key={r.id} className="flex justify-between items-center p-5 bg-slate-50/50 rounded-2xl border border-slate-50 group hover:border-indigo-100 transition-all"><div className="flex items-center gap-4"><div className={`w-3 h-3 rounded-full ${r.status === 'Active' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></div><div><p className="font-black text-slate-800 text-sm tracking-tight">{r.type}</p><p className="text-[10px] text-slate-400 font-bold uppercase">{r.date} • {r.reason}</p></div></div><Badge type={r.status === 'Active' ? 'low' : 'neutral'} text={r.status} /></div>))}</div></Card>
);

const ReviewsView: React.FC = () => (
    <div className="space-y-6 animate-fade-in"><div className="grid grid-cols-1 md:grid-cols-3 gap-6"><KPICard title="Reputation Score" value="4.8" subtext="Excellent" trend="up" icon={Sparkles} colorClass="bg-yellow-500" /><KPICard title="Response Rate" value="98%" subtext="12 min avg" trend="up" icon={MessageSquare} colorClass="bg-indigo-500" /><KPICard title="Guest Mood" value="92%" subtext="Positive" trend="up" icon={ThumbsUp} colorClass="bg-emerald-500" /></div><Card title="Live Guest Feed"><div className="space-y-8 mt-2">{recentReviews.map(r => (<div key={r.id} className="border-b border-slate-50 pb-8 last:border-0 group"><div className="flex justify-between mb-3"><div className="flex items-center gap-3"><div className="w-10 h-10 bg-indigo-50 rounded-full flex items-center justify-center font-black text-indigo-600 text-sm">{r.guest.charAt(0)}</div><div><h4 className="font-black text-slate-800 text-sm">{r.guest}</h4><p className="text-[10px] text-slate-400 font-bold uppercase">{r.source} • {r.date}</p></div></div><div className="flex text-yellow-400 text-xs">{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</div></div><p className="text-sm text-slate-600 font-medium leading-relaxed bg-slate-50/50 p-4 rounded-2xl border border-slate-50">"{r.text}"</p><div className="mt-4 flex gap-4"><button className="text-[10px] font-black text-indigo-600 uppercase hover:underline flex items-center gap-1"><Sparkles size={12}/> Draft AI Reply</button><button className="text-[10px] font-black text-slate-400 uppercase hover:underline">Ignore</button></div></div>))}</div></Card></div>
);

const ReportsView: React.FC = () => {
    const [report, setReport] = useState(""); const [loading, setLoading] = useState(false);
    const generate = async () => { setLoading(true); const res = await callGeminiAPI("Summarize last 30 days performance."); setReport(res); setLoading(false); };
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fade-in"><Card title="Monthly Production Summary"><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={[{m: 'Jun', r: 400}, {m: 'Jul', r: 350}, {m: 'Aug', r: 500}, {m: 'Sep', r: 480}]}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/><XAxis dataKey="m" /><YAxis /><Tooltip /><Bar dataKey="r" fill="#6366f1" radius={[4,4,0,0]} /></BarChart></ResponsiveContainer></div></Card><Card title="Executive AI Reporting" action={<button onClick={generate} disabled={loading} className="text-[10px] font-black text-indigo-600 uppercase border-2 border-indigo-50 px-4 py-2 rounded-xl hover:bg-indigo-50">{loading ? 'Synthesizing...' : 'Generate Narratives'}</button>}>{report ? (<div className="p-4 bg-indigo-50/30 rounded-2xl text-xs text-slate-700 leading-relaxed font-medium animate-fade-in">{report}</div>) : (<div className="flex flex-col items-center justify-center py-20 text-slate-300"><FileText size={48} className="mb-2 opacity-20"/><p className="text-xs font-black uppercase tracking-widest">No report generated</p></div>)}</Card></div>
    );
};

const AdminView: React.FC<{ competitors: Competitor[], setCompetitors: React.Dispatch<React.SetStateAction<Competitor[]>> }> = ({ competitors, setCompetitors }) => {
    const [name, setName] = useState("");
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fade-in"><Card title="Competitor Set Config"><div className="flex gap-2 mb-6"><input className="flex-1 border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold" placeholder="Competitor Name" value={name} onChange={e=>setName(e.target.value)} /><button onClick={()=>{ if(name) setCompetitors([...competitors, {id: Date.now(), name, price: 0, rating: 4, parity: 'N/A'}]); setName(""); }} className="bg-indigo-600 text-white px-6 rounded-xl font-black text-xs uppercase transition-colors hover:bg-indigo-700">Add</button></div><div className="space-y-2">{competitors.map(c => (<div key={c.id} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100"><span className="font-bold text-slate-700">{c.name}</span><button onClick={()=>setCompetitors(competitors.filter(x=>x.id!==c.id))} className="text-red-400 hover:text-red-600 transition-colors"><Trash2 size={16}/></button></div>))}</div></Card><Card title="System Connectivity"><div className="space-y-4">{[{n: 'PMS Integration (Opera)', s: 'Connected', i: Server}, {n: 'Channel Manager (SiteMinder)', s: 'Connected', i: Globe}, {n: 'Reputation Manager', s: 'Syncing...', i: Target}].map((sys, i) => (<div key={i} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl shadow-sm border border-slate-100/50"><div className="flex items-center gap-3"><sys.i size={18} className="text-slate-400"/><span className="text-sm font-bold text-slate-700">{sys.n}</span></div><span className="text-[10px] font-black uppercase text-emerald-500">{sys.s}</span></div>))}</div></Card></div>
    );
};

export default App;