import React, { useState, useEffect } from 'react';
import { Truck, CheckSquare, FileText, AlertCircle } from 'lucide-react';
import { Order } from '../types';
import { useWallet } from '../context/WalletContext';
import {ethers} from 'ethers';
import { startShipment, completeShipment, getAllOrders } from '../contracts.ts';

interface ControlsProps {
  orders: Order[];
  partners: any[];
  onOrdersUpdate: (orders: Order[]) => void;
  onPartnersUpdate: (partners: any[]) => void;
}

const Controls: React.FC<ControlsProps> = ({ orders, onOrdersUpdate }) => {
  const { state: walletState } = useWallet();
  const [isStartingShipment, setIsStartingShipment] = useState(false);
  const [isCompletingShipment, setIsCompletingShipment] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const loadOrders = async () => {
      if (window.ethereum && walletState.isConnected) {
        try {
          setIsLoading(true);
          const provider = new ethers.BrowserProvider(window.ethereum);
          const blockchainOrders = await getAllOrders(provider);
          onOrdersUpdate(blockchainOrders);
        } catch (error) {
          console.error("Failed to load orders from blockchain:", error);
        } finally {
          setIsLoading(false);
        }
      }
    };
    
    loadOrders();
  }, [walletState.isConnected, onOrdersUpdate]);

  // Form states
  const [startShipmentForm, setStartShipmentForm] = useState({
    orderId: '',
    carrierId: '',
  });

  const [completeShipmentForm, setCompleteShipmentForm] = useState({
    orderId: '',
  });

  // Get eligible orders for starting shipment (approved orders with Pending status)
  const eligibleForStart = orders.filter(
    (order) => order.requestStatus === 'Approved' && order.shipmentStatus === 'Pending'
  );

  // Get eligible orders for completing shipment (In Transit orders)
  const eligibleForComplete = orders.filter(
    (order) => order.shipmentStatus === 'In Transit' || order.shipmentStatus === 'Delayed' || order.shipmentStatus === 'Picked Up'
  );

  // Handle form input changes for starting shipment
  const handleStartFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setStartShipmentForm((prev) => ({ ...prev, [name]: value }));
  };

  // Handle form input changes for completing shipment
  const handleCompleteFormChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    setCompleteShipmentForm((prev) => ({ ...prev, [name]: value }));
  };

  // Handle starting shipment
  const handleStartShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!window.ethereum) {
      alert('Ethereum wallet not detected');
      return;
    }
    
    try {
      let updatedOrders: Order[];
      
      if (walletState.isConnected) {
        // Update blockchain if wallet connected
        const provider = new ethers.BrowserProvider(window.ethereum);
        const txHash = await startShipment(
          provider,
          startShipmentForm.orderId,
          startShipmentForm.carrierId
        );
        
        updatedOrders = orders.map((order) => {
          if (order.id === startShipmentForm.orderId) {
            return {
              ...order,
              shipmentStatus: 'In Transit',
              carrierId: startShipmentForm.carrierId,
            };
          }
          return order;
        });
        
        alert(`Shipment started on blockchain! Transaction hash: ${txHash}`);
      } else {
        // Update local state only
        updatedOrders = orders.map((order) => {
          if (order.id === startShipmentForm.orderId) {
            return {
              ...order,
              shipmentStatus: 'In Transit',
              carrierId: startShipmentForm.carrierId,
            };
          }
          return order;
        });
        
        alert('Shipment started locally. Connect wallet to save to blockchain.');
      }
      
      // Update orders in parent component
      onOrdersUpdate(updatedOrders);
      setIsStartingShipment(false);
      setStartShipmentForm({
        orderId: '',
        carrierId: '',
      });
      
    } catch (error) {
      console.error('Error starting shipment:', error);
      alert(`Failed to start shipment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleCompleteShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!window.ethereum) {
      alert('Ethereum wallet not detected');
      return;
    }
    
    try {
      let updatedOrders: Order[];
      
      if (walletState.isConnected) {
        // Update blockchain if wallet connected
        const provider = new ethers.BrowserProvider(window.ethereum);
        const txHash = await completeShipment(provider, completeShipmentForm.orderId);
        
        updatedOrders = orders.map((order) => {
          if (order.id === completeShipmentForm.orderId) {
            return {
              ...order,
              shipmentStatus: 'Delivered',
              isPaid: true,
            };
          }
          return order;
        });
        
        alert(`Shipment completed on blockchain! Transaction hash: ${txHash}`);
      } else {
        // Update local state only
        updatedOrders = orders.map((order) => {
          if (order.id === completeShipmentForm.orderId) {
            return {
              ...order,
              shipmentStatus: 'Delivered',
              isPaid: true,
            };
          }
          return order;
        });
        
        alert('Shipment completed locally. Connect wallet to save to blockchain.');
      }
      
      // Update orders in parent component
      onOrdersUpdate(updatedOrders);
      setIsCompletingShipment(false);
      setCompleteShipmentForm({
        orderId: '',
      });
      
    } catch (error) {
      console.error('Error completing shipment:', error);
      alert(`Failed to complete shipment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-4 lg:p-6">
        <div className="flex justify-center items-center h-32">
          <p>Loading orders from blockchain...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 lg:p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Shipment Controls</h1>
        <p className="text-gray-600">Manage your shipments lifecycle</p>
        {!walletState.isConnected && (
          <div className="mt-2 rounded-md bg-blue-50 p-3">
            <p className="text-sm text-blue-700">
              <strong>Demo mode:</strong> Changes are stored locally. Connect wallet to save to blockchain.
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Start Shipment Card */}
        <div className="card">
          <div className="mb-4 flex items-center space-x-3">
            <div className="rounded-full bg-primary-100 p-2 text-primary-600">
              <Truck className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900">Start Shipment</h2>
          </div>
          
          <p className="mb-4 text-sm text-gray-600">
            Initialize a shipment for an approved order by assigning a carrier. This will update the
            blockchain and add the shipment to the live tracking map.
          </p>
          
          {eligibleForStart.length === 0 ? (
            <div className="rounded-lg bg-gray-50 p-4 text-center">
              <p className="text-sm text-gray-500">No eligible orders to start shipment</p>
            </div>
          ) : (
            <button
              className="btn btn-primary w-full"
              onClick={() => setIsStartingShipment(true)}
            >
              Start New Shipment
            </button>
          )}
        </div>

        {/* Complete Shipment Card */}
        <div className="card">
          <div className="mb-4 flex items-center space-x-3">
            <div className="rounded-full bg-success-100 p-2 text-success-600">
              <CheckSquare className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900">Complete Shipment</h2>
          </div>
          
          <p className="mb-4 text-sm text-gray-600">
            Mark a shipment as delivered and trigger payment to the carrier. This will update the
            blockchain, remove the shipment from the map, and process payment.
          </p>
          
          {eligibleForComplete.length === 0 ? (
            <div className="rounded-lg bg-gray-50 p-4 text-center">
              <p className="text-sm text-gray-500">No active shipments to complete</p>
            </div>
          ) : (
            <button
              className="btn btn-success w-full bg-success-600 text-white hover:bg-success-700"
              onClick={() => setIsCompletingShipment(true)}
            >
              Complete Shipment
            </button>
          )}
        </div>
      </div>

      {/* Orders Summary */}
      <div className="mt-8">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Orders Summary</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="card text-center">
            <div className="text-2xl font-bold text-primary-600">{orders.length}</div>
            <div className="text-sm text-gray-600">Total Orders</div>
          </div>
          <div className="card text-center">
            <div className="text-2xl font-bold text-warning-600">
              {orders.filter(o => o.shipmentStatus === 'Pending').length}
            </div>
            <div className="text-sm text-gray-600">Pending</div>
          </div>
          <div className="card text-center">
            <div className="text-2xl font-bold text-secondary-600">
              {orders.filter(o => o.shipmentStatus === 'In Transit' || o.shipmentStatus === 'Picked Up').length}
            </div>
            <div className="text-sm text-gray-600">In Transit</div>
          </div>
          <div className="card text-center">
            <div className="text-2xl font-bold text-success-600">
              {orders.filter(o => o.shipmentStatus === 'Delivered').length}
            </div>
            <div className="text-sm text-gray-600">Delivered</div>
          </div>
        </div>
      </div>

      {/* Recent Activity Feed */}
      <div className="mt-8">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Recent Activity</h2>
        
        <div className="card">
          <div className="divide-y divide-gray-200">
            {orders.filter(order => 
              order.shipmentStatus === 'In Transit' || 
              order.shipmentStatus === 'Delivered' ||
              order.shipmentStatus === 'Delayed'
            ).slice(0, 5).map((order) => (
              <div key={order.id} className="flex items-start space-x-3 py-4">
                <div className={`rounded-full p-2 ${
                  order.shipmentStatus === 'Delivered' ? 'bg-success-100 text-success-600' :
                  order.shipmentStatus === 'In Transit' ? 'bg-primary-100 text-primary-600' :
                  order.shipmentStatus === 'Delayed' ? 'bg-error-100 text-error-600' :
                  'bg-warning-100 text-warning-600'
                }`}>
                  {order.shipmentStatus === 'Delivered' ? <CheckSquare className="h-5 w-5" /> :
                   order.shipmentStatus === 'In Transit' ? <Truck className="h-5 w-5" /> :
                   order.shipmentStatus === 'Delayed' ? <AlertCircle className="h-5 w-5" /> :
                   <FileText className="h-5 w-5" />}
                </div>
                <div>
                  <p className="font-medium text-gray-900">
                    {order.shipmentStatus === 'Delivered' ? 'Shipment Completed' :
                     order.shipmentStatus === 'In Transit' ? 'Shipment Started' :
                     order.shipmentStatus === 'Delayed' ? 'Shipment Delayed' :
                     'Order Approved'}
                  </p>
                  <p className="text-sm text-gray-600">
                    Order #{order.id} - {order.productId} 
                    {order.carrierId && ` (Carrier: ${order.carrierId})`}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {order.orderDate}
                  </p>
                </div>
              </div>
            ))}
            
            {orders.filter(order => 
              order.shipmentStatus === 'In Transit' || 
              order.shipmentStatus === 'Delivered' ||
              order.shipmentStatus === 'Delayed'
            ).length === 0 && (
              <div className="py-8 text-center">
                <p className="text-gray-500">No recent activity</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Start Shipment Modal */}
      {isStartingShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">Start Shipment</h2>
            
            <form onSubmit={handleStartShipment}>
              <div className="mb-4">
                <label htmlFor="orderId" className="form-label">
                  Order ID
                </label>
                <select
                  id="orderId"
                  name="orderId"
                  className="form-select"
                  value={startShipmentForm.orderId}
                  onChange={handleStartFormChange}
                  required
                >
                  <option value="">Select an order...</option>
                  {eligibleForStart.map((order) => (
                    <option key={order.id} value={order.id}>
                      #{order.id} - {order.productId} ({order.supplierId})
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="mb-6">
                <label htmlFor="carrierId" className="form-label">
                  Carrier ID
                </label>
                <input
                  type="text"
                  id="carrierId"
                  name="carrierId"
                  className="form-input"
                  value={startShipmentForm.carrierId}
                  onChange={handleStartFormChange}
                  required
                  placeholder="e.g., CAR-001"
                />
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setIsStartingShipment(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                >
                  {walletState.isConnected ? 'Start Shipment' : 'Start Locally'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complete Shipment Modal */}
      {isCompletingShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">Complete Shipment</h2>
            
            <form onSubmit={handleCompleteShipment}>
              <div className="mb-4">
                <label htmlFor="orderId" className="form-label">
                  Order ID
                </label>
                <select
                  id="orderId"
                  name="orderId"
                  className="form-select"
                  value={completeShipmentForm.orderId}
                  onChange={handleCompleteFormChange}
                  required
                >
                  <option value="">Select an order...</option>
                  {eligibleForComplete.map((order) => (
                    <option key={order.id} value={order.id}>
                      #{order.id} - {order.productId} (Carrier: {order.carrierId})
                    </option>
                  ))}
                </select>
              </div>
              
              {walletState.isConnected && (
                <div className="mb-6 rounded-lg bg-yellow-50 p-4">
                  <div className="flex">
                    <div className="mr-3 flex-shrink-0">
                      <AlertCircle className="h-5 w-5 text-yellow-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-yellow-800">Payment Notice</h3>
                      <div className="mt-2 text-sm text-yellow-700">
                        <p>
                          Completing this shipment will trigger a payment transaction through your
                          connected wallet. Please ensure you have sufficient funds.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setIsCompletingShipment(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn bg-success-600 text-white hover:bg-success-700"
                >
                  {walletState.isConnected ? 'Complete & Pay' : 'Complete Locally'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Controls;