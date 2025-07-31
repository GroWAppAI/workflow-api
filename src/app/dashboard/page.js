'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '../../components/Sidebar';
import OverviewTab from '../../components/dashboard/OverviewTab';
import ProjectsTab from '../../components/dashboard/ProjectsTab';
import WorkflowsTab from '../../components/dashboard/WorkflowsTab';
import AnalyticsTab from '../../components/dashboard/AnalyticsTab';
import { 
  BarChart3, GitBranch, Workflow, TrendingUp,
  Bell, Search, Settings, User, RefreshCw
} from 'lucide-react';

const tabs = [
  { id: 'overview', name: 'Overview', icon: BarChart3, description: 'System overview and metrics' },
  { id: 'projects', name: 'Projects', icon: GitBranch, description: 'Project management and status' },
  { id: 'workflows', name: 'Workflows', icon: Workflow, description: 'Workflow design and execution' },
  { id: 'analytics', name: 'Analytics', icon: TrendingUp, description: 'Performance analytics and insights' }
];

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState(3);

  useEffect(() => {
    // Simulate loading
    setTimeout(() => setLoading(false), 800);
  }, []);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewTab />;
      case 'projects':
        return <ProjectsTab />;
      case 'workflows':
        return <WorkflowsTab />;
      case 'analytics':
        return <AnalyticsTab />;
      default:
        return <OverviewTab />;
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-dark-background">
        <Sidebar />
        <div className="flex-1 p-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-12 h-12 border-3 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <div className="text-lg text-gray-400">Loading Dashboard...</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-dark-background">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-dark-surface border-b border-gray-800 px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold gradient-text">GetApp Workflow Dashboard</h1>
              <p className="text-gray-400 text-sm">Manage your projects and workflows with n8n-powered automation</p>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  placeholder="Search projects, workflows..."
                  className="modern-input pl-10 pr-4 py-2 w-80"
                />
              </div>
              
              {/* Actions */}
              <button className="btn-ghost p-2 relative">
                <Bell className="w-5 h-5" />
                {notifications > 0 && (
                  <span className="absolute -top-1 -right-1 bg-primary-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {notifications}
                  </span>
                )}
              </button>
              
              <button className="btn-ghost p-2">
                <RefreshCw className="w-5 h-5" />
              </button>
              
              <button className="btn-ghost p-2">
                <Settings className="w-5 h-5" />
              </button>
              
              <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-dark-surface border-b border-gray-800 px-8">
          <div className="flex space-x-8 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 py-4 px-2 border-b-2 transition-all duration-200 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-400'
                    : 'border-transparent text-gray-400 hover:text-gray-300 hover:border-gray-600'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                <span className="font-medium">{tab.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full p-8 overflow-y-auto">
            {renderTabContent()}
          </div>
        </div>
      </div>
    </div>
  );
} 