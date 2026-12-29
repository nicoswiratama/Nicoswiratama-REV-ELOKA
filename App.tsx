import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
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
  RefreshCcw, 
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
  Award,
  Search,
  Eye,
  Camera,
  ListChecks,
  Tag,
  Calculator,
  CheckSquare,
  Square,
  ClipboardList,
  BookOpen,
  Clock,
  Briefcase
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

import { callGeminiAPI, callGeminiJSON, Type } from './services/geminiService';
import { isAdminRole, isCloud } from './lib/supabase';
import { canManageProperties, newPropertyId, resetStickyState, useActivePropertyId, useProfile, useProperties, useStickyState } from './lib/store';
import { parseForecastCsv, sampleForecast } from './lib/forecast';
import { AccountBar } from './components/AccountBar';
import { DataTools } from './components/DataTools';
import { UsersView } from './components/UsersView';
import ReactMarkdown from 'react-markdown';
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
  ProductionReport,
  MyProperty,
  OTAAnalysis,
  OtaCheckerItem,
  OtaCheckerPlatform,
  OtaCheckerHistory,
  PropertyRuleNote
} from './types';

// --- INITIAL MOCK DATA ---
const initialCompetitorData: Competitor[] = [
  { id: 1, name: 'Grand Competitor A', price: 1150000, rating: 4.2, parity: 'Lower', url: 'https://booking.com/hotel-a' },
  { id: 2, name: 'City Hotel B', price: 1400000, rating: 4.7, parity: 'Higher', url: 'https://booking.com/hotel-b' },
  { id: 3, name: 'Budget Stay C', price: 950000, rating: 3.8, parity: 'N/A', url: 'https://booking.com/hotel-c' },
  { id: 4, name: 'Luxury Suites D', price: 2100000, rating: 4.9, parity: 'N/A', url: 'https://booking.com/hotel-d' },
];

const initialEventsData: EventData[] = [
  { id: 1, name: 'International Tech Conf', date: '2026-10-25', category: 'Bisnis', impact: 'High', attendees: 5000, description: "Konferensi teknologi tahunan terbesar di Asia Tenggara." },
  { id: 2, name: 'Local Music Festival', date: '2026-10-27', category: 'Konser', impact: 'Medium', attendees: 2000, description: "Festival musik indie lokal." },
  { id: 3, name: 'City Marathon', date: '2026-10-29', category: 'Olahraga', impact: 'High', attendees: 10000, description: "Lari maraton internasional tahunan." },
];

export const initialMyProperties: MyProperty[] = [
  { 
    id: 'prop-1', 
    name: 'Grand Luxury Bali', 
    price: 1250000, 
    rating: 4.8, 
    totalRooms: 50,
    url: 'https://booking.com/grand-luxury-bali',
    competitors: initialCompetitorData 
  }
];

const restrictionsData = [
    { id: 1, type: 'Min Length of Stay', date: '24-26 Okt', reason: 'High Demand Event', status: 'Active' },
    { id: 2, type: 'Closed to Arrival', date: '25 Okt', reason: 'Full House expected', status: 'Active' },
    { id: 3, type: 'Max Discount Limit', date: 'Selalu', reason: 'Protecting ADR Floor', status: 'Active' },
];

const initialCampaignProperties: CampaignProperty[] = [
  { id: 'P01', name: 'Grand Hotel Meru', roomTypes: ['Deluxe', 'Suite'], barRate: 1200000, currentSellingRate: 1450000, currentOccupancy: 85, totalRooms: 100, hasGroupBooking: true, hasOOO: false, competitorRate: 1100000 },
  { id: 'P02', name: 'Villa Bali Sunset', roomTypes: ['1BR Pool'], barRate: 2500000, currentSellingRate: 2800000, currentOccupancy: 45, totalRooms: 20, hasGroupBooking: false, hasOOO: false, competitorRate: 2600000 }
];

const getInitialPricingRecommendations = () => {
  const today = new Date();
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return [
    { 
      date: formatDate(new Date(today.getTime() + 24 * 60 * 60 * 1000)), 
      recommend: 1650000, 
      current: 1500000, 
      marketAvg: 1600000, 
      confidence: 95, 
      status: 'Pending', 
      reason: 'High demand detected due to upcoming events. Competitors have increased rates by 15%.' 
    },
    { 
      date: formatDate(new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000)), 
      recommend: 1580000, 
      current: 1500000, 
      marketAvg: 1550000, 
      confidence: 88, 
      status: 'Pending', 
      reason: 'Occupancy forecast reached 90%. Suggesting rate optimization to maximize RevPAR.' 
    },
    { 
      date: formatDate(new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000)), 
      recommend: 1250000, 
      current: 1100000, 
      marketAvg: 1300000, 
      confidence: 92, 
      status: 'Applied', 
      reason: 'Market trend analysis. Competitive set average at Rp 1.3M.' 
    },
  ];
};

const DEFAULT_CHECKLIST_ITEMS: OtaCheckerItem[] = [
  { id: '1', category: 'Content', item: 'Foto (quality, update, positioning)', dateChecker: '', notes: '', status: false, pic: '', deadline: '' },
  { id: '2', category: 'Content', item: 'Description', dateChecker: '', notes: '', status: false, pic: '', deadline: '' },
  { id: '3', category: 'Content', item: 'Tagging', dateChecker: '', notes: '', status: false, pic: '', deadline: '' },
  { id: '4', category: 'Content', item: 'Amenities', dateChecker: '', notes: '', status: false, pic: '', deadline: '' },
  { id: '5', category: 'Content', item: 'Room naming', dateChecker: '', notes: '', status: false, pic: '', deadline: '' },
  { id: '6', category: 'Promotion', item: 'Campaign aktif', dateChecker: '', notes: '', status: false, pic: '', deadline: '' },
  { id: '7', category: 'Promotion', item: 'Diskon', dateChecker: '', notes: '', status: false, pic: '', deadline: '' },
  { id: '8', category: 'Promotion', item: 'Flash sale', dateChecker: '', notes: '', status: false, pic: '', deadline: '' },
  { id: '9', category: 'Promotion', item: 'ROI promo', dateChecker: '', notes: '', status: false, pic: '', deadline: '' },
];

const pricingRecommendations = getInitialPricingRecommendations();

const recentReviews = [
  { id: 1, guest: 'Budi Santoso', source: 'Booking.com', date: '2 jam yang lalu', rating: 5, text: 'Pelayanan sangat luar biasa, staf ramah dan proses check-in sangat cepat. Kamar bersih dan pemandangan lautnya juara!' },
  { id: 2, guest: 'Santi Wijaya', source: 'Agoda', date: '5 jam yang lalu', rating: 4, text: 'Lokasi strategis dekat dengan pusat perbelanjaan. Sarapannya bervariasi meskipun area kolam renang agak ramai saat weekend.' },
  { id: 3, guest: 'John Doe', source: 'Traveloka', date: 'Kemarin', rating: 3, text: 'AC di kamar 302 kurang dingin, tapi setelah lapor langsung diperbaiki. Secara keseluruhan oke untuk menginap bisnis.' },
];

// Data contoh hanya untuk mode lokal; di mode cloud semua mulai kosong.
const demo = <T,>(items: T[]): T[] => (isCloud ? [] : items);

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
    const [campaignProps, setCampaignProps] = useStickyState<CampaignProperty[]>(demo(initialCampaignProperties), 'revmax_camp_props');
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
    const [newProp, setNewProp] = useState<Partial<CampaignProperty>>({
        name: "",
        barRate: 0,
        currentSellingRate: 0,
        currentOccupancy: 0,
        totalRooms: 0
    });
    const [manualCamp, setManualCamp] = useState<Partial<Campaign>>({
        name: '',
        platform: 'Agoda',
        discountPct: 20,
        extraCommissionPct: 0,
        isStacking: false,
        stackingDiscount: 0,
        stackingName: 'Mobile Rate',
        isStackableWithMember: false,
        isStackableWithMobile: false,
        isStackableWithOther: false,
        pmsTargetOcc: 0,
        pmsTargetArr: 0,
        targetMarket: '',
        platformStrategy: '',
        bookingPeriod: '',
        stayPeriod: '',
        termsConditions: '',
        startDate: '',
        endDate: ''
    });

    // --- INTEGRATION HELPERS ---

    const generateProposalWording = (camp: Campaign) => {
        const subject = `Pengajuan Partisipasi Campaign: ${camp.name} (${camp.platform})`;
        const text = `Yth. Owner,

Kami mengajukan campaign "${camp.name}" melalui channel ${camp.platform}.
Periode: ${camp.period}
Mekanisme: Diskon Utama ${camp.discountPct}% ${camp.isStacking ? `+ Stacking ${camp.stackingName} ${camp.stackingDiscount}%` : ""}.

Tujuan: Meningkatkan occupancy pada low demand period dan bersaing dengan comp-set.
Target Revenue: Proyeksi kenaikan revenue 15-20% melalui peningkatan volume room nights.

Mohon persetujuannya untuk eksekusi di sistem agar tidak kehilangan momentum market.
Terima kasih.`;
        setProposalSubject(subject);
        setProposalText(text);
    };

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
                alert("SIMULASI: isi file belum dibaca. Angka occupancy di sini acak, jangan dipakai untuk keputusan.");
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
                generateProposalWording(extractedCamp); // Integrated: Auto-generate wording
                
                setOcrStatus('done');
                alert("SIMULASI: screenshot belum dibaca AI. Campaign contoh ditambahkan, silakan edit manual.");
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

                try {
                    const prompt = `Analisis performa produksi campaign "${activeCampaign.name}".
                    Data Produksi: ${actualRN} Room Nights, ADR Rp ${actualARR.toLocaleString()}, Total Revenue Rp ${actualRevenue.toLocaleString()}.
                    ROI: ${((actualRevenue / 125000000) * 100).toFixed(1)}%.
                    Target Market: ${activeCampaign.targetMarket || 'General'}.
                    OTA Strategy: ${activeCampaign.platformStrategy || 'Not specified'}.
                    
                    Tugas: Berikan analisa singkat (2-3 kalimat) apakah campaign ini "Worth to Join Again" di masa depan berdasarkan tren target market dan performa net revenue.`;
                    
                    const aiSummaryOutput = await callGeminiAPI(prompt, "You are a Senior Revenue Analyst. Provide a sharp, data-driven assessment.");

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
                        aiSummary: `SIMULASI, angka acak. ${aiSummaryOutput}`
                    };

                    setProductionReports(prev => [newReport, ...prev]);
                    setProdStatus('done');
                } catch (err) {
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
                        aiSummary: "SIMULASI: angka acak, isi file belum dibaca."
                    };
                    setProductionReports(prev => [newReport, ...prev]);
                    setProdStatus('done');
                }
                alert("SIMULASI: isi file belum dibaca. Angka produksi di laporan ini acak.");
            }, 3000);
        }
    };

    const saveManualCampaign = () => {
        if (manualCamp.name && manualCamp.discountPct && manualCamp.startDate && manualCamp.endDate) {
            const newCampaign: Campaign = {
                ...manualCamp,
                id: manualCamp.id || `M${Date.now()}`,
                status: 'Active',
                period: `${manualCamp.startDate} - ${manualCamp.endDate}`
            } as Campaign;

            if (manualCamp.id) {
                setCampaigns(prev => prev.map(c => c.id === manualCamp.id ? newCampaign : c));
            } else {
                setCampaigns(prev => [...prev, newCampaign]);
            }
            
            setActiveCampaign(newCampaign);
            generateProposalWording(newCampaign);

            setShowManualModal(false);
            
            setManualCamp({
                name: '',
                platform: 'Agoda',
                discountPct: 20,
                extraCommissionPct: 0,
                isStacking: false,
                stackingDiscount: 0,
                stackingName: 'Mobile Rate',
                isStackableWithMember: false,
                isStackableWithMobile: false,
                isStackableWithOther: false,
                pmsTargetOcc: 0,
                pmsTargetArr: 0,
                targetMarket: '',
                platformStrategy: '',
                bookingPeriod: '',
                stayPeriod: '',
                termsConditions: '',
                startDate: '',
                endDate: ''
            });
            alert("Campaign '" + newCampaign.name + "' berhasil disimpan dan disinkronkan!");
        } else {
            alert("Mohon lengkapi Nama, Diskon, dan Tanggal Campaign.");
        }
    };

    const runAnalysis = async () => {
        if(!activeCampaign) return;
        setIsProcessing(true);
        
        const processed = campaignProps.map(prop => {
            const barRate = prop.barRate;
            const currentSelling = prop.currentSellingRate;
            const totalInventory = prop.totalRooms || 1;
            
            // Basic Discount from BAR
            let runningPrice = barRate * (1 - (activeCampaign.discountPct / 100));
            
            // Stacking Logic
            if (activeCampaign.isStacking) {
                runningPrice = runningPrice * (1 - ((activeCampaign.stackingDiscount || 0) / 100));
            }
            
            // Member/Mobile Stacking
            if (activeCampaign.isStackableWithMember) runningPrice = runningPrice * 0.90;
            if (activeCampaign.isStackableWithMobile) runningPrice = runningPrice * 0.90;
            
            const campaignPrice = runningPrice;
            const isLowerThanSelling = campaignPrice < currentSelling;
            const priceDiff = currentSelling - campaignPrice;
            
            const totalComm = 0.18 + ((activeCampaign.extraCommissionPct || 0) / 100);
            const finalNett = campaignPrice - (campaignPrice * totalComm);
            
            // Decision Factors
            const occFactor = (prop.currentOccupancy + (activeCampaign.pmsTargetOcc || 0)) / 2;
            const needsVolume = occFactor < 70; 
            
            // Ideal occupancy target (let's say 85%)
            const idealOcc = 85;
            const roomsToFillForIdeal = Math.max(0, Math.round((idealOcc - occFactor) / 100 * totalInventory));
            
            let decision = 'TOLAK';
            let score = 30;
            
            if (isLowerThanSelling && needsVolume) {
                decision = 'JOIN';
                score = 95;
            } else if (isLowerThanSelling && !needsVolume) {
                decision = 'PERTIMBANGKAN';
                score = 65;
            } else if (!isLowerThanSelling) {
                decision = 'TOLAK';
                score = 40;
            }

            return {
                propertyId: prop.id,
                propertyName: prop.name,
                decision,
                score,
                riskLevel: score > 80 ? 'Low' : score > 50 ? 'Medium' : 'High',
                reasons: [
                    `BAR Rp ${barRate.toLocaleString()} - ${activeCampaign.discountPct}% = Rp ${Math.round(campaignPrice).toLocaleString()}`,
                    isLowerThanSelling 
                        ? `Campaign price is Rp ${Math.round(priceDiff).toLocaleString()} CHEAPER than Selling Rate (Rp ${currentSelling.toLocaleString()})` 
                        : `Campaign price is HIGHER than current Selling Rate`,
                    `Current Occ: ${prop.currentOccupancy}% • Target ideal Occ: ${idealOcc}%`,
                    `Needs ${roomsToFillForIdeal} more rooms to reach ${idealOcc}% occupancy`
                ],
                financials: {
                    baseAdr: barRate,
                    finalNettAdr: finalNett,
                    adrDropPct: parseFloat((((barRate - finalNett)/barRate)*100).toFixed(1)),
                    isProfitable: isLowerThanSelling,
                    revenuePotential: finalNett * roomsToFillForIdeal,
                    occupancyUplift: needsVolume ? 25 : 10,
                    targetOcc: activeCampaign.pmsTargetOcc,
                    targetArr: activeCampaign.pmsTargetArr,
                    totalInventory,
                    currentSellingRate: currentSelling,
                    roomsToFillForIdeal
                }
            };
        });

        try {
            const prompt = `Analisis strategis campaign ${activeCampaign.name} (${activeCampaign.discountPct}% off dari BAR). 
            
            Informasi Campaign:
            - Platform: ${activeCampaign.platform}
            - Target Market: ${activeCampaign.targetMarket || 'General'}
            - OTA Strategy Support: ${activeCampaign.platformStrategy || 'N/A'}
            - Terms & Conditions: ${activeCampaign.termsConditions || 'N/A'}
            - PMS Target Occ: ${activeCampaign.pmsTargetOcc || 0}%
            - PMS Target ARR: Rp ${(activeCampaign.pmsTargetArr || 0).toLocaleString()}
            - Booking Period: ${activeCampaign.bookingPeriod || 'N/A'}
            - Stay Period: ${activeCampaign.stayPeriod || 'N/A'}
            
            Data Properti:
            ${campaignProps.map(p => `
            - ${p.name}:
              * Inventory: ${p.totalRooms} Rooms
              * Current BAR: Rp ${p.barRate.toLocaleString()}
              * Current Selling: Rp ${p.currentSellingRate.toLocaleString()}
              * Current Forecast Occ: ${p.currentOccupancy}%
            `).join('\n')}

            Analisa Harga & Volume Properti:
            ${processed.map(p => `
            - ${p.propertyName}:
              * Estimated Campaign Selling Price (Nett-adjusted): Rp ${Math.round(p.financials.finalNettAdr / 0.8).toLocaleString()}
              * Decision: ${p.decision}
              * Price Comparison: Price is ${p.decision === 'JOIN' ? 'Lower' : 'Higher'} than Database Selling Rate
              * Rooms needed for 85% Occ: ${p.financials.roomsToFillForIdeal} rooms.
            `).join('\n')}
            
            Tugas: Sebagai Chief Revenue Officer (CRO), berikan analisa mendalam mengintegrasikan data Campaign dan Properti:
            1. Perhitungan detail BAR - Discount vs Database Selling Rate.
            2. Analisis kesesuaian Target Market (${activeCampaign.targetMarket}) dengan Strategy Support (${activeCampaign.platformStrategy}) dan T&C campaign.
            3. Analisis pencapaian target PMS (Occ: ${activeCampaign.pmsTargetOcc}%, ARR: Rp ${activeCampaign.pmsTargetArr?.toLocaleString()}). Apakah campaign ini membantu mencapai target tersebut?
            4. Kondisi okupansi vs target ideal (85%). Berikan angka spesifik berapa KAMAR LAGI yang harus diisi untuk mencapai okupansi ideal tersebut.
            5. Sarankan strategi tambahan (CRO perspective) yang dibutuhkan untuk memaksimalkan yield dan mengisi sisa kamar.
            
            Format Markdown:
            
            ### 1. Strategic Pricing & PMS Analysis
            (Analisa harga vs selling rate dan perbandingannya dengan target PMS ARR/Occ)
            
            ### 2. Market & Strategy Alignment
            (Analisa Target Market vs Strategy Support OTA dan T&C Campaign)
            
            ### 3. Inventory & Occupancy Target
            (Berapa kamar lagi yang harus diisi untuk menyentuh okupansi ideal 85%)
            
            ### 4. CRO Executive Recommendations
            (Strategi tambahan untuk mencapai target dan optimasi profit)
            
            ### 5. Implementation Action Plan
            * [ ] Item 1
            * [ ] Item 2`;
            
            const aiAdvice = await callGeminiAPI(prompt, "You are a Chief Revenue Officer (CRO) specializing in inventory management and profit optimization.");
            
            const resultsWithAi = processed.map(res => ({
                ...res,
                aiAdvice: aiAdvice
            }));
            setResults(resultsWithAi);
        } catch (error) {
            setResults(processed);
        } finally {
            setIsProcessing(false);
            setSubView('analysis');
        }
    };

    const saveProperty = () => {
        if (newProp.name && newProp.barRate && newProp.currentSellingRate && newProp.totalRooms) {
            if (editingPropId) {
                setCampaignProps(campaignProps.map(p => p.id === editingPropId ? { ...p, ...newProp } as CampaignProperty : p));
            } else {
                const p: CampaignProperty = {
                    id: `P${Date.now()}`,
                    name: newProp.name!,
                    barRate: newProp.barRate!,
                    currentSellingRate: newProp.currentSellingRate!,
                    currentOccupancy: newProp.currentOccupancy || 0,
                    totalRooms: newProp.totalRooms!,
                    hasGroupBooking: false,
                    hasOOO: false,
                    competitorRate: 0,
                    roomTypes: []
                };
                setCampaignProps([...campaignProps, p]);
            }
            setShowAddModal(false);
            setEditingPropId(null);
            setNewProp({
                name: "",
                barRate: 0,
                currentSellingRate: 0,
                currentOccupancy: 0,
                totalRooms: 0
            });
        } else {
            alert("Mohon lengkapi nama properti, BAR rate, harga jual, dan jumlah kamar.");
        }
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
                                        <div className="flex justify-between"><span>BAR Rate:</span> <span className="font-black text-slate-800">Rp {(p.barRate || 0).toLocaleString()}</span></div>
                                        <div className="flex justify-between"><span>Selling Rate:</span> <span className="font-black text-indigo-500">Rp {(p.currentSellingRate || 0).toLocaleString()}</span></div>
                                        <div className="flex justify-between"><span>Total Rooms:</span> <span className="font-black text-slate-600">{p.totalRooms}</span></div>
                                        <div className="pt-2 border-t border-slate-50 mt-2 flex justify-between">
                                            <span className="text-[10px] uppercase font-bold tracking-tighter">PMS Occ:</span>
                                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${p.currentOccupancy > 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'}`}>{p.currentOccupancy}%</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="bg-slate-900 p-8 rounded-[40px] text-white space-y-6">
                            <div className="flex justify-between items-center">
                                <h3 className="font-black flex items-center gap-2 text-lg"><Activity size={20} className="text-pink-400"/> Campaign Database</h3>
                                <div className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{campaigns.length} Active</div>
                            </div>
                            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                {campaigns.map(camp => (
                                    <div key={camp.id} className="p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all group">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h4 className="font-black text-sm">{camp.name}</h4>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase">
                                                    {camp.platform} &bull; {camp.discountPct}% Disc &bull; <span className="text-indigo-400">{camp.targetMarket || 'All Market'}</span>
                                                </p>
                                            </div>
                                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={() => {setManualCamp(camp); setShowManualModal(true)}} className="p-1 text-slate-400 hover:text-white"><Edit size={12}/></button>
                                                <button onClick={() => setCampaigns(campaigns.filter(c => c.id !== camp.id))} className="p-1 text-slate-400 hover:text-rose-500"><Trash2 size={12}/></button>
                                            </div>
                                        </div>
                                        <div className="mt-2 flex items-center justify-between">
                                            <span className="text-[8px] font-black bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded uppercase">{camp.status}</span>
                                            <span className="text-[9px] font-bold text-slate-500">{camp.startDate} - {camp.endDate}</span>
                                        </div>
                                    </div>
                                ))}
                                {campaigns.length === 0 && (
                                    <div className="py-10 text-center opacity-20 flex flex-col items-center">
                                        <History size={32}/>
                                        <p className="text-[10px] font-black uppercase tracking-widest mt-2">No campaigns stored</p>
                                    </div>
                                )}
                            </div>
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
                                    <button onClick={() => setSubView('proposal')} className="px-6 py-4 bg-white border-2 border-pink-100 text-pink-700 rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-pink-50 transition-all flex items-center gap-2"><FileCheck size={16}/> Proposal Owner</button>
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
                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Estimated Nett ADR (After Comm)</p>
                                            <p className="text-sm font-black text-slate-800">Rp {(res.financials.finalNettAdr || 0).toLocaleString()}</p>
                                        </div>
                                        <div className="bg-white/60 p-4 rounded-2xl border border-slate-100">
                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Inventory Strategy</p>
                                            <p className="text-sm font-black text-indigo-600">Fill {res.financials.roomsToFillForIdeal || 0} Rooms</p>
                                        </div>
                                        
                                        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 col-span-2 space-y-3 text-white">
                                            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                                                <div>
                                                    <p className="text-[7px] font-black text-slate-500 uppercase">Calculation (BAR - Disc)</p>
                                                    <p className="text-xs font-black">Rp {Math.round(res.financials.baseAdr * (1 - (activeCampaign?.discountPct || 0)/100)).toLocaleString()}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[7px] font-black text-slate-500 uppercase">Target Fill (to 85%)</p>
                                                    <p className="text-xs font-black">{res.financials.roomsToFillForIdeal} / {res.financials.totalInventory} Rooms</p>
                                                </div>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <div>
                                                    <p className="text-[7px] font-black text-slate-500 uppercase">Database Selling Rate</p>
                                                    <p className="text-xs font-black text-indigo-300">Rp {res.financials.currentSellingRate?.toLocaleString()}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[7px] font-black text-slate-500 uppercase">Price Variance</p>
                                                    <p className={`text-xs font-black ${res.decision === 'JOIN' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                        {res.decision === 'JOIN' ? 'Lower' : 'Higher'} than Selling
                                                    </p>
                                                </div>
                                            </div>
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

                                    {res.aiAdvice && (
                                        <div className="mt-6 pt-6 border-t border-slate-100">
                                            <p className="text-[10px] font-black text-indigo-400 uppercase mb-2 flex items-center gap-1"><Sparkles size={10}/> AI Strategy Advice</p>
                                            <div className="text-xs text-slate-600 leading-relaxed prose prose-slate prose-sm max-w-none">
                                                <ReactMarkdown>{res.aiAdvice}</ReactMarkdown>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* --- VIEW: PROPOSAL --- */}
            {subView === 'proposal' && (
                <div className="max-w-5xl mx-auto animate-fade-in flex flex-col lg:flex-row gap-8">
                    <div className="flex-1 bg-white rounded-[40px] p-10 shadow-2xl border border-slate-100 relative">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                            <div>
                                <h3 className="text-3xl font-black text-slate-800">Draft Pengajuan Owner</h3>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Sistem telah menyiapkan wording berbasis campaign terakhir</p>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => setShowHistory(!showHistory)} className="p-3 bg-slate-50 text-slate-600 rounded-2xl hover:bg-slate-100 transition-all relative">
                                    <History size={20}/>
                                    {proposalHistory.length > 0 && <div className="absolute -top-1 -right-1 w-4 h-4 bg-pink-500 text-white text-[8px] font-black rounded-full flex items-center justify-center">{proposalHistory.length}</div>}
                                </button>
                                <button onClick={optimizeProposal} disabled={isOptimizing} className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg hover:bg-indigo-700 transition-all disabled:opacity-50">
                                    {isOptimizing ? <Loader className="animate-spin" size={16}/> : <Sparkles size={16}/>} Optimize with AI
                                </button>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">Subject Proposal</label>
                                <input 
                                    type="text" 
                                    value={proposalSubject}
                                    onChange={(e) => setProposalSubject(e.target.value)}
                                    placeholder="Input campaign terlebih dahulu untuk generate subject..."
                                    className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-slate-800 font-bold focus:border-indigo-500 outline-none transition-all"
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">Konten Proposal</label>
                                <textarea 
                                    value={proposalText} 
                                    onChange={(e) => setProposalText(e.target.value)}
                                    className="w-full h-96 p-8 bg-slate-50 border-2 border-slate-100 rounded-[32px] text-slate-700 font-medium leading-relaxed focus:border-indigo-500 focus:bg-white transition-all outline-none"
                                    placeholder="Konten akan otomatis muncul setelah campaign baru disimpan..."
                                />
                            </div>
                        </div>

                        <div className="flex gap-4 mt-10 pt-8 border-t border-slate-50">
                            <button onClick={saveProposalToHistory} className="px-6 py-5 bg-indigo-50 text-indigo-700 rounded-[24px] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-indigo-100 transition-all"><Bookmark size={18}/> Simpan Ke History</button>
                            <button onClick={() => {navigator.clipboard.writeText(`Subject: ${proposalSubject}\n\n${proposalText}`); alert("Tersalin!")}} className="flex-1 py-5 bg-slate-900 text-white rounded-[24px] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-800 transition-all"><Copy size={18}/> Copy Subject & Body</button>
                            <button onClick={() => setSubView('input')} className="py-5 px-8 bg-slate-100 text-slate-500 rounded-[24px] font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all">Back</button>
                        </div>
                    </div>

                    {showHistory && (
                        <div className="w-full lg:w-80 bg-white rounded-[40px] p-8 shadow-2xl border border-slate-100 animate-fade-in flex flex-col">
                            <h4 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2"><History size={20} className="text-indigo-600"/> History</h4>
                            <div className="space-y-4 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">
                                {proposalHistory.length === 0 ? (
                                    <div className="text-center py-20 text-slate-300">
                                        <History size={48} className="mx-auto mb-3 opacity-20"/>
                                        <p className="text-[10px] font-black uppercase">Belum ada history</p>
                                    </div>
                                ) : (
                                    proposalHistory.map((item) => (
                                        <div key={item.id} onClick={() => {setProposalSubject(item.subject); setProposalText(item.text); setShowHistory(false);}} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-200 cursor-pointer transition-all">
                                            <h5 className="text-xs font-black text-slate-800 line-clamp-2">{item.subject}</h5>
                                            <p className="text-[9px] text-slate-400 font-bold uppercase mt-2">{item.date}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* --- VIEW: PRODUCTION REPORT --- */}
            {subView === 'report' && (
                <div className="space-y-8 animate-fade-in-up">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-1 space-y-6">
                            <div className="bg-white rounded-[40px] p-8 border border-slate-100 shadow-xl relative overflow-hidden group">
                                <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2"><Plus size={20} className="text-indigo-600"/> Upload Production</h3>
                                <div className="mb-4 bg-amber-50 rounded-2xl p-4 border border-amber-100">
                                    <p className="text-[9px] font-black text-amber-700 uppercase mb-2 flex items-center gap-1"><Info size={10}/> Data Required (MM Report):</p>
                                    <ul className="text-[9px] font-bold text-amber-600 space-y-1">
                                        <li>• Actual Room Nights & ADR</li>
                                        <li>• Market Share Index (optional)</li>
                                        <li>• Source Market Breakdown</li>
                                        <li>• Net ROI after commission & tax</li>
                                    </ul>
                                </div>
                                <div onClick={() => prodInputRef.current?.click()} className="cursor-pointer bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] p-10 flex flex-col items-center justify-center text-center hover:border-indigo-500 transition-all">
                                    <input type="file" ref={prodInputRef} hidden accept=".xlsx,.xls,.pdf,image/*" onChange={handleProductionUpload}/>
                                    <div className="w-16 h-16 bg-white text-indigo-600 rounded-3xl flex items-center justify-center mb-4 shadow-sm"><UploadCloud size={32}/></div>
                                    <h4 className="font-black text-slate-800 uppercase text-[10px] tracking-widest">Pilih Laporan Hasil</h4>
                                    <p className="text-[8px] text-slate-400 font-bold mt-2 italic">Support: PDF, Excel, Screenshots</p>
                                </div>
                            </div>

                            <div className="bg-white rounded-[40px] p-8 border border-slate-100 shadow-xl space-y-4">
                                <h3 className="text-xl font-black text-slate-800 mb-2 flex items-center gap-2 font-black tracking-tight"><ClipboardList size={20} className="text-indigo-600"/> Manual Output Result</h3>
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-[8px] font-black text-slate-400 uppercase mb-1 block tracking-widest">Actual Room Nights</label>
                                            <input type="number" id="manual_rn" className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500"/>
                                        </div>
                                        <div>
                                            <label className="text-[8px] font-black text-slate-400 uppercase mb-1 block tracking-widest">Actual Revenue (Rp)</label>
                                            <input type="number" id="manual_rev" className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500"/>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={async () => {
                                            if(!activeCampaign) return alert("Pilih campaign dulu");
                                            const rn = Number((document.getElementById('manual_rn') as HTMLInputElement).value);
                                            const rev = Number((document.getElementById('manual_rev') as HTMLInputElement).value);
                                            if(!rn || !rev) return alert("Isi RN dan Revenue");
                                            
                                            setProdStatus('loading');
                                            const arr = rev / rn;
                                            
                                            try {
                                                const prompt = `Analisis performa produksi campaign "${activeCampaign.name}".
                                                Data Produksi (Manual): ${rn} Room Nights, Total Revenue Rp ${rev.toLocaleString()}.
                                                Target Market: ${activeCampaign.targetMarket || 'General'}.
                                                OTA Strategy: ${activeCampaign.platformStrategy || 'Not specified'}.
                                                
                                                Tugas: Berikan analisa singkat apakah campaign ini "Worth to Join Again" di masa depan.`;
                                                
                                                let aiSummaryOutput = "Analisa AI belum tersedia.";
                                                let aiFailed = false;
                                                try {
                                                    aiSummaryOutput = await callGeminiAPI(prompt, "You are a Senior Revenue Analyst.");
                                                } catch {
                                                    aiFailed = true;
                                                }

                                                const newReport: ProductionReport = {
                                                    campaignName: activeCampaign.name,
                                                    period: activeCampaign.period || 'N/A',
                                                    metrics: {
                                                        roomNights: { target: 100, actual: rn },
                                                        adr: { target: 1250000, actual: arr },
                                                        revenue: { target: 125000000, actual: rev }
                                                    },
                                                    roi: (rev / 125000000) * 100,
                                                    verdict: rn > 100 ? 'SUCCESS' : 'WARNING',
                                                    aiSummary: aiSummaryOutput
                                                };
                                                setProductionReports(prev => [newReport, ...prev]);
                                                setProdStatus('done');
                                                alert(aiFailed ? "Laporan tersimpan, tapi analisa AI gagal dibuat." : "Laporan tersimpan.");
                                            } catch (err) {
                                                setProdStatus('done');
                                                alert("Laporan gagal disimpan.");
                                            }
                                        }}
                                        className="w-full py-4 bg-slate-900 text-white rounded-[24px] font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2 shadow-xl"
                                    >
                                        <Sparkles size={16}/> Analyze Manual Results
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className="lg:col-span-2">
                            {productionReports.length === 0 ? (
                                <div className="bg-white h-[400px] rounded-[48px] border border-slate-100 flex flex-col items-center justify-center">
                                    <BarChart3 size={48} className="text-slate-200 mb-4"/>
                                    <p className="text-slate-400 font-black uppercase text-xs tracking-widest">Belum ada laporan produksi</p>
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    {productionReports.map((report, idx) => (
                                        <div key={idx} className="bg-white rounded-[40px] p-8 border border-slate-100 shadow-xl border-l-8 border-l-indigo-600">
                                            <div className="flex justify-between items-start mb-6">
                                                <div>
                                                    <Badge type={report.verdict === 'SUCCESS' ? 'low' : 'medium'} text={report.verdict} />
                                                    <h3 className="text-2xl font-black text-slate-800 mt-2">{report.campaignName}</h3>
                                                </div>
                                                <div className="text-right"><p className="text-[10px] font-black text-slate-400">ROI</p><p className="text-3xl font-black text-indigo-600">{report.roi.toFixed(1)}%</p></div>
                                            </div>
                                            <div className="grid grid-cols-3 gap-4 p-4 bg-slate-50 rounded-3xl">
                                                <div><p className="text-[8px] font-black text-slate-400 uppercase">Room Nights</p><p className="font-black">{report.metrics.roomNights.actual}</p></div>
                                                <div><p className="text-[8px] font-black text-slate-400 uppercase">ARR</p><p className="font-black">Rp {(report.metrics.adr.actual || 0).toLocaleString()}</p></div>
                                                <div><p className="text-[8px] font-black text-slate-400 uppercase">Total Rev</p><p className="font-black">Rp {(report.metrics.revenue.actual/1000000).toFixed(1)}M</p></div>
                                            </div>
                                            <div className="mt-6 bg-indigo-50/50 p-6 rounded-[32px] border border-indigo-100">
                                                <p className="text-[10px] font-black text-indigo-400 uppercase mb-3 flex items-center gap-1"><Sparkles size={10}/> AI Performance Review</p>
                                                <div className="text-xs font-bold text-slate-600 leading-relaxed prose prose-slate prose-sm max-w-none italic">
                                                    <ReactMarkdown>{report.aiSummary}</ReactMarkdown>
                                                </div>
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
                                <div><label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">BAR Rate</label><input type="number" value={newProp.barRate || ""} onChange={(e)=>setNewProp({...newProp, barRate: Number(e.target.value)})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none transition-all" placeholder="Rp"/></div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">Selling Rate</label><input type="number" value={newProp.currentSellingRate || ""} onChange={(e)=>setNewProp({...newProp, currentSellingRate: Number(e.target.value)})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none transition-all" placeholder="Rp"/></div>
                            </div>
                            <div className="grid grid-cols-2 gap-6">
                                <div><label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">Forecast Occ %</label><input type="number" value={newProp.currentOccupancy || ""} onChange={(e)=>setNewProp({...newProp, currentOccupancy: Number(e.target.value)})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none transition-all" placeholder="%"/></div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">Total Rooms</label><input type="number" value={newProp.totalRooms || ""} onChange={(e)=>setNewProp({...newProp, totalRooms: Number(e.target.value)})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none transition-all" placeholder="Ex: 50"/></div>
                            </div>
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
                                    <select value={manualCamp.platform} onChange={(e)=>setManualCamp({...manualCamp, platform: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none">
                                        <option>Agoda</option><option>Booking.com</option><option>Traveloka</option><option>Expedia</option><option>Tiket.com</option><option>Trip.com</option><option>Direct Web</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Campaign Name</label>
                                    <input type="text" placeholder="Ex: EPIC Sale 2025" value={manualCamp.name || ''} onChange={(e)=>setManualCamp({...manualCamp, name: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none"/>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-indigo-50/30 p-4 rounded-[28px] border border-indigo-50">
                                        <label className="text-[9px] font-black text-indigo-400 uppercase mb-2 block text-center">Base Disc (%)</label>
                                        <input type="number" value={manualCamp.discountPct || 0} onChange={(e)=>setManualCamp({...manualCamp, discountPct: Number(e.target.value) || 0})} className="w-full bg-transparent font-black text-slate-800 text-2xl text-center border-none focus:ring-0 outline-none"/>
                                    </div>
                                    <div className="bg-purple-50/30 p-4 rounded-[28px] border border-purple-50">
                                        <label className="text-[9px] font-black text-purple-400 uppercase mb-2 block text-center">Comm Gap (%)</label>
                                        <input type="number" value={manualCamp.extraCommissionPct || 0} onChange={(e)=>setManualCamp({...manualCamp, extraCommissionPct: Number(e.target.value) || 0})} className="w-full bg-transparent font-black text-slate-800 text-2xl text-center border-none focus:ring-0 outline-none"/>
                                    </div>
                                </div>
                                <div className="p-6 bg-slate-900 rounded-[32px] text-white">
                                    <h5 className="text-[10px] font-black uppercase tracking-widest mb-4 flex items-center gap-2"><Activity size={12}/> PMS Report Input (Target)</h5>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-[8px] font-black text-slate-400 uppercase mb-1 block">Target Occ (%)</label>
                                            <input type="number" value={manualCamp.pmsTargetOcc || 0} onChange={(e)=>setManualCamp({...manualCamp, pmsTargetOcc: Number(e.target.value) || 0})} className="w-full bg-white/10 border-none rounded-xl p-3 text-sm font-black outline-none focus:bg-white/20"/>
                                        </div>
                                        <div>
                                            <label className="text-[8px] font-black text-slate-400 uppercase mb-1 block">Target ARR (Rp)</label>
                                            <input type="number" value={manualCamp.pmsTargetArr || 0} onChange={(e)=>setManualCamp({...manualCamp, pmsTargetArr: Number(e.target.value) || 0})} className="w-full bg-white/10 border-none rounded-xl p-3 text-sm font-black outline-none focus:bg-white/20"/>
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Booking Period (Ex: 1-15 Oct)</label>
                                        <input type="text" placeholder="Ex: 1-30 Nov 2025" value={manualCamp.bookingPeriod || ''} onChange={(e)=>setManualCamp({...manualCamp, bookingPeriod: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none"/>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Stay Period (Ex: Dec 2025)</label>
                                        <input type="text" placeholder="Ex: 1 Dec - 31 Jan 2026" value={manualCamp.stayPeriod || ''} onChange={(e)=>setManualCamp({...manualCamp, stayPeriod: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none"/>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Target Market (EX: China, Domestic, Solo)</label>
                                        <div className="relative">
                                            <Target size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>
                                            <input type="text" placeholder="Ex: Family - China Tier 1" value={manualCamp.targetMarket || ''} onChange={(e)=>setManualCamp({...manualCamp, targetMarket: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 pl-12 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none"/>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">OTA Strategy & Support (IG, Banner, Airport)</label>
                                        <div className="relative">
                                            <Globe size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>
                                            <input type="text" placeholder="Ex: IG Ads, Offline Banner at Airport" value={manualCamp.platformStrategy || ''} onChange={(e)=>setManualCamp({...manualCamp, platformStrategy: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 pl-12 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none"/>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-6">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Start Date</label>
                                        <input type="date" value={manualCamp.startDate} onChange={(e)=>setManualCamp({...manualCamp, startDate: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none cursor-pointer"/>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">End Date</label>
                                        <input type="date" value={manualCamp.endDate} onChange={(e)=>setManualCamp({...manualCamp, endDate: e.target.value})} className="w-full border-2 border-slate-50 bg-slate-50 p-4 rounded-3xl font-black text-slate-800 focus:border-indigo-500 outline-none cursor-pointer"/>
                                    </div>
                                </div>
                                <div className="bg-slate-50 p-6 rounded-[36px] border border-slate-100 space-y-4">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Campaign Stacking Logic</label>
                                    
                                    <div className="flex items-center justify-between p-3 bg-white rounded-2xl border border-slate-100">
                                        <div className="flex items-center gap-3">
                                            <input type="checkbox" id="memberStack" checked={manualCamp.isStackableWithMember} onChange={(e)=>setManualCamp({...manualCamp, isStackableWithMember: e.target.checked})} className="w-5 h-5 accent-indigo-600 rounded-md"/>
                                            <label htmlFor="memberStack" className="text-[10px] font-black text-slate-600 uppercase">Stack Member Rate</label>
                                        </div>
                                        <span className="text-[8px] font-bold text-slate-400 italic">~ 10% Extra</span>
                                    </div>

                                    <div className="flex items-center justify-between p-3 bg-white rounded-2xl border border-slate-100">
                                        <div className="flex items-center gap-3">
                                            <input type="checkbox" id="mobileStack" checked={manualCamp.isStackableWithMobile} onChange={(e)=>setManualCamp({...manualCamp, isStackableWithMobile: e.target.checked})} className="w-5 h-5 accent-pink-600 rounded-md"/>
                                            <label htmlFor="mobileStack" className="text-[10px] font-black text-slate-600 uppercase">Stack Mobile Rate</label>
                                        </div>
                                        <span className="text-[8px] font-bold text-slate-400 italic">~ 10% Extra</span>
                                    </div>

                                    <div className="pt-2 border-t border-slate-200">
                                        <div className="flex items-center gap-3 mb-3">
                                            <input type="checkbox" id="otherStack" checked={manualCamp.isStacking} onChange={(e)=>setManualCamp({...manualCamp, isStacking: e.target.checked})} className="w-5 h-5 accent-orange-600 rounded-md"/>
                                            <label htmlFor="otherStack" className="text-[10px] font-black text-slate-600 uppercase">Custom Stack Promo</label>
                                        </div>
                                        {manualCamp.isStacking && (
                                            <div className="animate-fade-in space-y-3">
                                                <input type="text" placeholder="Promo Name (e.g. Genius)" value={manualCamp.stackingName} onChange={(e)=>setManualCamp({...manualCamp, stackingName: e.target.value})} className="w-full bg-white border border-slate-200 rounded-xl p-3 font-black text-slate-700 text-[10px] outline-none"/>
                                                <div className="flex items-center gap-2">
                                                    <label className="text-[8px] font-black text-orange-400 uppercase">Discount (%)</label>
                                                    <input type="number" value={manualCamp.stackingDiscount} onChange={(e)=>setManualCamp({...manualCamp, stackingDiscount: parseInt(e.target.value)})} className="w-full bg-white border border-slate-200 rounded-xl p-3 font-black text-slate-800 text-center text-xs outline-none"/>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="pt-4 border-t border-slate-100 mt-4">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block flex items-center gap-2 underline underline-offset-4 decoration-indigo-200">
                                            <FileText size={12}/> Campaign Terms & Conditions (T&C)
                                        </label>
                                        <textarea 
                                            placeholder="Ex: Min 10 bookings get 1 night free, Book 3 Pay 2, etc..." 
                                            value={manualCamp.termsConditions || ''} 
                                            onChange={(e)=>setManualCamp({...manualCamp, termsConditions: e.target.value})} 
                                            className="w-full border-2 border-slate-50 bg-slate-50 p-6 rounded-[32px] font-bold text-slate-600 text-[11px] focus:border-indigo-500 outline-none h-32 transition-all shadow-inner"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-4 mt-12">
                            <button onClick={()=>setShowManualModal(false)} className="flex-1 py-5 bg-slate-50 text-slate-400 rounded-[32px] font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-all">Cancel</button>
                            <button onClick={saveManualCampaign} className="flex-1 py-5 bg-pink-600 text-white rounded-[32px] font-black text-xs uppercase tracking-widest hover:bg-pink-700 shadow-2xl transition-all flex items-center justify-center gap-2">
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
  const [activeTab, setActiveTab] = useStickyState('dashboard', 'revmax_active_tab');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  const profile = useProfile();
  const [myProperties, setMyProperties] = useProperties();
  const [activePropertyId, setActivePropertyId] = useActivePropertyId();

  const activeProperty = myProperties.find(p => p.id === activePropertyId) || myProperties[0];
  const competitors = activeProperty.competitors;
  const setCompetitors: React.Dispatch<React.SetStateAction<Competitor[]>> = (next) => {
    setMyProperties(prev => prev.map(p => p.id === activePropertyId
      ? { ...p, competitors: typeof next === 'function' ? next(p.competitors) : next }
      : p));
  };

  // Forecast asli dari CSV yang diimpor; sebelum ada, pakai data contoh yang diberi label.
  const [importedForecast, setImportedForecast] = useStickyState<ForecastDay[]>([], 'revmax_forecast_v1');
  const isSampleForecast = importedForecast.length === 0;
  const avgCompetitorPrice = competitors.length > 0
    ? Math.round(competitors.reduce((acc, c) => acc + c.price, 0) / competitors.length)
    : 0;
  const forecastData = (isSampleForecast ? sampleForecast() : importedForecast).map(d => ({
    ...d,
    ourPrice: activeProperty.price,
    competitorPrice: avgCompetitorPrice
  }));
  const kpi = {
    occ: forecastData.reduce((acc, d) => acc + d.occupancy, 0) / forecastData.length,
    adr: forecastData.reduce((acc, d) => acc + d.adr, 0) / forecastData.length,
  };
  const kpiText = `${isSampleForecast ? 'DATA CONTOH (belum ada forecast asli, sebutkan ini di jawaban): ' : ''}Occupancy ${kpi.occ.toFixed(1)}%, ADR Rp ${Math.round(kpi.adr).toLocaleString('id-ID')}, RevPAR Rp ${Math.round(kpi.adr * kpi.occ / 100).toLocaleString('id-ID')}, harga kita Rp ${activeProperty.price.toLocaleString('id-ID')}, rata-rata kompetitor Rp ${avgCompetitorPrice.toLocaleString('id-ID')}`;
  const [eventsData, setEventsData] = useStickyState<EventData[]>(demo(initialEventsData), 'revmax_events_v2');
  const [selectedArea, setSelectedArea] = useStickyState<string>('Bali', 'revmax_selected_area');
  const [isEventsLoading, setIsEventsLoading] = useState(false);

  const fetchEventsFromAI = async () => {
    setIsEventsLoading(true);
    try {
      const prompt = `Cari dan berikan daftar event terupdate di ${selectedArea} untuk tahun 2026 yang relevan bagi hotel "${activeProperty.name}". 
      
      Tugas:
      1. Sertakan SEMUA Public Holiday resmi di Indonesia untuk tahun 2026.
      2. Sertakan event lokal, festival, konser, dan hari raya besar (Lebaran, Natal, Nyepi, dll).
      3. Sertakan event olahraga tahunan (Annual Sporting Events). 
         CATATAN KHUSUS (GROUND TRUTH): Untuk Bali/Gianyar, "Maybank Marathon 2026" diadakan pada 21-23 Agustus 2026. Pastikan tanggal ini presisi.
      4. Sertakan event berskala INTERNASIONAL (International Scale Events) seperti konferensi G20/ASEAN, festival musik internasional, dan event MICE.
      5. Sertakan event atau holiday dari wilayah APAC (Asia-Pacific) dan ASEAN (misal: Golden Week, Australian School Holiday).
      6. Berikan estimasi jumlah pengunjung (attendees) dan tingkat dampak (impact: High, Medium, Low).
      
      PENTING:
      - Gunakan tanggal yang valid di tahun 2026.
      - INFORMASI HARUS PRESISI (EXACT DATES) untuk kebutuhan setup harga (surcharge).
      - Jika event berlangsung beberapa hari (Running Dates), gunakan tanggal MULAI (Start Date) pada kolom 'date' dan jelaskan rentang lengkapnya di 'description'.
      - Prioritaskan event yang sudah dikonfirmasi atau historis di bulan yang sama.`;
      
      const schema = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.NUMBER },
            name: { type: Type.STRING },
            date: { type: Type.STRING, description: "Format YYYY-MM-DD" },
            category: { type: Type.STRING },
            impact: { type: Type.STRING, enum: ["High", "Medium", "Low"] },
            attendees: { type: Type.NUMBER },
            description: { type: Type.STRING }
          },
          required: ["id", "name", "date", "category", "impact", "attendees", "description"]
        }
      };

      const data = await callGeminiJSON(prompt, schema, "You are a Market Intelligence Expert. Return only valid JSON array of events.");
      if (Array.isArray(data)) {
        setEventsData(data);
      }
    } catch (error) {
      console.error("Failed to fetch events:", error);
      alert("Gagal mengambil data event terbaru.");
    } finally {
      setIsEventsLoading(false);
    }
  };

  // AI Assistant States
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  const [aiChatMessages, setAiChatMessages] = useStickyState<{role: 'user' | 'ai', text: string}[]>([
    { role: 'ai', text: "Halo! Saya NICO REV AI Assistant. Ada yang bisa saya bantu dengan strategi revenue hotel Anda hari ini?" }
  ], 'revmax_chat_history');
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Dashboard AI States
  const [dashboardInsight, setDashboardInsight] = useStickyState<string>("", 'revmax_dashboard_insight');
  const [isInsightLoading, setIsInsightLoading] = useState(false);

  // Pricing AI States
  const [aiRecommendations, setAiRecommendations] = useStickyState<any[]>(demo(pricingRecommendations), 'revmax_ai_recs_v3');
  const [isRecsLoading, setIsRecsLoading] = useState(false);
  const [barRate, setBarRate] = useStickyState<number>(activeProperty.price, 'revmax_bar_rate');
  const [activePromotions, setActivePromotions] = useStickyState<any[]>(isCloud ? [] : [
    { id: 1, name: 'Early Bird', discount: 15, type: 'Percentage', status: 'Active' },
    { id: 2, name: 'Last Minute', discount: 10, type: 'Percentage', status: 'Active' }
  ], 'revmax_active_promotions');
  const [parityAnalysis, setParityAnalysis] = useStickyState<string>("", 'revmax_parity_analysis');
  const [isParityLoading, setIsParityLoading] = useState(false);

  // Reviews AI States
  const [reviews, setReviews] = useStickyState<any[]>(demo(recentReviews), 'revmax_reviews_data');
  const [isReviewsSyncing, setIsReviewsSyncing] = useState(false);
  const [reviewResponses, setReviewResponses] = useStickyState<Record<number, string>>({}, 'revmax_review_responses');
  const [isReviewLoading, setIsReviewLoading] = useState<Record<number, boolean>>({});
  const [reputationScore, setReputationScore] = useStickyState<number>(isCloud ? 0 : 4.8, 'revmax_reputation_score');
  const [guestMood, setGuestMood] = useStickyState<number>(isCloud ? 0 : 92, 'revmax_guest_mood');

  // OTA Analysis States
  const [otaAnalyses, setOtaAnalyses] = useStickyState<OTAAnalysis[]>([], 'revmax_ota_analyses');
  const [otaCheckerData, setOtaCheckerData] = useStickyState<OtaCheckerPlatform[]>([
    { platform: 'Booking.com', items: DEFAULT_CHECKLIST_ITEMS },
    { platform: 'Agoda', items: DEFAULT_CHECKLIST_ITEMS },
    { platform: 'Traveloka', items: DEFAULT_CHECKLIST_ITEMS },
    { platform: 'Expedia', items: DEFAULT_CHECKLIST_ITEMS },
    { platform: 'Trip.com', items: DEFAULT_CHECKLIST_ITEMS },
    { platform: 'Tiket.com', items: DEFAULT_CHECKLIST_ITEMS },
  ], 'revmax_ota_checker_data_v1');
  const [otaCheckerHistory, setOtaCheckerHistory] = useStickyState<OtaCheckerHistory[]>([], 'revmax_ota_checker_history_v1');
  const [propertyRulesNotes, setPropertyRulesNotes] = useStickyState<PropertyRuleNote[]>([], 'revmax_property_rules_notes');
  
  const [sopData, setSopData] = useStickyState<any[]>(INITIAL_SOPS, 'revmax_sop_data_v2');
  const [activeSopId, setActiveSopId] = useState<string | null>(null);
  const [isOtaLoading, setIsOtaLoading] = useState(false);
  const [otaUrls, setOtaUrls] = useState<Record<string, string>>({
    booking: "",
    expedia: "",
    agoda: "",
    traveloka: "",
    tiket: "",
    trip: "",
    website: ""
  });

  const analyzeOtaFrontPage = async () => {
    const activeUrls = Object.entries(otaUrls).filter(([_, url]) => typeof url === 'string' && url.trim() !== "");
    if (activeUrls.length === 0) {
      alert("Masukkan setidaknya satu link OTA untuk melakukan analisa.");
      return;
    }
    setIsOtaLoading(true);
    try {
      const prompt = `Simulasikan analisa front page OTA untuk hotel "${activeProperty.name}". 
      Link yang diberikan:
      ${activeUrls.map(([platform, url]) => `- ${platform}: ${url}`).join('\n')}
      
      Tugas:
      1. Berikan analisa mendalam untuk platform yang ada (Content, Visuals, Facilities, Description). 
         Jika hanya satu platform yang diberikan, lakukan audit mendalam untuk platform tersebut saja.
      2. Berikan Comparison Summary: Jika ada lebih dari satu platform, bandingkan platform tersebut. 
         Jika hanya satu, berikan rangkuman status saat ini dan area mana yang butuh improvement secara umum untuk konsistensi OTA.
      3. Strategic Improvement Ideas: Berikan ide taktis untuk meningkatkan konversi.
      
      Kembalikan data dalam format JSON object.`;

      const schema = {
        type: Type.OBJECT,
        properties: {
          platformAnalyses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                platform: { type: Type.STRING },
                url: { type: Type.STRING },
                content: { type: Type.STRING },
                visuals: { type: Type.STRING },
                facilities: { type: Type.STRING },
                description: { type: Type.STRING }
              },
              required: ["platform", "url", "content", "visuals", "facilities", "description"]
            }
          },
          comparisonSummary: { type: Type.STRING },
          strategicIdeas: { type: Type.STRING }
        },
        required: ["platformAnalyses", "comparisonSummary", "strategicIdeas"]
      };

      const result = await callGeminiJSON(prompt, schema, "You are an OTA Optimization & Channel Management Expert.");
      
      const newAnalysis: OTAAnalysis = {
        id: Date.now().toString(),
        propertyId: activePropertyId,
        propertyName: activeProperty.name,
        analysisDate: new Date().toLocaleString('id-ID'),
        ...result
      };

      setOtaAnalyses(prev => [newAnalysis, ...prev]);
      setOtaUrls({
        booking: "",
        expedia: "",
        agoda: "",
        traveloka: "",
        tiket: "",
        trip: "",
        website: ""
      });
      alert("Analisa Multi-OTA berhasil dibuat dan disimpan otomatis.");
    } catch (error) {
      console.error(error);
      alert("Gagal melakukan analisa OTA.");
    } finally {
      setIsOtaLoading(false);
    }
  };

  const deleteOtaAnalysis = (id: string) => {
    setOtaAnalyses(prev => prev.filter(a => a.id !== id));
  };

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isAiChatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [aiChatMessages, isAiChatOpen]);

  const handleSendChat = async () => {
    if (!chatInput.trim()) return;
    const userMsg = { role: 'user' as const, text: chatInput };
    setAiChatMessages(prev => [...prev, userMsg]);
    setChatInput("");
    setIsChatLoading(true);

    try {
      const context = `
        Hotel: ${activeProperty.name}, ${activeProperty.totalRooms} kamar.
        KPI: ${kpiText}.
        Events: ${JSON.stringify(eventsData.slice(0, 5).map(e => ({ name: e.name, date: e.date })))}.
      `;
      const response = await callGeminiAPI(chatInput, `You are NICO REV AI Assistant, a professional hotel revenue management expert. Use this context: ${context}. Keep answers concise and strategic.`);
      setAiChatMessages(prev => [...prev, { role: 'ai', text: response }]);
    } catch (error) {
      setAiChatMessages(prev => [...prev, { role: 'ai', text: "Maaf, saya mengalami gangguan teknis saat menghubungi otak AI saya." }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const generateDashboardInsight = async () => {
    setIsInsightLoading(true);
    try {
      const prompt = `Analisis data KPI untuk hotel "${activeProperty.name}": ${kpiText}. Berikan 3 poin insight strategis singkat dan tajam dalam bahasa Indonesia.`;
      const insight = await callGeminiAPI(prompt, "You are a Senior Revenue Manager AI specializing in luxury resorts.");
      setDashboardInsight(insight);
    } catch (error) {
      alert(`Gagal memuat insight AI. Pastikan koneksi internet stabil. (${(error as Error).message})`);
    } finally {
      setIsInsightLoading(false);
    }
  };

  const generateAiRecommendations = async () => {
    setIsRecsLoading(true);
    try {
      const schema = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            date: { type: Type.STRING },
            recommend: { type: Type.NUMBER },
            current: { type: Type.NUMBER },
            marketAvg: { type: Type.NUMBER, description: "Average market price for this date" },
            confidence: { type: Type.NUMBER, description: "AI confidence score from 0 to 100" },
            status: { type: Type.STRING },
            reason: { type: Type.STRING }
          },
          required: ["date", "recommend", "current", "marketAvg", "confidence", "status", "reason"]
        }
      };
      const prompt = `Berdasarkan data event mendatang: ${JSON.stringify(eventsData.slice(0, 5))} 
      dan promosi yang sedang aktif (Saved OTA Setups): ${JSON.stringify(activePromotions)}.
      
      Hotel: "${activeProperty.name}"
      BAR Saat Ini: Rp ${barRate.toLocaleString()}
      
      Tugas:
      1. Identifikasi tanggal-tanggal event yang beririsan dengan "Stay Period" dari promosi yang aktif.
      2. Hasilkan 3 rekomendasi optimasi harga (AI Rate) untuk tanggal-tanggal tersebut.
      3. AI harus mempertimbangkan:
         - Demand dari event (tinggi/rendah).
         - Efektivitas promo yang berjalan pada periode tersebut (Stay Period).
         - Pastikan harga rekomendasi (AI Optimal) sudah memperhitungkan layering promo agar Nett tetap sehat.
      
      Gunakan format tanggal saat ini (tahun 2026). Sertakan marketAvg dan confidence score.`;
      const recs = await callGeminiJSON(prompt, schema, "Generate pricing recommendations based on upcoming events.");
      setAiRecommendations(recs);
    } catch (error) {
      console.error(error);
      alert("Gagal generate rekomendasi AI.");
    } finally {
      setIsRecsLoading(false);
    }
  };

  const analyzePricingParity = async () => {
    if (!otaUrls.booking) {
      alert("Silakan masukkan link Booking.com di tab OTA Analysis terlebih dahulu.");
      return;
    }
    setIsParityLoading(true);
    try {
      const prompt = `Analisis paritas harga untuk hotel "${activeProperty.name}".
      BAR Rate (Internal): Rp ${barRate.toLocaleString()}
      Booking.com Link: ${otaUrls.booking}
      Active Promotions: ${JSON.stringify(activePromotions)}
      Competitors: ${JSON.stringify(competitors.map(c => ({ name: c.name, price: c.price })))}
      
      Tugas:
      1. Simulasikan pengecekan harga real-time di Booking.com (berdasarkan link).
      2. Bandingkan BAR Rate internal dengan harga yang tampil di Booking.com.
      3. Analisis apakah promosi yang berjalan (Early Bird, Last Minute, dll) sudah kompetitif dibandingkan dengan harga kompetitor.
      4. Berikan rekomendasi apakah perlu penyesuaian BAR atau penambahan/perubahan skema promosi.
      
      Berikan hasil analisa dalam bahasa Indonesia yang profesional.`;
      
      const response = await callGeminiAPI(prompt, "You are a Senior Revenue Management & Distribution Expert.");
      setParityAnalysis(response);
    } catch (error) {
      alert(`Gagal melakukan analisa paritas. Silakan coba lagi. (${(error as Error).message})`);
    } finally {
      setIsParityLoading(false);
    }
  };

  const draftReviewResponse = async (reviewId: number, reviewText: string) => {
    setIsReviewLoading(prev => ({ ...prev, [reviewId]: true }));
    try {
      const prompt = `Berikan draf balasan profesional, personal, dan ramah mewakili hotel "${activeProperty.name}" untuk ulasan tamu berikut: "${reviewText}". Gunakan bahasa Indonesia yang elegan.`;
      const response = await callGeminiAPI(prompt, "You are a Professional Hotel Guest Relations AI at a luxury resort.");
      setReviewResponses(prev => ({ ...prev, [reviewId]: response }));
    } catch (error) {
      alert("Gagal membuat draf balasan AI.");
    } finally {
      setIsReviewLoading(prev => ({ ...prev, [reviewId]: false }));
    }
  };

  const fetchRealtimeReviews = async () => {
    const activeUrls = Object.entries(otaUrls).filter(([_, url]) => typeof url === 'string' && url.trim() !== "");
    if (activeUrls.length === 0) {
      alert("Silakan masukkan setidaknya satu link OTA di tab OTA Analysis untuk sinkronisasi ulasan.");
      return;
    }
    setIsReviewsSyncing(true);
    try {
      const prompt = `Simulasikan pengambilan ulasan tamu terbaru secara real-time untuk hotel "${activeProperty.name}" dari link berikut:
      ${activeUrls.map(([platform, url]) => `- ${platform}: ${url}`).join('\n')}
      
      Tugas:
      Hasilkan 5 ulasan tamu terbaru yang realistis, mencakup berbagai platform yang diberikan.
      Sertakan nama tamu, sumber (platform), tanggal (misal: "2 jam yang lalu", "Kemarin"), rating (1-5), dan teks ulasan dalam bahasa Indonesia yang natural.
      
      Kembalikan data dalam format JSON array of objects.`;

      const schema = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.NUMBER },
            guest: { type: Type.STRING },
            source: { type: Type.STRING },
            date: { type: Type.STRING },
            rating: { type: Type.NUMBER },
            text: { type: Type.STRING }
          },
          required: ["id", "guest", "source", "date", "rating", "text"]
        }
      };

      const result = await callGeminiJSON(prompt, schema, "You are a Reputation Management Expert.");
      if (Array.isArray(result)) {
        setReviews(result);
        
        // Update Reputation Score & Mood based on new reviews
        const avgRating = result.reduce((acc, r) => acc + r.rating, 0) / result.length;
        setReputationScore(Number(avgRating.toFixed(1)));
        
        const positiveReviews = result.filter(r => r.rating >= 4).length;
        setGuestMood(Math.round((positiveReviews / result.length) * 100));
      }
    } catch (error) {
      console.error("Failed to fetch reviews:", error);
      alert("Gagal mengambil ulasan terbaru.");
    } finally {
      setIsReviewsSyncing(false);
    }
  };

  const [marketIntel, setMarketIntel] = useStickyState<string>("", 'revmax_market_intel');
  const [isIntelLoading, setIsIntelLoading] = useState(false);

  const generateMarketIntel = async () => {
    setIsIntelLoading(true);
    try {
      const prompt = `Berikan update intelijen pasar singkat untuk industri perhotelan di sekitar hotel "${activeProperty.name}" di ${selectedArea} hari ini. Sebutkan tren booking, event lokal yang berpengaruh, dan saran strategi harga umum.`;
      const intel = await callGeminiAPI(prompt, "You are a Market Intelligence Analyst AI.");
      setMarketIntel(intel);
    } catch (error) {
      alert(`Gagal memuat intelijen pasar. (${(error as Error).message})`);
    } finally {
      setIsIntelLoading(false);
    }
  };

  const [compAnalysis, setCompAnalysis] = useStickyState<string>("", 'revmax_comp_analysis');
  const [isCompLoading, setIsCompLoading] = useState(false);
  const [isPriceSyncing, setIsPriceSyncing] = useState(false);
  const [showCompModal, setShowCompModal] = useState(false);
  const [editingComp, setEditingComp] = useState<Partial<Competitor> | null>(null);

  const syncCompetitorPrices = async () => {
    setIsPriceSyncing(true);
    try {
      const compsWithUrl = competitors.filter(c => c.url && c.url.includes('booking.com'));
      const myPropertyHasUrl = activeProperty.url && activeProperty.url.includes('booking.com');
      
      if (compsWithUrl.length === 0 && !myPropertyHasUrl) {
        alert("Tidak ada link Booking.com yang valid untuk di-sync (baik di properti kita maupun kompetitor).");
        return;
      }

      const now = new Date();
      const dateString = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

      const prompt = `
        Simulasikan pengambilan harga (scraping) terbaru dari Booking.com untuk properti berikut pada tanggal ${dateString}:
        
        PROPERTI KITA:
        ${myPropertyHasUrl ? `- ${activeProperty.name} (URL: ${activeProperty.url}, Harga Saat Ini: Rp ${activeProperty.price.toLocaleString()})` : '(Tidak ada link Booking.com)'}
        
        KOMPETITOR:
        ${compsWithUrl.map(c => `- ${c.name} (URL: ${c.url}, Harga Saat Ini: Rp ${c.price.toLocaleString()}, ID: ${c.id})`).join('\n')}
        
        Tugas:
        1. Analisis URL Booking.com yang diberikan untuk memahami segmen pasar masing-masing hotel.
        2. Berikan estimasi harga TERBARU (IDR) yang masuk akal untuk tanggal ${dateString} berdasarkan tren pasar perhotelan saat ini.
        3. Pastikan ada variasi harga dari "Harga Saat Ini" (antara -10% hingga +15%) untuk mencerminkan dinamika pasar real-time hari ini.
        4. Harga harus dibulatkan ke ribuan terdekat (misal: 1.250.000).
        
        Kembalikan data dalam format JSON object dengan:
        - myNewPrice: number (harga baru untuk properti kita, null jika tidak ada link)
        - competitorUpdates: array of objects { id: number, newPrice: number }
      `;

      const schema = {
        type: Type.OBJECT,
        properties: {
          myNewPrice: { type: Type.NUMBER, nullable: true },
          competitorUpdates: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.NUMBER },
                newPrice: { type: Type.NUMBER }
              },
              required: ["id", "newPrice"]
            }
          }
        },
        required: ["competitorUpdates"]
      };

      const results = await callGeminiJSON(prompt, schema, "You are a Market Intelligence Scraper AI.");
      
      if (!results || !results.competitorUpdates) {
        throw new Error("Invalid response from AI Scraper");
      }

      // 1. Update Properti Kita jika ada harga baru
      let finalMyPrice = activeProperty.price;
      if (results.myNewPrice) {
        finalMyPrice = results.myNewPrice;
        setMyProperties(prev => prev.map(p => p.id === activePropertyId ? { ...p, price: results.myNewPrice } : p));
      }

      // 2. Update Kompetitor
      setCompetitors(prev => {
        const updated = prev.map(c => {
          const update = results.competitorUpdates.find((r: any) => r.id === c.id);
          if (update) {
            return { ...c, price: update.newPrice, parity: update.newPrice > finalMyPrice ? 'Higher' : 'Lower' };
          }
          return c;
        });
        return updated;
      });
      
      alert(`Berhasil sinkronisasi harga untuk properti Anda dan ${results.competitorUpdates.length} kompetitor untuk tanggal ${dateString}.`);
    } catch (error) {
      console.error(error);
      alert("Gagal melakukan sync harga otomatis.");
    } finally {
      setIsPriceSyncing(false);
    }
  };

  const handleSaveCompetitor = (comp: Partial<Competitor>) => {
    if (comp.id) {
      setCompetitors(competitors.map(c => c.id === comp.id ? { ...c, ...comp } as Competitor : c));
    } else {
      const newId = Math.max(0, ...competitors.map(c => c.id)) + 1;
      setCompetitors([...competitors, { ...comp, id: newId } as Competitor]);
    }
    setShowCompModal(false);
    setEditingComp(null);
  };

  const handleDeleteCompetitor = (id: number) => {
    if (confirm("Hapus kompetitor ini?")) {
      setCompetitors(competitors.filter(c => c.id !== id));
    }
  };

  const generateCompAnalysis = async () => {
    setIsCompLoading(true);
    try {
      const prompt = `Analisis data kompetitor untuk hotel "${activeProperty.name}" berikut: ${JSON.stringify(competitors)}. 
      
      Berikan analisis yang sangat terstruktur:
      1. **Market Positioning Overview**: Dimana posisi kita (Premium, Value, atau Laggard).
      2. **Key Strategic Threats**: Identifikasi kompetitor yang paling mengancam.
      3. **Actionable Recommendations**: 3-5 langkah konkret untuk memenangkan market share.
      
      Gunakan format Markdown (bullet points, bold text) agar mudah dibaca. Bahasa Indonesia yang profesional.`;
      const analysis = await callGeminiAPI(prompt, "You are a Competitive Intelligence Expert AI.");
      setCompAnalysis(analysis);
    } catch (error) {
      alert(`Gagal memuat analisis kompetitor. (${(error as Error).message})`);
    } finally {
      setIsCompLoading(false);
    }
  };

    const [allCampaigns] = useStickyState<Campaign[]>([], 'revmax_all_campaigns');

    const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardView forecastData={forecastData} isSample={isSampleForecast} onNavigate={setActiveTab} competitors={competitors} myPrice={activeProperty.price} insight={dashboardInsight} onGenerateInsight={generateDashboardInsight} isLoading={isInsightLoading} marketIntel={marketIntel} onGenerateIntel={generateMarketIntel} isIntelLoading={isIntelLoading} />;
      case 'competitors': return (
        <>
          <CompetitorView 
            competitors={competitors} 
            forecastData={forecastData} 
            analysis={compAnalysis} 
            onGenerateAnalysis={generateCompAnalysis} 
            isLoading={isCompLoading} 
            onManage={() => setShowCompModal(true)}
            onEdit={(c) => { setEditingComp(c); setShowCompModal(true); }}
            onDelete={handleDeleteCompetitor}
            myPrice={activeProperty.price}
            onSyncPrices={syncCompetitorPrices}
            isSyncing={isPriceSyncing}
          />
          {showCompModal && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[300] flex items-center justify-center p-4 animate-fade-in">
              <div className="bg-white rounded-[40px] w-full max-w-lg overflow-hidden shadow-2xl border border-slate-100 animate-scale-in">
                <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight">{editingComp ? 'Edit Competitor' : 'Add Competitor'}</h3>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Market Positioning Setup</p>
                  </div>
                  <button onClick={() => { setShowCompModal(false); setEditingComp(null); }} className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-slate-400 hover:text-slate-600 shadow-sm transition-all"><X size={20}/></button>
                </div>
                <div className="p-8 space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Property Name</label>
                    <input 
                      type="text" 
                      defaultValue={editingComp?.name}
                      placeholder="e.g. Luxury Resort Bali"
                      className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                      id="comp-name"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Current Rate (IDR)</label>
                      <input 
                        type="number" 
                        defaultValue={editingComp?.price}
                        placeholder="1200000"
                        className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                        id="comp-price"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Rating</label>
                      <input 
                        type="number" 
                        step="0.1"
                        defaultValue={editingComp?.rating}
                        placeholder="4.5"
                        className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                        id="comp-rating"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Booking.com Link</label>
                    <input 
                      type="url" 
                      defaultValue={editingComp?.url}
                      placeholder="https://booking.com/..."
                      className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                      id="comp-url"
                    />
                  </div>
                  <button 
                    onClick={() => {
                      const name = (document.getElementById('comp-name') as HTMLInputElement).value;
                      const price = parseInt((document.getElementById('comp-price') as HTMLInputElement).value);
                      const rating = parseFloat((document.getElementById('comp-rating') as HTMLInputElement).value);
                      const url = (document.getElementById('comp-url') as HTMLInputElement).value;
                      if (name && price) {
                        handleSaveCompetitor({ id: editingComp?.id, name, price, rating, url, parity: price > activeProperty.price ? 'Higher' : 'Lower' });
                      }
                    }}
                    className="w-full py-5 bg-indigo-600 text-white rounded-[32px] font-black text-xs uppercase tracking-widest hover:bg-indigo-700 shadow-2xl shadow-indigo-200 transition-all flex items-center justify-center gap-2"
                  >
                    <Save size={18}/> Save Competitor
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      );
      case 'events': return <EventsView eventsData={eventsData} selectedArea={selectedArea} onAreaChange={setSelectedArea} onFetch={fetchEventsFromAI} isLoading={isEventsLoading} />;
      case 'forecast': return <ForecastView forecastData={forecastData} competitors={competitors} eventsData={eventsData} activeProperty={activeProperty} isSample={isSampleForecast} onImport={setImportedForecast} />;
      case 'pricing': return (
        <PricingView 
          recommendations={aiRecommendations} 
          onOptimize={generateAiRecommendations} 
          isLoading={isRecsLoading}
          barRate={barRate}
          setBarRate={setBarRate}
          promotions={activePromotions}
          setPromotions={setActivePromotions}
          onAnalyzeParity={analyzePricingParity}
          parityAnalysis={parityAnalysis}
          isParityLoading={isParityLoading}
          bookingUrl={otaUrls.booking}
          onDeletePromotion={(id) => setActivePromotions(prev => prev.filter(p => p.id !== id))}
          onAddPromotion={() => {
            const name = prompt("Nama Promosi:");
            const discount = Number(prompt("Diskon (%):"));
            if (name && !isNaN(discount)) {
              setActivePromotions(prev => [...prev, { id: Date.now(), name, discount, type: 'Percentage', status: 'Active' }]);
            }
          }}
        />
      );
      case 'campaigns': return <CampaignView />;
      case 'rules': return <PropertyRulesNotesView notes={propertyRulesNotes} setNotes={setPropertyRulesNotes} activePropertyId={activePropertyId} />;
      case 'reviews': return (
        <ReviewsView 
          reviews={reviews}
          reviewResponses={reviewResponses} 
          onDraft={draftReviewResponse} 
          isLoading={isReviewLoading}
          onSync={fetchRealtimeReviews}
          isSyncing={isReviewsSyncing}
          otaUrls={otaUrls}
          setOtaUrls={setOtaUrls}
          reputationScore={reputationScore}
          guestMood={guestMood}
        />
      );
      case 'ota-analysis': return (
        <OTAAnalysisView 
          analyses={otaAnalyses.filter(a => a.propertyId === activePropertyId)} 
          onAnalyze={analyzeOtaFrontPage} 
          isLoading={isOtaLoading} 
          otaUrls={otaUrls} 
          setOtaUrls={setOtaUrls}
          onDelete={deleteOtaAnalysis}
        />
      );
      case 'ota-checker': return (
        <OtaCheckerView 
          data={otaCheckerData} 
          setData={setOtaCheckerData}
          history={otaCheckerHistory}
          setHistory={setOtaCheckerHistory}
        />
      );
      case 'reports': return (
        <ReportsView 
          competitors={competitors}
          activeProperty={activeProperty}
          events={eventsData}
          promotions={activePromotions}
          otaAnalyses={otaAnalyses.filter(a => a.propertyId === activePropertyId)}
          forecastData={forecastData}
          campaigns={allCampaigns}
          rulesNotes={propertyRulesNotes}
        />
      );
      case 'sop': return <SOPView data={sopData} setData={setSopData} activeSopId={activeSopId} setActiveSopId={setActiveSopId} />;
      case 'admin': return <AdminView competitors={competitors} setCompetitors={setCompetitors} myProperties={myProperties} setMyProperties={setMyProperties} activePropertyId={activePropertyId} setActivePropertyId={setActivePropertyId} />;
      case 'users': return <UsersView />;
      default: return <DashboardView forecastData={forecastData} isSample={isSampleForecast} onNavigate={setActiveTab} competitors={competitors} myPrice={activeProperty.price} insight={dashboardInsight} onGenerateInsight={generateDashboardInsight} isLoading={isInsightLoading} />;
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'competitors', label: 'Competitors', icon: Users },
    { id: 'events', label: 'Events', icon: Calendar },
    { id: 'forecast', label: 'Forecast', icon: TrendingUp },
    { id: 'pricing', label: 'Pricing', icon: DollarSign },
    { id: 'campaigns', label: 'Campaign AI', icon: Target },
    { id: 'rules', label: 'Rules / Notes', icon: ShieldAlert },
    { id: 'ota-analysis', label: 'OTA Analysis', icon: FileSearch },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'ota-checker', label: 'OTA Checker', icon: ListChecks },
    { id: 'sop', label: 'E-commerce SOP', icon: ClipboardList },
    { id: 'admin', label: 'Settings', icon: Settings },
    ...(isAdminRole(profile?.role) ? [{ id: 'users', label: 'User & Akses', icon: Users }] : []),
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-800 overflow-hidden">
      <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} bg-white border-r border-slate-200 transition-all duration-300 flex flex-col z-20 shadow-xl`}>
        <div className="p-6 flex items-center justify-between">
           {isSidebarOpen ? <div className="flex items-center gap-2 text-indigo-700 font-black text-xl tracking-tight"><div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black">N</div>NICO REV AI</div> : <div className="mx-auto w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black">N</div>}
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
           <div className="flex items-center gap-4">
             <AccountBar orgData={activeTab === 'sop'} />
             <div className="relative group">
               <div className="px-4 py-1.5 bg-slate-50 border border-slate-100 rounded-full text-[11px] font-black text-slate-500 flex items-center gap-2 shadow-sm cursor-pointer hover:bg-slate-100 transition-all">
                 <Building size={14} className="text-indigo-500"/> {activeProperty.name} <ChevronDown size={14} />
               </div>
               <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                 {myProperties.map(p => (
                   <button 
                     key={p.id} 
                     onClick={() => setActivePropertyId(p.id)}
                     className={`w-full text-left px-5 py-3 text-[11px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all ${activePropertyId === p.id ? 'text-indigo-600 bg-indigo-50/50' : 'text-slate-500'}`}
                   >
                     {p.name}
                   </button>
                 ))}
                 <div className="border-t border-slate-50 p-2">
                   <button 
                     onClick={() => setActiveTab('admin')}
                     className="w-full text-center py-2 text-[9px] font-black text-indigo-400 uppercase hover:text-indigo-600"
                   >
                     Manage Properties
                   </button>
                 </div>
               </div>
             </div>
           </div>
        </header>
        <div className="flex-1 overflow-auto p-8 bg-slate-50/50 custom-scrollbar">{renderContent()}</div>
      </main>

      {/* AI ASSISTANT FLOATING CHAT */}
      <div className={`fixed bottom-6 right-6 z-[200] flex flex-col items-end transition-all duration-300 ${isAiChatOpen ? 'w-full max-w-md' : 'w-14'}`}>
        {isAiChatOpen && (
          <div className="bg-white rounded-[32px] shadow-2xl border border-slate-200 w-full mb-4 flex flex-col overflow-hidden animate-fade-in-up h-[600px]">
            <div className="bg-indigo-600 p-6 text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center"><Sparkles size={20}/></div>
                <div>
                  <h4 className="font-black text-sm uppercase tracking-widest">NICO REV AI Assistant</h4>
                  <p className="text-[10px] opacity-80 font-bold">Online • Revenue Strategist</p>
                </div>
              </div>
              <button onClick={() => setIsAiChatOpen(false)} className="hover:bg-white/20 p-2 rounded-full transition-colors"><X size={20}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar bg-slate-50">
              {aiChatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-4 rounded-2xl text-sm font-medium leading-relaxed shadow-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white text-slate-700 rounded-tl-none border border-slate-100'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isChatLoading && (
                <div className="flex justify-start">
                  <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-100 shadow-sm flex items-center gap-2">
                    <Loader size={16} className="animate-spin text-indigo-600"/>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">AI is thinking...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-4 bg-white border-t border-slate-100 flex gap-2">
              <input 
                type="text" 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                placeholder="Tanya strategi revenue..."
                className="flex-1 bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <button 
                onClick={handleSendChat}
                disabled={isChatLoading || !chatInput.trim()}
                className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-indigo-700 transition-all disabled:opacity-50 shadow-lg shadow-indigo-200"
              >
                <Send size={20}/>
              </button>
            </div>
          </div>
        )}
        <button 
          onClick={() => setIsAiChatOpen(!isAiChatOpen)}
          className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xl transition-all duration-500 hover:scale-110 ${isAiChatOpen ? 'bg-slate-900 text-white rotate-90' : 'bg-indigo-600 text-white'}`}
        >
          {isAiChatOpen ? <X size={24}/> : <MessageCircle size={24}/>}
        </button>
      </div>
    </div>
  );
};

// --- KPI COMPONENTS ---

const INITIAL_SOPS = [
  {
    id: 'update-harga',
    title: 'Update Harga di Channel Manager',
    definition: 'Melakukan perubahan dan update harga di Channel Manager',
    subjects: ['Revenue', 'Properti PIC', 'Third Party System'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses pengubahan harga di Channel Manager',
    steps: [
      { id: 1, process: 'Menginformasikan properti harga yang akan di setup atau Menerima informasi/permintaan dari properti bahwa akan ada harga yang akan dirubah', daci: 'Revenue', notes: 'pastikan untuk harga yang di mention apakah akan di setup sebagai harga jual, nett after OTA saja atau nett after OTA & eCommerceLoka' },
      { id: 2, process: 'Jika properti sudah setuju, silahkan melakukan perhitungan terlebih dahulu dengan menyesuaikan Promotions dan Program yang tersetup untuk properti tersebut', daci: 'Revenue & Properti PIC', notes: '' },
      { id: 3, process: 'Jika sudah mendapatkan harga BAR yang sesuai, login ke LokaEngine', daci: 'Revenue', notes: '' },
      { id: 4, process: 'Pilih nama properti pada LokaEngine', daci: 'Revenue', notes: '' },
      { id: 5, process: 'Masuk ke submenu Monthly Deals', daci: 'Revenue', notes: '' },
      { id: 6, process: 'Silahkan di sesuaikan apakah akan day by date update atau akan bulk update', daci: 'Revenue', notes: '' },
      { id: 7, process: 'Dipilih periode perubahan harga dan tipe kamar yang akan dirubah harganya kemudian di klik update', daci: 'Revenue', notes: '' },
      { id: 8, process: 'Jika sudah terupdate, bisa dilakukan OTA update untuk room type yang sudah dirubah harganya', daci: 'Revenue', notes: '' },
      { id: 9, process: 'Check di masing-masing OTA setelah melakukan perubahan harga apakah sudah sesuai atau belum', daci: 'Revenue', notes: '' },
      { id: 10, process: 'Jika belum tereflek, bisa dilakukan pengecekan lebih lanjut di channel manager ataupun dengan group BookandLink', daci: 'Revenue & Third Party System', notes: 'Chat di group BookandLink dan di jelaskan kendalanya' },
      { id: 11, process: 'Jika sudah menemukan masalahnya, silahkan di update kembali & di check kembali sampai sudah tereflek di masing-masing OTA', daci: 'Revenue', notes: '' },
      { id: 12, process: 'Jika sudah sesuai, silahkan di informasikan ke properti jika harga sudah di update dan sudah tereflek ke masing-masing OTA', daci: 'Revenue & Properti PIC', notes: '' }
    ]
  },
  {
    id: 'termination',
    title: 'Termination Process',
    definition: 'Melakukan pemutusan hubungan kerja dengan properti yang tidak memperpanjang kerjasama dengan eCommerceLoka',
    subjects: ['Revenue', 'Properti PIC', 'Market Manager OTA', 'Business Development Team', 'Finance Team', 'Third Party System'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses pemutusan hubungan kerja dengan properti yang tidak memperpanjang kerjasama dengan eCommerceLoka',
    steps: [
      { id: 1, process: 'Menunggu konfirmasi dari tim Business Development', daci: 'Revenue & Business Development', notes: 'Menunggu effective date termination' },
      { id: 2, process: 'Melakukan pengecekan ke tim finance, apakah properti memiliki outstanding invoice', daci: 'Revenue & Finance Team', notes: 'Jika masih ada outstanding, ditunggu sampai semua clear' },
      { id: 3, process: 'Mengirimkan Pre-termination letter ke properti by WhatsApp Group', daci: 'Revenue', notes: 'Difollow up terus sampai ter-ttd' },
      { id: 4, process: 'Men-stop sell properti terkait di LokaEngine selama dua tahun kedepan', daci: 'Revenue', notes: '' },
      { id: 5, process: 'Menarik future reservasi di LokaEngine untuk dua tahun kedepan', daci: 'Revenue', notes: '' },
      { id: 6, process: 'Menyiapkan termination access', daci: 'Revenue', notes: 'File ada di Google Drive' },
      { id: 7, process: 'Men-take out semua hal related dengan promosi & ecommerceloka', daci: 'Revenue', notes: 'Promotions, Contact, Host' },
      { id: 8, process: 'Mengirimkan email ke semua OTAs mengenai pemutusan hubungan kerja properti dengan eCommerceLoka', daci: 'Revenue & Market Manager OTA', notes: '' },
      { id: 9, process: 'Mengirimkan email ke pihak Third Party System mengenai termination', daci: 'Revenue & Third Party System', notes: 'Request untuk menonaktifkan properti terkait' },
      { id: 10, process: 'Mengirimkan Termination Access dan Future Booking Properti', daci: 'Revenue', notes: 'Dikirimkan melalui WAG' }
    ]
  },
  {
    id: 'new-property',
    title: 'Create New Property',
    definition: 'Membuat sistem untuk properti yang baru join dengan eCommerceLoka di sistem BookandLink',
    subjects: ['Revenue', 'Third Party System PIC (BookandLink)', 'Acquisition'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses pembuatan sistem untuk properti yang baru bekerjasama dengan eCommerceLoka',
    steps: [
      { id: 1, process: 'Menunggu konfirmasi dan data-data dari tim akuisisi', daci: 'Revenue, Akuisisi', notes: '' },
      { id: 2, process: 'Mengisi Google Form dari Third Party System (BookandLink)', daci: 'Revenue & Third Party System (BookandLink)', notes: 'Terdapat pada deskripsi group eCommerceloka dengan BookandLink' },
      { id: 3, process: 'Mengirimkan email ke tim onboarding BookandLink', daci: 'Revenue & Third Party System (BookandLink)', notes: 'Menginformasikan untuk skema yang digunakan properti terkait (flat atau combase)' },
      { id: 4, process: 'Mengupdate Room Type dan Rate Plan pada sistem', daci: 'Revenue', notes: 'Disesuaikan dengan go live form yang diberikan oleh tim business development' },
      { id: 5, process: 'Menginformasikan ke tim onboarding jika setupan awal sistem sudah selesai dan bisa di lanjutkan untuk proses mapping', daci: 'Revenue & Akuisisi', notes: '' }
    ]
  },
  {
    id: 'add-subuser',
    title: 'Add Sub-User',
    definition: 'Membuat akses properti PIC agar bisa masuk ke sistem LokaEngine',
    subjects: ['Revenue'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses pembuatan sub-user baru di properti',
    steps: [
      { id: 1, process: 'Menunggu email yang akan digunakan oleh properti', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Masuk ke sistem LokaEngine', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Masuk ke menu Account kemudian Sub-User', daci: 'Revenue', notes: '' },
      { id: 4, process: 'Di isi details email properti dan di pilih untuk properti yang bisa di akses', daci: 'Revenue', notes: '' },
      { id: 5, process: 'Di pilih untuk akses apa saja yang akan dibuka', daci: 'Revenue', notes: 'Dimakesure ke properti untuk aksesnya akan master atau khusus staff saja' },
      { id: 6, process: 'Menginformasikan ke properti untuk details aksesnya', daci: 'Revenue', notes: 'Diinformasikan untuk mengubah password' }
    ]
  },
  {
    id: 'create-promo-booking',
    title: 'Create Promotion on Booking.com',
    definition: 'Membuat promosi di Booking.com',
    subjects: ['Revenue'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses pembuatan promosi di Booking.com',
    steps: [
      { id: 1, process: 'Masuk ke extranet Booking.com', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Masuk ke menu Promotions => Choose New Promotions', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Create untuk Last Minute, Hot Deals dan Early Bird Promotions', daci: 'Revenue', notes: 'Silahkan di sesuaikan jika akan memodify default promotions saat ini (tnc applied)' },
      { id: 4, process: 'Cek pada public page', daci: 'Revenue', notes: 'Cek apakah sudah sesuai untuk promotions yang di setup' }
    ]
  },
  {
    id: 'update-ibe',
    title: 'Update IBE LokaEngine',
    definition: 'Update IBE Section',
    subjects: ['Revenue'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses pembaharuan IBE',
    steps: [
      { id: 1, process: 'Login to Lokaengine', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Booking engine - Dashboard – see your page (coba lihat dulu)', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Go to Setting (Property, Room, Booking policy harus di isi semua)', daci: 'Revenue', notes: '' },
      { id: 4, process: 'Go to Booking Engine Setup (Xendit key, Banner, Gallery, Hot Deals)', daci: 'Revenue', notes: '' },
      { id: 5, process: 'Mapping to Google Hotel', daci: 'Revenue', notes: '' }
    ]
  },
  {
    id: 'check-demand',
    title: 'Check Demands on Booking.com',
    definition: 'Review Demands and Competitor Property on OTA',
    subjects: ['Revenue'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses Pengecekan Demand Property',
    steps: [
      { id: 1, process: 'Masuk ke extranet Booking.com', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Buka Menu Analytics', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Pilih sub menu Demand untuk area', daci: 'Revenue', notes: 'Terdapat data yang sudah disuguhkan oleh booking.com untuk diberikan kepada property' },
      { id: 4, process: 'Analize and Summarize all the data', daci: 'Revenue', notes: '' },
      { id: 5, process: 'Present to Property Client', daci: 'Revenue', notes: '' }
    ]
  },
  {
    id: 'join-campaign',
    title: 'Join Campaign on Booking.com',
    definition: 'Joining Campaign on Booking.com',
    subjects: ['Revenue'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses Join Campaign on Booking.com',
    steps: [
      { id: 1, process: 'Masuk ke extranet Booking.com', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Buka menu Promotion', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Pilih sub menu Campaign', daci: 'Revenue', notes: '' },
      { id: 4, process: 'Pilih Campaign yang akan di joinkan', daci: 'Revenue', notes: 'Sesuaikan persentase campaign dengan harga yg diberikan oleh property client' },
      { id: 5, process: 'Setelah Join, Pastikan campaign berjalan sesuai kalkulasi pada front page', daci: 'Revenue', notes: 'Check agar harga tidak disparity terlalu besar (max 5%)' }
    ]
  },
  {
    id: 'create-promo-agoda',
    title: 'Creating Promotion on AGODA',
    definition: 'Creating promotion on AGODA',
    subjects: ['Revenue'],
    policy: 'This was created as a standard operating procedure on creating promotion in AGODA',
    steps: [
      { id: 1, process: 'Log-in into YCS (Extranet)', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Go to promotion tab and choose new promotion', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Create for Last Minute, Hot Deals dan Early Bird Promotions', daci: 'Revenue', notes: 'Please adjust if you want to modify the current default promotions (TnC applied)' },
      { id: 4, process: 'Check on Frontpage site www.agoda.com', daci: 'Revenue', notes: 'Check if the promotion already applied and suitable based on your setting' }
    ]
  },
  {
    id: 'create-promo-expedia',
    title: 'Creating Promotion on Expedia',
    definition: 'Creating promotion on Expedia',
    subjects: ['Revenue'],
    policy: 'This was created as a standard operating procedure on creating promotion in Expedia',
    steps: [
      { id: 1, process: 'Log-in into expediapartnercentral EPC', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Go to marketing tab, choose promotion tab and choose create a promotion', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Create for Last Minute, Hot Deals dan Early Bird Promotions', daci: 'Revenue', notes: 'Please adjust if you want to modify the current default promotions (TnC applied)' },
      { id: 4, process: 'Check on Frontpage site www.expedia.co.id', daci: 'Revenue', notes: 'Check if the promotion already applied and suitable based on your setting' }
    ]
  },
  {
    id: 'create-promo-tiket',
    title: 'Creating Promotion on Tiket.com',
    definition: 'Creating promotion on Tiket.com',
    subjects: ['Revenue'],
    policy: 'This was created as a standard operating procedure on creating promotion in Tiket.com',
    steps: [
      { id: 1, process: 'Log-in into tix.tiket.com', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Go to promotion and campaign tab, choose your promotion and choose add promotion', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Create for Last Minute, Hot Deals dan Early Bird Promotions', daci: 'Revenue', notes: 'Please adjust if you want to modify the current default promotions (TnC applied)' },
      { id: 4, process: 'Check on Frontpage site www.tiket.com', daci: 'Revenue', notes: 'Check if the promotion already applied and suitable based on your setting' }
    ]
  },
  {
    id: 'create-promo-trip',
    title: 'Creating Promotion on Trip.com',
    definition: 'Creating promotion on Trip.com',
    subjects: ['Revenue'],
    policy: 'This was created as a standard operating procedure on creating promotion in Trip.com',
    steps: [
      { id: 1, process: 'Log-in into ebooking.ctrip.com', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Go to promotion tab & choose add promotion', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Create for Last Minute, Hot Deals dan Early Bird Promotions', daci: 'Revenue', notes: 'Please adjust if you want to modify the current default promotions (TnC applied)' },
      { id: 4, process: 'Check on Frontpage site www.trip.com', daci: 'Revenue', notes: 'Check if the promotion already applied and suitable based on your setting' }
    ]
  },
  {
    id: 'create-promo-traveloka',
    title: 'Creating Promotion on Traveloka',
    definition: 'Creating promotion on Traveloka',
    subjects: ['Revenue'],
    policy: 'This was created as a standard operating procedure on creating promotion in Traveloka',
    steps: [
      { id: 1, process: 'Log-in into tera.traveloka.com', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Go to Room Management tab, choose promotion and choose create promotion', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Create for Last Minute, Hot Deals dan Early Bird Promotions', daci: 'Revenue', notes: 'Please adjust if you want to modify the current default promotions (TnC applied)' },
      { id: 4, process: 'Check on Frontpage site www.traveloka.com', daci: 'Revenue', notes: 'Check if the promotion already applied and suitable based on your setting' }
    ]
  },
  {
    id: 'join-campaign-expedia',
    title: 'Join Campaign on Expedia',
    definition: 'Joining Campaign on Expedia',
    subjects: ['Revenue'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses Join Campaign on Expedia',
    steps: [
      { id: 1, process: 'Masuk ke extranet Expedia', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Buka menu Marketing', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Pilih sub menu Campaign', daci: 'Revenue', notes: '' },
      { id: 4, process: 'Pilih Campaign yg akan di joinkan', daci: 'Revenue', notes: 'Sesuaikan persentase campaign dengan harga yg di berikan oleh property client. Bisa di setup dengan rate margin apabila diperlukan' },
      { id: 5, process: 'Setelah Join, Pastikan campaign berjalan sesuai kalkulasi pada front page Expedia', daci: 'Revenue', notes: 'Check agar harga tidak disparity terlalu besar (max 5%)' }
    ]
  },
  {
    id: 'join-campaign-trip',
    title: 'Join Campaign on Ctrip',
    definition: 'Joining Campaign on Ctrip',
    subjects: ['Revenue'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses Join Campaign on Ctrip',
    steps: [
      { id: 1, process: 'Masuk ke extranet Ctrip', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Buka menu Promotion', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Klik add new promotion', daci: 'Revenue', notes: '' },
      { id: 4, process: 'Pilih Campaign yg akan di joinkan', daci: 'Revenue', notes: 'Sesuaikan persentase campaign dengan harga yg di berikan oleh property client. Bisa di setup dengan rate margin apabila diperlukan' },
      { id: 5, process: 'Setelah Join, Pastikan campaign berjalan sesuai kalkulasi pada front page Ctrip', daci: 'Revenue', notes: 'Check agar harga tidak disparity terlalu besar (max 5%)' }
    ]
  },
  {
    id: 'join-campaign-traveloka',
    title: 'Join Campaign on Traveloka',
    definition: 'Joining Campaign on Traveloka',
    subjects: ['Revenue'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses Join Campaign on Traveloka',
    steps: [
      { id: 1, process: 'Masuk ke extranet Traveloka', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Buka menu Promotion', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Klik Create Promotion', daci: 'Revenue', notes: '' },
      { id: 4, process: 'Pilih Campaign yg akan di joinkan', daci: 'Revenue', notes: 'Sesuaikan persentase campaign dengan harga yg di berikan oleh property client. Bisa di setup dengan rate margin apabila diperlukan' },
      { id: 5, process: 'Setelah Join, Pastikan campaign berjalan sesuai kalkulasi pada front page Traveloka', daci: 'Revenue', notes: 'Check agar harga tidak disparity terlalu besar (max 5%)' }
    ]
  },
  {
    id: 'join-campaign-tiket',
    title: 'Join Campaign on Tiket.com',
    definition: 'Joining Campaign on Tiket.com',
    subjects: ['Revenue'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses Join Campaign on Tiket.com',
    steps: [
      { id: 1, process: 'Masuk ke extranet Tiket.com', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Buka menu Promotion', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Klik Menu Campaign', daci: 'Revenue', notes: '' },
      { id: 4, process: 'Pilih Campaign yg akan di joinkan', daci: 'Revenue', notes: 'Sesuaikan persentase campaign dengan harga yg di berikan oleh property client. Bisa di setup dengan rate margin apabila diperlukan' },
      { id: 5, process: 'Setelah Join, Pastikan campaign berjalan sesuai kalkulasi pada front page Tiket.com', daci: 'Revenue', notes: 'Check agar harga tidak disparity terlalu besar (max 5%)' }
    ]
  },
  {
    id: 'join-campaign-agoda',
    title: 'Join Campaign on Agoda',
    definition: 'Joining Campaign on Agoda',
    subjects: ['Revenue'],
    policy: 'Kebijakan ini dimaksudkan untuk menstandarisasi proses Join Campaign on Agoda',
    steps: [
      { id: 1, process: 'Masuk ke extranet Agoda', daci: 'Revenue', notes: '' },
      { id: 2, process: 'Buka menu Promotion', daci: 'Revenue', notes: '' },
      { id: 3, process: 'Klik Menu Choose New Promotion', daci: 'Revenue', notes: '' },
      { id: 4, process: 'Pilih Campaign yg akan di joinkan', daci: 'Revenue', notes: 'Sesuaikan persentase campaign dengan harga yg di berikan oleh property client. Bisa di setup dengan rate margin apabila diperlukan' },
      { id: 5, process: 'Setelah Join, Pastikan campaign berjalan sesuai kalkulasi pada front page Agoda', daci: 'Revenue', notes: 'Check agar harga tidak disparity terlalu besar (max 5%)' }
    ]
  }
];

const OtaCheckerView: React.FC<{
  data: OtaCheckerPlatform[];
  setData: React.Dispatch<React.SetStateAction<OtaCheckerPlatform[]>>;
  history: OtaCheckerHistory[];
  setHistory: React.Dispatch<React.SetStateAction<OtaCheckerHistory[]>>;
}> = ({ data, setData, history, setHistory }) => {
  const [activePlatform, setActivePlatform] = useState(data[0]?.platform || 'Booking.com');
  const [viewMode, setViewMode] = useState<'current' | 'history'>('current');
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [isAddingPlatform, setIsAddingPlatform] = useState(false);
  const [newPlatformName, setNewPlatformName] = useState('');
  const [isRenamingPlatform, setIsRenamingPlatform] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const currentPlatformData = data.find(p => p.platform === activePlatform) || { platform: activePlatform, items: [] };

  const updateItem = (id: string, field: keyof OtaCheckerItem, value: any) => {
    setData(prev => prev.map(p => {
      if (p.platform === activePlatform) {
        return {
          ...p,
          items: p.items.map(item => item.id === id ? { ...item, [field]: value } : item)
        };
      }
      return p;
    }));
  };

  const addRow = () => {
    setData(prev => prev.map(p => {
      if (p.platform === activePlatform) {
        const newItem: OtaCheckerItem = {
          id: Date.now().toString(),
          category: '',
          item: '',
          dateChecker: new Date().toLocaleDateString('en-GB'),
          notes: '',
          status: false,
          pic: '',
          deadline: ''
        };
        return { ...p, items: [...p.items, newItem] };
      }
      return p;
    }));
  };

  const deleteRow = (id: string) => {
    setData(prev => prev.map(p => {
      if (p.platform === activePlatform) {
        return { ...p, items: p.items.filter(item => item.id !== id) };
      }
      return p;
    }));
  };

  const saveSnapshot = () => {
    const snapshot: OtaCheckerHistory = {
      id: Date.now().toString(),
      date: new Date().toLocaleString(),
      data: JSON.parse(JSON.stringify(data))
    };
    setHistory(prev => [snapshot, ...prev]);
    alert("Snapshot saved to history!");
  };

  const historyData = selectedHistoryId ? history.find(h => h.id === selectedHistoryId)?.data : null;
  const historyPlatformData = historyData?.find(p => p.platform === activePlatform);

  const handleAddPlatform = () => {
    if (newPlatformName.trim()) {
      if (data.find(p => p.platform === newPlatformName.trim())) {
        alert("Platform already exists.");
        return;
      }
      setData(prev => [...prev, { platform: newPlatformName.trim(), items: DEFAULT_CHECKLIST_ITEMS }]);
      setActivePlatform(newPlatformName.trim());
      setNewPlatformName('');
      setIsAddingPlatform(false);
    }
  };

  const handleRenamePlatform = () => {
    if (isRenamingPlatform && renameValue.trim() && renameValue.trim() !== isRenamingPlatform) {
      if (data.find(p => p.platform === renameValue.trim())) {
        alert("Platform already exists.");
        return;
      }
      setData(prev => prev.map(p => p.platform === isRenamingPlatform ? { ...p, platform: renameValue.trim() } : p));
      setActivePlatform(renameValue.trim());
    }
    setIsRenamingPlatform(null);
    setRenameValue('');
  };

  const deletePlatform = (name: string) => {
    if (data.length <= 1) {
      alert("At least one platform must remain.");
      return;
    }
    if (confirm(`Are you sure you want to delete ${name}?`)) {
      const newData = data.filter(p => p.platform !== name);
      setData(newData);
      setActivePlatform(newData[0].platform);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 shadow-inner">
                <ListChecks size={24}/>
             </div>
             <div>
                <h3 className="text-xl font-black text-slate-800 tracking-tight">OTA Health & Content Checker</h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Adjustable Checklist • History Snapshots • Sync Status</p>
             </div>
          </div>
          <div className="flex gap-2">
             <button 
               onClick={() => { setViewMode('current'); setSelectedHistoryId(null); }}
               className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'current' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
             >
               Current
             </button>
             <button 
               onClick={() => setViewMode('history')}
               className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'history' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
             >
               History
             </button>
             {viewMode === 'current' && (
               <button 
                 onClick={saveSnapshot}
                 className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-emerald-100 transition-all border border-emerald-100"
               >
                 <Save size={14}/> Save Snapshot
               </button>
             )}
          </div>
       </div>

       {viewMode === 'history' && (
         <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex flex-wrap gap-3">
            <p className="w-full text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Select Snapshot:</p>
            {history.length > 0 ? history.map(h => (
              <button 
                key={h.id}
                onClick={() => setSelectedHistoryId(h.id)}
                className={`px-4 py-2 rounded-xl text-[10px] font-bold border transition-all ${selectedHistoryId === h.id ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-200'}`}
              >
                {h.date}
              </button>
            )) : <p className="text-xs text-slate-300 italic">No snapshots available yet.</p>}
         </div>
       )}

       <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-2 p-1 bg-slate-100 rounded-2xl w-fit">
            {data.map(p => (
              <div key={p.platform} className="relative group/tab">
                {isRenamingPlatform === p.platform ? (
                  <div className="flex items-center px-2 py-1 bg-white rounded-xl shadow-sm">
                    <input 
                      autoFocus
                      type="text" 
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleRenamePlatform()}
                      onBlur={handleRenamePlatform}
                      className="w-24 bg-transparent border-none text-[10px] font-black uppercase tracking-widest focus:ring-0 p-1"
                    />
                  </div>
                ) : (
                  <button 
                    onClick={() => setActivePlatform(p.platform)}
                    className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activePlatform === p.platform ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    {p.platform}
                  </button>
                )}
                {viewMode === 'current' && activePlatform === p.platform && !isRenamingPlatform && (
                  <div className="absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover/tab:opacity-100 transition-opacity z-10">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setIsRenamingPlatform(p.platform); setRenameValue(p.platform); }}
                      className="w-5 h-5 bg-white shadow-md border border-slate-100 rounded-full flex items-center justify-center text-indigo-500 hover:bg-indigo-50 transition-colors"
                      title="Rename OTA"
                    >
                      <Edit size={10} />
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); deletePlatform(p.platform); }}
                      className="w-5 h-5 bg-white shadow-md border border-slate-100 rounded-full flex items-center justify-center text-rose-500 hover:bg-rose-50 transition-colors"
                      title="Delete OTA"
                    >
                      <Trash2 size={10} />
                    </button>
                  </div>
                )}
              </div>
            ))}
            
            {isAddingPlatform ? (
              <div className="flex items-center px-4 py-2 bg-white rounded-xl shadow-sm border border-indigo-100 animate-fade-in">
                <input 
                  autoFocus
                  type="text" 
                  value={newPlatformName}
                  onChange={(e) => setNewPlatformName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddPlatform()}
                  placeholder="OTA Name..."
                  className="w-24 bg-transparent border-none text-[10px] font-black uppercase tracking-widest focus:ring-0 p-0"
                />
                <button onClick={handleAddPlatform} className="ml-2 text-indigo-600 hover:text-indigo-800"><Check size={14}/></button>
                <button onClick={() => setIsAddingPlatform(false)} className="ml-1 text-slate-400 hover:text-rose-500"><X size={14}/></button>
              </div>
            ) : (
              viewMode === 'current' && (
                <button 
                  onClick={() => setIsAddingPlatform(true)}
                  className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-all"
                  title="Add New OTA"
                >
                  <Plus size={18} />
                </button>
              )
            )}
          </div>
       </div>

       <div className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
             <table className="w-full text-left border-collapse">
                <thead>
                   <tr className="bg-slate-50/50 border-b border-slate-100">
                      <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-r border-slate-100 w-32">Category</th>
                      <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-r border-slate-100">Checklist Item</th>
                      <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-r border-slate-100 w-40 text-center"><div className="flex items-center justify-center gap-2"><Calendar size={12}/> Date Checker</div></th>
                      <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-r border-slate-100">Notes / Action Required</th>
                      <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-r border-slate-100 w-24 text-center">Status</th>
                      <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-r border-slate-100 w-32">PIC</th>
                      <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest w-40 text-center"><div className="flex items-center justify-center gap-2"><Calendar size={12}/> Deadline</div></th>
                      {viewMode === 'current' && <th className="p-4 w-12"></th>}
                   </tr>
                </thead>
                <tbody>
                   {(viewMode === 'history' ? historyPlatformData?.items || [] : currentPlatformData.items).map((item, idx) => (
                      <tr key={item.id} className={`border-b border-slate-50 hover:bg-slate-50/30 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/10'}`}>
                         <td className="p-3 border-r border-slate-100">
                            <input 
                              type="text" 
                              value={item.category} 
                              onChange={(e) => updateItem(item.id, 'category', e.target.value)}
                              disabled={viewMode === 'history'}
                              className="w-full bg-transparent border-none text-[10px] font-black text-indigo-600 uppercase focus:ring-0 placeholder:text-slate-200"
                              placeholder="..."
                            />
                         </td>
                         <td className="p-3 border-r border-slate-100">
                            <input 
                              type="text" 
                              value={item.item} 
                              onChange={(e) => updateItem(item.id, 'item', e.target.value)}
                              disabled={viewMode === 'history'}
                              className="w-full bg-transparent border-none text-xs font-bold text-slate-700 focus:ring-0 placeholder:text-slate-200"
                              placeholder="Describe item..."
                            />
                         </td>
                         <td className="p-3 border-r border-slate-100">
                            <input 
                              type="text" 
                              value={item.dateChecker} 
                              onChange={(e) => updateItem(item.id, 'dateChecker', e.target.value)}
                              disabled={viewMode === 'history'}
                              className="w-full bg-transparent border-none text-[10px] font-black text-slate-600 text-center focus:ring-0 placeholder:text-slate-200"
                              placeholder="dd/mm/yyyy"
                            />
                         </td>
                         <td className="p-3 border-r border-slate-100">
                            <textarea 
                              value={item.notes} 
                              onChange={(e) => updateItem(item.id, 'notes', e.target.value)}
                              disabled={viewMode === 'history'}
                              rows={1}
                              className="w-full bg-transparent border-none text-xs font-medium text-slate-500 focus:ring-0 resize-none placeholder:text-slate-200"
                              placeholder="Enter notes..."
                            />
                         </td>
                         <td className="p-3 border-r border-slate-100 text-center">
                            <button 
                              onClick={() => ! (viewMode === 'history') && updateItem(item.id, 'status', !item.status)}
                               disabled={viewMode === 'history'}
                              className={`w-6 h-6 mx-auto rounded-lg border-2 flex items-center justify-center transition-all ${item.status ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-200 text-transparent'}`}
                            >
                               <Check size={14}/>
                            </button>
                         </td>
                         <td className="p-3 border-r border-slate-100">
                            <input 
                              type="text" 
                              value={item.pic} 
                              onChange={(e) => updateItem(item.id, 'pic', e.target.value)}
                              disabled={viewMode === 'history'}
                              className="w-full bg-transparent border-none text-xs font-bold text-slate-700 text-center focus:ring-0 placeholder:text-slate-200"
                              placeholder="Name"
                            />
                         </td>
                         <td className="p-3">
                            <input 
                              type="text" 
                              value={item.deadline} 
                              onChange={(e) => updateItem(item.id, 'deadline', e.target.value)}
                              disabled={viewMode === 'history'}
                              className="w-full bg-transparent border-none text-[10px] font-bold text-rose-500 text-center focus:ring-0 placeholder:text-slate-200"
                              placeholder="dd/mm/yyyy"
                            />
                         </td>
                         {viewMode === 'current' && (
                           <td className="p-3">
                              <button onClick={() => deleteRow(item.id)} className="text-slate-300 hover:text-rose-500 transition-colors"><Trash2 size={14}/></button>
                           </td>
                         )}
                      </tr>
                   ))}
                   {viewMode === 'current' && (
                     <tr>
                        <td colSpan={8} className="p-4">
                           <button 
                             onClick={addRow}
                             className="w-full py-3 border-2 border-dashed border-slate-100 rounded-2xl text-[10px] font-black text-slate-400 uppercase tracking-widest hover:border-indigo-100 hover:text-indigo-600 transition-all"
                           >
                             + Add New Item
                           </button>
                        </td>
                     </tr>
                   )}
                </tbody>
             </table>
          </div>
       </div>
    </div>
  );
};

const INITIAL_STANDARD_SETUPS = [
  // --- NEW PROPERTY MODE ---
  {
    uid: 'setup-new-booking',
    ota: 'Booking.com',
    type: 'New',
    strategy: 'Multi-Layered Penetration',
    promotions: [
      { name: 'Basic Deal', value: '56%', note: 'Core baseline' },
      { name: 'Targeting (Mobile/Country)', value: '10%', note: 'Calculated one of them' },
      { name: 'Member (Genius)', value: '10%', note: 'Loyalty stack' },
      { name: 'Campaign (Gateway/Late/Early)', value: '60.4%', note: 'Seasonal layer' },
      { name: 'Standalone (LTO/Black Friday)', value: '65%', note: 'Max discount cap' }
    ],
    logic: '1. Basic - Mobile/Country - Genius | 2. Campaign - Genius | 3. Standalone (Max discount, no other cuts).',
    notes: 'Prioritaskan aktivasi Genius Level 3 untuk visibilitas maksimal.'
  },
  {
    uid: 'setup-new-agoda',
    ota: 'Agoda',
    type: 'New',
    strategy: 'Additive Growth Strategy',
    promotions: [
      { name: 'Basic Deal', value: '6.36%', note: 'Exclusive with Seasonal' },
      { name: 'Seasonal Campaign', value: '20%', note: 'Exclusive with Basic' },
      { name: 'Private Sale', value: '10%', note: 'Additive target' },
      { name: 'Intl/Domestic', value: '10%', note: 'Additive target' },
      { name: 'Bedsnetwork', value: '18%', note: 'Additive target' }
    ],
    logic: 'Hitungannya: (Basic OR Seasonal) + (Private sale + Intl/domestic + Bedsnetwork) Additive.',
    notes: 'Agoda sangat efektif dengan Private Sale labels dan Bedsnetwork untuk volume.'
  },
  {
    uid: 'setup-new-tiket',
    ota: 'Tiket.com',
    type: 'New',
    strategy: 'Domestic Dominance',
    promotions: [
      { name: 'Basic Deal', value: '56%', note: 'Base baseline' },
      { name: 'Targeting (EPD)', value: '10%', note: 'Targeting layer' },
      { name: 'Blibli Reward', value: '10%', note: 'Member loyalty' },
      { name: 'Cross/Affiliate/Corp/Geo', value: '10%', note: 'Expansion layer' }
    ],
    logic: 'Menggunakan perhitungan multiplicative seperti Booking.com: Basic - Targeting - Member.',
    notes: 'Manfaatkan Blibli ecosystem correlation untuk traffic cross-selling.'
  },
  {
    uid: 'setup-new-traveloka',
    ota: 'Traveloka',
    type: 'New',
    strategy: 'Hybrid Conversion Balance',
    promotions: [
      { name: 'Basic Deal', value: '45.14%', note: 'Primary base' },
      { name: 'Mobile Rateplan', value: '10%', note: 'Channel additive' },
      { name: 'Member Rateplan', value: '10%', note: 'Channel additive' },
      { name: 'Affiliate Rateplan', value: '15%', note: 'Channel additive' }
    ],
    logic: 'Hitungannya: Basic Deal - (Mobile rateplan + Member rateplan + Affiliate rateplan) Multiplicative dari Basic.',
    notes: 'Align dengan campaign LokaEngine untuk memaksimalkan ROI.'
  },
  {
    uid: 'setup-new-expedia',
    ota: 'Expedia',
    type: 'New',
    strategy: 'Standalone Channel Logic',
    promotions: [
      { name: 'Basic + Member', value: '64.36%', note: '60.4% + 3.96%' },
      { name: 'Mobile + Member', value: '64.36%', note: 'Standalone combination' },
      { name: 'Geo + Member', value: '64.36%', note: 'Standalone combination' },
      { name: 'Package + Member', value: '64.36%', note: 'Standalone combination' },
      { name: 'Campaign Seasonal', value: '64.36%', note: 'Standalone' }
    ],
    logic: 'Tiap promotion (Basic, Mobile, Geo, Package) akan ditambahkan dengan member sehingga berdiri sendiri.',
    notes: 'Expedia sangat kuat di market North America dan package-driven bookings.'
  },
  {
    uid: 'setup-new-trip',
    ota: 'Trip.com',
    type: 'New',
    strategy: 'Asian Market Focus',
    promotions: [
      { name: 'Basic Deal', value: '54.36%', note: 'Core yield' },
      { name: 'Tripplus', value: '10%', note: 'Member loyalty' },
      { name: 'Campaign Promotion', value: 'Varies', note: 'Standalone layer' }
    ],
    logic: 'Semua promotion bersifat additive. Khusus coinplus: (BAR - coinplus) - (basic deal + tripplus).',
    notes: 'Sangat efektif untuk inbound market China dan Asia Timur.'
  },

  // --- EXISTING PROPERTY MODE ---
  {
    uid: 'setup-exist-booking',
    ota: 'Booking.com',
    type: 'Existing',
    strategy: 'Yield Hygiene Audit',
    promotions: [
      { name: 'Basic Audit', value: '56%', note: 'Review baseline consistency' },
      { name: 'Targeting Review', value: '10%', note: 'Check performance' },
      { name: 'Genius Tier 3', value: '15%', note: 'Advanced loyalty' }
    ],
    logic: 'Audit existing layers dan pastikan tidak ada kebocoran (leakage) di stacking logic.',
    notes: 'Review visibility score dan Preferred Partner status.'
  },
  {
    uid: 'setup-exist-agoda',
    ota: 'Agoda',
    type: 'Existing',
    strategy: 'Optimization Audit',
    promotions: [
      { name: 'Basic/Seasonal Sync', value: 'Adjusted', note: 'Fix stacking errors' },
      { name: 'VIP Gold Audit', value: '18%', note: 'Loyalty performance' }
    ],
    logic: 'Konsolidasi multiple overlapping deals dan pastikan parity dengan OTA lain.',
    notes: 'Perbaiki mapping yang double count di Channel Manager.'
  },
  {
    uid: 'setup-exist-tiket',
    ota: 'Tiket.com',
    type: 'Existing',
    strategy: 'Performance Review',
    promotions: [
      { name: 'EPD Audit', value: '10%', note: 'Conversion check' },
      { name: 'Blibli Sync', value: '10%', note: 'Ecosystem check' }
    ],
    logic: 'Review multiplicative logic dan pastikan alignment dengan campaign besar.',
    notes: 'Gunakan fitur Blibli Reward untuk push volume weekend.'
  },
  {
    uid: 'setup-exist-traveloka',
    ota: 'Traveloka',
    type: 'Existing',
    strategy: 'Channel Manager Audit',
    promotions: [
      { name: 'Basic Alignment', value: 'Sync', note: 'Check BAR consistency' },
      { name: 'LokaEngine Review', value: 'Active', note: 'AI optimization' }
    ],
    logic: 'Reset promo yang sudah expired tapi masih active di backend CMS.',
    notes: 'Pastikan inventory parity dengan channel direct.'
  },
  {
    uid: 'setup-exist-trip',
    ota: 'Trip.com',
    type: 'Existing',
    strategy: 'Yield Optimization',
    promotions: [
      { name: 'Basic Deal Audit', value: '54.36%', note: 'Alignment check' },
      { name: 'Tripplus Review', value: '10%', note: 'Member check' }
    ],
    logic: 'Audit total diskon. Basic + Tripplus logic check. Verifikasi coinplus logic.',
    notes: 'Review performance dari market China pasca-pembukaan border.'
  },
  {
    uid: 'setup-exist-expedia',
    ota: 'Expedia',
    type: 'Existing',
    strategy: 'Corporate & Member Focus',
    promotions: [
      { name: 'Package Rate', value: '20%', note: 'Bundle focus' },
      { name: 'Member ONLY', value: '10%', note: 'Loyalty sync' }
    ],
    logic: 'Align with business traveler segment requirements.',
    notes: 'Audit inventory connectivity.'
  }
];

const SOPView: React.FC<{ 
  data: any[], 
  setData: React.Dispatch<React.SetStateAction<any[]>>, 
  activeSopId: string | null, 
  setActiveSopId: (val: string | null) => void 
}> = ({ data, setData, activeSopId, setActiveSopId }) => {
  const [selectedCat, setSelectedCat] = useStickyState('Standard Setup', 'ecommerce_sop_tab_v600');
  const [isEditMode, setIsEditMode] = useState(false);
  const [standardSetups, setStandardSetups] = useStickyState(INITIAL_STANDARD_SETUPS, 'ecommerce_standard_setup_v600');
  const [propertyType, setPropertyType] = useStickyState<'New' | 'Existing'>('New', 'property_type_v600');
  const [expandedOtas, setExpandedOtas] = useState<string[]>(INITIAL_STANDARD_SETUPS.map(s => s.uid));
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  
  const activeSop = data.find(s => s.id === activeSopId) || data[0];

  const handleUpdateSop = (updatedSop: any) => {
    setData((prev: any[]) => (prev || []).map(s => s.id === updatedSop.id ? updatedSop : s));
  };

  const handleUpdateSetup = (updatedSetup: any) => {
    setStandardSetups((prev: any[]) => (prev || []).map((s: any) => s.uid === updatedSetup.uid ? updatedSetup : s));
  };

  const toggleOta = (uid: string) => {
    setExpandedOtas(prev => prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]);
  };

  const handleAddStep = () => {
    if (!activeSop) return;
    const newStep = { id: Date.now(), process: 'New Step', daci: 'Revenue', notes: '' };
    handleUpdateSop({ ...activeSop, steps: [...activeSop.steps, newStep] });
    setIsEditMode(true);
  };

  const handleRemoveStep = (stepId: number) => {
    if (!activeSop) return;
    handleUpdateSop({ ...activeSop, steps: activeSop.steps.filter((s: any) => s.id !== stepId) });
  };

  const handleFieldChange = (stepId: number, field: string, value: string) => {
    const updatedSteps = activeSop.steps.map((s: any) => s.id === stepId ? { ...s, [field]: value } : s);
    handleUpdateSop({ ...activeSop, steps: updatedSteps });
  };

  const menuItems = ['Standard Setup', 'SOP Catalogue', 'Performance Audit'];

  return (
    <div className="p-8 space-y-8 animate-fade-in custom-scrollbar overflow-y-auto h-full pb-32">
      {/* Top Category Toggle */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50/20 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="relative z-10">
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Ecommerce SOP</h2>
          <p className="text-slate-400 font-bold text-xs uppercase tracking-[0.2em] mt-1">Operational Standards & Commercial Strategy</p>
        </div>
        <div className="relative z-10 flex bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
          {menuItems.map(item => (
            <button
              key={item}
              onClick={() => setSelectedCat(item)}
              className={`px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${
                selectedCat === item 
                ? 'bg-white text-indigo-600 shadow-sm' 
                : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {selectedCat === 'Standard Setup' && (
        <div className="space-y-12">
          {/* Sub-Header & Controls */}
          <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm gap-8 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-32 h-64 bg-indigo-50/30 -ml-16 rounded-full blur-3xl"></div>
            <div className="relative z-10 space-y-2">
              <h3 className="text-xl font-black text-slate-800">Master Setup Catalogue</h3>
              <p className="text-xs font-bold text-slate-400 max-w-md">Reference guide for new property penetration and existing property yield optimization.</p>
            </div>
            
            <div className="flex flex-col md:flex-row gap-4 w-full xl:w-auto relative z-10">
              <div className="flex gap-2 p-1.5 bg-slate-50 rounded-2xl border border-slate-100">
                <button 
                  onClick={() => setPropertyType('New')}
                  className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${propertyType === 'New' ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100' : 'text-slate-400 hover:bg-white hover:text-slate-600'}`}
                >
                  <Sparkles size={14} className="inline mr-2"/> New Property
                </button>
                <button 
                  onClick={() => setPropertyType('Existing')}
                  className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${propertyType === 'Existing' ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100' : 'text-slate-400 hover:bg-white hover:text-slate-600'}`}
                >
                  <Building size={14} className="inline mr-2"/> Claim / Existing
                </button>
              </div>
              
              <button 
                onClick={() => {
                  const newSetup = { 
                    uid: `setup-${Date.now()}`,
                    ota: 'New OTA Channel', 
                    type: propertyType, 
                    strategy: 'Standard Penetration Strategy', 
                    promotions: [{ name: 'Basic Deal', value: '10%', note: 'Baseline' }], 
                    logic: 'Basic -> Member',
                    notes: 'Custom notes here.'
                  };
                  setStandardSetups((prev: any[]) => [newSetup, ...(prev || [])]);
                  setExpandedOtas((prev: string[]) => [newSetup.uid, ...(prev || [])]);
                  setIsEditMode(true);
                }}
                className="bg-slate-900 text-white px-8 py-4 rounded-2xl hover:bg-slate-800 transition-all shadow-xl shadow-slate-100 flex items-center justify-center gap-3 text-[11px] font-black uppercase tracking-widest active:scale-95"
              >
                <Plus size={18} /> Add Custom OTA
              </button>
            </div>
          </div>

          {/* Setup List (Accordion Style) */}
          <div className="grid grid-cols-1 gap-6">
            {standardSetups.filter((s: any) => s.type === propertyType).map((setup: any) => {
              const isOpen = expandedOtas.includes(setup.uid);
              return (
                <motion.div 
                  key={setup.uid}
                  layout 
                  className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden group"
                >
                  {/* Collapsed Header */}
                  <div 
                    onClick={() => toggleOta(setup.uid)}
                    className="p-8 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-6">
                      <div className={`w-14 h-14 rounded-3xl flex items-center justify-center text-white shadow-lg transition-transform group-hover:scale-110 ${isOpen ? 'bg-indigo-600 rotate-0' : 'bg-slate-800 -rotate-3'}`}>
                        <Globe size={24} />
                      </div>
                      <div>
                        {isEditMode && isOpen ? (
                          <div className="space-y-4 group/title">
                            <div className="flex flex-col gap-2">
                              <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                                {['New', 'Existing'].map((t) => (
                                  <button
                                    key={t}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleUpdateSetup({ ...setup, type: t });
                                    }}
                                    className={`px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all ${
                                      setup.type === t 
                                      ? 'bg-white text-indigo-600 shadow-sm' 
                                      : 'text-slate-400 hover:text-slate-600'
                                    }`}
                                  >
                                    {t}
                                  </button>
                                ))}
                              </div>
                              <input 
                                type="text" 
                                value={setup.ota} 
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => handleUpdateSetup({ ...setup, ota: e.target.value })}
                                className="text-2xl font-black text-slate-800 tracking-tight bg-slate-50 border-b-2 border-indigo-500 outline-none focus:ring-0 w-full px-2 py-1 rounded-t-lg"
                                placeholder="OTA Name"
                              />
                            </div>
                            <input 
                              type="text" 
                              value={setup.strategy} 
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => handleUpdateSetup({ ...setup, strategy: e.target.value })}
                              className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] bg-slate-50 border-b border-indigo-200 outline-none focus:ring-0 w-full px-2 py-0.5 rounded-b-lg"
                              placeholder="Strategy"
                            />
                            <p className="text-[9px] font-bold text-slate-300 uppercase tracking-widest px-2">Edit mode active • Click to rename</p>
                          </div>
                        ) : (
                          <>
                            <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] mb-1">{setup.strategy}</h4>
                            <h3 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-3">
                              {setup.ota}
                              <span className={`text-[10px] px-2 py-0.5 rounded-md ${setup.type === 'New' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
                                {setup.type}
                              </span>
                            </h3>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right hidden md:block">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pricing Layers</p>
                        <p className="text-lg font-black text-slate-800">{setup.promotions.length} Modules</p>
                      </div>
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isOpen ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-50 text-slate-400'}`}>
                        <ChevronDown size={20} className={`transform transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </div>
                    </div>
                  </div>
                  {/* Expanded Content */}
                  {isOpen && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="border-t border-slate-50 bg-white"
                    >
                      <div className="p-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
                        {/* Left: Promotions Table */}
                        <div className="lg:col-span-7 space-y-6">
                          <div className="flex justify-between items-center">
                            <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                              <Tag size={14}/> Commercial Structure
                            </h5>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                const updated = { ...setup, promotions: [...(setup.promotions || []), { name: 'New Pricing Layer', value: '0%', note: 'Add details...' }] };
                                handleUpdateSetup(updated);
                                if (!isEditMode) setIsEditMode(true);
                              }}
                              className="text-[10px] font-black text-indigo-600 hover:bg-indigo-100 px-3 py-1.5 bg-indigo-50 rounded-lg transition-colors flex items-center gap-1.5"
                            >
                              <Plus size={12} /> Add Layer
                            </button>
                          </div>
                          
                          <div className="space-y-4">
                            {setup.promotions.map((p: any, idx: number) => (
                              <div key={idx} className="flex items-center gap-4 p-6 bg-slate-50 rounded-3xl border border-slate-100 group relative">
                                <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center font-black text-slate-400 text-xs shadow-sm">
                                  {idx + 1}
                                </div>
                                <div className="flex-1">
                                  {isEditMode ? (
                                    <input 
                                      type="text" 
                                      value={p.name} 
                                      onChange={(e) => {
                                        const newPromos = [...setup.promotions];
                                        newPromos[idx].name = e.target.value;
                                        handleUpdateSetup({ ...setup, promotions: newPromos });
                                      }}
                                      className="text-sm font-black text-slate-800 bg-white border-none rounded-lg px-2 w-full outline-none focus:ring-1 focus:ring-indigo-500"
                                    />
                                  ) : (
                                    <p className="text-sm font-black text-slate-800">{p.name}</p>
                                  )}
                                  {isEditMode ? (
                                    <input 
                                      type="text" 
                                      value={p.note} 
                                      onChange={(e) => {
                                        const newPromos = [...setup.promotions];
                                        newPromos[idx].note = e.target.value;
                                        handleUpdateSetup({ ...setup, promotions: newPromos });
                                      }}
                                      className="text-[10px] font-bold text-slate-400 w-full bg-white border-none rounded-lg px-2 mt-1 outline-none focus:ring-1 focus:ring-indigo-500"
                                    />
                                  ) : (
                                    <p className="text-[10px] font-bold text-slate-400 leading-tight">{p.note}</p>
                                  )}
                                </div>
                                <div className="text-right">
                                  {isEditMode ? (
                                    <input 
                                      type="text" 
                                      value={p.value} 
                                      onChange={(e) => {
                                        const newPromos = [...setup.promotions];
                                        newPromos[idx].value = e.target.value;
                                        handleUpdateSetup({ ...setup, promotions: newPromos });
                                      }}
                                      className="text-lg font-black text-indigo-600 bg-white border-none rounded-lg px-2 w-20 text-right outline-none focus:ring-1 focus:ring-indigo-500"
                                    />
                                  ) : (
                                    <div className="text-lg font-black text-indigo-600">{p.value}</div>
                                  )}
                                  <div className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Yield %</div>
                                </div>
                                {isEditMode && (
                                  <button 
                                    onClick={() => {
                                      const newPromos = setup.promotions.filter((_: any, i: number) => i !== idx);
                                      handleUpdateSetup({ ...setup, promotions: newPromos });
                                    }}
                                    className="absolute -top-2 -right-2 bg-rose-500 text-white p-1 rounded-full shadow-lg"
                                  >
                                    <X size={10}/>
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Right: Logic & Notes */}
                        <div className="lg:col-span-5 space-y-8">
                          <div className="p-8 bg-indigo-50 border border-indigo-100 rounded-[32px] space-y-4">
                            <div className="flex justify-between items-center">
                              <h5 className="text-[11px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2">
                                <Calculator size={14}/> Operational Logic
                              </h5>
                            </div>
                            {isEditMode ? (
                              <textarea 
                                value={setup.logic}
                                onChange={(e) => handleUpdateSetup({ ...setup, logic: e.target.value })}
                                className="w-full bg-white border-none rounded-2xl p-4 text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none h-32"
                              />
                            ) : (
                              <p className="text-xs font-bold text-indigo-900 leading-relaxed italic whitespace-pre-wrap">
                                "{setup.logic}"
                              </p>
                            )}
                          </div>

                          <div className="p-8 bg-slate-900 text-white rounded-[32px] space-y-4 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full blur-xl -mr-12 -mt-12 group-hover:bg-white/10 transition-colors"></div>
                            <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 relative z-10">
                              <Info size={14}/> Strategic Insight
                            </h5>
                            {isEditMode ? (
                              <textarea 
                                value={setup.notes}
                                onChange={(e) => handleUpdateSetup({ ...setup, notes: e.target.value })}
                                className="w-full bg-white/10 border border-white/20 text-white rounded-2xl p-4 text-xs font-bold outline-none h-32"
                              />
                            ) : (
                              <p className="text-xs font-medium text-slate-300 leading-relaxed relative z-10 whitespace-pre-wrap">
                                {setup.notes}
                              </p>
                            )}
                          </div>
                          
                          <div className="flex gap-4">
                            <button 
                              onClick={() => setIsEditMode(!isEditMode)}
                              className={`flex-1 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${isEditMode ? 'bg-emerald-500 text-white shadow-xl shadow-emerald-100' : 'bg-slate-800 text-white hover:bg-slate-700 shadow-xl shadow-slate-100'}`}
                            >
                              {isEditMode ? <><Check size={14}/> Save Changes</> : <><Edit size={14}/> Customize Detail</>}
                            </button>
                            
                            {confirmDeleteId === setup.uid ? (
                              <div className="flex items-center gap-2 bg-rose-500 p-1.5 rounded-2xl animate-in fade-in slide-in-from-right-4 duration-300">
                                <span className="text-[9px] font-black text-white uppercase tracking-widest px-3">Are you sure?</span>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setStandardSetups((prev: any[]) => (prev || []).filter((s: any) => s.uid !== setup.uid));
                                    setExpandedOtas(prev => prev.filter(id => id !== setup.uid));
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-4 py-2.5 bg-white text-rose-600 rounded-xl font-black text-[10px] uppercase hover:bg-rose-50 transition-colors"
                                >
                                  Yes, Delete
                                </button>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-4 py-2.5 bg-rose-600 text-white rounded-xl font-black text-[10px] uppercase hover:bg-rose-700 transition-colors"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeleteId(setup.uid);
                                }}
                                className="p-4 bg-rose-50 text-rose-500 rounded-2xl hover:bg-rose-500 hover:text-white transition-all border border-rose-100 flex items-center gap-2 group/del"
                                title="Delete OTA"
                              >
                                <Trash2 size={20}/>
                                <span className="hidden group-hover/del:block text-[10px] font-black uppercase whitespace-nowrap">Delete Channel</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
              </motion.div>
            );
          })}
          </div>
        </div>
      )}

      {selectedCat === 'SOP Catalogue' && (
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-slate-50 text-slate-400 rounded-2xl">
                <Search size={24} />
              </div>
              <div className="flex-1 space-y-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Selection Catalogue</p>
                <select 
                  value={activeSopId || (data.length > 0 ? data[0].id : '')}
                  onChange={(e) => setActiveSopId(e.target.value)}
                  className="w-full bg-transparent border-none p-0 text-xl font-black text-slate-800 outline-none cursor-pointer"
                >
                  {data.map(sop => (
                    <option key={sop.id} value={sop.id}>{sop.title}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-4">
               <button 
                onClick={() => {
                  const newSop = { 
                    id: `sop-${Date.now()}`, 
                    title: 'New SOP Title', 
                    definition: 'Describe the purpose of this SOP...', 
                    subjects: ['Revenue'], 
                    policy: 'Standard policy...', 
                    steps: [] 
                  };
                  setData((prev: any[]) => [...(prev || []), newSop]);
                  setActiveSopId(newSop.id);
                  setIsEditMode(true);
                }}
                className="h-full px-8 bg-indigo-600 text-white rounded-[32px] font-black text-[11px] uppercase tracking-[0.2em] shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center gap-3"
              >
                <Plus size={18}/> New SOP
              </button>
            </div>
          </div>

          {activeSop && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              {/* Header Content */}
              <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50/30 rounded-full blur-3xl -mr-32 -mt-32"></div>
                <div className="relative z-10 space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-6">
                      <div className="w-16 h-16 bg-indigo-600 rounded-[28px] flex items-center justify-center text-white shadow-2xl rotate-3">
                        <ClipboardList size={32}/>
                      </div>
                      <div>
                        {isEditMode ? (
                          <input 
                            type="text" 
                            value={activeSop.title} 
                            onChange={(e) => handleUpdateSop({ ...activeSop, title: e.target.value })}
                            className="text-3xl font-black text-slate-800 tracking-tight bg-slate-50 border-none rounded-2xl px-6 py-2 focus:ring-2 focus:ring-indigo-500 outline-none w-full"
                          />
                        ) : (
                          <h2 className="text-3xl font-black text-slate-800 tracking-tight">{activeSop.title}</h2>
                        )}
                        <p className="text-[11px] font-black text-indigo-500 uppercase tracking-[0.3em] mt-1">Standard Operating Procedure</p>
                      </div>
                    </div>
                    <div className="flex gap-3 items-center">
                       <button 
                        onClick={() => setIsEditMode(!isEditMode)}
                        className={`px-8 py-3.5 rounded-[20px] font-black text-[10px] uppercase tracking-widest transition-all ${
                          isEditMode ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {isEditMode ? <div className="flex items-center gap-2"><Check size={16}/> Save Changes</div> : <div className="flex items-center gap-2"><Edit size={16}/> Edit Mode</div>}
                      </button>
                      
                      {confirmDeleteId === activeSop.id ? (
                        <div className="flex items-center gap-2 bg-rose-500 p-1.5 rounded-[20px] animate-in fade-in slide-in-from-right-4 duration-300 shadow-lg shadow-rose-100">
                          <span className="text-[9px] font-black text-white uppercase tracking-widest px-4">Are you sure?</span>
                          <button 
                            onClick={() => {
                              setData((prev: any[]) => (prev || []).filter(s => s.id !== activeSop.id));
                              setActiveSopId(data.length > 1 ? (data[0].id === activeSop.id ? data[1].id : data[0].id) : null);
                              setConfirmDeleteId(null);
                            }}
                            className="px-6 py-3 bg-white text-rose-600 rounded-xl font-black text-[10px] uppercase hover:bg-rose-50 transition-colors"
                          >
                            Yes, Delete
                          </button>
                          <button 
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-6 py-3 bg-rose-600 text-white rounded-xl font-black text-[10px] uppercase hover:bg-rose-700 transition-colors"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button 
                          onClick={() => setConfirmDeleteId(activeSop.id)}
                          className="p-3.5 bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white rounded-[20px] transition-all border border-rose-100 flex items-center gap-2"
                        >
                          <Trash2 size={24}/>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-6">
                    <div className="p-8 bg-slate-50/50 rounded-[32px] border border-slate-100">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><Info size={14} /> Definition</h4>
                      {isEditMode ? (
                        <textarea 
                          value={activeSop.definition} 
                          onChange={(e) => handleUpdateSop({ ...activeSop, definition: e.target.value })}
                          className="w-full bg-white border-none rounded-2xl p-4 text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none h-24"
                        />
                      ) : (
                        <p className="text-xs font-bold text-slate-600 leading-relaxed">{activeSop.definition}</p>
                      )}
                    </div>
                    <div className="p-8 bg-slate-50/50 rounded-[32px] border border-slate-100">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><Users size={14} /> Stakeholders</h4>
                      <div className="flex flex-wrap gap-2">
                         {isEditMode ? (
                           <input 
                             type="text" 
                             value={activeSop.subjects.join(', ')} 
                             onChange={(e) => handleUpdateSop({ ...activeSop, subjects: e.target.value.split(',').map(s => s.trim()) })}
                             className="w-full bg-white border-none rounded-2xl p-4 text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                             placeholder="Subject 1, Subject 2..."
                           />
                         ) : (
                           activeSop.subjects.map((sub: string, i: number) => (
                             <span key={i} className="px-4 py-2 bg-white text-slate-600 text-[10px] font-black uppercase tracking-wider rounded-xl border border-slate-100 shadow-sm">{sub}</span>
                           ))
                         )}
                      </div>
                    </div>
                    <div className="p-8 bg-slate-50/50 rounded-[32px] border border-slate-100">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><ShieldAlert size={14} /> Global Policy</h4>
                      {isEditMode ? (
                        <textarea 
                          value={activeSop.policy} 
                          onChange={(e) => handleUpdateSop({ ...activeSop, policy: e.target.value })}
                          className="w-full bg-white border-none rounded-2xl p-4 text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none h-24"
                        />
                      ) : (
                        <p className="text-xs font-bold text-slate-600 leading-relaxed italic border-l-4 border-indigo-200 pl-4">"{activeSop.policy}"</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Steps Area */}
              <div className="space-y-6">
                <div className="flex justify-between items-center px-4">
                  <h3 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-3">
                    Process Workflow 
                    <span className="px-3 py-1 bg-indigo-600 text-white text-[10px] font-black rounded-full shadow-lg shadow-indigo-100">{activeSop.steps.length} Steps</span>
                  </h3>
                  <button 
                    onClick={handleAddStep}
                    className="p-3 bg-white text-slate-400 hover:text-indigo-600 rounded-2xl transition-all border border-slate-100 shadow-sm flex items-center gap-2 text-[10px] font-black uppercase tracking-widest group"
                  >
                    <Plus size={16} className="group-hover:scale-110 transition-transform" /> Add Process Step
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {activeSop.steps.map((step: any, idx: number) => (
                    <motion.div 
                      key={step.id} 
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm flex flex-col md:flex-row gap-8 items-start md:items-center group hover:border-indigo-100 hover:shadow-xl hover:shadow-slate-100 transition-all"
                    >
                      <div className="w-14 h-14 bg-slate-50 flex items-center justify-center text-slate-300 font-black text-xl rounded-[20px] group-hover:bg-indigo-50 group-hover:text-indigo-400 transition-all shrink-0">
                        {idx + 1}
                      </div>

                      <div className="flex-1 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                          <div className="md:col-span-8">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Process Statement</p>
                            {isEditMode ? (
                              <input 
                                type="text"
                                value={step.process}
                                onChange={(e) => handleFieldChange(step.id, 'process', e.target.value)}
                                className="w-full bg-slate-50 border-none rounded-xl p-3 text-[11px] font-black text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                              />
                            ) : (
                              <p className="text-sm font-bold text-slate-700 leading-relaxed px-1">{step.process}</p>
                            )}
                          </div>
                          <div className="md:col-span-4">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Stakeholder (DACI)</p>
                            {isEditMode ? (
                              <input 
                                type="text"
                                value={step.daci}
                                onChange={(e) => handleFieldChange(step.id, 'daci', e.target.value)}
                                className="w-full bg-slate-50 border-none rounded-xl p-3 text-[11px] font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                              />
                            ) : (
                              <span className="inline-block px-4 py-2 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-wider rounded-xl border border-indigo-100">
                                {step.daci}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="pt-4 border-t border-slate-50 flex items-center gap-3">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                            <Tag size={10} /> Operational Notes
                          </p>
                          {isEditMode ? (
                            <input 
                              type="text"
                              value={step.notes}
                              onChange={(e) => handleFieldChange(step.id, 'notes', e.target.value)}
                              className="flex-1 bg-slate-50 border-none rounded-xl px-4 py-2 text-[10px] font-medium text-slate-500 focus:ring-2 focus:ring-indigo-500 outline-none"
                              placeholder="Add contextual notes..."
                            />
                          ) : (
                            <p className="text-[10px] font-medium text-slate-400">{step.notes || 'No specific notes for this step'}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex md:flex-col gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                         <button 
                          onClick={() => handleRemoveStep(step.id)}
                          className="p-3 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-2xl transition-all"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {selectedCat === 'Performance Audit' && (
        <div className="bg-white rounded-[40px] border border-slate-100 p-20 flex flex-col items-center justify-center text-center shadow-sm">
            <div className="w-24 h-24 bg-slate-50 rounded-[36px] flex items-center justify-center text-slate-200 mb-8 rotate-3 shadow-inner">
                <BarChart3 size={48} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 tracking-tight">Performance Excellence</h3>
            <p className="text-slate-400 text-sm font-bold mt-2 max-w-sm">Operational efficiency tracking, audit logs, and compliance scorecards are coming in the next release.</p>
        </div>
      )}
    </div>
  );
};
const DashboardView: React.FC<{ forecastData: ForecastDay[], isSample: boolean, onNavigate: (tab: string) => void, competitors: Competitor[], myPrice: number, insight?: string, onGenerateInsight?: () => void, isLoading?: boolean, marketIntel?: string, onGenerateIntel?: () => void, isIntelLoading?: boolean }> = ({ forecastData, isSample, onNavigate, competitors, myPrice, insight, onGenerateInsight, isLoading, marketIntel, onGenerateIntel, isIntelLoading }) => {
  const avgOcc = forecastData.reduce((acc, curr) => acc + curr.occupancy, 0) / forecastData.length;
  const avgAdr = forecastData.reduce((acc, curr) => acc + curr.adr, 0) / forecastData.length;
  const source = isSample ? 'Data contoh' : `${forecastData.length} hari dari forecast`;
  const avgComp = competitors.reduce((acc, c) => acc + c.price, 0) / (competitors.length || 1);
  const rateIndex = avgComp > 0 ? (myPrice / avgComp) * 100 : null;
  return (
    <div className="space-y-6 animate-fade-in">
      {isSample && <p className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl px-5 py-4 text-sm font-bold">Occupancy, ADR, dan RevPAR di bawah masih data contoh. Impor forecast PMS Anda di menu Forecast untuk melihat angka asli.</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard title="Average Occupancy" value={`${avgOcc.toFixed(1)}%`} subtext={source} trend="up" icon={Activity} colorClass="bg-indigo-500" />
        <KPICard title="Average ADR" value={`Rp ${(avgAdr || 0).toLocaleString(undefined, {maximumFractionDigits: 0})}`} subtext={source} trend="up" icon={DollarSign} colorClass="bg-emerald-500" />
        <KPICard title="RevPAR" value={`Rp ${((avgAdr || 0) * ((avgOcc || 0)/100)).toLocaleString(undefined, {maximumFractionDigits: 0})}`} subtext={source} trend="up" icon={TrendingUp} colorClass="bg-purple-500" />
        <KPICard title="Rate Index" value={rateIndex === null ? '-' : rateIndex.toFixed(0)} subtext={rateIndex === null ? 'Belum ada kompetitor' : '100 = setara kompetitor'} trend={rateIndex !== null && rateIndex < 100 ? 'down' : 'up'} icon={Target} colorClass="bg-rose-500" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card title="Occupancy Forecast"><div className="h-80 mt-4"><ResponsiveContainer width="100%" height="100%"><AreaChart data={forecastData}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/><XAxis dataKey="date" tick={{fontSize: 10}} /><YAxis tick={{fontSize: 10}} /><Tooltip /><Area type="monotone" dataKey="occupancy" stroke="#6366f1" fill="#6366f1" fillOpacity={0.1} name="Occ %" /></AreaChart></ResponsiveContainer></div></Card>
          <Card title="Market Intelligence" action={<button onClick={onGenerateIntel} disabled={isIntelLoading} className="text-[10px] font-black text-indigo-600 uppercase flex items-center gap-1 hover:underline disabled:opacity-50">{isIntelLoading ? <Loader size={12} className="animate-spin"/> : <RefreshCw size={12}/>} Update</button>}>
            {marketIntel ? (
              <div className="p-6 bg-slate-900 text-slate-300 rounded-[32px] text-xs leading-relaxed font-medium animate-fade-in border border-slate-800 shadow-2xl">
                <div className="flex items-center gap-2 mb-4 text-indigo-400">
                  <Globe size={16}/>
                  <span className="font-black uppercase tracking-widest text-[10px]">AI Market Feed</span>
                </div>
                <div className="whitespace-pre-line">{marketIntel}</div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-slate-300">
                <Globe size={32} className="mb-2 opacity-20"/>
                <p className="text-[10px] font-black uppercase tracking-widest mb-4">No market data</p>
                <button onClick={onGenerateIntel} className="px-4 py-2 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg">Fetch Intel</button>
              </div>
            )}
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="AI Strategic Insight" action={<button onClick={onGenerateInsight} disabled={isLoading} className="text-[10px] font-black text-indigo-600 uppercase flex items-center gap-1 hover:underline disabled:opacity-50">{isLoading ? <Loader size={12} className="animate-spin"/> : <RefreshCw size={12}/>} Refresh</button>}>
            {insight ? (
              <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 text-xs text-slate-700 leading-relaxed font-medium animate-fade-in whitespace-pre-line">
                {insight}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-slate-300">
                <Sparkles size={32} className="mb-2 opacity-20"/>
                <p className="text-[10px] font-black uppercase tracking-widest mb-4">No insights generated</p>
                <button onClick={onGenerateInsight} className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100">Generate Insight</button>
              </div>
            )}
          </Card>
          <Card title="Quick Actions"><div className="space-y-3 mt-2"><button onClick={() => onNavigate('ota-analysis')} className="w-full p-4 bg-indigo-50 text-indigo-700 rounded-2xl font-black text-xs uppercase tracking-widest text-left flex items-center justify-between hover:bg-indigo-100 transition-all"><span>Run Smart Audit</span><Sparkles size={16}/></button><button onClick={() => onNavigate('admin')} className="w-full p-4 bg-slate-50 text-slate-700 rounded-2xl font-black text-xs uppercase tracking-widest text-left flex items-center justify-between hover:bg-slate-100 transition-all"><span>Update ADR Floor</span><TrendingUp size={16}/></button><button onClick={() => onNavigate('reports')} className="w-full p-4 bg-slate-50 text-slate-700 rounded-2xl font-black text-xs uppercase tracking-widest text-left flex items-center justify-between hover:bg-slate-100 transition-all"><span>Generate PDF Report</span><FileText size={16}/></button></div></Card>
        </div>
      </div>
    </div>
  );
};

const CompetitorView: React.FC<{ 
  competitors: Competitor[], 
  forecastData: ForecastDay[], 
  analysis?: string, 
  onGenerateAnalysis?: () => void, 
  isLoading?: boolean,
  onManage: () => void,
  onEdit: (c: Competitor) => void,
  onDelete: (id: number) => void,
  myPrice: number,
  onSyncPrices?: () => void,
  isSyncing?: boolean
}> = ({ competitors, forecastData, analysis, onGenerateAnalysis, isLoading, onManage, onEdit, onDelete, myPrice, onSyncPrices, isSyncing }) => {
  const avgCompPrice = competitors.length > 0 
    ? competitors.reduce((acc, c) => acc + (c.price || 0), 0) / competitors.length 
    : 0;
  const priceIndex = avgCompPrice > 0 ? (myPrice / avgCompPrice) * 100 : 100;

  return (
    <div className="space-y-6 animate-fade-in">
    <div className="flex justify-between items-center bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
      <div>
        <h3 className="text-xl font-black text-slate-800">Competitor Intelligence</h3>
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Real-time market rate monitoring & parity analysis</p>
      </div>
      <div className="flex gap-3">
        <button 
          onClick={onSyncPrices}
          disabled={isSyncing}
          className="px-6 py-3 bg-indigo-50 text-indigo-600 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-indigo-100 transition-all disabled:opacity-50"
        >
          {isSyncing ? <Loader size={16} className="animate-spin"/> : <RefreshCw size={16}/>} 
          {isSyncing ? 'Syncing...' : 'Sync Prices'}
        </button>
        <button 
          onClick={onManage}
          className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg hover:bg-slate-800 transition-all"
        >
          <Plus size={16}/> Add Competitor
        </button>
      </div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <Card title="Price Positioning">
          <div className="h-80 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={[
                  { name: 'Our Property', price: myPrice, isOur: true },
                  ...competitors.map(c => ({ name: c.name, price: c.price || 0, isOur: false }))
                ]}
                margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/>
                <XAxis 
                  dataKey="name" 
                  angle={-45} 
                  textAnchor="end" 
                  interval={0} 
                  height={60}
                  tick={{ fontSize: 10, fontWeight: 'bold' }}
                />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip 
                  formatter={(value: number) => [`Rp ${value.toLocaleString()}`, 'Price']}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="price" radius={[8, 8, 0, 0]}>
                  {[
                    { name: 'Our Property', price: myPrice, isOur: true },
                    ...competitors.map(c => ({ name: c.name, price: c.price || 0, isOur: false }))
                  ].map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.isOur ? '#6366f1' : '#f43f5e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <div className="space-y-4">
          <h3 className="font-black text-slate-800 uppercase text-xs tracking-widest">Comp Set Overview</h3>
          {competitors.map(c => (
            <div key={c.id} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between hover:border-indigo-100 transition-all group">
              <div className="flex items-center gap-4">
                <div className="flex flex-col gap-1">
                  <button onClick={() => onEdit(c)} className="text-slate-400 hover:text-indigo-600 transition-colors"><Settings size={14}/></button>
                  <button onClick={() => onDelete(c.id)} className="text-slate-400 hover:text-rose-600 transition-colors"><X size={14}/></button>
                </div>
                <div>
                  <h4 className="font-black text-slate-800 text-sm">{c.name}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-yellow-400 text-xs">★ {c.rating}</span>
                    {(() => {
                      const parity = (c.price || 0) > myPrice ? 'Higher' : (c.price || 0) < myPrice ? 'Lower' : 'Parity';
                      return (
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${parity === 'Higher' ? 'bg-rose-100 text-rose-700' : parity === 'Lower' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>{parity}</span>
                      );
                    })()}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-black text-slate-800">Rp {(c.price || 0).toLocaleString()}</p>
                {c.url && <a href={c.url} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-indigo-600 hover:underline flex items-center justify-end gap-1">Booking <ExternalLink size={8}/></a>}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-6">
        <Card title="AI Competitor Analysis" action={<button onClick={onGenerateAnalysis} disabled={isLoading} className="text-[10px] font-black text-indigo-600 uppercase flex items-center gap-1 hover:underline disabled:opacity-50">{isLoading ? <Loader size={12} className="animate-spin"/> : <RefreshCw size={12}/>} Analyze</button>}>
          {analysis ? (
            <div className="p-8 bg-white rounded-[32px] border border-slate-100 shadow-sm animate-fade-in">
              <div className="flex items-center gap-2 mb-6 text-rose-500">
                <ShieldAlert size={18}/>
                <span className="font-black uppercase tracking-widest text-[10px]">AI Strategic Intelligence</span>
              </div>
              <div className="space-y-4 text-xs text-slate-600 leading-relaxed font-medium">
                <ReactMarkdown 
                  components={{
                    p: ({children}) => <p className="mb-4 last:mb-0 leading-relaxed">{children}</p>,
                    ul: ({children}) => <ul className="space-y-2 mb-4 list-disc pl-4">{children}</ul>,
                    li: ({children}) => <li className="text-slate-600">{children}</li>,
                    strong: ({children}) => <strong className="font-black text-slate-800">{children}</strong>,
                    h1: ({children}) => <h1 className="text-lg font-black text-slate-900 mb-4">{children}</h1>,
                    h2: ({children}) => <h2 className="text-sm font-black text-slate-800 mb-3 uppercase tracking-wider">{children}</h2>,
                    h3: ({children}) => <h3 className="text-xs font-black text-slate-800 mb-2 uppercase">{children}</h3>
                  }}
                >
                  {analysis}
                </ReactMarkdown>
              </div>
              <div className="mt-6 pt-6 border-t border-slate-50 flex items-center justify-between">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em]">Generated by RevMax Intelligence AI</p>
                <div className="flex gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                  <span className="text-[8px] font-black text-emerald-500 uppercase">Live Analysis</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-slate-300">
              <TrendingUp size={32} className="mb-2 opacity-20"/>
              <p className="text-[10px] font-black uppercase tracking-widest mb-4">No analysis available</p>
              <button onClick={onGenerateAnalysis} className="px-4 py-2 bg-rose-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-rose-100">Run Analysis</button>
            </div>
          )}
        </Card>
        <Card title="Market Positioning">
          <div className="space-y-4 mt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">Price Index</span>
              <span className={`text-xs font-black ${priceIndex > 100 ? 'text-rose-500' : 'text-emerald-500'}`}>{priceIndex.toFixed(1)}</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <div className={`h-full ${priceIndex > 100 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(priceIndex, 120)}%` }}></div>
            </div>
            <p className="text-[10px] text-slate-400 font-medium italic">
              {priceIndex > 100 
                ? `Your price is ${(priceIndex - 100).toFixed(1)}% higher than market average.` 
                : `Your price is ${(100 - priceIndex).toFixed(1)}% lower than market average.`}
            </p>
            <div className="pt-2 border-t border-slate-50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">Market Avg</span>
                <span className="text-xs font-black text-slate-800">Rp {Math.round(avgCompPrice).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  </div>
  );
};

const OTAAnalysisView: React.FC<{
  analyses: OTAAnalysis[],
  onAnalyze: () => void,
  isLoading: boolean,
  otaUrls: Record<string, string>,
  setOtaUrls: React.Dispatch<React.SetStateAction<Record<string, string>>>,
  onDelete: (id: string) => void
}> = ({ analyses, onAnalyze, isLoading, otaUrls, setOtaUrls, onDelete }) => (
  <div className="space-y-8 animate-fade-in">
    <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
      <div className="flex flex-col gap-6">
        <div>
          <h2 className="text-2xl font-black text-slate-800">OTA Multi-Platform Analysis</h2>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Compare & Sync your OTA presence across channels</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.keys(otaUrls).map(platform => (
            <div key={platform} className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-black uppercase text-indigo-500 bg-indigo-50 px-2 py-1 rounded-md">
                {platform}
              </div>
              <input 
                className="w-full pl-24 pr-4 py-4 bg-slate-50 border-2 border-transparent rounded-2xl outline-none focus:border-indigo-500 font-bold text-xs transition-all"
                placeholder={`Paste ${platform} Link...`}
                value={otaUrls[platform]}
                onChange={(e) => setOtaUrls(prev => ({ ...prev, [platform]: e.target.value }))}
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button 
            onClick={onAnalyze}
            disabled={isLoading}
            className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {isLoading ? <Loader size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {isLoading ? 'Run Multi-Channel Analysis' : 'Run Multi-Channel Analysis'}
          </button>
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 gap-8">
      {analyses.length === 0 ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-300">
          <FileSearch size={64} className="mb-4 opacity-20" />
          <p className="font-black uppercase tracking-widest text-sm">No Analysis History Yet</p>
          <p className="text-xs font-bold mt-2">Enter OTA links above to start your first multi-channel audit.</p>
        </div>
      ) : (
        analyses.map(analysis => (
          <div key={analysis.id} className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/30">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
                  <Layers size={24} />
                </div>
                <div>
                  <h3 className="font-black text-slate-800">{analysis.propertyName}</h3>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{analysis.analysisDate}</span>
                </div>
              </div>
              <button onClick={() => onDelete(analysis.id)} className="p-3 text-slate-300 hover:text-rose-500 transition-colors">
                <Trash2 size={20} />
              </button>
            </div>
            
            <div className="p-8 space-y-8">
              {/* Comparison Summary Section */}
              <div className="bg-rose-50/50 p-8 rounded-[32px] border border-rose-100">
                <div className="flex items-center gap-2 text-rose-600 mb-4">
                  <ShieldAlert size={20} />
                  <h4 className="font-black text-sm uppercase tracking-widest">Disparity & Comparison Summary</h4>
                </div>
                <div className="text-xs font-bold leading-relaxed text-slate-700 whitespace-pre-line">
                  {analysis.comparisonSummary}
                </div>
              </div>

              {/* Individual Platform Analyses */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {analysis.platformAnalyses.map((plat, idx) => (
                  <div key={idx} className="bg-slate-50 p-6 rounded-[32px] border border-slate-100 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="px-3 py-1 bg-indigo-600 text-white text-[10px] font-black uppercase rounded-lg">
                        {plat.platform}
                      </div>
                      <a href={plat.url} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-indigo-600">
                        <ExternalLink size={14} />
                      </a>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <span className="text-[9px] font-black text-slate-400 uppercase">Content</span>
                        <p className="text-[10px] font-medium text-slate-600 leading-tight">{plat.content}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[9px] font-black text-slate-400 uppercase">Visuals</span>
                        <p className="text-[10px] font-medium text-slate-600 leading-tight">{plat.visuals}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[9px] font-black text-slate-400 uppercase">Facilities</span>
                        <p className="text-[10px] font-medium text-slate-600 leading-tight">{plat.facilities}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[9px] font-black text-slate-400 uppercase">Description</span>
                        <p className="text-[10px] font-medium text-slate-600 leading-tight">{plat.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Strategic Ideas Section */}
              <div className="bg-indigo-600 p-8 rounded-[32px] text-white">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles size={20} />
                  <h4 className="font-black text-sm uppercase tracking-widest">Strategic Improvement Ideas</h4>
                </div>
                <div className="text-xs font-medium leading-relaxed opacity-90 whitespace-pre-line">
                  {analysis.strategicIdeas}
                </div>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
);

const EventsView: React.FC<{ 
  eventsData: EventData[], 
  selectedArea: string, 
  onAreaChange: (area: string) => void, 
  onFetch: () => void, 
  isLoading: boolean 
}> = ({ eventsData, selectedArea, onAreaChange, onFetch, isLoading }) => {
  const [selectedMonth, setSelectedMonth] = useState<string>("All");
  const areas = ['Bali', 'Jakarta', 'Surabaya', 'Yogyakarta', 'Bandung', 'Medan', 'Lombok'];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const today = new Date();

  const filteredEvents = eventsData.filter(evt => {
    if (selectedMonth === "All") return true;
    const eventDate = new Date(evt.date);
    return eventDate.toLocaleString('en-US', { month: 'long' }) === selectedMonth;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
        <div>
          <h3 className="text-xl font-black text-slate-800">Market Events & Seasons 2026</h3>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Connect to AI for Real-time International & Annual Event Intel</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select 
            value={selectedMonth} 
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-slate-50 border-none rounded-2xl px-4 py-3 text-xs font-black uppercase tracking-widest outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="All">All Months</option>
            {months.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <select 
            value={selectedArea} 
            onChange={(e) => onAreaChange(e.target.value)}
            className="bg-slate-50 border-none rounded-2xl px-4 py-3 text-xs font-black uppercase tracking-widest outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {areas.map(area => <option key={area} value={area}>{area}</option>)}
          </select>
          <button 
            onClick={onFetch}
            disabled={isLoading}
            className="flex-1 md:flex-none px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg hover:bg-indigo-700 transition-all disabled:opacity-50"
          >
            {isLoading ? <Loader size={16} className="animate-spin"/> : <RefreshCw size={16}/>}
            {isLoading ? 'Syncing...' : 'Sync Events'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEvents.map(evt => {
          const eventDate = new Date(evt.date);
          const isUpcoming = eventDate >= today;
          
          return (
            <div key={evt.id} className={`bg-white p-6 rounded-[28px] border-2 shadow-sm transition-all hover:shadow-md ${isUpcoming ? 'border-emerald-50' : 'border-rose-50'}`}>
              <div className="flex justify-between mb-4">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{evt.category}</span>
                  <div className={`mt-1 px-2 py-0.5 rounded-full text-[8px] font-black uppercase inline-block w-fit ${isUpcoming ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {isUpcoming ? 'Upcoming' : 'Past Event'}
                  </div>
                </div>
                <Badge type={evt.impact} text={evt.impact} />
              </div>
              <h3 className="font-black text-slate-800 text-lg leading-tight mb-2">{evt.name}</h3>
              <p className={`text-xs mb-4 font-bold flex items-center gap-1 ${isUpcoming ? 'text-emerald-600' : 'text-rose-600'}`}>
                <Calendar size={12}/> {eventDate.toDateString()}
              </p>
              <p className="text-sm text-slate-500 leading-relaxed line-clamp-3">{evt.description}</p>
              {evt.attendees > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-50 flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase">
                  <Users size={12}/> {(evt.attendees || 0).toLocaleString()} Estimated Attendees
                </div>
              )}
            </div>
          );
        })}
        {filteredEvents.length === 0 && (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-300 border-2 border-dashed border-slate-100 rounded-[40px]">
            <Calendar size={48} className="mb-4 opacity-20" />
            <p className="font-black uppercase tracking-widest text-sm">No events found for {selectedMonth}</p>
          </div>
        )}
      </div>
    </div>
  );
};

const ForecastView: React.FC<{ 
  forecastData: ForecastDay[], 
  competitors: Competitor[], 
  eventsData: EventData[],
  activeProperty: MyProperty,
  isSample: boolean,
  onImport: (days: ForecastDay[]) => void
}> = ({ forecastData, competitors, eventsData, activeProperty, isSample, onImport }) => {
  const [strategy, setStrategy] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const downloadTemplate = () => {
    const headers = "Date,Occupancy (%),Pickup,ADR,RevPAR\n";
    // Generate 30 days template as recommended
    const rows = Array.from({ length: 30 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      return `${d.toISOString().split('T')[0]},0,0,0,0`;
    }).join("\n");
    
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', 'RevMax_Forecast_Template_30Days.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const importFile = async (file?: File) => {
    if (!file) return;
    try {
      const days = parseForecastCsv(await file.text());
      onImport(days);
      setShowImport(false);
      alert(`${days.length} hari forecast dari "${file.name}" berhasil diimpor.`);
    } catch (error) {
      alert(`Impor gagal. ${(error as Error).message}`);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    void importFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const generateNextStrategy = async () => {
    setIsGenerating(true);
    try {
      const context = `
        Hotel: ${activeProperty.name}
        Total Rooms (Inventory): ${activeProperty.totalRooms}
        Current Price: Rp ${activeProperty.price.toLocaleString()}
        Forecast (Next 14 days): ${JSON.stringify(forecastData.slice(0, 14))}
        Competitors: ${JSON.stringify(competitors.map(c => ({ name: c.name, price: c.price })))}
        Upcoming Events: ${JSON.stringify(eventsData.filter(e => new Date(e.date) >= new Date()).slice(0, 5))}
      `;
      const prompt = `Berdasarkan data forecast, total inventory hotel (${activeProperty.totalRooms} kamar), harga kompetitor, dan event mendatang berikut: ${context}. 
      Berikan "Next Strategy" yang komprehensif untuk hotel ini. 
      Strategi harus mencakup:
      1. Penyesuaian Harga (Pricing Strategy)
      2. Strategi Distribusi (Distribution Strategy)
      3. Rekomendasi Promosi (Promotion Recommendations)
      4. Fokus Operasional (Operational Focus).
      Gunakan bahasa Indonesia yang profesional dan strategis.`;
      
      const response = await callGeminiAPI(prompt, "You are a Senior Revenue Strategy Director.");
      setStrategy(response);
    } catch (error) {
      setStrategy("Gagal menghasilkan strategi. Silakan coba lagi.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex justify-between items-center bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
        <div>
          <h2 className="text-2xl font-black text-slate-800">Revenue Forecast & Strategy</h2>
          <div className="flex items-center gap-3 mt-1">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Predictive analytics & strategic planning</p>
            {isSample && <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-black uppercase">Data contoh</span>}
            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-black uppercase tracking-tighter border border-slate-200">Inventory: {activeProperty.totalRooms} Rooms</span>
          </div>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setShowImport(!showImport)}
            className="px-6 py-3 bg-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-slate-200 transition-all"
          >
            <Download size={16}/> {showImport ? 'Close Import' : 'Import CSV'}
          </button>
          <button 
            onClick={generateNextStrategy}
            disabled={isGenerating}
            className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-50"
          >
            {isGenerating ? <Loader size={16} className="animate-spin"/> : <Sparkles size={16}/>}
            {isGenerating ? 'Generating...' : 'Generate Next Strategy'}
          </button>
        </div>
      </div>

      {showImport && (
        <div className="bg-indigo-50 p-8 rounded-[40px] border border-indigo-100 animate-fade-in-up">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg">
              <FileSpreadsheet size={20}/>
            </div>
            <div>
              <h4 className="font-black text-indigo-900 uppercase text-xs tracking-widest">Template Impor Data (CSV)</h4>
              <p className="text-[10px] text-indigo-600 font-bold">Download template and upload your PMS data</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <p className="text-xs text-indigo-900/70 font-medium leading-relaxed">
                Gunakan format kolom berikut untuk import data forecast dari PMS Anda. 
                <span className="block mt-1 text-indigo-600 font-bold italic">Rekomendasi: Gunakan data 30 hari ke depan (Monthly Rolling Forecast).</span>
              </p>
              <div className="bg-white p-4 rounded-2xl border border-indigo-100 font-mono text-[10px] text-slate-600">
                Date | Occupancy (%) | Pickup | ADR | RevPAR
              </div>
              <button 
                onClick={downloadTemplate}
                className="text-[10px] font-black text-indigo-600 uppercase flex items-center gap-1 hover:underline"
              >
                <Download size={12}/> Download 30-Day Template.csv
              </button>
            </div>
            <div 
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void importFile(e.dataTransfer.files?.[0]);
              }}
              className="border-2 border-dashed border-indigo-200 rounded-[32px] flex flex-col items-center justify-center p-8 bg-white/50 hover:bg-white transition-all cursor-pointer group relative"
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept=".csv"
              />
              <UploadCloud size={32} className="text-indigo-300 group-hover:text-indigo-600 transition-colors mb-2"/>
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest group-hover:text-indigo-600">Klik atau tarik file CSV ke sini</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card title="Revenue & Demand Projection">
            <div className="h-96 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={forecastData}>
                  <defs>
                    <linearGradient id="colorOcc" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/>
                  <XAxis dataKey="date" tick={{fontSize: 10}} />
                  <YAxis tick={{fontSize: 10}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="top" align="right" height={36}/>
                  <Area type="monotone" dataKey="occupancy" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorOcc)" name="Occupancy %" />
                  <Line type="monotone" dataKey="pickup" stroke="#f43f5e" strokeWidth={2} name="Daily Pickup" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {strategy && (
            <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-xl animate-fade-in-up">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
                  <Sparkles size={24}/>
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-800">AI Next Strategy Plan</h3>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Generated based on current market intelligence</p>
                </div>
              </div>
              <div className="prose prose-slate max-w-none">
                <div className="text-sm text-slate-600 font-medium leading-relaxed whitespace-pre-line bg-slate-50 p-8 rounded-[32px] border border-slate-100">
                  {strategy}
                </div>
              </div>
              <div className="mt-8 flex justify-end gap-3">
                <button className="px-6 py-3 bg-slate-100 text-slate-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all">Save to PDF</button>
                <button className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all">Apply Strategy</button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-8">
          <Card title="Forecast Summary">
            <div className="space-y-6 mt-4">
              <div className="p-5 bg-emerald-50 rounded-3xl border border-emerald-100">
                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Avg Occupancy (14d)</p>
                <p className="text-3xl font-black text-emerald-700">82.4%</p>
                <div className="flex items-center gap-1 mt-1 text-[10px] font-bold text-emerald-600">
                  <ArrowUp size={12}/> 4.2% vs last week
                </div>
              </div>
              <div className="p-5 bg-indigo-50 rounded-3xl border border-indigo-100">
                <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-1">Forecasted RevPAR</p>
                <p className="text-3xl font-black text-indigo-700">Rp 985k</p>
                <div className="flex items-center gap-1 mt-1 text-[10px] font-bold text-indigo-600">
                  <ArrowUp size={12}/> 1.5% vs target
                </div>
              </div>
              <div className="p-5 bg-amber-50 rounded-3xl border border-amber-100">
                <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-1">Pickup Velocity</p>
                <p className="text-3xl font-black text-amber-700">+12</p>
                <p className="text-[10px] font-bold text-amber-600 mt-1">Rooms per day avg</p>
              </div>
            </div>
          </Card>

          <Card title="Strategy Checklist">
            <div className="space-y-4 mt-4">
              {[
                { label: 'Update OTA Rates', done: true },
                { label: 'Check Event Parity', done: true },
                { label: 'Review Comp Set', done: false },
                { label: 'Adjust Group Ceilings', done: false },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 p-4 bg-slate-50/50 rounded-2xl border border-slate-50">
                  <div className={`w-5 h-5 rounded-lg flex items-center justify-center ${item.done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-400'}`}>
                    {item.done ? <Check size={12}/> : <div className="w-2 h-2 bg-slate-300 rounded-full"/>}
                  </div>
                  <span className={`text-xs font-bold ${item.done ? 'text-slate-400 line-through' : 'text-slate-700'}`}>{item.label}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

interface Promo {
    id: string;
    name: string;
    discount: number;
    bookingPeriod?: string;
    stayPeriod?: string;
    nonStackable?: boolean;
}

interface OtaLogic {
    name: string;
    commission: number;
    color: string;
    bg: string;
    border: string;
    calculationMethod?: string;
    savedMainPromoId: string | null;
    savedStackableIds: string[];
    mainPromos: Promo[];
    stackablePromos: Promo[];
    scenarios?: { name: string, main: string, stack: string[] }[];
}

const PricingView: React.FC<{ 
    recommendations: any[], 
    onOptimize: () => void, 
    isLoading: boolean,
    barRate: number,
    setBarRate: (val: number) => void,
    promotions: any[],
    setPromotions: (val: any[]) => void,
    onAnalyzeParity: () => void,
    parityAnalysis: string,
    isParityLoading: boolean,
    bookingUrl: string,
    onDeletePromotion: (id: number) => void,
    onAddPromotion: () => void
}> = ({ recommendations, onOptimize, isLoading, barRate, setBarRate, promotions, setPromotions, onAnalyzeParity, parityAnalysis, isParityLoading, bookingUrl, onDeletePromotion, onAddPromotion }) => {
    const pendingCount = recommendations.filter(r => r.status === 'Pending').length;
    const [calcPrice, setCalcPrice] = useState<number>(barRate);
    const [selectedOtaName, setSelectedOtaName] = useStickyState('Trip.com', 'selected_ota_pricing_v1');

    // Keep calcPrice synchronized with global dashboard barRate
    useEffect(() => {
        setCalcPrice(barRate);
    }, [barRate]);
    const [selectedMainPromoId, setSelectedMainPromoId] = useState<string | null>(null);
    const [selectedStackableIds, setSelectedStackableIds] = useState<string[]>([]);
    const [isEditMode, setIsEditMode] = useState(false);

    // Reverse calc state
    const [revSellingPrice, setRevSellingPrice] = useState<number>(500000);
    const [revTotalDiscount, setRevTotalDiscount] = useState<number>(20);
    const [staticRates, setStaticRates] = useStickyState<any[]>([], 'ota_static_rates_v1');
    const [b2bNett, setB2bNett] = useState<number>(400000);
    const [b2bDisc, setB2bDisc] = useState<number>(10);

    const [b2bOtaName, setB2bOtaName] = useState<string>('');
    const [isManualOta, setIsManualOta] = useState<boolean>(false);

    const [otaLogics, setOtaLogics] = useStickyState<OtaLogic[]>([
        { 
            name: 'Trip.com', 
            commission: 0.15, 
            color: 'text-blue-600', 
            bg: 'bg-blue-50',
            border: 'border-blue-100',
            calculationMethod: 'Additive',
            savedMainPromoId: null,
            savedStackableIds: [],
            mainPromos: [
                { id: 'basic', name: 'Basic Deal', discount: 25, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
                { id: 'early', name: 'Early Bird', discount: 20, bookingPeriod: '14 days prior', stayPeriod: 'Anytime' },
                { id: 'last', name: 'Last Minute', discount: 15, bookingPeriod: '0-3 days prior', stayPeriod: 'Anytime' },
                { id: 'package', name: 'Package', discount: 56, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
                { id: 'mega', name: 'Campaign (Mega Sale)', discount: 25, nonStackable: true, bookingPeriod: '15-30 Apr', stayPeriod: '15 Apr - 30 May' },
            ],
            stackablePromos: [
                { id: 'mobile', name: 'Mobile Rate', discount: 15, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
                { id: 'tripplus', name: 'Member (TripPlus)', discount: 10, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
                { id: 'smart', name: 'Smart Choice', discount: 5, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
                { id: 'coin', name: 'Coin / Cashback', discount: 5, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
            ],
            scenarios: [
                { name: 'Basic + Stackable', main: 'basic', stack: ['mobile', 'tripplus'] },
                { name: 'Package + Member', main: 'package', stack: ['tripplus'] },
                { name: 'Mega Sale', main: 'mega', stack: [] },
            ]
        },
        { 
            name: 'Booking.com', 
            commission: 0.18, 
            color: 'text-indigo-600', 
            bg: 'bg-indigo-50',
            border: 'border-indigo-100',
            calculationMethod: 'Multiplicative',
            savedMainPromoId: null,
            savedStackableIds: [],
            mainPromos: [
                { id: 'basic', name: 'Standard Discount', discount: 10, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
                { id: 'genius', name: 'Genius Discount', discount: 15, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
            ],
            stackablePromos: [
                { id: 'mobile', name: 'Mobile Rate', discount: 10, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
            ],
            scenarios: []
        },
        { 
            name: 'Agoda', 
            commission: 0.20, 
            color: 'text-rose-600', 
            bg: 'bg-rose-50',
            border: 'border-rose-100',
            calculationMethod: 'Additive',
            savedMainPromoId: null,
            savedStackableIds: [],
            mainPromos: [
                { id: 'basic', name: 'Agoda VIP', discount: 12, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
            ],
            stackablePromos: [
                { id: 'mobile', name: 'Mobile App Only', discount: 10, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
            ],
            scenarios: []
        },
        { 
            name: 'Traveloka', 
            commission: 0.18, 
            color: 'text-sky-600', 
            bg: 'bg-sky-50',
            border: 'border-sky-100',
            calculationMethod: 'Hybrid',
            savedMainPromoId: 'basic-deal',
            savedStackableIds: ['mobile-rate', 'member-rate', 'affiliate-rate'],
            mainPromos: [
                { id: 'basic-deal', name: 'Basic Deal', discount: 45.14, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
                { id: 'epic-sale', name: 'Epic Sale', discount: 20, bookingPeriod: '1-7 May', stayPeriod: '1-31 May' },
            ],
            stackablePromos: [
                { id: 'mobile-rate', name: 'Mobile Rateplan', discount: 10, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
                { id: 'member-rate', name: 'Member Rateplan', discount: 10, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
                { id: 'affiliate-rate', name: 'Affiliate Rateplan', discount: 15, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
            ],
            scenarios: [
                { name: 'Traveloka Full Stack', main: 'basic-deal', stack: ['mobile-rate', 'member-rate', 'affiliate-rate'] }
            ]
        },
        { 
            name: 'Tiket.com', 
            commission: 0.15, 
            color: 'text-yellow-600', 
            bg: 'bg-yellow-50',
            border: 'border-yellow-100',
            calculationMethod: 'Multiplicative',
            savedMainPromoId: null,
            savedStackableIds: [],
            mainPromos: [
                { id: 'basic', name: 'Tiket Sale', discount: 15, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
            ],
            stackablePromos: [
                { id: 'mobile', name: 'App Only', discount: 10, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
            ],
            scenarios: []
        },
        { 
            name: 'Expedia', 
            commission: 0.18, 
            color: 'text-amber-600', 
            bg: 'bg-amber-50', 
            border: 'border-amber-100',
            calculationMethod: 'Additive',
            savedMainPromoId: null,
            savedStackableIds: [],
            mainPromos: [
                { id: 'basic', name: 'Member Deal', discount: 10, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
            ],
            stackablePromos: [
                { id: 'mobile', name: 'Mobile App', discount: 10, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
            ],
            scenarios: []
        },
    ], 'ota_logics_v5');

    const resetToDefaults = () => {
        if (confirm('Reset all OTA calculator logic to defaults? This will erase your custom edits.')) {
            resetStickyState('ota_logics_v5');
        }
    };

    const currentOta = otaLogics.find(o => o.name === selectedOtaName) || otaLogics[0];
    
    // Load saved setup when switching OTAs
    useEffect(() => {
        const ota = otaLogics.find(o => o.name === selectedOtaName);
        if (ota) {
            setSelectedMainPromoId(ota.savedMainPromoId || null);
            setSelectedStackableIds(ota.savedStackableIds || []);
        }
    }, [selectedOtaName]);

    // Aggregate active promotions from all saved OTA setups
    useEffect(() => {
        const activeSummary: any[] = [];
        
        // Group by OTA for breakdown
        otaLogics.forEach(ota => {
            if (ota.savedMainPromoId || (ota.savedStackableIds && ota.savedStackableIds.length > 0)) {
                const main = ota.mainPromos?.find(p => p.id === ota.savedMainPromoId);
                const stacks = ota.stackablePromos?.filter(p => ota.savedStackableIds?.includes(p.id)) || [];
                
                if (main || stacks.length > 0) {
                    const isAdditive = (ota.calculationMethod || 'Additive') === 'Additive';
                    
                    let totalDiscount = 0;
                    const breakdown: string[] = [];

                    if (ota.calculationMethod === 'Hybrid') {
                        // Hybrid Logic: (Base * (1 - Main%)) * (1 - SumAddons%)
                        let channelSum = 0;
                        stacks.forEach(s => {
                            channelSum += s.discount;
                            breakdown.push(`${s.name} (${s.discount}%)`);
                        });
                        
                        const mainDisc = main ? main.discount : 0;
                        if (main) breakdown.unshift(`${main.name} (${main.discount}%)`);

                        const multiplier = (1 - mainDisc / 100) * (1 - channelSum / 100);
                        totalDiscount = Number(((1 - multiplier) * 100).toFixed(2));
                    } else if (isAdditive) {
                        if (main) {
                            totalDiscount += main.discount;
                            breakdown.push(`${main.name} (${main.discount}%)`);
                        }
                        if (main && !main.nonStackable) {
                            stacks.forEach(s => {
                                totalDiscount += s.discount;
                                breakdown.push(`${s.name} (${s.discount}%)`);
                            });
                        } else if (!main) {
                             stacks.forEach(s => {
                                totalDiscount += s.discount;
                                breakdown.push(`${s.name} (${s.discount}%)`);
                            });
                        }
                    } else {
                        // Multiplicative
                        let runningMultiplier = 1;
                        if (main) {
                            runningMultiplier *= (1 - main.discount / 100);
                            breakdown.push(`${main.name} (${main.discount}%)`);
                        }
                        if (main && !main.nonStackable) {
                            stacks.forEach(s => {
                                runningMultiplier *= (1 - s.discount / 100);
                                breakdown.push(`${s.name} (${s.discount}%)`);
                            });
                        } else if (!main) {
                            stacks.forEach(s => {
                                runningMultiplier *= (1 - s.discount / 100);
                                breakdown.push(`${s.name} (${s.discount}%)`);
                            });
                        }
                        totalDiscount = Number(((1 - runningMultiplier) * 100).toFixed(1));
                    }

                    // Calculate Selling Rate and Nett to Hotel
                    const sellingVal = Math.round(barRate * (1 - totalDiscount / 100));
                    const nettVal = Math.round(sellingVal * (1 - ota.commission));
                    
                    breakdown.push(`Selling: Rp ${sellingVal.toLocaleString()}`);
                    breakdown.push(`Nett: Rp ${nettVal.toLocaleString()}`);

                    activeSummary.push({
                        id: `ota-${ota.name}`,
                        name: `[${ota.name}] Combined Setup`,
                        totalDiscount,
                        breakdown,
                        isMultiplicative: !isAdditive,
                        otaName: ota.name,
                        status: 'Active'
                    });
                }
            }
        });

        // Add static rates
        staticRates.forEach(rate => {
            activeSummary.push({
                ...rate,
                status: 'Active'
            });
        });

        setPromotions(activeSummary);
    }, [otaLogics, staticRates, barRate]);

    const handleAddOtaAutomatically = () => {
        const name = prompt("Enter OTA Name (e.g. Pegipegi, Airbnb):");
        if (!name) return;
        const type = confirm("Use ADDITIVE logic? (OK = Additive, Cancel = Multiplicative)") ? 'Additive' : 'Multiplicative';
        
        const newOta = {
            name,
            commission: 0.18,
            color: 'text-purple-600',
            bg: 'bg-purple-50',
            border: 'border-purple-100',
            calculationMethod: type,
            savedMainPromoId: 'basic',
            savedStackableIds: ['mobile'],
            mainPromos: [
                { id: 'basic', name: 'Basic Discount', discount: 10, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
                { id: 'early', name: 'Early Bird', discount: 15, bookingPeriod: '7 days prior', stayPeriod: 'Anytime' },
            ],
            stackablePromos: [
                { id: 'mobile', name: 'Mobile Rate', discount: 10, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
                { id: 'member', name: 'Member Rate', discount: 5, bookingPeriod: 'Anytime', stayPeriod: 'Anytime' },
            ],
            scenarios: [
                { name: 'Basic + Mobile', main: 'basic', stack: ['mobile'] }
            ]
        };
        
        setOtaLogics([...otaLogics, newOta]);
        setSelectedOtaName(name);
        setSelectedMainPromoId('basic');
        setSelectedStackableIds(['mobile']);
        alert(`${name} added with ${type} logic and automatically saved to Active Promotions.`);
    };

    const handleSaveOtaSetup = () => {
        const updatedLogics = otaLogics.map(o => {
            if (o.name === selectedOtaName) {
                return {
                    ...o,
                    savedMainPromoId: selectedMainPromoId,
                    savedStackableIds: selectedStackableIds
                };
            }
            return o;
        });
        setOtaLogics(updatedLogics);
        alert(`Setup for ${selectedOtaName} saved to summary!`);
    };

    // Calculation Logic
    const steps: { label: string, value: number, discount?: number }[] = [
        { label: 'Base Rate (BAR)', value: calcPrice }
    ];

    const isAdditive = (currentOta.calculationMethod || 'Additive') === 'Additive';
    const isHybrid = currentOta.calculationMethod === 'Hybrid';

    let runningPrice = calcPrice;
    const mainPromo = currentOta.mainPromos?.find(p => p.id === selectedMainPromoId);
    
    if (mainPromo) {
        if (isHybrid) {
            // Hybrid Logic for Traveloka: (Base - Main Promotion) -> Kemudian dipotong (Total Add-on Sum)
            const mainD = mainPromo.discount;
            const priceAfterMain = calcPrice * (1 - mainD / 100);
            steps.push({ label: `Main Promo: ${mainPromo.name}`, value: priceAfterMain, discount: mainD });
            
            let channelSum = 0;
            currentOta.stackablePromos?.forEach(s => {
                if (selectedStackableIds.includes(s.id)) {
                    channelSum += s.discount;
                }
            });
            
            runningPrice = priceAfterMain * (1 - channelSum / 100);
            steps.push({ label: `Hybrid Stack (Total Add-ons: ${channelSum}%)`, value: runningPrice, discount: channelSum });
        } else if (isAdditive) {
            let totalDiscount = mainPromo.discount;
            if (!mainPromo.nonStackable) {
                currentOta.stackablePromos?.forEach(s => {
                    if (selectedStackableIds.includes(s.id)) {
                        totalDiscount += s.discount;
                    }
                });
            }
            runningPrice = calcPrice * (1 - totalDiscount / 100);
            steps.push({ label: `Total Discount (${totalDiscount}%)`, value: runningPrice, discount: totalDiscount });
        } else {
            // Multiplicative logic
            runningPrice = runningPrice * (1 - mainPromo.discount / 100);
            steps.push({ label: `Main Promo: ${mainPromo.name}`, value: runningPrice, discount: mainPromo.discount });
            
            if (!mainPromo.nonStackable) {
                currentOta.stackablePromos?.forEach(s => {
                    if (selectedStackableIds.includes(s.id)) {
                        runningPrice = runningPrice * (1 - s.discount / 100);
                        steps.push({ label: `Stackable: ${s.name}`, value: runningPrice, discount: s.discount });
                    }
                });
            }
        }
    }

    const finalSellingRate = runningPrice;
    
    // Booking.com special fees
    let commissionAmt = finalSellingRate * currentOta.commission;
    let vatOnComm = 0;
    let bankFee = 0;
    
    if (selectedOtaName === 'Booking.com') {
        vatOnComm = commissionAmt * 0.11;
        bankFee = finalSellingRate * 0.023;
    }
    
    const nettAmt = finalSellingRate - commissionAmt - vatOnComm - bankFee;
    const nettNett = nettAmt / 1.21;

    // Reverse Calculation for Display
    const revBarRequired = revSellingPrice / (1 - revTotalDiscount / 100);
    const revComm = revSellingPrice * currentOta.commission;
    let revVatOnComm = 0;
    let revBankFee = 0;
    if (selectedOtaName === 'Booking.com') {
        revVatOnComm = revComm * 0.11;
        revBankFee = revSellingPrice * 0.023;
    }
    const revNett = revSellingPrice - revComm - revVatOnComm - revBankFee;
    
    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
                <div>
                    <h3 className="text-2xl font-black text-slate-800">Revenue & Pricing Control</h3>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Manage BAR, Promotions & Calculations</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: BAR & Promotions */}
                <div className="space-y-8">
                    {/* BAR Rate Control */}
                    <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                                <DollarSign size={20}/>
                            </div>
                            <h4 className="font-black text-slate-800 uppercase text-xs tracking-widest">Base Available Rate (BAR)</h4>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Current BAR Rate</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-400">Rp</span>
                                    <input 
                                        type="number" 
                                        value={barRate}
                                        onChange={(e) => setBarRate(Number(e.target.value))}
                                        className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl font-black text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Active Promotions Summary */}
                    <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600">
                                    <Tag size={20}/>
                                </div>
                                <h4 className="font-black text-slate-800 uppercase text-xs tracking-widest">Active Promotions Summary (All OTAs)</h4>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="px-3 py-1 bg-slate-100 rounded-full text-[8px] font-black text-slate-400 uppercase">
                                    Multi-OTA Sync
                                </div>
                            </div>
                        </div>
                        <div className="space-y-3">
                            {promotions.length > 0 ? promotions.map(promo => (
                                <div key={promo.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between group">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <p className="font-black text-slate-800 text-[10px] uppercase tracking-tight">{promo.name}</p>
                                            {promo.totalDiscount !== undefined && (
                                                <span className="px-2 py-0.5 bg-rose-100 text-rose-700 text-[9px] font-black rounded-md">
                                                    -{promo.totalDiscount}% Total
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex flex-wrap gap-2 mt-1">
                                            {promo.breakdown ? (
                                                promo.breakdown.map((b: string, i: number) => (
                                                    <p key={i} className="text-[8px] font-bold text-slate-400 uppercase bg-white px-2 py-0.5 rounded border border-slate-100 italic">
                                                        {b}
                                                    </p>
                                                ))
                                            ) : (
                                                <>
                                                    <p className="text-[8px] font-bold text-slate-400 uppercase">-{promo.discount}% Discount</p>
                                                    {promo.bookingPeriod && <p className="text-[8px] font-bold text-indigo-400 uppercase">Book: {promo.bookingPeriod}</p>}
                                                    {promo.stayPeriod && <p className="text-[8px] font-bold text-emerald-400 uppercase">Stay: {promo.stayPeriod}</p>}
                                                </>
                                            )}
                                            {promo.isMultiplicative && (
                                                <p className="text-[7px] font-bold text-amber-500 uppercase italic">(Multiplicative)</p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {promo.otaName && (
                                            <button 
                                                onClick={() => {
                                                    setSelectedOtaName(promo.otaName);
                                                    document.getElementById('ota-calculator')?.scrollIntoView({ behavior: 'smooth' });
                                                }}
                                                className="p-2 text-slate-300 hover:text-indigo-600 hover:bg-white rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                                title="Edit in Calculator"
                                            >
                                                <Settings size={14}/>
                                            </button>
                                        )}
                                        <button 
                                            onClick={() => {
                                                if (promo.id.startsWith('ota-')) {
                                                    const otaName = promo.otaName;
                                                    const updatedLogics = otaLogics.map(o => {
                                                        if (o.name === otaName) {
                                                            return { ...o, savedMainPromoId: null, savedStackableIds: [] };
                                                        }
                                                        return o;
                                                    });
                                                    setOtaLogics(updatedLogics);
                                                } else {
                                                    setStaticRates(prev => prev.filter(r => r.id !== promo.id));
                                                }
                                            }}
                                            className="p-2 text-slate-300 hover:text-rose-600 hover:bg-white rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                            title="Remove from Summary"
                                        >
                                            <Trash2 size={14}/>
                                        </button>
                                        <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-[8px] font-black uppercase rounded-md">Live</span>
                                    </div>
                                </div>
                            )) : (
                                <div className="py-8 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">No Promotions Selected</p>
                                    <p className="text-[8px] font-bold text-slate-300 uppercase mt-1">Select an OTA & Promo in the Calculator</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* B2B / Static Rate Calculator */}
                    <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                            <Calculator size={80} className="text-indigo-600"/>
                        </div>
                        <div className="flex items-center gap-3 mb-6 relative">
                            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                                <Briefcase size={20}/>
                            </div>
                            <h4 className="font-black text-slate-800 uppercase text-xs tracking-widest">B2B / Static Rate Calculator</h4>
                        </div>
                        <div className="space-y-4 relative">
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Partner / OTA Name</label>
                                <div className="flex gap-2">
                                    {!isManualOta ? (
                                        <select 
                                            value={b2bOtaName}
                                            onChange={(e) => {
                                                if (e.target.value === 'MANUAL') {
                                                    setIsManualOta(true);
                                                    setB2bOtaName('');
                                                } else {
                                                    setB2bOtaName(e.target.value);
                                                }
                                            }}
                                            className="flex-1 px-4 py-3 bg-slate-50 border-none rounded-2xl font-black text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm appearance-none"
                                        >
                                            <option value="">Select Platform...</option>
                                            {otaLogics.map(o => <option key={o.name} value={o.name}>{o.name}</option>)}
                                            <option value="MANUAL">+ Other Partner (Manual)</option>
                                        </select>
                                    ) : (
                                        <div className="flex-1 relative">
                                            <input 
                                                type="text" 
                                                placeholder="Enter Partner Name..."
                                                value={b2bOtaName}
                                                onChange={(e) => setB2bOtaName(e.target.value)}
                                                className="w-full px-4 py-3 bg-slate-50 border-none rounded-2xl font-black text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                                            />
                                            <button 
                                                onClick={() => setIsManualOta(false)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500"
                                            >
                                                <X size={14}/>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Selling Rate (Public Price)</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-400">Rp</span>
                                    <input 
                                        type="number" 
                                        value={b2bNett}
                                        onChange={(e) => setB2bNett(Number(e.target.value))}
                                        className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-2xl font-black text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block flex justify-between">
                                    <span>Adjustable Discount (%)</span>
                                    <span className="text-indigo-600 font-black">{b2bDisc}%</span>
                                </label>
                                <input 
                                    type="range" 
                                    min="0" 
                                    max="50" 
                                    step="1"
                                    value={b2bDisc}
                                    onChange={(e) => setB2bDisc(Number(e.target.value))}
                                    className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                />
                                <div className="flex justify-between text-[8px] font-bold text-slate-300 uppercase mt-1">
                                    <span>0%</span>
                                    <span>25%</span>
                                    <span>50%</span>
                                </div>
                            </div>
                            
                            <div className="p-4 bg-slate-900 rounded-2xl text-white">
                                <div className="flex justify-between items-center">
                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Static Rate (Received by Hotel)</span>
                                    <span className="text-xl font-black text-emerald-400">Rp {Math.round(b2bNett * (1 - b2bDisc / 100)).toLocaleString()}</span>
                                </div>
                            </div>

                            <button 
                                onClick={() => {
                                    if (!b2bOtaName) {
                                        alert("Please select or enter a Partner/OTA name.");
                                        return;
                                    }
                                    const receivedRate = Math.round(b2bNett * (1 - b2bDisc / 100));
                                    const newStatic = {
                                        id: `static-${Date.now()}`,
                                        name: `[Static/B2B] ${b2bOtaName}`,
                                        totalDiscount: b2bDisc,
                                        breakdown: [`Selling Rate: Rp ${b2bNett.toLocaleString()}`, `Static/Nett: Rp ${receivedRate.toLocaleString()}`],
                                        rate: receivedRate
                                    };
                                    setStaticRates([...staticRates, newStatic]);
                                    setB2bOtaName('');
                                    setIsManualOta(false);
                                    alert(`Static rate for ${b2bOtaName} saved!`);
                                }}
                                className="w-full py-3 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all"
                            >
                                <Plus size={14}/> Save to Active Promotions
                            </button>
                        </div>
                    </div>

                    {/* Reverse Calculator */}
                    <div className="bg-slate-900 p-8 rounded-[40px] text-white shadow-xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                            <RefreshCw size={80} className="text-white"/>
                        </div>
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center text-white/80">
                                <RefreshCw size={20}/>
                            </div>
                            <h4 className="font-black uppercase text-xs tracking-widest">Reverse Calculator</h4>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Nett to Hotel (Receive)</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-600 text-xs">Rp</span>
                                    <input 
                                        type="number" 
                                        value={Math.round(revNett)}
                                        onChange={(e) => {
                                            const val = Number(e.target.value);
                                            const comm = currentOta.commission;
                                            let divider = 1 - comm;
                                            if (selectedOtaName === 'Booking.com') {
                                                divider = 1 - (comm * 1.11) - 0.023;
                                            }
                                            setRevSellingPrice(val / divider);
                                        }}
                                        className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-2xl font-black text-emerald-400 outline-none focus:ring-2 focus:ring-emerald-500"
                                        placeholder="Enter target nett"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Target Selling Rate</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-600 text-xs">Rp</span>
                                    <input 
                                        type="number" 
                                        value={revSellingPrice}
                                        onChange={(e) => setRevSellingPrice(Number(e.target.value))}
                                        className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-2xl font-black text-white outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Planned Total Discount (%)</label>
                                <div className="space-y-1">
                                    <input 
                                        type="number" 
                                        value={revTotalDiscount}
                                        onChange={(e) => setRevTotalDiscount(Number(e.target.value))}
                                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-2xl font-black text-white outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                    <p className="text-[8px] text-slate-500 uppercase italic">Input 64 if you want basic deal 54% + member 10% (additive)</p>
                                </div>
                            </div>
                            <div className="pt-4 border-t border-white/10 space-y-2">
                                <div className="flex justify-between items-center text-[10px] font-black text-slate-500 uppercase">
                                    <span>Required BAR Rate</span>
                                    <span className="text-indigo-400 text-sm">Rp {Math.round(revBarRequired).toLocaleString()}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>

                {/* Right Column: Advanced Calculator & Recommendations */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Advanced OTA Pricing Calculator */}
                    <div id="ota-calculator" className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm overflow-hidden">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 shadow-inner">
                                    <Calculator size={24}/>
                                </div>
                                <div>
                                    <h4 className="font-black text-slate-800 uppercase text-xs tracking-widest">Advanced OTA Calculator</h4>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Layered Discount Simulation</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button 
                                    onClick={handleSaveOtaSetup}
                                    className="px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 shadow-lg shadow-indigo-100"
                                >
                                    <Save size={12}/> Save Setup
                                </button>
                                {isEditMode && (
                                    <button 
                                        onClick={resetToDefaults}
                                        className="px-4 py-2 bg-slate-100 text-slate-400 hover:text-rose-500 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                                    >
                                        Reset Defaults
                                    </button>
                                )}
                                <button 
                                    onClick={() => setIsEditMode(!isEditMode)}
                                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                                        isEditMode 
                                        ? 'bg-rose-100 text-rose-600' 
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                    {isEditMode ? 'Exit Edit Mode' : 'Edit Calculator Logic'}
                                </button>
                            </div>
                        </div>

                        <div className="space-y-8">
                            {/* Step 1: Input BAR */}
                            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Step 1: Input Base Rate (BAR)</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-400">Rp</span>
                                    <input 
                                        type="number" 
                                        value={calcPrice}
                                        onChange={(e) => setCalcPrice(Number(e.target.value))}
                                        className="w-full pl-12 pr-4 py-4 bg-white border-none rounded-2xl font-black text-slate-800 text-xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all shadow-sm"
                                    />
                                </div>
                            </div>

                            {/* Step 2: Select OTA */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between px-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Step 2: Select OTA Platform</label>
                                    <button 
                                        onClick={handleAddOtaAutomatically}
                                        className="px-3 py-1 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-lg text-[10px] font-black uppercase tracking-tight flex items-center gap-1 transition-all"
                                    >
                                        <Plus size={12}/> Create New OTA
                                    </button>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                    {otaLogics.map(ota => (
                                        <div key={ota.name} className="relative group">
                                            <div 
                                                onClick={() => {
                                                    setSelectedOtaName(ota.name);
                                                    setSelectedMainPromoId(null);
                                                    setSelectedStackableIds([]);
                                                }}
                                                className={`w-full p-4 rounded-2xl border transition-all flex flex-col items-center gap-2 cursor-pointer ${
                                                    selectedOtaName === ota.name 
                                                    ? `${ota.bg} ${ota.border} shadow-md scale-[1.02]` 
                                                    : 'bg-white border-slate-100 hover:border-slate-200'
                                                }`}
                                            >
                                                <span className={`text-[10px] font-black uppercase tracking-widest ${selectedOtaName === ota.name ? ota.color : 'text-slate-400'}`}>
                                                    {ota.name}
                                                </span>
                                                {isEditMode ? (
                                                    <div className="flex flex-col items-center gap-2">
                                                        <div className="flex items-center gap-1">
                                                            <span className="text-[8px] font-bold text-slate-300">Comm:</span>
                                                            <input 
                                                                type="number"
                                                                step="0.01"
                                                                value={ota.commission}
                                                                onChange={(e) => {
                                                                    const val = Number(e.target.value);
                                                                    setOtaLogics(otaLogics.map(o => o.name === ota.name ? { ...o, commission: val } : o));
                                                                }}
                                                                className="w-10 bg-transparent border-none p-0 text-[8px] font-black text-slate-600 focus:ring-0"
                                                            />
                                                        </div>
                                                        <button 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                if (confirm(`Hapus OTA ${ota.name}?`)) {
                                                                    setOtaLogics(otaLogics.filter(o => o.name !== ota.name));
                                                                    if (selectedOtaName === ota.name) setSelectedOtaName(otaLogics[0]?.name || '');
                                                                }
                                                            }}
                                                            className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                                        >
                                                            <Trash2 size={12}/>
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span className="text-[8px] font-bold text-slate-300">Comm: {Math.round(ota.commission * 100)}%</span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Scenario Presets */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between px-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Quick Scenarios</label>
                                    {isEditMode && (
                                        <button 
                                            onClick={() => {
                                                const newScen = { name: 'New Scenario', main: '', stack: [] };
                                                setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, scenarios: [...(o.scenarios || []), newScen] } : o));
                                            }}
                                            className="text-[10px] font-black text-indigo-600 uppercase"
                                        >
                                            + Add Scenario
                                        </button>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {currentOta.scenarios?.map((scen, idx) => (
                                        <div key={idx} className="flex items-center gap-1">
                                            {isEditMode ? (
                                                <div className="flex items-center bg-slate-100 rounded-xl px-3 py-2 gap-2">
                                                    <input 
                                                        type="text"
                                                        value={scen.name}
                                                        onChange={(e) => {
                                                            const newScenarios = [...(currentOta.scenarios || [])];
                                                            newScenarios[idx] = { ...scen, name: e.target.value };
                                                            setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, scenarios: newScenarios } : o));
                                                        }}
                                                        className="bg-transparent border-none p-0 text-[9px] font-black uppercase text-slate-600 w-24 focus:ring-0"
                                                        placeholder="Scenario Name"
                                                    />
                                                    <select 
                                                        value={scen.main}
                                                        onChange={(e) => {
                                                            const newScenarios = [...(currentOta.scenarios || [])];
                                                            newScenarios[idx] = { ...scen, main: e.target.value };
                                                            setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, scenarios: newScenarios } : o));
                                                        }}
                                                        className="bg-transparent border-none p-0 text-[8px] font-bold text-slate-400 w-20 focus:ring-0"
                                                    >
                                                        <option value="">No Main</option>
                                                        {currentOta.mainPromos?.map(p => (
                                                            <option key={p.id} value={p.id}>{p.name}</option>
                                                        ))}
                                                    </select>
                                                    <div className="flex gap-1 overflow-x-auto max-w-[150px] no-scrollbar">
                                                        {currentOta.stackablePromos?.map(p => (
                                                            <button 
                                                                key={p.id}
                                                                onClick={() => {
                                                                    const newScenarios = [...(currentOta.scenarios || [])];
                                                                    const currentStack = scen.stack || [];
                                                                    const newStack = currentStack.includes(p.id) 
                                                                        ? currentStack.filter(id => id !== p.id) 
                                                                        : [...currentStack, p.id];
                                                                    newScenarios[idx] = { ...scen, stack: newStack };
                                                                    setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, scenarios: newScenarios } : o));
                                                                }}
                                                                className={`px-1.5 py-0.5 rounded text-[7px] font-bold transition-all ${
                                                                    scen.stack?.includes(p.id) 
                                                                    ? 'bg-emerald-500 text-white' 
                                                                    : 'bg-slate-200 text-slate-400'
                                                                }`}
                                                            >
                                                                {p.name.split(' ')[0]}
                                                            </button>
                                                        ))}
                                                    </div>
                                                    <button 
                                                        onClick={() => {
                                                            const newScenarios = currentOta.scenarios?.filter((_, i) => i !== idx);
                                                            setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, scenarios: newScenarios } : o));
                                                        }}
                                                        className="text-rose-500"
                                                    >
                                                        <Trash2 size={12}/>
                                                    </button>
                                                </div>
                                            ) : (
                                                <button 
                                                    onClick={() => {
                                                        setSelectedMainPromoId(scen.main);
                                                        setSelectedStackableIds(scen.stack);
                                                    }}
                                                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-[9px] font-black uppercase tracking-tight text-slate-600 transition-all"
                                                >
                                                    {scen.name}
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Step 3: Main Promo */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between px-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Step 3: Main Promotion (Non-Stackable)</label>
                                    {isEditMode && (
                                        <button 
                                            onClick={() => {
                                                const newPromo: any = { id: `custom-${Date.now()}`, name: 'New Promo', discount: 10, bookingPeriod: 'All Year', stayPeriod: 'All Year' };
                                                setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, mainPromos: [...(o.mainPromos || []), newPromo] } : o));
                                            }}
                                            className="text-[10px] font-black text-indigo-600 uppercase"
                                        >
                                            + Add Main Promo
                                        </button>
                                    )}
                                </div>
                                <div className="grid grid-cols-1 gap-2">
                                    {currentOta.mainPromos?.map((promo, idx) => (
                                        <div key={promo.id} className="relative">
                                            {isEditMode ? (
                                                <div className="p-4 rounded-2xl border border-slate-100 bg-white flex items-center gap-4">
                                                    <div className="flex flex-col gap-2 flex-1">
                                                        <input 
                                                            type="text"
                                                            value={promo.name}
                                                            onChange={(e) => {
                                                                const newPromos = [...(currentOta.mainPromos || [])];
                                                                newPromos[idx] = { ...promo, name: e.target.value };
                                                                setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, mainPromos: newPromos } : o));
                                                            }}
                                                            className="bg-transparent border-none p-0 text-xs font-black uppercase text-slate-600 focus:ring-0"
                                                            placeholder="Promo Name"
                                                        />
                                                        <div className="flex gap-2">
                                                            <input 
                                                                type="text"
                                                                value={promo.bookingPeriod || ''}
                                                                onChange={(e) => {
                                                                    const newPromos = [...(currentOta.mainPromos || [])];
                                                                    newPromos[idx] = { ...promo, bookingPeriod: e.target.value };
                                                                    setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, mainPromos: newPromos } : o));
                                                                }}
                                                                className="bg-slate-50 border-none rounded-md px-2 py-1 text-[8px] font-bold text-indigo-400 focus:ring-0 w-20"
                                                                placeholder="Booking Period"
                                                            />
                                                            <input 
                                                                type="text"
                                                                value={promo.stayPeriod || ''}
                                                                onChange={(e) => {
                                                                    const newPromos = [...(currentOta.mainPromos || [])];
                                                                    newPromos[idx] = { ...promo, stayPeriod: e.target.value };
                                                                    setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, mainPromos: newPromos } : o));
                                                                }}
                                                                className="bg-slate-50 border-none rounded-md px-2 py-1 text-[8px] font-bold text-emerald-400 focus:ring-0 w-20"
                                                                placeholder="Stay Period"
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <input 
                                                            type="number"
                                                            value={promo.discount}
                                                            onChange={(e) => {
                                                                const newPromos = [...(currentOta.mainPromos || [])];
                                                                newPromos[idx] = { ...promo, discount: Number(e.target.value) };
                                                                setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, mainPromos: newPromos } : o));
                                                            }}
                                                            className="w-12 bg-slate-50 rounded-lg px-2 py-1 text-xs font-black text-indigo-600 focus:ring-0"
                                                        />
                                                        <span className="text-[10px] font-black text-slate-400">%</span>
                                                    </div>
                                                    <button 
                                                        onClick={() => {
                                                            const newPromos = currentOta.mainPromos?.filter(p => p.id !== promo.id);
                                                            setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, mainPromos: newPromos } : o));
                                                        }}
                                                        className="p-1 text-rose-500"
                                                    >
                                                        <Trash2 size={14}/>
                                                    </button>
                                                </div>
                                            ) : (
                                                <button 
                                                    onClick={() => {
                                                        setSelectedMainPromoId(selectedMainPromoId === promo.id ? null : promo.id);
                                                        if (promo.nonStackable) setSelectedStackableIds([]);
                                                    }}
                                                    className={`w-full p-4 rounded-2xl border transition-all flex justify-between items-center ${
                                                        selectedMainPromoId === promo.id 
                                                        ? 'bg-indigo-600 border-indigo-700 text-white shadow-lg' 
                                                        : 'bg-white border-slate-100 hover:bg-slate-50 text-slate-600'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        {selectedMainPromoId === promo.id ? <CheckSquare size={16}/> : <Square size={16}/>}
                                                        <span className="text-xs font-black uppercase tracking-tight">{promo.name}</span>
                                                    </div>
                                                    <span className={`text-xs font-black ${selectedMainPromoId === promo.id ? 'text-white' : 'text-indigo-600'}`}>
                                                        -{promo.discount}%
                                                    </span>
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Step 4: Stackable Promos */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between px-1">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Step 4: Add-on Promos (Stackable)</label>
                                    {isEditMode && (
                                        <button 
                                            onClick={() => {
                                                const newPromo: any = { id: `custom-stack-${Date.now()}`, name: 'New Add-on', discount: 5, bookingPeriod: 'All Year', stayPeriod: 'All Year' };
                                                setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, stackablePromos: [...(o.stackablePromos || []), newPromo] } : o));
                                            }}
                                            className="text-[10px] font-black text-indigo-600 uppercase"
                                        >
                                            + Add Add-on
                                        </button>
                                    )}
                                </div>
                                <div className="grid grid-cols-1 gap-2">
                                    {currentOta.stackablePromos?.map((promo, idx) => (
                                        <div key={promo.id} className="relative">
                                            {isEditMode ? (
                                                <div className="p-4 rounded-2xl border border-slate-100 bg-white flex items-center gap-4">
                                                    <div className="flex flex-col gap-2 flex-1">
                                                        <input 
                                                            type="text"
                                                            value={promo.name}
                                                            onChange={(e) => {
                                                                const newPromos = [...(currentOta.stackablePromos || [])];
                                                                newPromos[idx] = { ...promo, name: e.target.value };
                                                                setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, stackablePromos: newPromos } : o));
                                                            }}
                                                            className="bg-transparent border-none p-0 text-xs font-black uppercase text-slate-600 focus:ring-0"
                                                            placeholder="Promo Name"
                                                        />
                                                        <div className="flex gap-2">
                                                            <input 
                                                                type="text"
                                                                value={promo.bookingPeriod || ''}
                                                                onChange={(e) => {
                                                                    const newPromos = [...(currentOta.stackablePromos || [])];
                                                                    newPromos[idx] = { ...promo, bookingPeriod: e.target.value };
                                                                    setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, stackablePromos: newPromos } : o));
                                                                }}
                                                                className="bg-slate-50 border-none rounded-md px-2 py-1 text-[8px] font-bold text-indigo-400 focus:ring-0 w-20"
                                                                placeholder="Booking Period"
                                                            />
                                                            <input 
                                                                type="text"
                                                                value={promo.stayPeriod || ''}
                                                                onChange={(e) => {
                                                                    const newPromos = [...(currentOta.stackablePromos || [])];
                                                                    newPromos[idx] = { ...promo, stayPeriod: e.target.value };
                                                                    setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, stackablePromos: newPromos } : o));
                                                                }}
                                                                className="bg-slate-50 border-none rounded-md px-2 py-1 text-[8px] font-bold text-emerald-400 focus:ring-0 w-20"
                                                                placeholder="Stay Period"
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <input 
                                                            type="number"
                                                            value={promo.discount}
                                                            onChange={(e) => {
                                                                const newPromos = [...(currentOta.stackablePromos || [])];
                                                                newPromos[idx] = { ...promo, discount: Number(e.target.value) };
                                                                setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, stackablePromos: newPromos } : o));
                                                            }}
                                                            className="w-12 bg-slate-50 rounded-lg px-2 py-1 text-xs font-black text-emerald-600 focus:ring-0"
                                                        />
                                                        <span className="text-[10px] font-black text-slate-400">%</span>
                                                    </div>
                                                    <button 
                                                        onClick={() => {
                                                            const newPromos = currentOta.stackablePromos?.filter(p => p.id !== promo.id);
                                                            setOtaLogics(otaLogics.map(o => o.name === selectedOtaName ? { ...o, stackablePromos: newPromos } : o));
                                                        }}
                                                        className="p-1 text-rose-500"
                                                    >
                                                        <Trash2 size={14}/>
                                                    </button>
                                                </div>
                                            ) : (
                                                selectedMainPromoId && !currentOta.mainPromos?.find(p => p.id === selectedMainPromoId)?.nonStackable && (
                                                    <button 
                                                        onClick={() => {
                                                            if (selectedStackableIds.includes(promo.id)) {
                                                                setSelectedStackableIds(selectedStackableIds.filter(id => id !== promo.id));
                                                            } else {
                                                                setSelectedStackableIds([...selectedStackableIds, promo.id]);
                                                            }
                                                        }}
                                                        className={`w-full p-4 rounded-2xl border transition-all flex justify-between items-center ${
                                                            selectedStackableIds.includes(promo.id) 
                                                            ? 'bg-emerald-600 border-emerald-700 text-white shadow-lg' 
                                                            : 'bg-white border-slate-100 hover:bg-slate-50 text-slate-600'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            {selectedStackableIds.includes(promo.id) ? <CheckSquare size={16}/> : <Square size={16}/>}
                                                            <span className="text-xs font-black uppercase tracking-tight">{promo.name}</span>
                                                        </div>
                                                        <span className={`text-xs font-black ${selectedStackableIds.includes(promo.id) ? 'text-white' : 'text-emerald-600'}`}>
                                                            -{promo.discount}%
                                                        </span>
                                                    </button>
                                                )
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Calculation Summary */}
                            <div className="p-8 bg-slate-900 rounded-[40px] text-white shadow-2xl relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-8 opacity-10">
                                    <TrendingDown size={120}/>
                                </div>
                                
                                <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6">Calculation Result</h5>
                                
                                <div className="space-y-4 mb-8 relative z-10">
                                    {steps.map((step, idx) => (
                                        <div key={idx} className="flex justify-between items-center">
                                            <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                                                <span className="text-[10px] font-bold text-slate-400 uppercase">{step.label}</span>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                {step.discount && <span className="text-[10px] font-black text-rose-400">-{step.discount}%</span>}
                                                <span className="text-xs font-black">Rp {Math.round(step.value).toLocaleString('id-ID')}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="pt-6 border-t border-white/10 relative z-10">
                                    <div className="flex justify-between items-end mb-6">
                                        <div>
                                            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Final Selling Rate</p>
                                            <p className="text-3xl font-black">Rp {Math.round(finalSellingRate).toLocaleString('id-ID')}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">Nett to Hotel</p>
                                            <p className="text-xl font-black text-emerald-400">Rp {Math.round(nettAmt).toLocaleString('id-ID')}</p>
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/5">
                                        <div>
                                            <p className="text-[9px] font-bold text-slate-500 uppercase">Commission ({currentOta.commission * 100}%)</p>
                                            <p className="text-xs font-black text-slate-300">Rp {Math.round(commissionAmt).toLocaleString('id-ID')}</p>
                                            {vatOnComm > 0 && <p className="text-[8px] text-slate-500 mt-1 uppercase italic">+ VAT 11%: Rp {Math.round(vatOnComm).toLocaleString()}</p>}
                                            {bankFee > 0 && <p className="text-[8px] text-slate-500 uppercase italic">+ Bank Fee 2.3%: Rp {Math.round(bankFee).toLocaleString()}</p>}
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[9px] font-bold text-slate-500 uppercase">Nett Nett (Excl. 21% Tax)</p>
                                            <p className="text-xs font-black text-slate-300">Rp {Math.round(nettNett).toLocaleString('id-ID')}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className={`p-6 rounded-3xl border ${isAdditive ? 'bg-blue-50 border-blue-100' : 'bg-indigo-50 border-indigo-100'}`}>
                                <p className={`text-[10px] font-black uppercase flex items-center gap-2 mb-2 ${isAdditive ? 'text-blue-700' : 'text-indigo-700'}`}>
                                    <Info size={14}/> {selectedOtaName} Terms & Conditions
                                </p>
                                <p className={`text-[10px] leading-relaxed font-medium ${isAdditive ? 'text-blue-600/80' : 'text-indigo-600/80'}`}>
                                    {isHybrid 
                                        ? `Platform ${selectedOtaName} menggunakan HYBRID LOGIC. Hitungannya: (Base Rate - Main Promotion) kemudian hasilnya dikurangi Total Penjumlahan Diskon Add-on (Mobile + Member + Affiliate).`
                                        : isAdditive 
                                            ? `Platform ${selectedOtaName} menggunakan logic ADITIF. Diskon dari Basic Deal dan Member/Mobile akan dijumlahkan secara langsung sebelum memotong harga BAR. (Contoh: 54% + 10% = 64% Total Diskon).`
                                            : `Platform ${selectedOtaName} menggunakan logic MULTIPLICATIVE (Layered). Diskon diterapkan secara bertahap satu per satu pada harga hasil potongan sebelumnya.`
                                    }
                                    {selectedOtaName === 'Booking.com' && " Khusus Booking.com, perhitungan Nett sudah termasuk pemotongan VAT 11% dari biaya komisi dan Bank Fee 2.3%."}
                                </p>
                            </div>
                        </div>
                    </div>
                    {/* Parity Analysis Result */}
                    {parityAnalysis && (
                        <div className="bg-indigo-600 p-8 rounded-[40px] text-white shadow-xl shadow-indigo-100 animate-fade-in-up">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                                    <Globe size={24}/>
                                </div>
                                <div>
                                    <h3 className="text-xl font-black">Booking.com Parity Analysis</h3>
                                    <p className="text-indigo-100 text-[10px] font-black uppercase tracking-widest">Real-time parity & promotion audit</p>
                                </div>
                            </div>
                            <div className="bg-white/10 backdrop-blur-md p-6 rounded-[32px] border border-white/20">
                                <p className="text-sm font-medium leading-relaxed whitespace-pre-line opacity-95">
                                    {parityAnalysis}
                                </p>
                            </div>
                            <div className="mt-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-indigo-200">
                                <ExternalLink size={12}/> Target Link: <a href={bookingUrl} target="_blank" rel="noreferrer" className="underline hover:text-white transition-colors truncate max-w-xs">{bookingUrl}</a>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
};

const PropertyRulesNotesView: React.FC<{
    notes: PropertyRuleNote[],
    setNotes: React.Dispatch<React.SetStateAction<PropertyRuleNote[]>>,
    activePropertyId: string
}> = ({ notes, setNotes, activePropertyId }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingNote, setEditingNote] = useState<PropertyRuleNote | null>(null);
    const [filterMonth, setFilterMonth] = useState<string>(new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' }));

    const filteredNotes = notes.filter(n => n.propertyId === activePropertyId && n.monthYear === filterMonth);
    const activeRules = notes.filter(n => n.propertyId === activePropertyId && !n.isArchived);
    
    // Get unique months for history dropdown
    const availableMonths = Array.from(new Set(notes.filter(n => n.propertyId === activePropertyId).map(n => n.monthYear)));
    if (!availableMonths.includes(new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' }))) {
        availableMonths.push(new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' }));
    }
    availableMonths.sort((a, b) => {
        const dateA = new Date(a);
        const dateB = new Date(b);
        return dateB.getTime() - dateA.getTime();
    });

    const handleSaveNote = (e: React.FormEvent) => {
        e.preventDefault();
        const form = e.target as HTMLFormElement;
        const type = (form.elements.namedItem('type') as HTMLSelectElement).value as any;
        const title = (form.elements.namedItem('title') as HTMLInputElement).value;
        const content = (form.elements.namedItem('content') as HTMLTextAreaElement).value;
        const dateStr = (form.elements.namedItem('date') as HTMLInputElement).value;
        const date = new Date(dateStr);
        const monthYear = date.toLocaleString('en-US', { month: 'long', year: 'numeric' });

        if (editingNote) {
            setNotes(prev => prev.map(n => n.id === editingNote.id ? { ...n, type, title, content, date: dateStr, monthYear } : n));
        } else {
            const newNote: PropertyRuleNote = {
                id: Math.random().toString(36).substr(2, 9),
                propertyId: activePropertyId,
                type,
                title,
                content,
                date: dateStr,
                monthYear,
                isArchived: false
            };
            setNotes(prev => [...prev, newNote]);
        }
        setIsModalOpen(false);
        setEditingNote(null);
    };

    const deleteNote = (id: string) => {
        if (confirm("Delete this entry?")) {
            setNotes(prev => prev.filter(n => n.id !== id));
        }
    };

    const getTypeIcon = (type: string) => {
        switch(type) {
            case 'Rule': return <ShieldAlert size={18} className="text-rose-500" />;
            case 'Note': return <Bookmark size={18} className="text-indigo-500" />;
            case 'MOM': return <ClipboardList size={18} className="text-emerald-500" />;
            default: return <FileText size={18} />;
        }
    };

    return (
        <div className="space-y-8 animate-fade-in pb-20">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <KPICard title="Active Rules" value={activeRules.filter(r => r.type === 'Rule').length.toString()} subtext="Property constraints" trend="up" icon={ShieldAlert} colorClass="bg-rose-500" />
                <KPICard title="Minutes Meeting" value={activeRules.filter(r => r.type === 'MOM').length.toString()} subtext="Business reviews" trend="up" icon={ClipboardList} colorClass="bg-emerald-500" />
                <KPICard title="General Notes" value={activeRules.filter(r => r.type === 'Note').length.toString()} subtext="Property specifics" trend="up" icon={Bookmark} colorClass="bg-indigo-500" />
                <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex flex-col justify-center gap-2">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">History Filter</p>
                    <select 
                        value={filterMonth} 
                        onChange={(e) => setFilterMonth(e.target.value)}
                        className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-xs font-black text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                    >
                        {availableMonths.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                </div>
            </div>

            <Card 
                title={`Rules & Notes: ${filterMonth}`} 
                action={
                    <button 
                        onClick={() => {setEditingNote(null); setIsModalOpen(true);}}
                        className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                    >
                        <Plus size={14}/> Add New Entry
                    </button>
                }
            >
                <div className="space-y-4 mt-4">
                    {filteredNotes.length === 0 && (
                        <div className="py-20 flex flex-col items-center justify-center opacity-20 grayscale">
                            <FileText size={48} className="mb-4 text-slate-400" />
                            <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No entries for this period</p>
                        </div>
                    )}
                    {filteredNotes.map(n => (
                        <div key={n.id} className="group relative bg-white p-6 rounded-[32px] border border-slate-100 hover:border-indigo-200 hover:shadow-xl transition-all animate-scale-in">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-4">
                                    <div className={`p-3 rounded-2xl ${n.type === 'Rule' ? 'bg-rose-50' : n.type === 'MOM' ? 'bg-emerald-50' : 'bg-indigo-50'}`}>
                                        {getTypeIcon(n.type)}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h4 className="font-black text-slate-800 text-base tracking-tight">{n.title}</h4>
                                            <span className={`px-2 py-0.5 rounded-lg text-[8px] font-black uppercase tracking-widest ${n.type === 'Rule' ? 'bg-rose-100 text-rose-600' : n.type === 'MOM' ? 'bg-emerald-100 text-emerald-600' : 'bg-indigo-100 text-indigo-600'}`}>
                                                {n.type === 'MOM' ? 'Meeting Min.' : n.type}
                                            </span>
                                        </div>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1 mt-0.5">
                                            <Calendar size={10}/> {new Date(n.date).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => {setEditingNote(n); setIsModalOpen(true);}} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"><Edit size={16}/></button>
                                    <button onClick={() => deleteNote(n.id)} className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"><Trash2 size={16}/></button>
                                </div>
                            </div>
                            <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-50">
                                <p className="text-sm text-slate-600 font-medium leading-relaxed whitespace-pre-line">{n.content}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </Card>

            {isModalOpen && (
                <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-900/60 backdrop-blur-xl p-4">
                    <div className="bg-white w-full max-w-lg rounded-[48px] p-10 shadow-2xl border border-slate-100 animate-fade-in-up">
                        <div className="flex justify-between items-center mb-8">
                            <h3 className="text-2xl font-black text-slate-800 tracking-tight">{editingNote ? "Edit Entry" : "New Rule / Note"}</h3>
                            <button onClick={() => setIsModalOpen(false)} className="p-2 bg-slate-50 text-slate-400 rounded-full hover:text-slate-600"><X size={20}/></button>
                        </div>
                        <form onSubmit={handleSaveNote} className="space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Type</label>
                                    <select name="type" defaultValue={editingNote?.type || "Rule"} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none">
                                        <option value="Rule">Property Rule</option>
                                        <option value="Note">General Note</option>
                                        <option value="MOM">Minutes Meeting</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Date</label>
                                    <input type="date" name="date" required defaultValue={editingNote?.date || new Date().toISOString().split('T')[0]} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none" />
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Subject / Title</label>
                                <input type="text" name="title" required placeholder="Ex: Minimum Rate Threshold, Business Review Result..." defaultValue={editingNote?.title || ""} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none" />
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Detailed Content</label>
                                <textarea name="content" required rows={5} placeholder="Describe the rule, note, or meeting summary here..." defaultValue={editingNote?.content || ""} className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none resize-none"></textarea>
                            </div>
                            <button type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-[28px] font-black text-xs uppercase tracking-widest hover:bg-indigo-700 shadow-2xl shadow-indigo-100 transition-all flex items-center justify-center gap-2">
                                <Save size={18}/> {editingNote ? "Update Entry" : "Save Entry"}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

const ReviewsView: React.FC<{ 
    reviews: any[],
    reviewResponses: Record<number, string>, 
    onDraft: (id: number, text: string) => void, 
    isLoading: Record<number, boolean>,
    onSync: () => void,
    isSyncing: boolean,
    otaUrls: Record<string, string>,
    setOtaUrls: React.Dispatch<React.SetStateAction<Record<string, string>>>,
    reputationScore: number,
    guestMood: number
}> = ({ reviews, reviewResponses, onDraft, isLoading, onSync, isSyncing, reputationScore, guestMood }) => (
    <div className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <KPICard title="Reputation Score" value={reputationScore.toString()} subtext={reputationScore >= 4.5 ? "Excellent" : "Good"} trend="up" icon={Sparkles} colorClass="bg-yellow-500" />
            <KPICard title="Response Rate" value={reviews.length ? `${Math.round(reviews.filter(r => reviewResponses[r.id]).length / reviews.length * 100)}%` : '-'} subtext="Ulasan yang sudah ada draf balasan" trend="up" icon={MessageSquare} colorClass="bg-indigo-500" />
            <KPICard title="Guest Mood" value={`${guestMood}%`} subtext="Positive" trend="up" icon={ThumbsUp} colorClass="bg-emerald-500" />
        </div>
        <Card 
            title="Guest Feed (simulasi AI, bukan ulasan asli)" 
            action={
                <button 
                    onClick={onSync} 
                    disabled={isSyncing}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-100 transition-all disabled:opacity-50"
                >
                    {isSyncing ? <Loader size={12} className="animate-spin"/> : <RefreshCw size={12}/>}
                    {isSyncing ? 'Syncing...' : 'Sync OTA Reviews'}
                </button>
            }
        >
            <div className="space-y-8 mt-2">
                {reviews.map(r => (
                    <div key={r.id} className="border-b border-slate-50 pb-8 last:border-0 group">
                        <div className="flex justify-between mb-3">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-indigo-50 rounded-full flex items-center justify-center font-black text-indigo-600 text-sm">{r.guest.charAt(0)}</div>
                                <div>
                                    <h4 className="font-black text-slate-800 text-sm">{r.guest}</h4>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase">{r.source} • {r.date}</p>
                                </div>
                            </div>
                            <div className="flex text-yellow-400 text-xs">{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</div>
                        </div>
                        <p className="text-sm text-slate-600 font-medium leading-relaxed bg-slate-50/50 p-4 rounded-2xl border border-slate-50">"{r.text}"</p>
                        
                        {reviewResponses[r.id] && (
                            <div className="mt-4 p-4 bg-indigo-50/30 rounded-2xl border border-indigo-100 animate-fade-in">
                                <p className="text-[10px] font-black text-indigo-400 uppercase mb-2 flex items-center gap-1"><Sparkles size={10}/> AI Draft Response</p>
                                <p className="text-xs text-slate-700 leading-relaxed italic">"{reviewResponses[r.id]}"</p>
                                <div className="mt-3 flex gap-2">
                                    <button onClick={() => {navigator.clipboard.writeText(reviewResponses[r.id]); alert("Copied!")}} className="text-[9px] font-black text-indigo-600 uppercase bg-white px-3 py-1.5 rounded-lg border border-indigo-100 hover:bg-indigo-50">Copy & Send</button>
                                    <button onClick={() => onDraft(r.id, r.text)} className="text-[9px] font-black text-slate-400 uppercase hover:underline">Regenerate</button>
                                </div>
                            </div>
                        )}

                        {!reviewResponses[r.id] && (
                            <div className="mt-4 flex gap-4">
                                <button 
                                    onClick={() => onDraft(r.id, r.text)} 
                                    disabled={isLoading[r.id]}
                                    className="text-[10px] font-black text-indigo-600 uppercase hover:underline flex items-center gap-1 disabled:opacity-50"
                                >
                                    {isLoading[r.id] ? <Loader size={12} className="animate-spin"/> : <Sparkles size={12}/>} 
                                    {isLoading[r.id] ? 'Drafting...' : 'Draft AI Reply'}
                                </button>
                                <button className="text-[10px] font-black text-slate-400 uppercase hover:underline">Ignore</button>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </Card>
    </div>
);

const ReportsView: React.FC<{ 
  competitors: Competitor[], 
  activeProperty: MyProperty, 
  events: EventData[], 
  promotions: any[], 
  otaAnalyses: any[], 
  forecastData: ForecastDay[],
  campaigns: Campaign[],
  rulesNotes: PropertyRuleNote[]
}> = ({ competitors, activeProperty, events, promotions, otaAnalyses, forecastData, campaigns, rulesNotes }) => {
  const [report, setReport] = useState("");
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState("");
  const [isRecLoading, setIsRecLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  
  // Chat AI State for Reports
  const [reportChat, setReportChat] = useState<{role: 'user' | 'ai', text: string}[]>([
    { role: 'ai', text: "Reporting AI is ready. I can analyze your campaign performance and suggest boosts or pickup optimizations. What would you like to discuss?" }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);

  const reportRef = useRef<HTMLDivElement>(null);

  // Filter for Current Month events only as requested
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  
  const upcomingEvents = events.filter(e => {
    const d = new Date(e.date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  }).slice(0, 10);

  const generateExecutiveReport = async () => {
    setLoading(true);
    const dataSummary = {
      property: activeProperty.name,
      currentPrice: activeProperty.price,
      targetARR: activeProperty.targetArr || activeProperty.price * 1.1,
      targetOcc: activeProperty.targetOcc ? `${activeProperty.targetOcc}%` : "85%",
      competitors: competitors.map(c => ({ name: c.name, price: c.price })),
      currentMonthEvents: upcomingEvents.map(e => ({ name: e.name, date: e.date, impact: e.impact })),
      activePromotions: promotions.map(p => ({ name: p.name, discount: p.discount, status: p.status })),
      campaigns: campaigns.filter(c => c.status === 'Active').map(c => ({
        name: c.name,
        targetMarket: c.targetMarket,
        otaStrategy: c.platform,
        terms: c.bookingPeriod || c.period
      })),
      propertyConstraints: rulesNotes.filter(n => n.propertyId === activeProperty.id && !n.isArchived).map(n => n.content),
      otaAuditInsights: otaAnalyses.slice(0, 2).map(a => a.comparisonSummary)
    };

    const prompt = `As a Senior Revenue Manager, provide a high-impact intelligence report summary for ${activeProperty.name}. 
    Focus on current month performance, target occupancy/ARR alignment, and campaign effectiveness.
    Analyze the alignment between target market, OTA strategy, and campaign terms.
    Data: ${JSON.stringify(dataSummary)}`;

    try {
      const res = await callGeminiAPI(prompt, "You are a Revenue Intelligence Specialist. Provide a sharp, data-driven executive summary including strategic alignment analysis.");
      setReport(res);
    } catch (e) {
      setReport("Failed to generate report summary.");
    } finally {
      setLoading(false);
    }
  };

  const getAiRecommendations = async () => {
    setIsRecLoading(true);
    try {
        const prompt = `Based on these active campaigns: ${JSON.stringify(campaigns)} and promotions: ${JSON.stringify(promotions)}, 
        give me 3 specific AI Recommendations to "Boost" performance for low pickup dates. 
        Note: Focus on ${activeProperty.name}.`;
        const res = await callGeminiAPI(prompt, "You are a Performance Marketing Expert for Hotels.");
        setRecommendations(res);
    } catch (e) {
        setRecommendations("Gagal mengambil rekomendasi AI.");
    } finally {
        setIsRecLoading(false);
    }
  };

  const handleReportChat = async () => {
    if (!chatInput.trim()) return;
    const userMsg = { role: 'user' as const, text: chatInput };
    setReportChat(prev => [...prev, userMsg]);
    setChatInput("");
    setIsChatLoading(true);

    try {
        const prompt = `Discuss this report data with the user: 
        Prop: ${activeProperty.name}. 
        Campaigns: ${campaigns.length}. 
        Events: ${upcomingEvents.length}. 
        User says: ${chatInput}`;
        const res = await callGeminiAPI(prompt, "You are an AI Revenue Consultant. Provide expert conversation based on report data.");
        setReportChat(prev => [...prev, { role: 'ai', text: res }]);
    } catch (e) {
        setReportChat(prev => [...prev, { role: 'ai', text: "Maaf, sistem chat sedang tidak stabil." }]);
    } finally {
        setIsChatLoading(false);
    }
  };

  const downloadPDF = async () => {
    if (!reportRef.current) return;
    setIsExporting(true);
    try {
        const { default: jsPDF } = await import('jspdf');
        const { default: html2canvas } = await import('html2canvas');
        
        const element = reportRef.current;
        const canvas = await html2canvas(element, {
            scale: 2,
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff'
        });
        
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgProps = pdf.getImageProperties(imgData);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
        
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`${activeProperty.name}_Intelligence_Report_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
        console.error("PDF Export failed:", error);
        alert("Gagal mengunduh PDF.");
    } finally {
        setIsExporting(false);
    }
  };

  const avgCompPrice = competitors.length > 0 
    ? competitors.reduce((acc, c) => acc + (c.price || 0), 0) / competitors.length 
    : 0;
  
  const priceIndex = avgCompPrice > 0 ? (activeProperty.price / avgCompPrice) * 100 : 100;

  return (
    <div className="space-y-8 animate-fade-in pb-20" ref={reportRef}>
      {/* Report Header */}
      <div className="bg-slate-900 p-10 rounded-[48px] border border-slate-800 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[120px] -mr-64 -mt-64 animate-pulse"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-500/20">
                <FileCheck size={24}/>
              </div>
              <h2 className="text-3xl font-black text-white tracking-tight">Intelligence Report</h2>
            </div>
            <p className="text-slate-400 text-sm font-bold uppercase tracking-widest flex items-center gap-2">
              <Building size={14}/> {activeProperty.name} &bull; <Calendar size={14}/> {new Date().toLocaleDateString('en-ID', { month: 'long', year: 'numeric' })}
            </p>
          </div>
          <div className="flex gap-2">
            <button 
                id="btn-download-intelligence-pdf"
                onClick={downloadPDF}
                disabled={isExporting}
                className="px-6 py-4 bg-white/10 hover:bg-white/20 text-white rounded-[24px] font-black text-xs uppercase tracking-widest transition-all flex items-center gap-2 border border-white/10 disabled:opacity-50"
            >
                {isExporting ? <Loader size={16} className="animate-spin"/> : <Download size={16}/>}
                PDF Report
            </button>
            <button 
                id="btn-generate-intelligence-summary"
                onClick={generateExecutiveReport}
                disabled={loading}
                className="group px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[24px] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-indigo-600/30 transition-all flex items-center gap-3 disabled:opacity-50"
            >
                {loading ? <Loader size={16} className="animate-spin"/> : <Sparkles size={16} className="group-hover:rotate-12 transition-transform"/>}
                {loading ? 'Synthesizing...' : 'Generate IQ Summary'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10">
          <div className="p-6 bg-white/5 rounded-3xl border border-white/10 backdrop-blur-sm">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Price Index</p>
            <p className={`text-2xl font-black ${priceIndex > 110 ? 'text-rose-400' : priceIndex < 90 ? 'text-emerald-400' : 'text-indigo-400'}`}>{priceIndex.toFixed(1)}</p>
            <p className="text-[9px] font-bold text-slate-500 mt-1">Vs Market Average</p>
          </div>
          <div className="p-6 bg-white/5 rounded-3xl border border-white/10 backdrop-blur-sm">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Active Promos</p>
            <p className="text-2xl font-black text-white">{promotions.filter(p => p.status === 'Active').length}</p>
            <p className="text-[9px] font-bold text-slate-500 mt-1">Status: <span className="text-emerald-400 font-black">All Joined</span></p>
          </div>
          <div className="p-6 bg-white/5 rounded-3xl border border-white/10 backdrop-blur-sm relative group">
            <div className="absolute -top-2 -right-2 bg-pink-500 text-white text-[7px] font-black px-2 py-0.5 rounded-full animate-bounce">LOW PICKUP</div>
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Campaign Status</p>
            <p className="text-2xl font-black text-white">{campaigns.filter(c => c.status === 'Active').length} Live</p>
            <p className="text-[9px] font-bold text-slate-500 mt-1">Need Boost? <span className="text-rose-400">Yes</span></p>
          </div>
          <div className="p-6 bg-white/5 rounded-3xl border border-white/10 backdrop-blur-sm">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Visibility IQ</p>
            <p className="text-2xl font-black text-indigo-400">Boosting</p>
            <p className="text-[9px] font-bold text-slate-500 mt-1">Based on Audit Score</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-12">
        {/* Main Insights Column */}
        <div className="lg:col-span-2 space-y-8">
          {/* 1. Executive Narrative & Recommendations */}
          {report && (
            <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm relative overflow-hidden animate-scale-in">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                  <Sparkles size={20}/>
                </div>
                <h3 className="text-xl font-black text-slate-800 tracking-tight">Executive Summary & Intelligence</h3>
              </div>
              <div className="prose prose-slate max-w-none">
                <div className="whitespace-pre-line text-sm leading-relaxed text-slate-600 font-medium">
                  {report}
                </div>
              </div>
              <div className="mt-8 pt-8 border-t border-slate-50 flex justify-between items-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <span>AI Generated IQ Analysis</span>
                <div className="flex items-center gap-2">
                   <button 
                    id="btn-get-boost-recommendations"
                    onClick={getAiRecommendations}
                    disabled={isRecLoading}
                    className="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-4 py-2 rounded-xl hover:bg-indigo-100 transition-all font-black"
                   >
                     {isRecLoading ? <Loader size={12} className="animate-spin"/> : <Zap size={12}/>}
                     Get Boost Recommendations
                   </button>
                </div>
              </div>

              {recommendations && (
                  <div className="mt-6 p-6 bg-indigo-600 rounded-[32px] text-white animate-fade-in">
                      <h4 className="text-sm font-black uppercase tracking-widest mb-4 flex items-center gap-2"><ArrowUp size={16} className="text-pink-400"/> AI Optimization Suggestions</h4>
                      <div className="text-xs font-medium leading-relaxed opacity-90">
                        <ReactMarkdown>{recommendations}</ReactMarkdown>
                      </div>
                  </div>
              )}
            </div>
          )}

          {/* 2. Property Rules & Business Review Notes */}
          <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm relative overflow-hidden animate-fade-in-up">
              <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600 shadow-sm shadow-rose-100">
                          <ShieldAlert size={24}/>
                      </div>
                      <div>
                          <h3 className="text-2xl font-black text-slate-800 tracking-tight">Rules & Business Review Notes</h3>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ongoing Constraints & Meeting Minutes</p>
                      </div>
                  </div>
                  <div className="flex -space-x-3">
                      <div className="w-10 h-10 rounded-full border-4 border-white bg-indigo-500 flex items-center justify-center text-white font-black text-[10px]">GM</div>
                      <div className="w-10 h-10 rounded-full border-4 border-white bg-rose-500 flex items-center justify-center text-white font-black text-[10px]">ON</div>
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Rules & Notes List */}
                  <div className="space-y-4">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Latest Active Rules</h4>
                      {rulesNotes.filter(n => n.propertyId === activeProperty.id && n.type === 'Rule').slice(0, 3).map((rule, idx) => (
                          <div key={idx} className="p-4 bg-rose-50/50 rounded-2xl border border-rose-100/50 flex gap-4 items-start">
                              <div className="mt-1"><ShieldAlert size={14} className="text-rose-500" /></div>
                              <div>
                                  <p className="text-xs font-black text-slate-800 uppercase tracking-tight">{rule.title}</p>
                                  <p className="text-[10px] text-slate-500 font-medium leading-relaxed mt-1 line-clamp-2">{rule.content}</p>
                              </div>
                          </div>
                      ))}
                      {rulesNotes.filter(n => n.propertyId === activeProperty.id && n.type === 'Rule').length === 0 && (
                          <div className="py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-300">
                              <p className="text-[10px] font-black uppercase">No Active Rules</p>
                          </div>
                      )}
                  </div>

                  <div className="space-y-4">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Latest Meeting Minutes (MOM)</h4>
                      {rulesNotes.filter(n => n.propertyId === activeProperty.id && n.type === 'MOM').slice(0, 3).map((mom, idx) => (
                          <div key={idx} className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100/50 flex gap-4 items-start">
                              <div className="mt-1"><ClipboardList size={14} className="text-emerald-500" /></div>
                              <div>
                                  <p className="text-xs font-black text-slate-800 uppercase tracking-tight">{mom.title}</p>
                                  <p className="text-[10px] text-slate-500 font-medium leading-relaxed mt-1 line-clamp-2">{mom.content}</p>
                                  <p className="text-[8px] font-black text-emerald-600 uppercase mt-2">{mom.date}</p>
                              </div>
                          </div>
                      ))}
                      {rulesNotes.filter(n => n.propertyId === activeProperty.id && n.type === 'MOM').length === 0 && (
                          <div className="py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-300">
                              <p className="text-[10px] font-black uppercase">No Recent MOM</p>
                          </div>
                      )}
                  </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100 flex justify-between items-center bg-slate-50 -mx-10 -mb-10 px-10 py-6">
                  <div className="flex items-center gap-4">
                      <div className="text-[10px] font-black text-slate-400 uppercase">Current Month Coverage</div>
                      <div className="px-3 py-1 bg-white rounded-lg text-[10px] font-black text-indigo-600 border border-slate-200 shadow-sm">{new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })}</div>
                  </div>
                  <div className="text-[10px] font-black text-indigo-600 uppercase tracking-widest cursor-pointer hover:underline">View All History &rarr;</div>
              </div>
          </div>

          {/* 3. Intelligence Chat Conversation */}
          <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm">
             <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-xl">
                   <MessageCircle size={24}/>
                </div>
                <div>
                   <h3 className="text-2xl font-black text-slate-800 tracking-tight">Intelligence Chat</h3>
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Real-time Performance Suggestion</p>
                </div>
             </div>

             <div className="space-y-4 mb-8 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar flex flex-col">
                {reportChat.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] p-4 rounded-[28px] text-sm font-medium ${
                            msg.role === 'user' ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-slate-50 text-slate-700 rounded-bl-none border border-slate-100'
                        }`}>
                            {msg.role === 'ai' ? <div className="prose-sm"><ReactMarkdown>{msg.text}</ReactMarkdown></div> : msg.text}
                        </div>
                    </div>
                ))}
                {isChatLoading && (
                    <div className="flex justify-start">
                        <div className="bg-slate-50 p-4 rounded-3xl rounded-bl-none border border-slate-100 italic text-slate-400 text-xs">
                           Intelligence thinking...
                        </div>
                    </div>
                )}
             </div>

             <div className="flex gap-2 p-2 bg-slate-50 rounded-[32px] border border-slate-200">
                <input 
                    id="input-report-chat"
                    type="text" 
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleReportChat()}
                    placeholder="Ask AI about boosts or campaign pickup..."
                    className="flex-1 bg-transparent border-none outline-none px-6 font-bold text-sm text-slate-700"
                />
                <button 
                    id="btn-send-report-chat"
                    onClick={handleReportChat}
                    className="w-12 h-12 bg-indigo-600 text-white rounded-full flex items-center justify-center hover:bg-indigo-700 transition-all shadow-lg"
                >
                    <Send size={18}/>
                </button>
             </div>
          </div>

          {/* 4. Secondary Data: Market Comparison, Promotions, & Campaigns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             <Card title="Price Positioning">
                <div className="h-64 mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { name: 'My Property', price: activeProperty.price, fill: '#6366f1' },
                      ...competitors.map(c => ({ name: c.name, price: c.price, fill: '#cbd5e1' }))
                    ].slice(0, 5)}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/>
                      <XAxis dataKey="name" tick={{fontSize: 9}} hide />
                      <YAxis tick={{fontSize: 9}} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        labelStyle={{ fontWeight: '900', color: '#1e293b' }}
                      />
                      <Bar dataKey="price" radius={[8, 8, 0, 0]}>
                        { [1,2,3,4,5].map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={index === 0 ? '#6366f1' : '#f1f5f9'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 p-4 bg-slate-50 rounded-2xl">
                   <p className="text-[10px] font-bold text-slate-500 leading-relaxed uppercase tracking-tight">The property is currently priced {priceIndex > 100 ? `${(priceIndex - 100).toFixed(1)}% above` : `${(100 - priceIndex).toFixed(1)}% below`} market average.</p>
                </div>
             </Card>

             <Card title="Upcoming Demand (Current Month Only)">
                <div className="space-y-4 h-full">
                  {upcomingEvents.map((event, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-2xl group hover:shadow-md transition-all">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black ${
                          event.impact === 'High' ? 'bg-indigo-100 text-indigo-600' : 
                          event.impact === 'Medium' ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {event.impact?.[0]}
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-800">{event.name}</p>
                          <p className="text-[9px] font-bold text-slate-400">{event.date}</p>
                        </div>
                      </div>
                      <div className="text-[10px] font-black text-indigo-600 group-hover:translate-x-1 transition-transform">
                        <ArrowUp size={14}/>
                      </div>
                    </div>
                  ))}
                  {upcomingEvents.length === 0 && <div className="flex flex-col items-center justify-center py-10 opacity-20"><Calendar size={32}/><p className="text-[10px] font-black">No Events for Current Month</p></div>}
                </div>
             </Card>
          </div>

          <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm">
             <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                    <Tag size={20}/>
                  </div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight">Active Promotions Analysis</h3>
               </div>
               <div className="px-4 py-1.5 bg-indigo-600 text-white rounded-full text-[10px] font-black uppercase tracking-widest">
                  Live Status
               </div>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {promotions.map((promo, idx) => (
                 <div key={idx} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                    <div className="flex justify-between items-start">
                       <h4 className="text-sm font-black text-slate-800 tracking-tight leading-tight">{promo.name}</h4>
                       <span className="p-1 px-2 bg-emerald-100 text-emerald-600 text-[8px] font-black uppercase rounded-lg">Active</span>
                    </div>
                    <div className="flex items-center gap-2">
                       <span className="text-2xl font-black text-slate-900">{promo.discount}%</span>
                       <span className="text-[10px] font-bold text-slate-400">Off</span>
                    </div>
                    <div className="pt-2 flex items-center gap-2">
                       <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-indigo-600 h-full" style={{ width: `${promo.discount}%` }}></div>
                       </div>
                    </div>
                 </div>
               ))}
               {promotions.length === 0 && (
                 <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-300 border-2 border-dashed border-slate-100 rounded-[36px]">
                    <Tag size={32} className="mb-2 opacity-20"/>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">No active promotions found</p>
                 </div>
               )}
             </div>
          </div>

          <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm animate-fade-in-up">
              <div className="flex items-center gap-3 mb-8">
                  <div className="w-12 h-12 bg-pink-50 rounded-2xl flex items-center justify-center text-pink-600 shadow-sm shadow-pink-100">
                      <Target size={24}/>
                  </div>
                  <div>
                      <h3 className="text-2xl font-black text-slate-800 tracking-tight">Active Campaigns Status</h3>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Promotion & Stay Period Alignment</p>
                  </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {campaigns.filter(c => c.status === 'Active').map((camp, idx) => (
                      <div key={idx} className="p-8 bg-slate-50 rounded-[40px] border border-slate-100 space-y-5 hover:shadow-2xl transition-all group relative overflow-hidden">
                          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-indigo-500/10 transition-all"></div>
                          <div className="relative z-10">
                              <div className="flex justify-between items-start mb-4">
                                  <div className="flex items-center gap-2">
                                      <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                          <Globe size={16} className="text-indigo-500"/>
                                      </div>
                                      <h4 className="text-sm font-black text-slate-800 tracking-tight">{camp.name}</h4>
                                  </div>
                                  <span className="p-1 px-3 bg-pink-100 text-pink-600 text-[9px] font-black uppercase rounded-full shadow-sm">{camp.platform}</span>
                              </div>
                              
                              <div className="space-y-3">
                                  <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
                                      <div className="flex items-center gap-2 mb-1">
                                          <Calendar size={12} className="text-indigo-400" />
                                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Booking Period</p>
                                      </div>
                                      <p className="text-[10px] font-black text-indigo-700">{camp.bookingPeriod || camp.period || 'Not specified'}</p>
                                  </div>
                                  <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
                                      <div className="flex items-center gap-2 mb-1">
                                          <Clock size={12} className="text-emerald-400" />
                                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Stay Period</p>
                                      </div>
                                      <p className="text-[10px] font-black text-emerald-700">{camp.stayPeriod || 'Not specified'}</p>
                                  </div>
                              </div>
                              
                              <div className="flex justify-between items-end pt-4 border-t border-slate-200 mt-4">
                                  <div>
                                      <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Base Disc</p>
                                      <p className="text-xl font-black text-slate-800 tracking-tight">{camp.discountPct}%</p>
                                  </div>
                                  <div className="text-right">
                                      <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Market</p>
                                      <p className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">{camp.targetMarket || 'General'}</p>
                                  </div>
                              </div>
                          </div>
                      </div>
                  ))}
                  {campaigns.filter(c => c.status === 'Active').length === 0 && (
                      <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-300 border-2 border-dashed border-slate-100 rounded-[36px]">
                          <Activity size={32} className="mb-2 opacity-20"/>
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">No active campaigns to track</p>
                      </div>
                  )}
              </div>
          </div>
        </div>

        {/* Audit & Competitors Sidebar */}
        <div className="space-y-8">
           {/* OTA Content Audit Insights */}
           <Card title="Audit Summary">
              <div className="space-y-4">
                {otaAnalyses.slice(0, 3).map((analysis, idx) => (
                  <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                    <div className="flex items-center gap-2">
                       <div className="w-6 h-6 bg-white rounded-lg flex items-center justify-center text-indigo-600 border border-slate-200">
                          <Globe size={12}/>
                       </div>
                       <p className="text-[10px] font-black text-slate-800 uppercase tracking-tight">{analysis.platformAnalyses?.[0]?.platform || 'OTA Audit'}</p>
                    </div>
                    <div className="space-y-2">
                       <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Comparison Summary</p>
                       <p className="text-xs font-bold text-slate-600 line-clamp-3 leading-relaxed">
                         {analysis.comparisonSummary || "Audit analysis complete."}
                       </p>
                    </div>
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                       <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-1">
                         <Sparkles size={10}/> Strategic Improvement Idea
                       </p>
                       <p className="text-[10px] font-bold text-slate-500 leading-relaxed italic">
                         {analysis.strategicIdeas || "No specific ideas generated."}
                       </p>
                    </div>
                    <button className="text-[9px] font-black text-indigo-600 uppercase hover:underline pt-2">Full Audit Report &rarr;</button>
                  </div>
                ))}
                {otaAnalyses.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-10 opacity-20"><FileSearch size={32}/><p className="text-[10px] font-black">No Audits Performed</p></div>
                )}
              </div>
           </Card>

           {/* Competitor Price Board */}
           <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-sm space-y-6">
              <div className="space-y-1">
                 <h3 className="text-lg font-black text-slate-800 tracking-tight">CompSet Board</h3>
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Real-time Rates</p>
              </div>
              <div className="space-y-3">
                {competitors.map((comp, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                    <div className="flex items-center gap-3">
                       <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-slate-400 shadow-sm font-black text-[10px]">
                          {idx + 1}
                       </div>
                       <p className="text-xs font-black text-slate-700 truncate w-24 lg:w-32">{comp.name}</p>
                    </div>
                    <div className="text-right">
                       <p className="text-xs font-black text-slate-900">Rp {comp.price?.toLocaleString()}</p>
                       <p className={`text-[8px] font-black uppercase ${comp.price > activeProperty.price ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {comp.price > activeProperty.price ? 'Higher' : 'Lower'}
                       </p>
                    </div>
                  </div>
                ))}
              </div>
              <button className="w-full py-4 bg-slate-100 text-slate-500 text-[10px] font-black uppercase tracking-[0.2em] rounded-2xl hover:bg-slate-200 transition-all">
                Download PDF Board
              </button>
           </div>

           {/* Quick Actions / Download */}
           <div className="p-10 bg-indigo-600 rounded-[48px] text-white shadow-2xl shadow-indigo-200 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10 blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
              <h3 className="text-xl font-black tracking-tight mb-2 relative z-10">Export Manager Report</h3>
              <p className="text-indigo-100 text-xs font-bold leading-relaxed mb-6 relative z-10">Download a full PDF summary of all market intelligence and pricing data.</p>
              <button 
                onClick={downloadPDF}
                disabled={isExporting}
                className="w-full py-4 bg-white text-indigo-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:shadow-xl transition-all relative z-10 disabled:opacity-50"
              >
                {isExporting ? 'Generating PDF...' : 'Compile PDF Report'}
              </button>
           </div>
        </div>
      </div>
    </div>
  );
};

const AdminView: React.FC<{ 
  competitors: Competitor[], 
  setCompetitors: React.Dispatch<React.SetStateAction<Competitor[]>>,
  myProperties: MyProperty[],
  setMyProperties: React.Dispatch<React.SetStateAction<MyProperty[]>>,
  activePropertyId: string,
  setActivePropertyId: (id: string) => void
}> = ({ competitors, setCompetitors, myProperties, setMyProperties, activePropertyId, setActivePropertyId }) => {
    const [name, setName] = useState("");
    const [newProp, setNewProp] = useState<Partial<MyProperty>>({ name: "", price: 0, rating: 0, totalRooms: 0, url: "" });

    const handleAddProperty = () => {
      if (newProp.name && newProp.price) {
        const prop: MyProperty = {
          id: newPropertyId(),
          name: newProp.name,
          price: Number(newProp.price),
          rating: Number(newProp.rating) || 0,
          totalRooms: Number(newProp.totalRooms) || 1,
          url: newProp.url || "",
          targetOcc: newProp.targetOcc,
          targetArr: newProp.targetArr,
          competitors: []
        };
        setMyProperties([...myProperties, prop]);
        setActivePropertyId(prop.id);
        setNewProp({ name: "", price: 0, rating: 0, totalRooms: 0, url: "" });
      } else {
        alert("Nama properti dan harga dasar wajib diisi.");
      }
    };

    const handleUpdateActiveProperty = (updates: Partial<MyProperty>) => {
      setMyProperties(myProperties.map(p => p.id === activePropertyId ? { ...p, ...updates } : p));
    };

    const handleDeleteProperty = (id: string) => {
      if (myProperties.length > 1) {
        if (confirm(isCloud ? "Hapus properti ini? Properti bisa dipulihkan lagi dari bagian bawah menu Settings." : "Hapus properti ini beserta semua datanya? Tidak bisa dibatalkan.")) {
          const filtered = myProperties.filter(p => p.id !== id);
          setMyProperties(filtered);
          if (activePropertyId === id) {
            setActivePropertyId(filtered[0].id);
          }
        }
      } else {
        alert("Anda harus memiliki setidaknya satu properti.");
      }
    };

    const activeProp = myProperties.find(p => p.id === activePropertyId)!;

    return (
        <div className="space-y-8 animate-fade-in">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              {canManageProperties() && <Card title="Add New Property">
                <div className="space-y-4">
                  <input 
                    className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                    placeholder="Property Name" 
                    value={newProp.name} 
                    onChange={e=>setNewProp({...newProp, name: e.target.value})} 
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <input 
                      type="number"
                      className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                      placeholder="Base Price (IDR)" 
                      value={newProp.price || ""} 
                      onChange={e=>setNewProp({...newProp, price: Number(e.target.value)})} 
                    />
                    <input 
                      type="number"
                      className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                      placeholder="Total Rooms" 
                      value={newProp.totalRooms || ""} 
                      onChange={e=>setNewProp({...newProp, totalRooms: Number(e.target.value)})} 
                    />
                  </div>
                  <input 
                    type="number"
                    step="0.1"
                    className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                    placeholder="Rating (1-5)" 
                    value={newProp.rating || ""} 
                    onChange={e=>setNewProp({...newProp, rating: Number(e.target.value)})} 
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <input 
                      type="number"
                      className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                      placeholder="Target Occupancy (%)" 
                      value={newProp.targetOcc || ""} 
                      onChange={e=>setNewProp({...newProp, targetOcc: Number(e.target.value)})} 
                    />
                    <input 
                      type="number"
                      className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                      placeholder="Target ARR (IDR)" 
                      value={newProp.targetArr || ""} 
                      onChange={e=>setNewProp({...newProp, targetArr: Number(e.target.value)})} 
                    />
                  </div>
                  <input 
                    className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                    placeholder="Booking.com URL" 
                    value={newProp.url} 
                    onChange={e=>setNewProp({...newProp, url: e.target.value})} 
                  />
                  <button 
                    onClick={handleAddProperty}
                    className="w-full bg-indigo-600 text-white py-3 rounded-xl font-black text-xs uppercase transition-colors hover:bg-indigo-700"
                  >
                    Add Property
                  </button>
                </div>
              </Card>}

              <Card title="Active Property Settings">
                <div className="space-y-4">
                  <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100 mb-4">
                    <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-1">Currently Editing</p>
                    <h4 className="font-black text-slate-800">{activeProp.name}</h4>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Property Name</label>
                    <input 
                      className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                      value={activeProp.name} 
                      onChange={e=>handleUpdateActiveProperty({name: e.target.value})} 
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Base Price</label>
                      <input 
                        type="number"
                        className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                        value={activeProp.price} 
                        onChange={e=>handleUpdateActiveProperty({price: Number(e.target.value)})} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Total Rooms</label>
                      <input 
                        type="number"
                        className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                        value={activeProp.totalRooms} 
                        onChange={e=>handleUpdateActiveProperty({totalRooms: Number(e.target.value)})} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Rating</label>
                      <input 
                        type="number"
                        step="0.1"
                        className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                        value={activeProp.rating} 
                        onChange={e=>handleUpdateActiveProperty({rating: Number(e.target.value)})} 
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Target Occ (%)</label>
                      <input 
                        type="number"
                        className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                        value={activeProp.targetOcc || ""} 
                        onChange={e=>handleUpdateActiveProperty({targetOcc: Number(e.target.value)})} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Target ARR</label>
                      <input 
                        type="number"
                        className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                        value={activeProp.targetArr || ""} 
                        onChange={e=>handleUpdateActiveProperty({targetArr: Number(e.target.value)})} 
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Booking.com URL</label>
                    <input 
                      className="w-full border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                      value={activeProp.url || ""} 
                      onChange={e=>handleUpdateActiveProperty({url: e.target.value})} 
                    />
                  </div>
                </div>
              </Card>
            </div>

            <div className="space-y-6">
              <Card title="Property List">
                <div className="space-y-2">
                  {myProperties.map(p => (
                    <div key={p.id} className={`flex justify-between items-center p-4 rounded-2xl border transition-all ${activePropertyId === p.id ? 'bg-indigo-50 border-indigo-100 shadow-sm' : 'bg-slate-50 border-slate-100'}`}>
                      <div className="flex items-center gap-3">
                        <Building size={16} className={activePropertyId === p.id ? 'text-indigo-600' : 'text-slate-400'}/>
                        <div>
                          <span className={`font-bold text-sm block ${activePropertyId === p.id ? 'text-indigo-700' : 'text-slate-700'}`}>{p.name}</span>
                          <span className="text-[9px] text-slate-400 font-bold">Rp {(p.price || 0).toLocaleString()} • ★ {p.rating} • {p.totalRooms} Rooms</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {activePropertyId !== p.id && (
                          <button onClick={() => setActivePropertyId(p.id)} className="text-[10px] font-black text-indigo-600 uppercase hover:underline">Switch</button>
                        )}
                        {canManageProperties() && <button aria-label={`Hapus ${p.name}`} onClick={()=>handleDeleteProperty(p.id)} className="text-red-400 hover:text-red-600 transition-colors"><Trash2 size={16}/></button>}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card title="Competitor Set Config (Active Property)">
                <div className="flex gap-2 mb-6">
                  <input 
                    className="flex-1 border-2 border-slate-50 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm" 
                    placeholder="Competitor Name" 
                    value={name} 
                    onChange={e=>setName(e.target.value)} 
                  />
                  <button 
                    onClick={()=>{ if(name) setCompetitors([...competitors, {id: Date.now(), name, price: 0, rating: 4, parity: 'Lower'}]); setName(""); }} 
                    className="bg-indigo-600 text-white px-6 rounded-xl font-black text-xs uppercase transition-colors hover:bg-indigo-700"
                  >
                    Add
                  </button>
                </div>
                <div className="space-y-2">
                  {competitors.map(c => (
                    <div key={c.id} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="font-bold text-slate-700 text-sm">{c.name}</span>
                      <button onClick={()=>setCompetitors(competitors.filter(x=>x.id!==c.id))} className="text-red-400 hover:text-red-600 transition-colors"><Trash2 size={16}/></button>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
          <DataTools />
        </div>
    );
};

export default App;