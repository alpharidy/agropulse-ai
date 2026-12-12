export type SupportedLanguage = 'en' | 'yo' | 'ha' | 'ig' | 'pcm';

export type UserRoleType = 'farmer' | 'extension_officer' | 'admin';

export type SeverityLevel = 'Healthy' | 'Low' | 'Moderate' | 'High' | 'Critical' | 'Undetermined';

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  state?: string;
  region?: string;
  preferredLanguage: SupportedLanguage;
  primaryCrops?: string[];
  farmSizeHectares?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserPrivateInfo {
  uid: string;
  email?: string;
  phone?: string;
  consentImageRetention: boolean;
  consentModelTraining: boolean;
  deletionRequested: boolean;
  deletionRequestedAt?: string;
  updatedAt?: string;
}

export interface DiagnosisResultPayload {
  isPlantOrLeaf: boolean;
  status: 'determined' | 'unable_to_determine';
  plantDetected: string;
  condition: string;
  confidence: number;
  imageQuality: 'Good' | 'Fair' | 'Poor' | string;
  severity: SeverityLevel;
  symptoms: string[];
  possibleCauses: string[];
  recommendedActions: string[];
  preventionTips: string[];
  requiresExpertReview: boolean;
  limitations: string[];
  localizedSummary?: string;
  disclaimer: string;
  confidenceNote: string;
  analyzedAt: string;
}

export interface ScanRecord {
  id: string;
  userId: string;
  cropName: string;
  plantDetected: string;
  condition: string;
  confidence: number;
  imageQuality: string;
  severity: SeverityLevel;
  symptoms: string[];
  possibleCauses: string[];
  recommendedActions: string[];
  preventionTips: string[];
  limitations: string[];
  requiresExpertReview: boolean;
  imageConsentSaved: boolean;
  imagePreviewDataUrl?: string;
  notes?: string;
  syncStatus: 'synced' | 'pending';
  createdAt: string;
  updatedAt: string;
}

export interface CropDiseaseDetail {
  name: string;
  pathogenType: string;
  symptoms: string[];
  causes: string[];
  prevention: string[];
  management: string[];
  pesticideSafetyNote: string;
}

export interface CropKnowledgeItem {
  id: string;
  name: string;
  scientificName: string;
  category: string;
  imageUrl?: string;
  summary: string;
  optimalConditions: string;
  diseases: CropDiseaseDetail[];
}

export interface AgriculturalGuideItem {
  id: string;
  title: string;
  category:
    | 'Crop diseases'
    | 'Pest management'
    | 'Soil health'
    | 'Irrigation'
    | 'Climate-smart agriculture'
    | 'Planting guides'
    | 'Harvesting'
    | 'Post-harvest management'
    | 'Sustainable agriculture';
  crop: string;
  introduction: string;
  keyPoints: string[];
  recommendations: string[];
  references: string[];
  updatedAt: string;
}

export interface WeatherForecastDay {
  date: string;
  condition: string;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  rainProbability: number;
  precipitationMm: number;
  windMaxKmh: number;
}

export interface WeatherAdvisoryResponse {
  locationName: string;
  lat: number;
  lon: number;
  provider: string;
  openWeatherConfigured: boolean;
  fetchedAt: string;
  current: {
    temperatureC: number;
    humidity: number;
    windSpeedKmh: number;
    precipitationMm: number;
    rainProbability: number;
    condition: string;
    weatherCode: number;
  };
  daily: WeatherForecastDay[];
  advisories: {
    plantingConsiderations: string[];
    irrigationGuidance: string[];
    sprayingGuidance: string[];
    alerts: Array<{ title: string; level: 'info' | 'warning' | 'critical'; detail: string }>;
  };
}

export interface DiseaseReportRecord {
  id: string;
  reporterId: string;
  reporterName: string;
  crop: string;
  condition: string;
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  state: string;
  region?: string;
  symptomsObserved: string;
  notes?: string;
  status: 'submitted' | 'under_review' | 'verified' | 'resolved';
  officerNotes?: string;
  officerRecommendation?: string;
  reviewedBy?: string;
  syncStatus?: 'synced' | 'pending';
  createdAt: string;
  updatedAt: string;
}

export interface OutbreakRecord {
  id: string;
  crop: string;
  condition: string;
  state: string;
  region: string;
  lat: number;
  lng: number;
  reportCount: number;
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  isSample: boolean;
  reportedDate: string;
}

export interface MarketPriceRecord {
  id: string;
  crop: string;
  state: string;
  market: string;
  price: number;
  unit: string;
  currency: string;
  isSampleEntry: boolean;
  recordedDate: string;
}

export interface CommunityPostRecord {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRoleType;
  cropCategory: string;
  title: string;
  body: string;
  language: SupportedLanguage;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityCommentRecord {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRoleType;
  body: string;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
}
