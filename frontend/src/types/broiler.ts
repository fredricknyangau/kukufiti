/**
 * Represents a flock/batch of birds in the system.
 */
export interface Batch {
  id: string;
  name: string;
  commencementDate: string;
  initialChicks: number;
  costPerChick: number;
  totalCost: number;
  status: 'active' | 'completed' | 'sold' | 'culled';
  notes?: string;
  // Enhanced batch fields
  breed: string;
  supplier?: string;
  sourceLocation?: string;
}

/**
 * System user (farmer) profile.
 */
export interface User {
  id: string;
  email: string;
  full_name?: string;
  phone_number?: string;
  location?: string;
  is_active: boolean;
  is_superuser: boolean;
  role?: 'ADMIN' | 'MANAGER' | 'VIEWER' | 'FARMER';
  preferences?: Record<string, unknown>;
}

/**
 * Record of bird deaths or culls.
 */
export interface MortalityRecord {
  id: string;
  batchId: string;
  date: string;
  count: number;
  cause?: string;
  notes?: string;
  type: 'death' | 'cull';
}

/**
 * Financial expenditure record.
 */
export interface Expenditure {
  id: string;
  batchId: string;
  date: string;
  category: 'feed' | 'medicine' | 'equipment' | 'transport' | 'utilities' | 'labor' | 'water' | 'electricity' | 'other';
  description: string;
  amount: number;
  quantity?: number;
  unit?: string;
  receiptImage?: string;
  mpesaTransactionId?: string;
  // Inventory Linkage (Optional)
  inventoryItemId?: string;
  createInventoryItem?: boolean;
  newInventoryName?: string;
  newInventoryUnit?: string;
  relatedId?: string;
  relatedType?: string;
  addToInventory?: boolean; // Frontend helper
}

/**
 * Weekly weight measurement sample.
 */
export interface WeightRecord {
  id: string;
  batchId: string;
  date: string;
  averageWeight: number; // in grams
  sampleSize: number;
  notes?: string;
}

/**
 * Vaccination or medication administration record.
 */
export interface VaccinationRecord {
  id: string;
  batchId: string;
  date: string;
  vaccineName: string;
  dosage?: string;
  administrationMethod: 'drinking_water' | 'eye_drop' | 'injection' | 'spray';
  cost: number;
  notes?: string;
  scheduledDate?: string;
  completed: boolean;
}

export interface SaleRecord {
  id: string;
  batchId: string;
  date: string;
  quantity: number;
  pricePerKg?: number;
  pricePerBird: number;
  totalAmount: number;
  buyerName?: string;
  buyerPhone?: string;
  buyerLocation?: string;
  notes?: string;
  mpesaTransactionId?: string;
  averageWeight?: number; // in grams
  customerId?: string;
}

export interface FeedRecord {
  id: string;
  batchId: string;
  date: string;
  feedType: 'starter' | 'grower' | 'finisher';
  quantity: number; // in kg
  cost: number;
  supplier?: string;
  notes?: string;
  isHomemade?: boolean;
  ingredients?: FeedIngredient[];
}

export interface FeedIngredient {
  name: string;
  quantity: number; // in kg
  cost: number;
  proteinContent?: number; // percentage
  energyContent?: number; // kcal/kg
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'feed' | 'medicine' | 'equipment' | 'other';
  quantity: number;
  unit: string;
  minimumStock: number;
  costPerUnit: number;
  lastRestocked?: string;
  notes?: string;
}

export interface InventoryHistoryRecord {
  id: string;
  inventory_item_id: string;
  user_id: string;
  date: string;
  action: string;
  quantity_change: number;
  notes?: string;
  created_at: string;
}

export interface BiosecurityCheck {
  id: string;
  date: string;
  items: BiosecurityItem[];
  notes?: string;
  completedBy?: string;
}

export interface BiosecurityItem {
  task: string;
  completed: boolean;
  notes?: string;
}

export interface MarketPrice {
  id: string;
  date: string;
  county: string;
  town?: string;
  item?: string;
  pricePerKg: number;
  pricePerBird?: number;
  status?: 'up' | 'down' | 'stable';
  source?: string;
  notes?: string;
}

export interface VetConsultation {
  id: string;
  date: string;
  batchId?: string;
  issue: string;
  symptoms?: string;
  diagnosis?: string;
  treatment?: string;
  vetName?: string;
  vetPhone?: string;
  images?: string[];
  status: 'pending' | 'in_progress' | 'resolved';
  notes?: string;
}

export interface BatchSummary {
  batch: Batch;
  totalMortality: number;
  currentChicks: number;
  totalExpenditure: number;
  mortalityRate: number;
  daysActive: number;
  totalSales: number;
  birdsSold: number;
  remainingBirds: number;
  averageWeight?: number;
  totalFeedConsumed: number;
  fcr?: number; // Feed Conversion Ratio
  totalVaccinationCost: number;
  profitLoss: number;
}

export type ExpenseCategory = Expenditure['category'];

export const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: 'feed', label: 'Feed' },
  { value: 'medicine', label: 'Medicine & Vaccines' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'transport', label: 'Transport' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'labor', label: 'Labor' },
  { value: 'water', label: 'Water' },
  { value: 'electricity', label: 'Electricity' },
  { value: 'other', label: 'Other' },
];

export const FEED_TYPES: { value: FeedRecord['feedType']; label: string }[] = [
  { value: 'starter', label: 'Starter (0-2 weeks)' },
  { value: 'grower', label: 'Grower (2-4 weeks)' },
  { value: 'finisher', label: 'Finisher (4+ weeks)' },
];

export const VACCINATION_METHODS: { value: VaccinationRecord['administrationMethod']; label: string }[] = [
  { value: 'drinking_water', label: 'Drinking Water' },
  { value: 'eye_drop', label: 'Eye Drop' },
  { value: 'injection', label: 'Injection' },
  { value: 'spray', label: 'Spray' },
];

// Common vaccines used in Kenya with schedules
export const VACCINATION_SCHEDULE: { name: string; dayOfAge: number; method: VaccinationRecord['administrationMethod'] }[] = [
  { name: "Marek's Disease", dayOfAge: 1, method: 'injection' },
  { name: 'Newcastle Disease (Hitchner B1)', dayOfAge: 7, method: 'eye_drop' },
  { name: 'Infectious Bursal Disease (Gumboro) - First', dayOfAge: 14, method: 'drinking_water' },
  { name: 'Newcastle Disease (Lasota)', dayOfAge: 18, method: 'drinking_water' },
  { name: 'Infectious Bursal Disease (Gumboro) - Booster', dayOfAge: 21, method: 'drinking_water' },
  { name: 'Newcastle Disease (Komarov)', dayOfAge: 28, method: 'drinking_water' },
  { name: 'Fowl Pox', dayOfAge: 35, method: 'spray' },
];

export const COMMON_VACCINES = [
  'Newcastle Disease (Lasota)',
  'Newcastle Disease (Hitchner B1)',
  'Newcastle Disease (Komarov)',
  'Infectious Bursal Disease (Gumboro)',
  'Fowl Pox',
  "Marek's Disease",
  'Infectious Bronchitis',
  'Fowl Typhoid',
  'Coccidiosis',
  'Deworming',
  'Other',
];

// Common broiler breeds in Kenya
export const BROILER_BREEDS = [
  { value: 'ross_308', label: 'Ross 308' },
  { value: 'cobb_500', label: 'Cobb 500' },
  { value: 'arbor_acres', label: 'Arbor Acres' },
  { value: 'hubbard', label: 'Hubbard' },
  { value: 'kuroiler', label: 'Kuroiler' },
  { value: 'sasso', label: 'Sasso' },
  { value: 'other', label: 'Other' },
];

// Standard weight curves for breeds (in grams per day of age)
export const BREED_WEIGHT_STANDARDS: Record<string, { day: number; weight: number }[]> = {
  ross_308: [
    { day: 0, weight: 42 },
    { day: 7, weight: 195 },
    { day: 14, weight: 485 },
    { day: 21, weight: 925 },
    { day: 28, weight: 1480 },
    { day: 35, weight: 2117 },
    { day: 42, weight: 2800 },
    { day: 49, weight: 3450 },
  ],
  cobb_500: [
    { day: 0, weight: 40 },
    { day: 7, weight: 187 },
    { day: 14, weight: 461 },
    { day: 21, weight: 882 },
    { day: 28, weight: 1418 },
    { day: 35, weight: 2020 },
    { day: 42, weight: 2657 },
    { day: 49, weight: 3290 },
  ],
  arbor_acres: [
    { day: 0, weight: 42 },
    { day: 7, weight: 180 },
    { day: 14, weight: 450 },
    { day: 21, weight: 870 },
    { day: 28, weight: 1400 },
    { day: 35, weight: 2000 },
    { day: 42, weight: 2600 },
    { day: 49, weight: 3200 },
  ],
};

// Local feed ingredients available in Kenya
export const LOCAL_FEED_INGREDIENTS: FeedIngredient[] = [
  { name: 'Whole Maize', quantity: 0, cost: 0, proteinContent: 9, energyContent: 3350 },
  { name: 'Maize Germ', quantity: 0, cost: 0, proteinContent: 10, energyContent: 3200 },
  { name: 'Maize Bran (Ngano)', quantity: 0, cost: 0, proteinContent: 10, energyContent: 2800 },
  { name: 'Wheat Bran', quantity: 0, cost: 0, proteinContent: 15, energyContent: 2600 },
  { name: 'Wheat Pollard', quantity: 0, cost: 0, proteinContent: 16, energyContent: 2700 },
  { name: 'Soybean Meal', quantity: 0, cost: 0, proteinContent: 44, energyContent: 2440 },
  { name: 'Sunflower Cake', quantity: 0, cost: 0, proteinContent: 32, energyContent: 2100 },
  { name: 'Cotton Seed Cake', quantity: 0, cost: 0, proteinContent: 38, energyContent: 2200 },
  { name: 'Fish Meal (Omena)', quantity: 0, cost: 0, proteinContent: 60, energyContent: 2800 },
  { name: 'Blood Meal', quantity: 0, cost: 0, proteinContent: 85, energyContent: 2800 },
  { name: 'Bone Meal', quantity: 0, cost: 0, proteinContent: 50, energyContent: 1000 },
  { name: 'DCP (Dicalcium Phosphate)', quantity: 0, cost: 0, proteinContent: 0, energyContent: 0 },
  { name: 'Limestone', quantity: 0, cost: 0, proteinContent: 0, energyContent: 0 },
  { name: 'Salt', quantity: 0, cost: 0, proteinContent: 0, energyContent: 0 },
  { name: 'Premix (Vitamins & Minerals)', quantity: 0, cost: 0, proteinContent: 0, energyContent: 0 },
];

// Feed formulation targets
export const FEED_REQUIREMENTS: Record<FeedRecord['feedType'], { protein: number; energy: number }> = {
  starter: { protein: 23, energy: 3000 },
  grower: { protein: 20, energy: 3100 },
  finisher: { protein: 18, energy: 3200 },
};

// Biosecurity checklist items
export const BIOSECURITY_CHECKLIST = [
  'Footbath disinfectant changed/refreshed',
  'Visitor log completed and signed',
  'All equipment sanitized before use',
  'Feed storage area checked for contamination',
  'Water containers cleaned and refilled',
  'Dead birds removed and properly disposed',
  'Rodent/pest control measures checked',
  'Farm perimeter secured',
  'Personal protective equipment used',
  'Hand washing station maintained',
];

// Kenyan counties for market prices
export const KENYAN_COUNTIES = [
  'Nairobi',
  'Mombasa',
  'Kisumu',
  'Nakuru',
  'Eldoret',
  'Thika',
  'Machakos',
  'Kiambu',
  'Nyeri',
  'Meru',
  'Embu',
  'Kakamega',
  'Bungoma',
  'Kericho',
  'Naivasha',
];

// Common chick suppliers in Kenya
export const CHICK_SUPPLIERS = [
  'Kenchic',
  'Muguku Poultry Farm',
  'Sigma Feeds',
  'Bora Poultry',
  'Kukuchic',
  'Other',
];
