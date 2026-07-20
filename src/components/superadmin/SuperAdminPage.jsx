import { useState } from 'react';
import SuperAdminLayout from './SuperAdminLayout.jsx';
import SuperAdminDashboard from './SuperAdminDashboard.jsx';
import NegociosTable from './NegociosTable.jsx';
import PlanesManager from './PlanesManager.jsx';
import ConsumoGlobal from './ConsumoGlobal.jsx';

export default function SuperAdminPage() {
  const [activeTab, setActiveTab] = useState('dashboard');

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <SuperAdminDashboard />;
      case 'negocios':
        return <NegociosTable />;
      case 'planes':
        return <PlanesManager />;
      case 'consumo':
        return <ConsumoGlobal />;
      default:
        return <SuperAdminDashboard />;
    }
  };

  return (
    <SuperAdminLayout activeTab={activeTab} onTabChange={setActiveTab}>
      {renderContent()}
    </SuperAdminLayout>
  );
}
