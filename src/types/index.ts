// Wallet Types
export interface WalletState {
  address: string | null;
  chainId: number | null;
  isConnecting: boolean;
  isConnected: boolean;
  error: string | null;
}

// Map Types
export interface Coordinates {
  lat: number;
  lng: number;
}

export interface MapMarker {
  id: string;
  position: Coordinates;
  type: 'user' | 'partner' | 'carrier';
  label?: string;
  partnerType?: 'Importer' | 'Exporter';
  orderId?: string;
}

// Partner Types
export interface Partner {
  id: string;
  name: string;
  type: 'Importer' | 'Exporter';
  position: Coordinates;
  walletAddress: string;
  createdAt: string;
}

// User Location
export interface UserLocation {
  position: Coordinates;
}

// Order Types
export interface Order {
  id: string;
  supplierId: string;
  productId: string;
  orderDate: string;
  deliveryDate: string | null;
  price: number | null;
  isPaid: boolean;
  shipmentStatus: 'Pending' | 'Picked Up' | 'In Transit' | 'Delayed' | 'Delivered';
  requestStatus: 'Pending' | 'Approved' | 'Declined';
  carrierId: string | null;
  transportType: 'truck' | 'ship' | 'plane' | 'train'; // Fixed: lowercase to match usage
}

// AI Prediction Types
export interface DelayPrediction {
  orderId: string;
  probability: number;
  reason: string;
  estimatedDelay: number;
  timestamp?: string;
}

export interface CarbonEmission {
  orderId: string;
  emissions: number; // in kg CO2
  distance: number; // in km
  transportType: string;
}

export interface FraudAlert {
  id: string;
  type: 'duplicate_address' | 'suspicious_pattern' | 'location_mismatch';
  severity: 'low' | 'medium' | 'high';
  description: string;
  relatedIds: string[];
}

// App State Types
export interface AppState {
  currentPage: 'Dashboard' | 'Partners' | 'Orders' | 'Controls' | 'AIFeatures' | 'BlockchainFeatures' | 'Settings';
  isDarkMode: boolean;
  isMapExpanded: boolean;
}

// Theme Types
export interface ThemeState {
  isDarkMode: boolean;
}

// Component Props Types
export interface DashboardProps {
  isMapExpanded: boolean;
  onToggleMapExpand: () => void;
  orders: Order[];
  partners: Partner[];
  onOrdersUpdate: (orders: Order[]) => void;
  onPartnersUpdate: (partners: Partner[]) => void;
}

export interface PartnersProps {
  partners: Partner[];
  onPartnersUpdate: (partners: Partner[]) => void;
}

export interface OrdersProps {
  orders: Order[];
  partners: Partner[];
  onOrdersUpdate: (orders: Order[]) => void;
  onPartnersUpdate: (partners: Partner[]) => void;
}

export interface ControlsProps {
  orders: Order[];
  partners: Partner[];
  onOrdersUpdate: (orders: Order[]) => void;
  onPartnersUpdate: (partners: Partner[]) => void;
}

export interface AIFeaturesProps {
  orders: Order[];
  partners: Partner[];
  onOrdersUpdate: (orders: Order[]) => void;
  onPartnersUpdate: (partners: Partner[]) => void;
}

export interface BlockchainFeaturesProps {
  orders: Order[];
  partners: Partner[];
  onOrdersUpdate: (orders: Order[]) => void;
  onPartnersUpdate: (partners: Partner[]) => void;
}

// Map Component Props
export interface MapProps {
  markers: MapMarker[];
  userLocation?: Coordinates | null;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

// Navbar Component Props
export interface NavbarProps {
  toggleSidebar: () => void;
  isSidebarOpen: boolean;
  onLocationUpdate: (lat: number, lng: number) => void;
  onNavigate: (page: AppState['currentPage']) => void;
  currentPage: AppState['currentPage'];
}

// Sidebar Component Props
export interface SidebarProps {
  isOpen: boolean;
  currentPage: AppState['currentPage'];
  onNavigate: (page: AppState['currentPage']) => void;
}

// Contract Function Types
export interface PartnerInput {
  id: string;
  name: string;
  type: 'Importer' | 'Exporter';
  lat: number;
  lng: number;
  walletAddress: string;
}

// Local Storage Keys
export interface StorageKeys {
  ORDERS: string;
  PARTNERS: string;
}

// Form Data Types
export interface NewPartnerForm {
  id: string;
  name: string;
  type: 'Importer' | 'Exporter';
  lat: string;
  lng: string;
  walletAddress: string;
}

export interface NewOrderForm {
  supplierId: string;
  productId: string;
  transportType: 'truck' | 'ship' | 'plane' | 'train';
}

export interface OrderResponseForm {
  price: string;
  deliveryDate: string;
}

// API Response Types
export interface CarbonCalculationResponse {
  orderId: string;
  emissions: number;
  distance: number;
  transportType: string;
}

// Error Boundary Types
export interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ComponentType<{ error: Error }>;
}