import React, { useEffect, useState, useRef } from 'react';
import { ethers } from 'ethers';
import Map from '../components/common/Map';
import ShipmentSummary from '../components/dashboard/ShipmentSummary';
import DelayAlert from '../components/dashboard/DelayAlert';
import CarbonCalculator from '../components/dashboard/CarbonCalculator';
import RecentOrders from '../components/dashboard/RecentOrders';
import FraudDetection from '../components/dashboard/FraudDetection';
import { MapMarker, Order, DelayPrediction, CarbonEmission, FraudAlert, Partner, UserLocation } from '../types';
import { useWallet } from '../context/WalletContext';
import { getAllOrders, getAllPartners, getUserLocation, getCarbonEmissions, recordCarbonEmission } from '../contracts.ts';

interface DashboardProps {
  isMapExpanded: boolean;
  onToggleMapExpand: () => void;
  orders: Order[];
  partners: Partner[];
  onOrdersUpdate: (orders: Order[]) => void;
  onPartnersUpdate: (partners: Partner[]) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ 
  isMapExpanded, 
  onToggleMapExpand, 
  orders, 
  partners,
  onOrdersUpdate,
  onPartnersUpdate 
}) => {
  const { state: walletState } = useWallet();
  const [mapMarkers, setMapMarkers] = useState<MapMarker[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const mapRef = useRef<L.Map | null>(null);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [delayPredictions, setDelayPredictions] = useState<DelayPrediction[]>([]);
  const [carbonEmissions, setCarbonEmissions] = useState<CarbonEmission[]>([]);

  // Show dashboard even without wallet connection (with mock data)
  useEffect(() => {
    // If wallet is connected, load real data
    if (walletState.isConnected && window.ethereum) {
      const loadData = async () => {
        setIsLoading(true);
        try {
          const provider = new ethers.BrowserProvider(window.ethereum);
          const [ordersData, partnersData, emissionsData] = await Promise.all([
            getAllOrders(provider),
            getAllPartners(provider),
            getCarbonEmissions(provider)
          ]);

          if (walletState.address) {
            const location = await getUserLocation(provider, walletState.address);
            setUserLocation(location);
          }

          onOrdersUpdate(ordersData);
          onPartnersUpdate(partnersData);
          setCarbonEmissions(emissionsData);
          
          const mockPredictions = generateMockDelayPredictions(ordersData, partnersData);
          setDelayPredictions(mockPredictions);
        } catch (error) {
          console.error('Failed to load data:', error);
          // Fallback to existing props data
        }
        setIsLoading(false);
      };

      loadData();
    }
    // If wallet not connected, use props data (from localStorage)
  }, [walletState.isConnected, walletState.address, onOrdersUpdate, onPartnersUpdate]);

  const generateMockDelayPredictions = (orders: Order[], partners: Partner[]): DelayPrediction[] => {
    const activeOrders = orders.filter(order => 
      order.shipmentStatus === 'In Transit' || 
      order.shipmentStatus === 'Picked Up'
    );

    // Force at least one delay for testing
    if (activeOrders.length > 0) {
      return [
        {
          orderId: activeOrders[0].id,
          probability: 0.85,
          reason: "Severe weather conditions (heavy rain)",
          estimatedDelay: 3.5,
          timestamp: new Date().toISOString()
        },
        ...(activeOrders.length > 1 ? [{
          orderId: activeOrders[1].id,
          probability: 0.45,
          reason: "Moderate traffic congestion",
          estimatedDelay: 1.2,
          timestamp: new Date().toISOString()
        }] : [])
      ];
    }

    return [];
  };

  const fraudAlerts: FraudAlert[] = [
    {
      id: 'fraud-1',
      type: 'duplicate_address',
      severity: 'medium',
      description: 'Multiple suppliers sharing the same physical address may indicate fraudulent entities.',
      relatedIds: ['SUPP-002', 'SUPP-005'],
    },
    {
      id: 'fraud-2',
      type: 'suspicious_pattern',
      severity: 'high',
      description: 'Unusual pattern of large orders followed by quick cancellations detected.',
      relatedIds: ['ORD-1004', 'ORD-982', 'ORD-981'],
    },
  ];

  useEffect(() => {
    if (userLocation && mapRef.current) {
      mapRef.current.flyTo([userLocation.position.lat, userLocation.position.lng], 12);
    }
  }, [userLocation]);

  useEffect(() => {
    const calculateEmissionsForActiveShipments = async () => {
      if (!walletState.isConnected || !window.ethereum) return;
      
      const provider = new ethers.BrowserProvider(window.ethereum);
      const activeOrders = orders.filter(o => 
        o.shipmentStatus === 'In Transit' || 
        o.shipmentStatus === 'Picked Up'
      );

      const existingEmissions = await getCarbonEmissions(provider);
      
      for (const order of activeOrders) {
        if (existingEmissions.some(e => e.orderId === order.id)) continue;
        
        try {
          const response = await fetch(`http://localhost:5001/calculate-carbon/${order.id}`);
          if (!response.ok) continue;
          
          const result = await response.json();
          await recordCarbonEmission(
            provider,
            result.orderId,
            result.emissions,
            result.distance,
            result.transportType
          );
          
          setCarbonEmissions(prev => [...prev, result]);
        } catch (error) {
          console.error(`Failed to calculate emissions for order ${order.id}:`, error);
        }
      }
    };

    calculateEmissionsForActiveShipments();
  }, [orders, walletState.isConnected]);

  const handleNewEmission = (emission: CarbonEmission) => {
    setCarbonEmissions(prev => {
      const existing = prev.find(e => e.orderId === emission.orderId);
      if (existing) {
        return prev.map(e => 
          e.orderId === emission.orderId ? emission : e
        );
      }
      return [...prev, emission];
    });
  };

  const handleNewPrediction = (prediction: DelayPrediction) => {
    setDelayPredictions(prev => {
      const existing = prev.find(p => p.orderId === prediction.orderId);
      if (existing) {
        return prev.map(p => 
          p.orderId === prediction.orderId ? prediction : p
        );
      }
      return [...prev, prediction];
    });
  };

  // Fixed map markers creation
  useEffect(() => {
    const markers: MapMarker[] = [];

    // Add user location if available
    if (userLocation) {
      markers.push({
        id: 'user-1',
        position: userLocation.position,
        type: 'user',
        label: 'HQ'
      });
    }

    // Add partners with their actual positions
    partners.forEach(partner => {
      if (partner.position && partner.position.lat && partner.position.lng) {
        markers.push({
          id: partner.id,
          position: partner.position,
          type: 'partner',
          label: partner.name,
          partnerType: partner.type
        });
      }
    });

    // Add carriers from active orders
    orders
      .filter(order => (order.shipmentStatus === 'In Transit' || order.shipmentStatus === 'Picked Up') && order.carrierId)
      .forEach(order => {
        const partner = partners.find(p => p.id === order.supplierId);
        if (partner && partner.position) {
          markers.push({
            id: `carrier-${order.carrierId}-${order.id}`,
            position: partner.position, // Use partner location as carrier location
            type: 'carrier',
            label: `Shipment ${order.id}`,
            orderId: order.id
          });
        }
      });

    setMapMarkers(markers);
  }, [partners, orders, userLocation]);

  // Show loading state only when actually loading blockchain data
  if (isLoading && walletState.isConnected) {
    return (
      <div className="container mx-auto p-4 lg:p-6">
        <div className="flex justify-center items-center h-64">
          <p>Loading dashboard data from blockchain...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 lg:p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        {!walletState.isConnected && (
          <div className="mt-2 rounded-md bg-yellow-50 p-4">
            <p className="text-sm text-yellow-700">
              <strong>Wallet not connected:</strong> Showing demo data. Connect your wallet to interact with blockchain.
            </p>
          </div>
        )}
      </div>

      <div className="mb-6">
        <Map
          markers={mapMarkers}
          userLocation={userLocation?.position} 
          isExpanded={isMapExpanded}
          onToggleExpand={onToggleMapExpand}
        />
      </div>

      <div className="mb-6">
        <ShipmentSummary orders={orders} />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <DelayAlert 
          predictions={delayPredictions}
          onNewPrediction={handleNewPrediction} />
        <CarbonCalculator 
          emissions={carbonEmissions} 
          onNewEmission={handleNewEmission}
        />
      </div>

      <div className="mt-6">
        <RecentOrders orders={orders} />
      </div>

      <div className="mt-6">
        <FraudDetection alerts={fraudAlerts} />
      </div>
    </div>
  );
};

export default Dashboard;