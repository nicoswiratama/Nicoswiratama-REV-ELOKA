export interface ForecastDay {
  date: string;
  day: string;
  occupancy: number;
  adr: number;
  competitorPrice: number;
  ourPrice: number;
  pickup: number;
}

export interface Competitor {
  id: number;
  name: string;
  price: number;
  rating: number;
  parity: string;
  url?: string;
}

export interface EventData {
  id: number;
  name: string;
  date: string;
  category: string;
  impact: 'High' | 'Medium' | 'Low';
  attendees: number;
  description: string;
}

export interface RoomType {
  id: number;
  name: string;
  code: string;
  inventory: number;
  basePrice: number;
}

export interface HotelSettings {
  name: string;
  currency: string;
  starRating: number;
  minAdr: number;
  maxAdr: number;
  pmsConnected: boolean;
  cmConnected: boolean;
  otaConnected: boolean;
}

export interface CampaignProperty {
  id: string;
  name: string;
  roomTypes?: string[];
  barRate: number; // BAR Rate
  currentSellingRate: number; // Current Selling Rate
  currentOccupancy: number; // Forecast Occupancy for Campaign Period
  totalRooms: number; // Jumlah Kamar
  hasGroupBooking: boolean;
  hasOOO: boolean;
  competitorRate: number;
  // PMS Factors
  currentOcc?: number;
}

export interface OtaPerformance {
  platform: string;
  campaignsJoined: number;
  avgUplift: number;
  avgAdrDrop: number;
  totalRevenue: number;
  color: string;
}

export interface Campaign {
  id?: string;
  name?: string;
  platform: string;
  discountPct: number;
  extraCommissionPct?: number;
  startDate?: string;
  endDate?: string;
  requiredRoomTypes?: string[];
  targetSegment?: string;
  status?: string;
  period?: string;
  properties?: Array<{name: string, status: string}>;
  // New Stacking Logic
  isStacking?: boolean;
  stackingName?: string;
  stackingDiscount?: number;
  // New Enhanced Logic
  isStackableWithMember?: boolean;
  isStackableWithMobile?: boolean;
  isStackableWithOther?: boolean;
  pmsTargetOcc?: number;
  pmsTargetArr?: number;
  // Market & Strategy
  targetMarket?: string;
  platformStrategy?: string;
  bookingPeriod?: string;
  stayPeriod?: string;
  termsConditions?: string;
}

export interface CampaignLog {
  id: string;
  timestamp: string;
  type: 'Manual Input' | 'Upload Screenshot';
  campaignName: string;
  platform: string;
  status: 'Pending' | 'Analyzed';
}

export interface AnalysisResult {
  propertyId: string;
  propertyName: string;
  decision: string;
  score: number;
  riskLevel: string;
  reasons: string[];
  financials: {
    baseAdr: number;
    finalNettAdr: number;
    adrDropPct: number;
    isProfitable: boolean;
    revenuePotential: number;
    occupancyUplift: number;
    targetOcc?: number;
    targetArr?: number;
    totalInventory?: number;
    currentSellingRate?: number;
    roomsToFillForIdeal?: number;
  };
  aiAdvice?: string;
  isLoadingAi?: boolean;
}

export interface OTAPlatformAnalysis {
  platform: string;
  url: string;
  content: string;
  facilities: string;
  description: string;
  visuals: string;
}

export interface OTAAnalysis {
  id: string;
  propertyId: string;
  propertyName: string;
  platformAnalyses: OTAPlatformAnalysis[];
  comparisonSummary: string;
  strategicIdeas: string;
  analysisDate: string;
}

export interface MyProperty {
  id: string;
  name: string;
  price: number;
  rating: number;
  totalRooms: number; // Jumlah Kamar
  url?: string;
  targetOcc?: number;
  targetArr?: number;
  competitors: Competitor[];
}

export interface ProductionReport {
  campaignName: string;
  period: string;
  metrics: {
    roomNights: { target: number, actual: number };
    adr: { target: number, actual: number };
    revenue: { target: number, actual: number };
  };
  roi: number; // Return on Investment %
  verdict: 'SUCCESS' | 'UNDERPERFORM' | 'WARNING';
  aiSummary: string;
}

export interface OtaCheckerItem {
  id: string;
  category: string;
  item: string;
  dateChecker: string;
  notes: string;
  status: boolean;
  pic: string;
  deadline: string;
}

export interface OtaCheckerPlatform {
  platform: string;
  items: OtaCheckerItem[];
}

export interface OtaCheckerHistory {
  id: string;
  date: string;
  data: OtaCheckerPlatform[];
}

export interface PropertyRuleNote {
  id: string;
  propertyId: string;
  type: 'Rule' | 'Note' | 'MOM';
  title: string;
  content: string;
  date: string;
  monthYear: string;
  isArchived: boolean;
}
