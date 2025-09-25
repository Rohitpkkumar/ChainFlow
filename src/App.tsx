import React, { useState, useEffect } from 'react';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import Dashboard from './pages/Dashboard';
import Partners from './pages/Partners';
import Orders from './pages/Orders';
import Controls from './pages/Controls';
import AIFeatures from './pages/AIFeatures';
import BlockchainFeatures from './pages/BlockchainFeatures';
import { WalletProvider } from './context/WalletContext';
import { AppState, MapMarker, Partner, Order, Coordinates } from './types';
import YellowDemo from './components/YellowDemo';

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState<AppState['currentPage']>('Dashboard');
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  
  // Initialize state from localStorage or empty arrays
  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('supply-chain-orders');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [partners, setPartners] = useState<Partner[]>(() => {
    const saved = localStorage.getItem('supply-chain-partners');
    return saved ? JSON.parse(saved) : [];
  });

  // Persist data to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('supply-chain-orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('supply-chain-partners', JSON.stringify(partners));
  }, [partners]);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const handleNavigate = (page: AppState['currentPage']) => {
    setCurrentPage(page);
    setIsSidebarOpen(false);
  };

  // Function to update orders from child components
  const updateOrders = (newOrders: Order[]) => {
    setOrders(newOrders);
  };

  // Function to update partners from child components
  const updatePartners = (newPartners: Partner[]) => {
    setPartners(newPartners);
  };

  const renderPage = () => {
    const commonProps = {
      orders,
      partners,
      onOrdersUpdate: updateOrders,
      onPartnersUpdate: updatePartners
    };

    switch (currentPage) {
      case 'Dashboard':
        return (
          <Dashboard 
            {...commonProps}
            isMapExpanded={isMapExpanded} 
            onToggleMapExpand={() => setIsMapExpanded(!isMapExpanded)} 
          />
        );
      case 'Partners':
        return <Partners {...commonProps} />;
      case 'Orders':
        return <Orders {...commonProps} />;
      case 'Controls':
        return <Controls {...commonProps} />;
      case 'Settings':
        return (
          <div className="container mx-auto p-4 lg:p-6">
            <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
            <p className="text-gray-600">This section is under development</p>
          </div>
        );
      default:
        return <Dashboard 
          {...commonProps}
          isMapExpanded={isMapExpanded} 
          onToggleMapExpand={() => setIsMapExpanded(!isMapExpanded)} 
        />;
    }
  };

  return (
    <WalletProvider>
      <div className="flex h-screen flex-col">
        <Navbar 
          toggleSidebar={toggleSidebar} 
          isSidebarOpen={isSidebarOpen}
          onLocationUpdate={(lat, lng) => setUserLocation({ lat, lng })}
          onNavigate={handleNavigate}
          currentPage={currentPage}
        />
        
        <div className="flex flex-1 overflow-hidden">
          <Sidebar 
            isOpen={isSidebarOpen} 
            currentPage={currentPage} 
            onNavigate={handleNavigate} 
          />


          
          <main 
            className={`flex-1 overflow-y-auto bg-gray-50 transition-all duration-300 ${
              isMapExpanded ? 'pt-0' : 'pt-4'
            } ${isSidebarOpen ? 'ml-64' : 'ml-0'}`}
          >
            {renderPage()}
          </main>
        </div>
      </div>
    </WalletProvider>
  );
}

export default App;